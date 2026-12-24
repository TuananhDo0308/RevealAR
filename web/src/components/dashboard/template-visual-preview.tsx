"use client";

import { useEffect, useState } from "react";
import {
  adaptBlocksToTargetAspect,
  getDefaultStarterForTheme,
  type TargetDesignStarter,
} from "@/constants/target-designer";
import { renderBlockToCanvas } from "@/features/ar/spatial-canvas-texture";
import { renderTargetDesignToDataUri } from "@/lib/render-target-svg";
import { useTheme } from "@/components/theme-provider";
import type { SpatialBlock, TemplateDefinition } from "@/types";
import { cn } from "@/lib/utils";

interface TemplateVisualPreviewProps {
  tpl: TemplateDefinition;
  targetStarter?: TargetDesignStarter;
  compact?: boolean;
  className?: string;
}

const PREVIEW_CACHE = new Map<string, string>();
const IN_FLIGHT = new Map<string, Promise<string>>();

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function sortRenderOrder(blocks: SpatialBlock[]): SpatialBlock[] {
  const roots = blocks.filter((b) => !b.parentId && b.type !== "group");
  const children = blocks.filter((b) => Boolean(b.parentId) && b.type !== "group");
  return [...roots, ...children];
}

async function renderRealTemplateScene(
  tpl: TemplateDefinition,
  starter: TargetDesignStarter,
  mode: "light" | "dark",
): Promise<string> {
  const canvasW = 720;
  const canvasH = 450;
  const canvas = document.createElement("canvas");
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  // 1. Clean Figma-like Studio dotted canvas backdrop
  const isDark = mode === "dark";
  ctx.fillStyle = isDark ? "#131317" : "#f3f4f6";
  ctx.fillRect(0, 0, canvasW, canvasH);

  ctx.fillStyle = isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.09)";
  const dotStep = 18;
  for (let y = dotStep / 2; y < canvasH; y += dotStep) {
    for (let x = dotStep / 2; x < canvasW; x += dotStep) {
      ctx.fillRect(x, y, 1.5, 1.5);
    }
  }

  // 2. Build real TargetDesign + real SpatialBlocks
  const design = starter.create("");
  const aspectRatio = design.width / Math.max(1, design.height);
  const targetW = 1;
  const targetH = 1 / Math.max(0.4, Math.min(2.5, aspectRatio));
  const rawBlocks = tpl.createStarterBlocks("");
  const blocks = adaptBlocksToTargetAspect(rawBlocks, aspectRatio).filter(
    (b) => b.visible && b.type !== "group",
  );

  // 3. Compute exact scene bounding box (Target + all AR blocks)
  let minX = -targetW / 2;
  let maxX = targetW / 2;
  let minY = -targetH / 2;
  let maxY = targetH / 2;

  for (const b of blocks) {
    minX = Math.min(minX, b.x - b.width / 2);
    maxX = Math.max(maxX, b.x + b.width / 2);
    minY = Math.min(minY, b.y - b.height / 2);
    maxY = Math.max(maxY, b.y + b.height / 2);
  }

  const sceneW = Math.max(0.5, maxX - minX);
  const sceneH = Math.max(0.5, maxY - minY);
  const padPx = 30;
  const scale = Math.min(
    (canvasW - padPx * 2) / sceneW,
    (canvasH - padPx * 2) / sceneH,
  );
  const sceneCenterX = (minX + maxX) / 2;
  const sceneCenterY = (minY + maxY) / 2;

  const toPxX = (worldX: number) =>
    canvasW / 2 + (worldX - sceneCenterX) * scale;
  const toPxY = (worldY: number) =>
    canvasH / 2 - (worldY - sceneCenterY) * scale;

  // 4. Render Target Artwork & all SpatialBlocks in parallel via the REAL Studio renderer
  const targetDataUri = renderTargetDesignToDataUri(design);
  const orderedBlocks = sortRenderOrder(blocks);

  const [targetImg, blockCanvases] = await Promise.all([
    loadImg(targetDataUri),
    Promise.all(
      orderedBlocks.map((b) =>
        renderBlockToCanvas(b, tpl.id, tpl.accentColor),
      ),
    ),
  ]);

  // 5. Draw real Target Artwork at exact (0, 0)
  const tx = toPxX(-targetW / 2);
  const ty = toPxY(targetH / 2);
  const tw = targetW * scale;
  const th = targetH * scale;
  const targetRadius = Math.max(6, Math.min(14, tw * 0.04));

  ctx.save();
  ctx.shadowColor = isDark ? "rgba(0,0,0,0.55)" : "rgba(15,23,42,0.18)";
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  drawRoundedRect(ctx, tx, ty, tw, th, targetRadius);
  ctx.fillStyle = design.bgColor || "#0f172a";
  ctx.fill();
  ctx.restore();

  if (targetImg) {
    ctx.save();
    drawRoundedRect(ctx, tx, ty, tw, th, targetRadius);
    ctx.clip();
    ctx.drawImage(targetImg, tx, ty, tw, th);
    ctx.restore();
  }

  // Crisp frame outline & optical L-brackets on target
  ctx.save();
  drawRoundedRect(ctx, tx, ty, tw, th, targetRadius);
  ctx.strokeStyle = isDark ? "rgba(255,255,255,0.22)" : "rgba(15,23,42,0.14)";
  ctx.lineWidth = 1.25;
  ctx.stroke();

  const bLen = Math.max(7, Math.min(14, Math.min(tw, th) * 0.08));
  const bPad = 7;
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  // TL
  ctx.moveTo(tx + bPad, ty + bPad + bLen);
  ctx.lineTo(tx + bPad, ty + bPad);
  ctx.lineTo(tx + bPad + bLen, ty + bPad);
  // TR
  ctx.moveTo(tx + tw - bPad - bLen, ty + bPad);
  ctx.lineTo(tx + tw - bPad, ty + bPad);
  ctx.lineTo(tx + tw - bPad, ty + bPad + bLen);
  // BL
  ctx.moveTo(tx + bPad, ty + th - bPad - bLen);
  ctx.lineTo(tx + bPad, ty + th - bPad);
  ctx.lineTo(tx + bPad + bLen, ty + th - bPad);
  // BR
  ctx.moveTo(tx + tw - bPad - bLen, ty + th - bPad);
  ctx.lineTo(tx + tw - bPad, ty + th - bPad);
  ctx.lineTo(tx + tw - bPad, ty + th - bPad - bLen);
  ctx.stroke();
  ctx.restore();

  // 6. Draw EVERY real SpatialBlock at exact Studio coordinates
  orderedBlocks.forEach((b, idx) => {
    const blkCanvas = blockCanvases[idx];
    if (!blkCanvas) return;
    const bx = toPxX(b.x - b.width / 2);
    const by = toPxY(b.y + b.height / 2);
    const bw = b.width * scale;
    const bh = b.height * scale;

    ctx.save();
    ctx.globalAlpha = b.style.opacity ?? 1;
    // Soft elevation shadow only on root floating cards (not child text layers)
    if (!b.parentId && b.type !== "text" && b.type !== "divider") {
      ctx.shadowColor = isDark ? "rgba(0,0,0,0.5)" : "rgba(15,23,42,0.16)";
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 6;
    }
    ctx.drawImage(blkCanvas, bx, by, bw, bh);
    ctx.restore();
  });

  return canvas.toDataURL("image/png");
}

