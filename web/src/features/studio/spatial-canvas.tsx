"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { SpatialBlock, ThemePreset } from "@/db/schema";
import { SpatialCardView } from "./spatial-card-view";

const BASE_TARGET_WIDTH_PX = 340;

interface SpatialCanvasProps {
  imageUrl: string;
  aspectRatio: number;
  blocks: SpatialBlock[];
  selectedBlockId: string | null;
  theme: ThemePreset;
  campaignAccent: string;
  showGrid: boolean;
  preview3d: boolean;
  zoom: number;
  onSelectBlock: (id: string | null) => void;
  onChangeBlock: (
    id: string,
    patch: Partial<SpatialBlock>,
    commitHistory?: boolean
  ) => void;
}

type DragState =
  | {
      mode: "move";
      blockId: string;
      startClientX: number;
      startClientY: number;
      origX: number;
      origY: number;
    }
  | {
      mode: "resize";
      blockId: string;
      startClientX: number;
      startClientY: number;
      origW: number;
      origH: number;
    };

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function snapValue(n: number, enabled: boolean): number {
  if (!enabled) return round2(n);
  return round2(Math.round(n / 0.04) * 0.04);
}

export function SpatialCanvas({
  imageUrl,
  aspectRatio,
  blocks,
  selectedBlockId,
  theme,
  campaignAccent,
  showGrid,
  preview3d,
  zoom,
  onSelectBlock,
  onChangeBlock,
}: SpatialCanvasProps) {
  const t = useTranslations("studio.canvas");
  const dragRef = useRef<DragState | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const targetWidthPx = BASE_TARGET_WIDTH_PX;
  const targetHeightPx = Math.round(
    BASE_TARGET_WIDTH_PX / Math.max(0.4, Math.min(2.5, aspectRatio || 1.5))
  );

  useEffect(() => {
    function handlePointerMove(e: PointerEvent) {
      const drag = dragRef.current;
      if (!drag) return;

      const dxPx = (e.clientX - drag.startClientX) / zoom;
      const dyPx = (e.clientY - drag.startClientY) / zoom;

      if (drag.mode === "move") {
        const nextX = snapValue(
          drag.origX + dxPx / targetWidthPx,
          showGrid
        );
        // AR Y-axis points UP while screen Y points DOWN
        const nextY = snapValue(
          drag.origY - dyPx / targetWidthPx,
          showGrid
        );
        onChangeBlock(drag.blockId, { x: nextX, y: nextY }, false);
      } else {
        const nextW = Math.max(
          0.2,
          Math.min(1.8, snapValue(drag.origW + dxPx / targetWidthPx, showGrid))
        );
        const nextH = Math.max(
          0.1,
          Math.min(1.4, snapValue(drag.origH + dyPx / targetWidthPx, showGrid))
        );
        onChangeBlock(drag.blockId, { width: nextW, height: nextH }, false);
      }
    }

    function handlePointerUp() {
      if (!dragRef.current) return;
      const finishedId = dragRef.current.blockId;
      dragRef.current = null;
      onChangeBlock(finishedId, {}, true);
    }

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [onChangeBlock, showGrid, targetWidthPx, zoom]);

  function handleStageMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!preview3d) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: round2(-ny * 22),
      ry: round2(nx * 26),
    });
  }

  return (
    <div
      className="relative flex flex-1 items-center justify-center overflow-hidden bg-muted/30 select-none"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) {
          onSelectBlock(null);
        }
      }}
      onMouseMove={handleStageMouseMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
      style={{
        backgroundImage: showGrid
          ? "radial-gradient(circle, rgba(120,120,128,0.22) 1px, transparent 1px)"
          : undefined,
        backgroundSize: showGrid ? "20px 20px" : undefined,
        perspective: "1200px",
      }}
    >
      {/* Interactive Stage centered on Target Image (0, 0) */}
      <div
        className="relative transition-transform duration-150 ease-out"
        style={{
          width: targetWidthPx,
          height: targetHeightPx,
          transform: preview3d
            ? `scale(${zoom}) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`
            : `scale(${zoom})`,
          transformStyle: "preserve-3d",
        }}
      >
        {/* Target Image Plane */}
        <div
          className="relative h-full w-full overflow-hidden rounded-xl border border-border bg-zinc-950 shadow-2xl"
          onPointerDown={(e) => {
            e.stopPropagation();
            onSelectBlock(null);
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt="AR Target"
            className="h-full w-full object-cover"
            draggable={false}
          />

          {/* Optical L-Bracket Corners */}
          <span className="pointer-events-none absolute top-2.5 left-2.5 h-5 w-5 border-t-2 border-l-2 border-white/80" />
          <span className="pointer-events-none absolute top-2.5 right-2.5 h-5 w-5 border-t-2 border-r-2 border-white/80" />
          <span className="pointer-events-none absolute bottom-2.5 left-2.5 h-5 w-5 border-b-2 border-l-2 border-white/80" />
          <span className="pointer-events-none absolute right-2.5 bottom-2.5 h-5 w-5 border-r-2 border-b-2 border-white/80" />

          <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-2.5 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-sm">
            {t("targetLabel")}
          </div>
        </div>

        {/* Floating Spatial Blocks */}
        {blocks
          .filter((b) => b.visible)
          .map((block) => {
            const wPx = block.width * targetWidthPx;
            const hPx = block.height * targetWidthPx;
            const leftPx = targetWidthPx / 2 + block.x * targetWidthPx - wPx / 2;
            const topPx = targetHeightPx / 2 - block.y * targetWidthPx - hPx / 2;
            const isSelected = block.id === selectedBlockId;

            return (
              <div
                key={block.id}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onSelectBlock(block.id);
                  if (preview3d) return;
                  dragRef.current = {
                    mode: "move",
                    blockId: block.id,
                    startClientX: e.clientX,
                    startClientY: e.clientY,
                    origX: block.x,
                    origY: block.y,
                  };
                }}
                className={`absolute transition-shadow ${
                  preview3d ? "cursor-default" : "cursor-grab active:cursor-grabbing"
                } ${
                  isSelected && !preview3d
                    ? "z-30 ring-2 ring-primary ring-offset-2 ring-offset-background"
                    : "z-20 hover:ring-1 hover:ring-primary/60"
                }`}
                style={{
                  left: leftPx,
                  top: topPx,
                  width: wPx,
                  height: hPx,
                  borderRadius: block.style.borderRadius ?? 16,
                  transform: preview3d
                    ? `translateZ(${Math.round(block.z * 480)}px) rotateY(${block.rotationY}deg)`
                    : undefined,
                  transformStyle: "preserve-3d",
                }}
              >
                <SpatialCardView
                  block={block}
                  theme={theme}
                  campaignAccent={campaignAccent}
                />

                {/* Corner Resize Handle */}
                {isSelected && !preview3d ? (
                  <button
                    type="button"
                    aria-label="Resize block"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      dragRef.current = {
                        mode: "resize",
                        blockId: block.id,
                        startClientX: e.clientX,
                        startClientY: e.clientY,
                        origW: block.width,
                        origH: block.height,
                      };
                    }}
                    className="absolute -right-1.5 -bottom-1.5 z-40 size-3.5 cursor-nwse-resize rounded-full border-2 border-primary bg-background shadow"
                  />
                ) : null}
              </div>
            );
          })}
      </div>

      {/* Bottom Canvas Hint Bar */}
      <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border bg-background/85 px-3 py-1 text-[11px] text-muted-foreground shadow-sm backdrop-blur-sm">
        {preview3d ? t("tiltHint") : t("dragHint")}
      </div>
    </div>
  );
}
