"use client";

import type { TemplateDefinition, ThemePreset } from "@/types";
import { cn } from "@/lib/utils";

interface TemplateVisualPreviewProps {
  tpl: TemplateDefinition;
  compact?: boolean;
  className?: string;
}

interface VisualSpec {
  stageBg: string;
  targetBg: string;
  targetTitle: string;
  topTitle: string;
  topSub: string;
  badge?: string;
  badgePos: "top-right" | "bottom" | "top-center";
  leftHead: string;
  rightCta: string;
  isLightCard?: boolean;
}

const TEMPLATE_VISUAL_SPECS: Record<ThemePreset, VisualSpec> = {
  visionos: {
    stageBg:
      "radial-gradient(circle at 50% 35%, rgba(59,130,246,0.22), #0c0d10 75%)",
    targetBg: "linear-gradient(135deg, #0f172a, #1e3a5f, #0d9488)",
    targetTitle: "SHOWROOM",
    topTitle: "Spatial Product",
    topSub: "VisionOS Glass • 60 FPS",
    badge: "NEW 2026",
    badgePos: "bottom",
    leftHead: "Highlights",
    rightCta: "Explore",
  },
  heritage: {
    stageBg:
      "radial-gradient(circle at 50% 35%, rgba(198,151,73,0.26), #1a120b 78%)",
    targetBg: "linear-gradient(135deg, #451a03, #78350f, #b45309)",
    targetTitle: "DI SẢN",
    topTitle: "Hồ Hoàn Kiếm",
    topSub: "Di tích Lịch sử Quốc gia",
    leftHead: "Lịch sử",
    rightCta: "Bản đồ",
    badgePos: "bottom",
    isLightCard: true,
  },
  minimal: {
    stageBg:
      "radial-gradient(circle at 50% 35%, rgba(228,228,231,0.9), #e4e4e7 85%)",
    targetBg: "linear-gradient(135deg, #27272a, #52525b, #18181b)",
    targetTitle: "STUDIO",
    topTitle: "Minimal Print",
    topSub: "Editorial • High Contrast",
    leftHead: "Specs",
    rightCta: "Visit",
    badgePos: "bottom",
    isLightCard: true,
  },
  product: {
    stageBg:
      "radial-gradient(circle at 50% 35%, rgba(16,185,129,0.24), #041510 78%)",
    targetBg: "linear-gradient(135deg, #064e3b, #047857, #065f46)",
    targetTitle: "ARABICA",
    topTitle: "Cà Phê Đặc Sản",
    topSub: "100% Cầu Đất • 250g",
    badge: "-20%",
    badgePos: "top-right",
    leftHead: "Hương vị",
    rightCta: "Mua ngay",
  },
  menu: {
    stageBg:
      "radial-gradient(circle at 50% 35%, rgba(234,88,12,0.25), #140c08 78%)",
    targetBg: "linear-gradient(135deg, #7c2d12, #c2410c, #431407)",
    targetTitle: "CHEF MENU",
    topTitle: "Wagyu A5 Grill",
    topSub: "Chef's Signature",
    badge: "385K",
    badgePos: "top-right",
    leftHead: "520 kcal",
    rightCta: "Đặt bàn",
  },
  event: {
    stageBg:
      "radial-gradient(circle at 50% 35%, rgba(124,58,237,0.28), #0d0718 78%)",
    targetBg: "linear-gradient(135deg, #3b0764, #6d28d9, #1e1b4b)",
    targetTitle: "SUMMIT",
    topTitle: "Tech Summit 26",
    topSub: "18:00 • TP.HCM",
    badge: "LIVE",
    badgePos: "top-center",
    leftHead: "Lịch trình",
    rightCta: "RSVP",
  },
  businessCard: {
    stageBg:
      "radial-gradient(circle at 50% 35%, rgba(14,165,233,0.24), #060b14 78%)",
    targetBg: "linear-gradient(135deg, #0c4a6e, #0284c7, #0f172a)",
    targetTitle: "NAMECARD",
    topTitle: "Minh Anh",
    topSub: "Product Design Lead",
    leftHead: "50+ AR",
    rightCta: "Zalo",
    badgePos: "bottom",
  },
  realEstate: {
    stageBg:
      "radial-gradient(circle at 50% 35%, rgba(217,119,6,0.24), #110f0d 78%)",
    targetBg: "linear-gradient(135deg, #292524, #57534e, #1c1917)",
    targetTitle: "RESIDENCE",
    topTitle: "Horizon Tower",
    topSub: "Ven sông • Q4/2026",
    badge: "4.8 Tỷ",
    badgePos: "top-right",
    leftHead: "78–125m²",
    rightCta: "Xem mẫu",
  },
};