function getOrRenderScene(
  cacheKey: string,
  tpl: TemplateDefinition,
  starter: TargetDesignStarter,
  mode: "light" | "dark",
): Promise<string> {
  const hit = PREVIEW_CACHE.get(cacheKey);
  if (hit) return Promise.resolve(hit);
  const pending = IN_FLIGHT.get(cacheKey);
  if (pending) return pending;

  const job = renderRealTemplateScene(tpl, starter, mode)
    .then((url) => {
      if (url) PREVIEW_CACHE.set(cacheKey, url);
      IN_FLIGHT.delete(cacheKey);
      return url;
    })
    .catch(() => {
      IN_FLIGHT.delete(cacheKey);
      return "";
    });

  IN_FLIGHT.set(cacheKey, job);
  return job;
}

export function TemplateVisualPreview({
  tpl,
  targetStarter,
  className,
}: TemplateVisualPreviewProps) {
  const { resolvedTheme } = useTheme();
  const resolvedStarter = targetStarter ?? getDefaultStarterForTheme(tpl.id);
  const cacheKey = `${resolvedStarter.id}:${tpl.id}:${resolvedTheme}`;

  const [rendered, setRendered] = useState<{ key: string; url: string } | null>(
    null,
  );

  useEffect(() => {
    let active = true;
    getOrRenderScene(cacheKey, tpl, resolvedStarter, resolvedTheme).then(
      (url) => {
        if (active && url) {
          setRendered({ key: cacheKey, url });
        }
      },
    );
    return () => {
      active = false;
    };
  }, [cacheKey, resolvedStarter, resolvedTheme, tpl]);

  const previewUrl =
    PREVIEW_CACHE.get(cacheKey) ??
    (rendered?.key === cacheKey ? rendered.url : null);

  return (
    <div
      className={cn(
        "relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden bg-muted/50 select-none",
        className,
      )}
    >
      {previewUrl ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={previewUrl}
          alt={resolvedStarter.id}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      ) : (
        <div
          className="h-full w-full animate-pulse opacity-35"
          style={{ background: resolvedStarter.previewBg }}
        />
      )}
    </div>
  );
}
