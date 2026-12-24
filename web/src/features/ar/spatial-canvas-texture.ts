"use client";

import { CANVAS_SANS_FONT } from "@/constants/ar";
import { BASE_TARGET_WIDTH_PX } from "@/constants/studio";
import type {
  CampaignFontFamily,
  CampaignSettings,
  SpatialBlock,
  TargetShapeKind,
  ThemePreset,
} from "@/types";

type RadiiTuple = [number, number, number, number];

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim().replace(/^#/, "");
  if (clean.length !== 6) return `rgba(24,24,27,${alpha})`;
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function resolveCanvasFont(family?: CampaignFontFamily): string {
  switch (family) {
    case "serif":
      return "Georgia, 'Times New Roman', serif";
    case "mono":
      return "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace";
    case "heading":
      return "'Plus Jakarta Sans', 'Be Vietnam Pro', system-ui, sans-serif";
    default:
      return `'Be Vietnam Pro', ${CANVAS_SANS_FONT}`;
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radii: number | RadiiTuple,
) {
  const maxR = Math.min(w / 2, h / 2);
  const [tl, tr, br, bl]: RadiiTuple =
    typeof radii === "number"
      ? [
          Math.min(radii, maxR),
          Math.min(radii, maxR),
          Math.min(radii, maxR),
          Math.min(radii, maxR),
        ]
      : [
          Math.min(radii[0], maxR),
          Math.min(radii[1], maxR),
          Math.min(radii[2], maxR),
          Math.min(radii[3], maxR),
        ];

  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  ctx.lineTo(x + bl, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
  ctx.lineTo(x, y + tl);
  ctx.quadraticCurveTo(x, y, x + tl, y);
  ctx.closePath();
}

function traceShapePath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radii: number | RadiiTuple,
  shapeKind?: TargetShapeKind,
  sides?: number,
  innerRatio?: number,
) {
  const kind = shapeKind ?? "rect";
  const cx = x + w / 2;
  const cy = y + h / 2;

  if (kind === "ellipse") {
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(1, w / 2), Math.max(1, h / 2), 0, 0, Math.PI * 2);
    ctx.closePath();
    return;
  }

  if (kind === "pill") {
    drawRoundedRect(ctx, x, y, w, h, Math.min(w, h) / 2);
    return;
  }

  if (kind === "polygon") {
    const n = Math.max(3, Math.min(12, sides ?? 6));
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      const px = cx + Math.cos(a) * (w / 2);
      const py = cy + Math.sin(a) * (h / 2);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    return;
  }

  if (kind === "star") {
    const pts = Math.max(3, Math.min(16, sides ?? 5));
    const ir = Math.max(0.2, Math.min(0.85, innerRatio ?? 0.45));
    ctx.beginPath();
    for (let i = 0; i < pts * 2; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / pts;
      const factor = i % 2 === 0 ? 1 : ir;
      const px = cx + Math.cos(a) * (w / 2) * factor;
      const py = cy + Math.sin(a) * (h / 2) * factor;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    return;
  }

  drawRoundedRect(ctx, x, y, w, h, radii);
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number,
): number {
  const paragraphs = text.replace(/\r/g, "").split(/\n+/);
  let curY = y;
  let linesDrawn = 0;

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    let line = "";

    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (ctx.measureText(candidate).width > maxWidth && line) {
        if (linesDrawn + 1 >= maxLines) {
          ctx.fillText(`${line.slice(0, -1)}…`, x, curY);
          return curY + lineHeight;
        }
        ctx.fillText(line, x, curY);
        curY += lineHeight;
        linesDrawn += 1;
        line = word;
      } else {
        line = candidate;
      }
    }

    if (line) {
      if (linesDrawn + 1 > maxLines) return curY;
      ctx.fillText(line, x, curY);
      curY += lineHeight;
      linesDrawn += 1;
    }
  }

  return curY;
}

async function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function getBlockRadii(
  block: SpatialBlock,
  dpr: number,
  defaultRadius = 16,
): RadiiTuple {
  if (block.style.borderRadii) {
    const [tl, tr, br, bl] = block.style.borderRadii;
    return [tl * dpr, tr * dpr, br * dpr, bl * dpr];
  }
  const r = (block.style.borderRadius ?? defaultRadius) * dpr;
  return [r, r, r, r];
}