export function TemplateVisualPreview({
  tpl,
  compact = false,
  className,
}: TemplateVisualPreviewProps) {
  const spec = TEMPLATE_VISUAL_SPECS[tpl.id] ?? TEMPLATE_VISUAL_SPECS.visionos;
  const cardBg = tpl.previewBg;
  const cardText = tpl.previewText;
  const cardBorder = tpl.previewBorder;

  return (
    <div
      className={cn(
        "relative flex w-full items-center justify-center overflow-hidden select-none",
        compact ? "aspect-[16/10]" : "aspect-[16/10]",
        className,
      )}
      style={{ background: spec.stageBg }}
    >
      {/* Subtle spatial perspective floor grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage: spec.isLightCard
            ? "radial-gradient(circle, rgba(24,24,27,0.3) 1px, transparent 1px)"
            : "radial-gradient(circle, rgba(255,255,255,0.25) 1px, transparent 1px)",
          backgroundSize: "14px 14px",
        }}
      />

      {/* Scaled Spatial Scene Container */}
      <div className="relative h-full w-full p-2.5 transition-transform duration-300 group-hover:scale-[1.03]">
        {/* Optional Top-Center Badge (e.g. LIVE) */}
        {spec.badge && spec.badgePos === "top-center" ? (
          <div
            className="absolute top-1.5 left-1/2 z-20 -translate-x-1/2 rounded-full px-2 py-0.5 text-[7px] font-bold tracking-wider text-white shadow"
            style={{ backgroundColor: tpl.accentColor }}
          >
            {spec.badge}
          </div>
        ) : null}

        {/* Top Title Banner (+ optional right price pill) */}
        <div
          className={cn(
            "absolute left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5",
            spec.badgePos === "top-center" ? "top-5.5" : "top-2.5",
          )}
        >
          <div
            className="flex flex-col items-center justify-center rounded-md px-2.5 py-1 shadow-md backdrop-blur-sm"
            style={{
              background: cardBg,
              border: `1px solid ${cardBorder}`,
              color: cardText,
              minWidth: compact ? 86 : 112,
            }}
          >
            <span className="max-w-[104px] truncate text-[8.5px] leading-tight font-bold">
              {spec.topTitle}
            </span>
            {!compact ? (
              <span className="max-w-[104px] truncate text-[6.5px] opacity-70">
                {spec.topSub}
              </span>
            ) : null}
          </div>

          {spec.badge && spec.badgePos === "top-right" ? (
            <span
              className="shrink-0 rounded-full px-1.5 py-0.5 text-[7.5px] font-bold text-white shadow"
              style={{ backgroundColor: tpl.accentColor }}
            >
              {spec.badge}
            </span>
          ) : null}
        </div>

        {/* Center Row: Left Floating Card + Center AR Target + Right Floating CTA Card */}
        <div className="absolute inset-x-2.5 top-[56%] flex -translate-y-1/2 items-center justify-center gap-1.5">
          {/* Left Floating Info Card */}
          <div
            className="flex h-[54px] w-[26%] flex-col justify-between rounded-md p-1.5 shadow-lg"
            style={{
              background: cardBg,
              border: `1px solid ${cardBorder}`,
              color: cardText,
              transform: "perspective(240px) rotateY(14deg)",
            }}
          >
            <div className="flex items-center gap-1">
              <span
                className="size-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: tpl.accentColor }}
              />
              <span className="truncate text-[7px] font-semibold">
                {spec.leftHead}
              </span>
            </div>
            <div className="space-y-1">
              <span
                className="block h-1 w-full rounded-full opacity-45"
                style={{ backgroundColor: cardText }}
              />
              <span
                className="block h-1 w-4/5 rounded-full opacity-30"
                style={{ backgroundColor: cardText }}
              />
              <span
                className="block h-1 w-3/5 rounded-full opacity-25"
                style={{ backgroundColor: cardText }}
              />
            </div>
          </div>

          {/* Center AR Target Image Plane with Optical Scan Brackets */}
          <div
            className="relative flex h-[56px] w-[38%] shrink-0 items-center justify-center overflow-hidden rounded-md border border-white/25 shadow-xl"
            style={{ background: spec.targetBg }}
          >
            <span className="absolute top-1 left-1 h-2 w-2 border-t border-l border-white/80" />
            <span className="absolute top-1 right-1 h-2 w-2 border-t border-r border-white/80" />
            <span className="absolute bottom-1 left-1 h-2 w-2 border-b border-l border-white/80" />
            <span className="absolute right-1 bottom-1 h-2 w-2 border-r border-b border-white/80" />
            <span className="rounded bg-black/45 px-1.5 py-0.5 font-mono text-[6.5px] font-semibold tracking-widest text-white/90 backdrop-blur-xs">
              {spec.targetTitle}
            </span>
          </div>

          {/* Right Floating CTA Card */}
          <div
            className="flex h-[54px] w-[26%] flex-col justify-between rounded-md p-1.5 shadow-lg"
            style={{
              background: cardBg,
              border: `1px solid ${cardBorder}`,
              color: cardText,
              transform: "perspective(240px) rotateY(-14deg)",
            }}
          >
            <div className="space-y-1">
              <span
                className="block h-1 w-4/5 rounded-full opacity-55"
                style={{ backgroundColor: cardText }}
              />
              <span
                className="block h-1 w-3/5 rounded-full opacity-30"
                style={{ backgroundColor: cardText }}
              />
            </div>
            <div
              className="flex h-3.5 w-full items-center justify-center rounded text-[6.5px] font-semibold text-white"
              style={{ backgroundColor: tpl.accentColor }}
            >
              {spec.rightCta}
            </div>
          </div>
        </div>

        {/* Optional Bottom Badge */}
        {spec.badge && spec.badgePos === "bottom" ? (
          <div
            className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full px-2 py-0.5 text-[7px] font-bold tracking-wide text-white shadow"
            style={{ backgroundColor: tpl.accentColor }}
          >
            {spec.badge}
          </div>
        ) : null}
      </div>
    </div>
  );
}
