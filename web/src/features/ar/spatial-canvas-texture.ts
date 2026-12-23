"use client";

import { CANVAS_SANS_FONT } from "@/constants/ar";
import type { SpatialBlock, ThemePreset } from "@/types";

const SANS_FONT = CANVAS_SANS_FONT;

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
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

export async function renderBlockToCanvas(
  block: SpatialBlock,
  theme: ThemePreset,
  campaignAccent: string
): Promise<HTMLCanvasElement | null> {
  const aspect = Math.max(0.3, Math.min(5, block.width / Math.max(0.08, block.height)));
  const width = 1024;
  const height = Math.max(240, Math.min(1280, Math.round(width / aspect)));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const accent = block.style.accentColor || campaignAccent || "#6366f1";
  const radius = Math.min(80, (block.style.borderRadius ?? 16) * 2.5);
  const pad = 44;

  ctx.clearRect(0, 0, width, height);

  // Freeform Text Block (no boxed background)
  if (block.type === "text") {
    const fontWeightMap = {
      normal: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
    };
    const fontWeight = fontWeightMap[block.style.fontWeight ?? "bold"];
    const fontPx = Math.round((block.style.fontSize ?? 20) * 3.2);
    const align = block.style.textAlign ?? "center";

    ctx.fillStyle = block.style.textColor || "#ffffff";
    ctx.font = `${fontWeight} ${fontPx}px ${SANS_FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 4;

    const xPos = align === "left" ? pad : align === "right" ? width - pad : width / 2;
    const textVal = block.content.text || block.content.title || block.label;
    ctx.fillText(textVal, xPos, height / 2, width - pad * 2);
    ctx.shadowBlur = 0;
    return canvas;
  }

  // Standalone Button Block
  if (block.type === "button") {
    drawRoundedRect(ctx, 10, 10, width - 20, height - 20, Math.min(height / 2, radius));
    ctx.fillStyle = accent;
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = `700 ${Math.round(Math.min(54, height * 0.38))}px ${SANS_FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(block.content.ctaLabel || block.label, width / 2, height / 2, width - pad * 2);
    return canvas;
  }

  // Video Block
  if (block.type === "video") {
    drawRoundedRect(ctx, 10, 10, width - 20, height - 20, radius);
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, "#1e1b4b");
    grad.addColorStop(1, "#09090b");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(255,255,255,0.2)";
    ctx.stroke();

    if (block.content.imageUrl) {
      const poster = await loadImage(block.content.imageUrl);
      if (poster) {
        ctx.save();
        drawRoundedRect(ctx, 12, 12, width - 24, height - 24, Math.max(8, radius - 2));
        ctx.clip();
        ctx.drawImage(poster, 12, 12, width - 24, height - 24);
        ctx.fillStyle = "rgba(0,0,0,0.32)";
        ctx.fillRect(12, 12, width - 24, height - 24);
        ctx.restore();
      }
    }

    // Play circle
    const playR = Math.min(82, height * 0.22);
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, playR, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();

    // Play triangle
    ctx.beginPath();
    ctx.moveTo(width / 2 - playR * 0.26, height / 2 - playR * 0.38);
    ctx.lineTo(width / 2 + playR * 0.44, height / 2);
    ctx.lineTo(width / 2 - playR * 0.26, height / 2 + playR * 0.38);
    ctx.closePath();
    ctx.fillStyle = "#ffffff";
    ctx.fill();

    if (block.content.title) {
      ctx.fillStyle = "#ffffff";
      ctx.font = `600 32px ${SANS_FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText(block.content.title, width / 2, height - 28, width - pad * 2);
    }
    return canvas;
  }

  // Badge Block
  if (block.type === "badge") {
    drawRoundedRect(ctx, 8, 8, width - 16, height - 16, height / 2);
    ctx.fillStyle = accent;
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = `700 ${Math.round(height * 0.42)}px ${SANS_FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(block.content.badgeText || "NEW", width / 2, height / 2);
    return canvas;
  }

  // Card Background by Theme
  drawRoundedRect(ctx, 10, 10, width - 20, height - 20, radius);

  const isHeritage = theme === "heritage";
  const isMinimal = theme === "minimal";
  const isProduct = theme === "product";

  if (isHeritage) {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, "#fdf7e4");
    grad.addColorStop(1, "#f2e2b6");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#c69749";
    ctx.stroke();

    drawRoundedRect(ctx, 24, 24, width - 48, height - 48, Math.max(8, radius - 10));
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(198,151,73,0.45)";
    ctx.stroke();
  } else if (isMinimal) {
    ctx.fillStyle = "rgba(255,255,255,0.97)";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(24,24,27,0.16)";
    ctx.stroke();
  } else if (isProduct) {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, "rgba(9,24,18,0.95)");
    grad.addColorStop(1, "rgba(6,16,12,0.97)");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = accent;
    ctx.stroke();
  } else {
    // VisionOS Glass
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, "rgba(24,24,27,0.88)");
    grad.addColorStop(1, "rgba(9,9,11,0.94)");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.stroke();
  }

  const textPrimary = isHeritage ? "#2a1a0e" : isMinimal ? "#09090b" : "#fafafa";
  const textMuted = isHeritage ? "#5b4129" : isMinimal ? "#52525b" : "#d4d4d8";

  // Image Block
  if (block.type === "image") {
    if (block.content.imageUrl) {
      const img = await loadImage(block.content.imageUrl);
      if (img) {
        ctx.save();
        drawRoundedRect(ctx, 24, 24, width - 48, height - 48, Math.max(10, radius - 12));
        ctx.clip();
        ctx.drawImage(img, 24, 24, width - 48, height - 48);
        ctx.restore();
      }
    }
    return canvas;
  }

  // Title Block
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
    ctx.font = `800 54px ${SANS_FONT}`;
    ctx.fillText(
      titleText,
      width / 2,
      block.content.subtitle ? height * 0.42 : height * 0.5,
      width - pad * 2
    );

    if (block.content.subtitle) {
      ctx.fillStyle = textMuted;
      ctx.font = `500 32px ${SANS_FONT}`;
      ctx.fillText(
        block.content.subtitle,
        width / 2,
        height * 0.72,
        width - pad * 2
      );
    }

    return canvas;
  }

  // Freeform Card Block (optional title & body)
  if (block.type === "card") {
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    let curY = pad;
    if (block.content.title?.trim()) {
      ctx.fillStyle = textPrimary;
      ctx.font = `700 44px ${SANS_FONT}`;
      ctx.fillText(block.content.title, pad, curY, width - pad * 2);
      curY += 68;
    }
    if (block.content.body?.trim()) {
      ctx.fillStyle = textMuted;
      ctx.font = `400 32px ${SANS_FONT}`;
      drawWrappedText(ctx, block.content.body, pad, curY, width - pad * 2, 46, 6);
    }
    return canvas;
  }

  // Info & CTA Blocks
  ctx.textAlign = "left";
  ctx.textBaseline = "top";

  // Accent dot + Heading
  ctx.beginPath();
  ctx.arc(pad + 12, pad + 26, 12, 0, Math.PI * 2);
  ctx.fillStyle = accent;
  ctx.fill();

  ctx.fillStyle = textPrimary;
  ctx.font = `700 44px ${SANS_FONT}`;
  ctx.fillText(
    block.content.title || block.label,
    pad + 40,
    pad + 4,
    width - pad * 2 - 44
  );

  let curY = pad + 82;

  if (block.content.body) {
    ctx.fillStyle = textMuted;
    ctx.font = `400 32px ${SANS_FONT}`;
    curY = drawWrappedText(
      ctx,
      block.content.body,
      pad,
      curY,
      width - pad * 2,
      46,
      4
    );
    curY += 16;
  }

  if (block.type === "info" && block.content.bullets?.length) {
    ctx.font = `500 30px ${SANS_FONT}`;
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
        2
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
    ctx.font = `700 34px ${SANS_FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(block.content.ctaLabel, width / 2, btnY + btnH / 2, width - pad * 3);
  }

  return canvas;
}

export async function renderBlockToDataUrl(
  block: SpatialBlock,
  theme: ThemePreset,
  campaignAccent: string
): Promise<string> {
  const canvas = await renderBlockToCanvas(block, theme, campaignAccent);
  return canvas ? canvas.toDataURL("image/png") : "";
}