export async function renderBlockToCanvas(
  block: SpatialBlock,
  theme: ThemePreset,
  campaignAccent: string,
  settings?: CampaignSettings,
): Promise<HTMLCanvasElement | null> {
  // Exact 1:1 2D CSS pixel dimensions scaled up by HiDPI DPR for razor-sharp 3D parity
  const cssW = Math.max(36, block.width * BASE_TARGET_WIDTH_PX);
  const cssH = Math.max(20, block.height * BASE_TARGET_WIDTH_PX);
  const dpr = Math.min(4, Math.max(2.5, 1024 / Math.max(cssW, cssH)));
  const width = Math.round(cssW * dpr);
  const height = Math.round(cssH * dpr);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const fontStack = resolveCanvasFont(settings?.fontFamily);
  const headingWeight =
    settings?.headingWeight === "extrabold"
      ? 800
      : settings?.headingWeight === "semibold"
        ? 600
        : 700;
  const surfaceMode = settings?.surfaceStyle ?? "glass";
  const accent = block.style.accentColor || campaignAccent || "#2f7cf6";
  const radii = getBlockRadii(block, dpr, settings?.defaultRadius ?? 16);
  const pad = Math.round(14 * dpr);
  const inset = Math.round(2 * dpr);

  ctx.clearRect(0, 0, width, height);

  // Group is a logical container (no opaque AR card texture)
  if (block.type === "group") {
    return null;
  }

  // 1. Freeform Text (1:1 parity with 2D SpatialCardView)
  if (block.type === "text") {
    if (block.style.fillType === "solid" || block.style.fillType === "gradient") {
      drawRoundedRect(ctx, inset, inset, width - inset * 2, height - inset * 2, radii);
      const alpha = block.style.fillOpacity ?? 0.9;
      if (block.style.fillType === "solid") {
        ctx.fillStyle = hexToRgba(block.style.fillColor || "#18181b", alpha);
      } else {
        const grad = ctx.createLinearGradient(0, 0, width, height);
        grad.addColorStop(0, hexToRgba(block.style.fillColor || "#18181b", alpha));
        grad.addColorStop(1, hexToRgba(block.style.fillGradientTo || "#09090b", alpha));
        ctx.fillStyle = grad;
      }
      ctx.fill();
    }

    if (block.style.strokeEnabled) {
      drawRoundedRect(ctx, inset, inset, width - inset * 2, height - inset * 2, radii);
      ctx.lineWidth = Math.max(1, (block.style.strokeWidth ?? 1) * dpr);
      ctx.strokeStyle = hexToRgba(block.style.strokeColor || "#ffffff", 0.55);
      if (block.style.strokeStyle === "dashed") {
        ctx.setLineDash([6 * dpr, 4 * dpr]);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const fontWeightMap = {
      normal: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
    };
    const fontWeight = fontWeightMap[block.style.fontWeight ?? "bold"];
    const fontPx = Math.round((block.style.fontSize ?? 20) * dpr);
    const align = block.style.textAlign ?? "center";
    const layerFont = resolveCanvasFont(
      block.style.fontFamily ?? settings?.fontFamily,
    );
    const textPadX = Math.round(8 * dpr);

    ctx.fillStyle = block.style.textColor || "#ffffff";
    ctx.font = `${fontWeight} ${fontPx}px ${layerFont}`;
    ctx.textAlign = align;
    ctx.textBaseline = "top";
    ctx.shadowColor = hexToRgba(block.style.shadowColor || "#000000", 0.5);
    ctx.shadowBlur = Math.round(
      (block.style.shadowEnabled ? (block.style.shadowBlur ?? 10) : 6) * dpr,
    );
    ctx.shadowOffsetY = Math.round(
      (block.style.shadowEnabled ? (block.style.shadowY ?? 3) : 2) * dpr,
    );

    const textVal = block.content.text || block.content.title || block.label;
    const lineH = Math.round(fontPx * (block.style.lineHeight ?? 1.25));
    const maxW = Math.max(20, width - textPadX * 2);

    // Pre-calculate wrapped lines so vertical centering matches 2D flexbox identically
    const paragraphs = textVal.replace(/\r/g, "").split("\n");
    const wrapped: string[] = [];
    for (const para of paragraphs) {
      const words = para.split(/\s+/).filter(Boolean);
      if (words.length === 0) {
        wrapped.push("");
        continue;
      }
      let cur = "";
      for (const word of words) {
        const candidate = cur ? `${cur} ${word}` : word;
        if (ctx.measureText(candidate).width > maxW && cur) {
          wrapped.push(cur);
          cur = word;
        } else {
          cur = candidate;
        }
      }
      if (cur) wrapped.push(cur);
    }

    const xPos =
      align === "left"
        ? textPadX
        : align === "right"
          ? width - textPadX
          : width / 2;
    const totalH = wrapped.length * lineH;
    let curY = Math.max(Math.round(4 * dpr), (height - totalH) / 2);

    for (const line of wrapped) {
      if (curY + fontPx * 0.5 > height) break;
      ctx.fillText(line, xPos, curY, maxW);
      curY += lineH;
    }
    ctx.shadowBlur = 0;
    return canvas;
  }

  // 2. Divider
  if (block.type === "divider") {
    const grad = ctx.createLinearGradient(0, 0, width, 0);
    grad.addColorStop(0, "rgba(255,255,255,0)");
    grad.addColorStop(0.5, accent);
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    const barH = Math.max(3 * dpr, 4);
    drawRoundedRect(ctx, inset, (height - barH) / 2, width - inset * 2, barH, barH / 2);
    ctx.fill();
    return canvas;
  }

  // 3. Standalone Button (1:1 parity with 2D)
  if (block.type === "button") {
    drawRoundedRect(ctx, inset, inset, width - inset * 2, height - inset * 2, radii);
    ctx.fillStyle = accent;
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = `600 ${Math.round(13 * dpr)}px ${fontStack}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      block.content.ctaLabel || block.label,
      width / 2,
      height / 2,
      width - pad * 2,
    );
    return canvas;
  }

  // 4. Video Block
  if (block.type === "video") {
    drawRoundedRect(ctx, inset, inset, width - inset * 2, height - inset * 2, radii);
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, "#1e1b4b");
    grad.addColorStop(1, "#09090b");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = Math.max(1, 1.5 * dpr);
    ctx.strokeStyle = "rgba(255,255,255,0.2)";
    ctx.stroke();

    if (block.content.imageUrl) {
      const poster = await loadImage(block.content.imageUrl);
      if (poster) {
        ctx.save();
        drawRoundedRect(ctx, inset, inset, width - inset * 2, height - inset * 2, radii);
        ctx.clip();
        ctx.drawImage(poster, inset, inset, width - inset * 2, height - inset * 2);
        ctx.fillStyle = "rgba(0,0,0,0.3)";
        ctx.fillRect(inset, inset, width - inset * 2, height - inset * 2);
        ctx.restore();
      }
    }

    const playR = Math.round(20 * dpr);
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, playR, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(width / 2 - playR * 0.26, height / 2 - playR * 0.38);
    ctx.lineTo(width / 2 + playR * 0.44, height / 2);
    ctx.lineTo(width / 2 - playR * 0.26, height / 2 + playR * 0.38);
    ctx.closePath();
    ctx.fillStyle = "#ffffff";
    ctx.fill();

    if (block.content.title) {
      ctx.fillStyle = "#ffffff";
      ctx.font = `500 ${Math.round(10 * dpr)}px ${fontStack}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText(
        block.content.title,
        width / 2,
        height - Math.round(10 * dpr),
        width - pad * 2,
      );
    }
    return canvas;
  }

  // 5. Badge Pill (1:1 parity with 2D)
  if (block.type === "badge") {
    drawRoundedRect(ctx, inset, inset, width - inset * 2, height - inset * 2, radii);
    ctx.fillStyle = accent;
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = `600 ${Math.round(12 * dpr)}px ${fontStack}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      block.content.badgeText || "NEW",
      width / 2,
      height / 2,
      width - pad,
    );
    return canvas;
  }

  // Card / Dynamic Shape Background Surface (respecting Figma Fill, Stroke, Shadow overrides)
  traceShapePath(
    ctx,
    inset,
    inset,
    width - inset * 2,
    height - inset * 2,
    radii,
    block.type === "shape" || block.type === "card"
      ? block.style.shapeKind
      : "rect",
    block.style.shapeSides,
    block.style.shapeInnerRatio,
  );

  const isHeritage = theme === "heritage";
  const isMinimal = theme === "minimal";
  const isProduct = theme === "product";
  const hasFigmaFill = block.style.fillType !== undefined;

  if (hasFigmaFill) {
    if (block.style.fillType === "solid") {
      ctx.fillStyle = hexToRgba(
        block.style.fillColor || "#18181b",
        block.style.fillOpacity ?? 0.9,
      );
      ctx.fill();
    } else if (block.style.fillType === "gradient") {
      const angleRad =
        (((block.style.fillGradientAngle ?? 145) - 90) * Math.PI) / 180;
      const cx = width / 2;
      const cy = height / 2;
      const dx = (Math.cos(angleRad) * width) / 2;
      const dy = (Math.sin(angleRad) * height) / 2;
      const grad = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
      const alpha = block.style.fillOpacity ?? 0.9;
      grad.addColorStop(0, hexToRgba(block.style.fillColor || "#18181b", alpha));
      grad.addColorStop(
        1,
        hexToRgba(block.style.fillGradientTo || "#09090b", alpha),
      );
      ctx.fillStyle = grad;
      ctx.fill();
    }
  } else if (surfaceMode === "outline") {
    ctx.fillStyle = isMinimal
      ? "rgba(255,255,255,0.22)"
      : "rgba(9,9,11,0.3)";
    ctx.fill();
  } else if (isHeritage) {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, surfaceMode === "solid" ? "#f7ebd0" : "#fdf7e4");
    grad.addColorStop(1, surfaceMode === "solid" ? "#f7ebd0" : "#f2e2b6");
    ctx.fillStyle = grad;
    ctx.fill();
  } else if (isMinimal) {
    ctx.fillStyle = "rgba(255,255,255,0.97)";
    ctx.fill();
  } else if (isProduct) {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, "rgba(9,24,18,0.95)");
    grad.addColorStop(1, "rgba(6,16,12,0.97)");
    ctx.fillStyle = grad;
    ctx.fill();
  } else {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, surfaceMode === "solid" ? "#18181b" : "rgba(24,24,27,0.88)");
    grad.addColorStop(1, surfaceMode === "solid" ? "#18181b" : "rgba(9,9,11,0.94)");
    ctx.fillStyle = grad;
    ctx.fill();
  }

  // Figma Stroke override or Theme default stroke
  if (block.style.strokeEnabled === true) {
    ctx.lineWidth = Math.max(1, (block.style.strokeWidth ?? 1) * dpr);
    ctx.strokeStyle = hexToRgba(block.style.strokeColor || "#ffffff", 0.38);
    if (block.style.strokeStyle === "dashed") {
      ctx.setLineDash([6 * dpr, 4 * dpr]);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (block.style.strokeEnabled !== false) {
    ctx.lineWidth = Math.max(1, (isHeritage ? 1.5 : 1) * dpr);
    ctx.strokeStyle =
      surfaceMode === "outline"
        ? accent
        : isHeritage
          ? "#c69749"
          : isMinimal
            ? "rgba(24,24,27,0.16)"
            : isProduct
              ? accent
              : "rgba(255,255,255,0.2)";
    ctx.stroke();
  }

  // Pure Dynamic Shape block finishes right after Fill & Stroke
  if (block.type === "shape") {
    return canvas;
  }

  const textPrimary = isHeritage
    ? "#2a1a0e"
    : isMinimal
      ? "#09090b"
      : "#fafafa";
  const textMuted = isHeritage
    ? "#5b4129"
    : isMinimal
      ? "#52525b"
      : "#d4d4d8";

  // 6. Audio Guide
  if (block.type === "audio") {
    const iconR = Math.min(64, height * 0.3);
    ctx.beginPath();
    ctx.arc(pad + iconR, height / 2, iconR, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(pad + iconR - 14, height / 2 - 22);
    ctx.lineTo(pad + iconR + 24, height / 2);
    ctx.lineTo(pad + iconR - 14, height / 2 + 22);
    ctx.closePath();
    ctx.fillStyle = "#ffffff";
    ctx.fill();

    const textX = pad + iconR * 2 + 30;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = textPrimary;
    ctx.font = `${headingWeight} 40px ${fontStack}`;
    ctx.fillText(
      block.content.title || block.label,
      textX,
      height * 0.36,
      width - textX - 140,
    );

    const bars = [18, 38, 26, 48, 30, 42, 22, 40, 26, 34, 18, 30];
    bars.forEach((bh, idx) => {
      ctx.fillStyle = accent;
      drawRoundedRect(
        ctx,
        textX + idx * 24,
        height * 0.68 - bh / 2,
        10,
        bh,
        5,
      );
      ctx.fill();
    });

    if (block.content.audioDuration) {
      ctx.textAlign = "right";
      ctx.fillStyle = textMuted;
      ctx.font = `500 32px ${fontStack}`;
      ctx.fillText(block.content.audioDuration, width - pad, height / 2);
    }
    return canvas;
  }

  // 7. Price Card
  if (block.type === "price") {
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = textMuted;
    ctx.font = `500 36px ${fontStack}`;
    ctx.fillText(
      block.content.title || block.label,
      pad,
      pad,
      width - pad * 2 - 180,
    );

    if (block.content.badgeText) {
      const bw = 160;
      const bh = 58;
      drawRoundedRect(ctx, width - pad - bw, pad - 6, bw, bh, 29);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `700 32px ${fontStack}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        block.content.badgeText,
        width - pad - bw / 2,
        pad - 6 + bh / 2,
      );
    }

    ctx.textAlign = "left";
    ctx.textBaseline = "bottom";
    ctx.fillStyle = textPrimary;
    ctx.font = `${headingWeight} 86px ${fontStack}`;
    const priceText = block.content.price || "0đ";
    ctx.fillText(priceText, pad, height - pad);

    if (block.content.originalPrice) {
      const pw = ctx.measureText(priceText).width;
      ctx.fillStyle = textMuted;
      ctx.font = `400 40px ${fontStack}`;
      const origX = pad + pw + 28;
      const origY = height - pad - 14;
      ctx.fillText(block.content.originalPrice, origX, origY);
      const ow = ctx.measureText(block.content.originalPrice).width;
      ctx.strokeStyle = textMuted;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(origX, origY - 18);
      ctx.lineTo(origX + ow, origY - 18);
      ctx.stroke();
    }
    return canvas;
  }

  // 8. Rating 5★
  if (block.type === "rating") {
    const score = block.content.rating ?? 4.9;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fbbf24";
    ctx.font = `700 62px ${fontStack}`;
    ctx.fillText("★★★★★", pad, height / 2);

    ctx.textAlign = "right";
    ctx.fillStyle = textPrimary;
    ctx.font = `${headingWeight} 66px ${fontStack}`;
    ctx.fillText(score.toFixed(1), width - pad, height * 0.4);

    if (block.content.reviewCount) {
      ctx.fillStyle = textMuted;
      ctx.font = `500 32px ${fontStack}`;
      ctx.fillText(block.content.reviewCount, width - pad, height * 0.74);
    }
    return canvas;
  }

  // 9. Stats / KPI
  if (block.type === "stats") {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = accent;
    ctx.font = `${headingWeight} 120px ${fontStack}`;
    ctx.fillText(
      block.content.statValue || "98%",
      width / 2,
      height * 0.42,
      width - pad * 2,
    );

    if (block.content.statLabel) {
      ctx.fillStyle = textMuted;
      ctx.font = `500 38px ${fontStack}`;
      ctx.fillText(
        block.content.statLabel,
        width / 2,
        height * 0.76,
        width - pad * 2,
      );
    }
    return canvas;
  }

  // 10. Social Bar
  if (block.type === "social") {
    const iconR = Math.min(48, height * 0.28);
    ctx.beginPath();
    ctx.arc(pad + iconR, height / 2, iconR, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = `700 44px ${fontStack}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("@", pad + iconR, height / 2 + 2);

    ctx.textAlign = "left";
    ctx.fillStyle = textPrimary;
    ctx.font = `600 42px ${fontStack}`;
    ctx.fillText(
      block.content.title || "@revealar",
      pad + iconR * 2 + 24,
      height / 2,
      width - pad * 2 - 340,
    );

    if (block.content.ctaLabel) {
      const bw = 220;
      const bh = Math.min(92, height - 48);
      drawRoundedRect(ctx, width - pad - bw, (height - bh) / 2, bw, bh, bh / 2);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `700 34px ${fontStack}`;
      ctx.textAlign = "center";
      ctx.fillText(block.content.ctaLabel, width - pad - bw / 2, height / 2);
    }
    return canvas;
  }

  // 11. Image Block
  if (block.type === "image") {
    if (block.content.imageUrl) {
      const img = await loadImage(block.content.imageUrl);
      if (img) {
        ctx.save();
        drawRoundedRect(ctx, 24, 24, width - 48, height - 48, radii);
        ctx.clip();
        ctx.drawImage(img, 24, 24, width - 48, height - 48);
        ctx.restore();
      }
    }
    return canvas;
  }

  // 12. Title Block
  if (block.type === "title") {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    if (isHeritage) {
      drawRoundedRect(ctx, width / 2 - 70, 32, 140, 10, 5);
      ctx.fillStyle = accent;
      ctx.fill();
    }

    const titleText = block.content.title || block.label;
    ctx.fillStyle = textPrimary;
    ctx.font = `${headingWeight} 54px ${fontStack}`;
    ctx.fillText(
      titleText,
      width / 2,
      block.content.subtitle ? height * 0.42 : height * 0.5,
      width - pad * 2,
    );

    if (block.content.subtitle) {
      ctx.fillStyle = textMuted;
      ctx.font = `500 32px ${fontStack}`;
      ctx.fillText(
        block.content.subtitle,
        width / 2,
        height * 0.72,
        width - pad * 2,
      );
    }

    return canvas;
  }

  // 13. Freeform Card Block
  if (block.type === "card") {
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    let curY = pad;
    if (block.content.title?.trim()) {
      ctx.fillStyle = textPrimary;
      ctx.font = `${headingWeight} 44px ${fontStack}`;
      ctx.fillText(block.content.title, pad, curY, width - pad * 2);
      curY += 68;
    }
    if (block.content.body?.trim()) {
      ctx.fillStyle = textMuted;
      ctx.font = `400 32px ${fontStack}`;
      drawWrappedText(
        ctx,
        block.content.body,
        pad,
        curY,
        width - pad * 2,
        46,
        6,
      );
    }
    return canvas;
  }

  // 14. Info & CTA Blocks
  ctx.textAlign = "left";
  ctx.textBaseline = "top";

  ctx.beginPath();
  ctx.arc(pad + 12, pad + 26, 12, 0, Math.PI * 2);
  ctx.fillStyle = accent;
  ctx.fill();

  ctx.fillStyle = textPrimary;
  ctx.font = `${headingWeight} 44px ${fontStack}`;
  ctx.fillText(
    block.content.title || block.label,
    pad + 40,
    pad + 4,
    width - pad * 2 - 44,
  );

  let curY = pad + 82;

  if (block.content.body) {
    ctx.fillStyle = textMuted;
    ctx.font = `400 32px ${fontStack}`;
    curY = drawWrappedText(
      ctx,
      block.content.body,
      pad,
      curY,
      width - pad * 2,
      46,
      4,
    );
    curY += 16;
  }

  if (block.type === "info" && block.content.bullets?.length) {
    ctx.font = `500 30px ${fontStack}`;
    for (const bullet of block.content.bullets.slice(0, 4)) {
      if (curY > height - 70) break;
      ctx.beginPath();
      ctx.arc(pad + 10, curY + 18, 8, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();

      ctx.fillStyle = textPrimary;
      curY = drawWrappedText(
        ctx,
        bullet,
        pad + 32,
        curY,
        width - pad * 2 - 36,
        42,
        2,
      );
      curY += 10;
    }
  }

  if (block.type === "cta" && block.content.ctaLabel) {
    const btnH = 84;
    const btnY = height - pad - btnH;
    drawRoundedRect(ctx, pad, btnY, width - pad * 2, btnH, 22);
    ctx.fillStyle = accent;
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = `700 34px ${fontStack}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      block.content.ctaLabel,
      width / 2,
      btnY + btnH / 2,
      width - pad * 3,
    );
  }

  return canvas;
}

export async function renderBlockToDataUrl(
  block: SpatialBlock,
  theme: ThemePreset,
  campaignAccent: string,
  settings?: CampaignSettings,
): Promise<string> {
  const canvas = await renderBlockToCanvas(
    block,
    theme,
    campaignAccent,
    settings,
  );
  return canvas ? canvas.toDataURL("image/png") : "";
}
