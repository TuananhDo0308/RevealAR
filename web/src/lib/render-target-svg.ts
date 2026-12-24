import type { TargetDesign, TargetElement } from "@/types";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function resolveSvgFont(family?: TargetElement["fontFamily"]): string {
  switch (family) {
    case "heading":
      return "Plus Jakarta Sans, Be Vietnam Pro, system-ui, sans-serif";
    case "serif":
      return "Georgia, Times New Roman, serif";
    case "mono":
      return "JetBrains Mono, ui-monospace, monospace";
    default:
      return "Be Vietnam Pro, system-ui, sans-serif";
  }
}

function renderPatternDef(design: TargetDesign): string {
  if (design.pattern === "none" || design.patternOpacity <= 0) return "";
  const c = escapeXml(design.patternColor || "#ffffff");

  if (design.pattern === "editorial-grid") {
    return `<pattern id="arPat" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="${c}" stroke-width="1"/>
    </pattern>`;
  }
  if (design.pattern === "geometric") {
    return `<pattern id="arPat" width="64" height="64" patternUnits="userSpaceOnUse">
      <polygon points="24,14 34,24 24,34 14,24" fill="none" stroke="${c}" stroke-width="1.4"/>
      <path d="M49 56 H63 M56 49 V63" stroke="${c}" stroke-width="1.2"/>
    </pattern>`;
  }
  if (design.pattern === "heritage-waves") {
    return `<pattern id="arPat" width="54" height="54" patternUnits="userSpaceOnUse">
      <circle cx="27" cy="27" r="22" fill="none" stroke="${c}" stroke-width="1.1"/>
      <circle cx="0" cy="0" r="22" fill="none" stroke="${c}" stroke-width="1.1"/>
      <circle cx="54" cy="0" r="22" fill="none" stroke="${c}" stroke-width="1.1"/>
    </pattern>`;
  }
  return `<pattern id="arPat" width="36" height="36" patternUnits="userSpaceOnUse">
    <circle cx="18" cy="18" r="2.2" fill="${c}"/>
    <circle cx="6" cy="30" r="1.4" fill="${c}"/>
  </pattern>`;
}

function wrapLines(text: string, maxChars: number): string[] {
  const paragraphs = text.split("\n");
  const lines: string[] = [];
  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    let cur = "";
    for (const w of words) {
      if (!cur) {
        cur = w;
      } else if (cur.length + 1 + w.length <= maxChars) {
        cur += " " + w;
      } else {
        lines.push(cur);
        cur = w;
      }
    }
    if (cur) lines.push(cur);
  }
  return lines.slice(0, 5);
}

