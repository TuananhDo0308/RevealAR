"use client";

import { useMemo } from "react";
import { QrCode } from "lucide-react";
import type { TargetDesignStarter } from "@/constants/target-designer";
import type { CampaignFontFamily, TargetPatternStyle } from "@/types";
import { cn } from "@/lib/utils";

function fontCss(family?: CampaignFontFamily): string {
  switch (family) {
    case "serif":
      return "Georgia, serif";
    case "mono":
      return "ui-monospace, monospace";
    default:
      return "inherit";
  }
}

function SvgPatternOverlay({
  pattern,
  color,
  opacity,
  uid,
}: {
  pattern: TargetPatternStyle;
  color: string;
  opacity: number;
  uid: string;
}) {
  if (pattern === "none" || opacity <= 0) return null;
  const pid = `tp_${uid}_${pattern}`;

  return (
    <svg
      className="pointer-events-none absolute inset-0 size-full"
      style={{ opacity }}
      aria-hidden="true"
    >
      <defs>
        {pattern === "editorial-grid" ? (
          <pattern id={pid} width="16" height="16" patternUnits="userSpaceOnUse">
            <path
              d="M 16 0 L 0 0 0 16"
              fill="none"
              stroke={color}
              strokeWidth="0.7"
            />
          </pattern>
        ) : pattern === "geometric" ? (
          <pattern id={pid} width="24" height="24" patternUnits="userSpaceOnUse">
            <path
              d="M12 4 L18 12 L12 20 L6 12 Z"
              fill="none"
              stroke={color}
              strokeWidth="0.8"
            />
          </pattern>
        ) : pattern === "heritage-waves" ? (
          <pattern id={pid} width="22" height="22" patternUnits="userSpaceOnUse">
            <circle
              cx="11"
              cy="11"
              r="9"
              fill="none"
              stroke={color}
              strokeWidth="0.7"
            />
          </pattern>
        ) : (
          <pattern id={pid} width="14" height="14" patternUnits="userSpaceOnUse">
            <circle cx="7" cy="7" r="1.4" fill={color} />
          </pattern>
        )}
      </defs>
      <rect width="100%" height="100%" fill={`url(#${pid})`} />
    </svg>
  );
}

interface TargetTemplatePreviewProps {
  starter: TargetDesignStarter;
  sampleTitle?: string;
  compact?: boolean;
  className?: string;
}

export function TargetTemplatePreview({
  starter,
  sampleTitle,
  compact = false,
  className,
}: TargetTemplatePreviewProps) {
  const design = useMemo(
    () => starter.create(sampleTitle || ""),
    [sampleTitle, starter],
  );

  const bgStyle =
    design.backgroundType === "gradient"
      ? `linear-gradient(${design.bgAngle}deg, ${design.bgColor}, ${design.bgColorTo})`
      : design.bgColor;

  const isPortrait = design.height > design.width;
  const isSquare = Math.abs(design.width - design.height) < 10;

  return (
    <div
      className={cn(
        "relative flex items-center justify-center overflow-hidden bg-muted/45",
        compact ? "h-28 p-2.5" : "h-44 p-4",
        className,
      )}
    >
      {/* Subtle studio dot grid backdrop */}
      <div
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            "radial-gradient(circle, currentColor 0.7px, transparent 0.7px)",
          backgroundSize: "14px 14px",
        }}
      />

      {/* Proportioned Mini Artboard */}
      <div
        className="relative overflow-hidden rounded-[6px] shadow-md ring-1 ring-black/15 dark:ring-white/10"
        style={{
          background: bgStyle,
          aspectRatio: `${design.width} / ${design.height}`,
          height: isPortrait || isSquare ? "100%" : undefined,
          width: !isPortrait && !isSquare ? "100%" : undefined,
          maxHeight: "100%",
          maxWidth: "100%",
        }}
      >
        <SvgPatternOverlay
          pattern={design.pattern}
          color={design.patternColor}
          opacity={design.patternOpacity}
          uid={starter.id}
        />

        {/* Scaled elements from real TargetDesign data */}
        {design.elements.map((el) => {
          const left = `${(el.x / design.width) * 100}%`;
          const top = `${(el.y / design.height) * 100}%`;
          const width = `${(el.width / design.width) * 100}%`;
          const height = `${(el.height / design.height) * 100}%`;

          if (el.type === "shape") {
            return (
              <div
                key={el.id}
                className="pointer-events-none absolute"
                style={{
                  left,
                  top,
                  width,
                  height,
                  opacity: el.opacity ?? 1,
                  backgroundColor:
                    el.fill && el.fill !== "transparent"
                      ? el.fill
                      : "transparent",
                  border: el.stroke
                    ? `1px solid ${el.stroke}`
                    : undefined,
                  borderRadius: el.borderRadius
                    ? `${Math.min(12, Math.max(2, Math.round(el.borderRadius * 0.28)))}px`
                    : undefined,
                }}
              />
            );
          }

          if (el.type === "divider") {
            return (
              <div
                key={el.id}
                className="pointer-events-none absolute rounded-full"
                style={{
                  left,
                  top,
                  width,
                  height: "max(1.5px, " + height + ")",
                  opacity: el.opacity ?? 1,
                  backgroundColor: el.fill || "#38bdf8",
                }}
              />
            );
          }

          if (el.type === "qrBadge") {
            return (
              <div
                key={el.id}
                className="pointer-events-none absolute flex flex-col items-center justify-center rounded-[3px] shadow-xs"
                style={{
                  left,
                  top,
                  width,
                  height,
                  opacity: el.opacity ?? 1,
                  backgroundColor: el.fill || "#ffffff",
                  color: el.color || "#09090b",
                }}
              >
                <QrCode className="size-[62%]" strokeWidth={2.2} />
              </div>
            );
          }

          if (el.type === "text") {
            const rawSize = el.fontSize ?? 24;
            const scaledPx = Math.max(
              compact ? 4.5 : 5.5,
              Math.min(compact ? 11 : 14, rawSize * (compact ? 0.2 : 0.28)),
            );
            return (
              <div
                key={el.id}
                className="pointer-events-none absolute flex items-center overflow-hidden leading-[1.12]"
                style={{
                  left,
                  top,
                  width,
                  height,
                  opacity: el.opacity ?? 1,
                  color: el.color || "#ffffff",
                  fontSize: `${scaledPx}px`,
                  fontWeight:
                    el.fontWeight === "bold" || el.fontWeight === "semibold"
                      ? 700
                      : 400,
                  fontFamily: fontCss(el.fontFamily),
                  justifyContent:
                    el.align === "center"
                      ? "center"
                      : el.align === "right"
                        ? "flex-end"
                        : "flex-start",
                  textAlign: el.align ?? "left",
                }}
              >
                <span className="line-clamp-3 break-words">
                  {el.text || ""}
                </span>
              </div>
            );
          }

          return null;
        })}
      </div>

      {/* Corner aspect badge */}
      <span className="pointer-events-none absolute top-2 right-2 rounded bg-background/85 px-1.5 py-0.5 font-mono text-[9px] font-medium text-foreground shadow-2xs ring-1 ring-border backdrop-blur-xs">
        {starter.ratioLabel}
      </span>
    </div>
  );
}