function renderElement(el: TargetElement): string {
  if (el.visible === false || el.type === "group") return "";
  const opacity = el.opacity ?? 1;
  const rx = el.borderRadius ?? 0;

  if (el.type === "shape") {
    const fill =
      !el.fill || el.fill === "transparent" || el.fillType === "none"
        ? "none"
        : escapeXml(el.fill);
    const stroke = el.stroke && (el.strokeWidth ?? 0) > 0 ? escapeXml(el.stroke) : "none";
    const sw = el.strokeWidth ?? 0;
    const kind = el.shapeKind ?? "rect";
    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;

    if (kind === "ellipse") {
      return `<ellipse cx="${cx}" cy="${cy}" rx="${el.width / 2}" ry="${el.height / 2}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" opacity="${opacity}"/>`;
    }

    if (kind === "pill") {
      const pr = Math.min(el.width, el.height) / 2;
      return `<rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" rx="${pr}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" opacity="${opacity}"/>`;
    }

    if (kind === "polygon") {
      const sides = Math.max(3, Math.min(12, el.shapeSides ?? 6));
      const pts: string[] = [];
      for (let i = 0; i < sides; i++) {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / sides;
        pts.push(
          `${(cx + Math.cos(a) * (el.width / 2)).toFixed(1)},${(cy + Math.sin(a) * (el.height / 2)).toFixed(1)}`,
        );
      }
      return `<polygon points="${pts.join(" ")}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" opacity="${opacity}"/>`;
    }

    if (kind === "star") {
      const pointsCount = Math.max(3, Math.min(16, el.shapeSides ?? 5));
      const innerRatio = Math.max(0.2, Math.min(0.85, el.shapeInnerRatio ?? 0.45));
      const pts: string[] = [];
      for (let i = 0; i < pointsCount * 2; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / pointsCount;
        const factor = i % 2 === 0 ? 1 : innerRatio;
        pts.push(
          `${(cx + Math.cos(a) * (el.width / 2) * factor).toFixed(1)},${(cy + Math.sin(a) * (el.height / 2) * factor).toFixed(1)}`,
        );
      }
      return `<polygon points="${pts.join(" ")}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" opacity="${opacity}"/>`;
    }

    return `<rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" opacity="${opacity}"/>`;
  }

  if (el.type === "divider") {
    const fill = escapeXml(el.fill || "#38bdf8");
    return `<rect x="${el.x}" y="${el.y}" width="${el.width}" height="${Math.max(2, el.height)}" rx="${rx || 99}" fill="${fill}" opacity="${opacity}"/>`;
  }

  if (el.type === "qrBadge") {
    const fill = escapeXml(el.fill || "#ffffff");
    const fg = escapeXml(el.color || "#09090b");
    const pad = Math.round(el.width * 0.12);
    const qrSize = Math.round(el.width * 0.76);
    const cell = Math.max(4, Math.floor(qrSize / 7));
    const qx = el.x + pad;
    const qy = el.y + Math.round(el.height * 0.08);
    // Clean deterministic QR finder-pattern matrix (gives strong AR tracking corners too!)
    const matrix = [
      "1110111",
      "1010101",
      "1110111",
      "0011000",
      "1110101",
      "1010011",
      "1110110",
    ];
    let cells = "";
    matrix.forEach((row, r) => {
      for (let c = 0; c < row.length; c++) {
        if (row[c] === "1") {
          cells += `<rect x="${qx + c * cell}" y="${qy + r * cell}" width="${cell - 1}" height="${cell - 1}" rx="1" fill="${fg}"/>`;
        }
      }
    });
    const label = escapeXml(el.text || "SCAN AR");
    const fontSize = Math.max(9, Math.round(el.width * 0.095));
    return `<g opacity="${opacity}">
      <rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" rx="${rx || 12}" fill="${fill}"/>
      ${cells}
      <text x="${el.x + el.width / 2}" y="${el.y + Math.round(el.height * 0.9)}" text-anchor="middle" font-family="ui-monospace, monospace" font-weight="700" font-size="${fontSize}" fill="${fg}">${label}</text>
    </g>`;
  }

  if (el.type === "text") {
    const fontSize = el.fontSize ?? 28;
    const lineHeight = Math.round(fontSize * 1.24);
    const approxChars = Math.max(8, Math.floor(el.width / (fontSize * 0.56)));
    const lines = wrapLines(el.text || "", approxChars);
    const anchor =
      el.align === "center"
        ? "middle"
        : el.align === "right"
          ? "end"
          : "start";
    const tx =
      el.align === "center"
        ? el.x + el.width / 2
        : el.align === "right"
          ? el.x + el.width
          : el.x;
    const totalH = lines.length * lineHeight;
    const startY = el.y + Math.max(fontSize, (el.height - totalH) / 2 + fontSize * 0.82);
    const weight =
      el.fontWeight === "bold" || el.fontWeight === "semibold" ? "700" : "400";
    const fill = escapeXml(el.color || "#ffffff");
    const font = escapeXml(resolveSvgFont(el.fontFamily));

    const tspans = lines
      .map(
        (line, idx) =>
          `<tspan x="${tx}" y="${Math.round(startY + idx * lineHeight)}">${escapeXml(line)}</tspan>`,
      )
      .join("");

    return `<text text-anchor="${anchor}" font-family="${font}" font-size="${fontSize}" font-weight="${weight}" fill="${fill}" opacity="${opacity}">${tspans}</text>`;
  }

  return "";
}

/**
 * Renders a TargetDesign into a crisp, CORS-safe SVG data URI
 * so newly created template campaigns immediately display real target artwork
 * across Dashboard thumbnails, 2D Canvas, 3D Viewport, Gallery, and 8th Wall Scanner.
 */
export function renderTargetDesignToDataUri(design: TargetDesign): string {
  const { width, height } = design;
  const rad = ((design.bgAngle - 90) * Math.PI) / 180;
  const x1 = Math.round(50 - Math.cos(rad) * 50);
  const y1 = Math.round(50 - Math.sin(rad) * 50);
  const x2 = Math.round(50 + Math.cos(rad) * 50);
  const y2 = Math.round(50 + Math.sin(rad) * 50);

  const patternDef = renderPatternDef(design);
  const bgFill =
    design.backgroundType === "gradient"
      ? "url(#bgGrad)"
      : escapeXml(design.bgColor || "#0f172a");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="bgGrad" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%">
      <stop offset="0%" stop-color="${escapeXml(design.bgColor || "#0f172a")}"/>
      <stop offset="100%" stop-color="${escapeXml(design.bgColorTo || "#1e3a5f")}"/>
    </linearGradient>
    ${patternDef}
  </defs>
  <rect width="${width}" height="${height}" fill="${bgFill}"/>
  ${patternDef ? `<rect width="${width}" height="${height}" fill="url(#arPat)" opacity="${design.patternOpacity}"/>` : ""}
  ${design.elements.map(renderElement).join("\n  ")}
</svg>`;

  if (typeof Buffer !== "undefined") {
    const base64 = Buffer.from(svg, "utf8").toString("base64");
    return `data:image/svg+xml;base64,${base64}`;
  }
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
