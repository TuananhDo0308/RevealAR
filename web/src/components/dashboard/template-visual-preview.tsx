"use client";

import { useMemo } from "react";
import { Play, QrCode, Star, Volume2 } from "lucide-react";
import {
  getDefaultStarterForTheme,
  type TargetDesignStarter,
} from "@/constants/target-designer";
import type { TemplateDefinition } from "@/types";
import { cn } from "@/lib/utils";

interface TemplateVisualPreviewProps {
  tpl: TemplateDefinition;
  targetStarter?: TargetDesignStarter;
  compact?: boolean;
  className?: string;
}

function TargetBox({
  starter,
  className,
}: {
  starter: TargetDesignStarter;
  className?: string;
}) {
  const design = useMemo(() => starter.create(""), [starter]);
  const bgStyle =
    design.backgroundType === "gradient"
      ? `linear-gradient(${design.bgAngle}deg, ${design.bgColor}, ${design.bgColorTo})`
      : design.bgColor;

  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-[5px] border border-white/30 shadow-lg",
        className,
      )}
      style={{
        background: bgStyle,
        aspectRatio: `${design.width} / ${design.height}`,
      }}
    >
      {/* Scaled real Target Design elements inside center target */}
      {design.elements.map((el) => {
        const left = `${(el.x / design.width) * 100}%`;
        const top = `${(el.y / design.height) * 100}%`;
        const width = `${(el.width / design.width) * 100}%`;
        const height = `${(el.height / design.height) * 100}%`;

        if (el.type === "shape") {
          return (
            <span
              key={el.id}
              className="pointer-events-none absolute block"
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
                border: el.stroke ? `0.7px solid ${el.stroke}` : undefined,
                borderRadius: el.borderRadius ? "2px" : undefined,
              }}
            />
          );
        }

        if (el.type === "divider") {
          return (
            <span
              key={el.id}
              className="pointer-events-none absolute block rounded-full"
              style={{
                left,
                top,
                width,
                height: "1.5px",
                backgroundColor: el.fill || "#38bdf8",
              }}
            />
          );
        }

        if (el.type === "qrBadge") {
          return (
            <span
              key={el.id}
              className="pointer-events-none absolute flex items-center justify-center rounded-[1.5px]"
              style={{
                left,
                top,
                width,
                height,
                backgroundColor: el.fill || "#ffffff",
                color: el.color || "#09090b",
              }}
            >
              <QrCode className="size-[72%]" strokeWidth={2.4} />
            </span>
          );
        }

        if (el.type === "text") {
          const isHeadline = (el.fontSize ?? 16) >= 30;
          return (
            <span
              key={el.id}
              className="pointer-events-none absolute flex items-center overflow-hidden leading-none"
              style={{
                left,
                top,
                width,
                height,
                color: el.color || "#ffffff",
                fontSize: isHeadline ? "4.8px" : "3.2px",
                fontWeight: isHeadline ? 700 : 500,
                justifyContent:
                  el.align === "center"
                    ? "center"
                    : el.align === "right"
                      ? "flex-end"
                      : "flex-start",
                textAlign: el.align ?? "left",
              }}
            >
              <span className="truncate">{el.text}</span>
            </span>
          );
        }

        return null;
      })}

      {/* Optical AR tracking L-brackets */}
      <span className="pointer-events-none absolute top-0.5 left-0.5 h-1.5 w-1.5 border-t border-l border-white/85" />
      <span className="pointer-events-none absolute top-0.5 right-0.5 h-1.5 w-1.5 border-t border-r border-white/85" />
      <span className="pointer-events-none absolute bottom-0.5 left-0.5 h-1.5 w-1.5 border-b border-l border-white/85" />
      <span className="pointer-events-none absolute right-0.5 bottom-0.5 h-1.5 w-1.5 border-r border-b border-white/85" />
    </div>
  );
}

function VideoMiniPlayer({
  accent,
  label,
  className,
}: {
  accent: string;
  label: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative flex flex-col items-center justify-center overflow-hidden rounded-md border border-white/20 bg-gradient-to-br from-zinc-900 via-zinc-950 to-black shadow-lg",
        className,
      )}
    >
      <span
        className="flex size-4 items-center justify-center rounded-full text-white shadow"
        style={{ backgroundColor: accent }}
      >
        <Play className="ml-0.5 size-2 fill-current" />
      </span>
      <span className="mt-0.5 max-w-[90%] truncate text-[5.5px] font-medium text-white/80">
        {label}
      </span>
    </div>
  );
}

export function TemplateVisualPreview({
  tpl,
  targetStarter,
  compact = false,
  className,
}: TemplateVisualPreviewProps) {
  const resolvedStarter = targetStarter ?? getDefaultStarterForTheme(tpl.id);
  const isLightStage = tpl.id === "minimal";
  const stageBgMap: Record<string, string> = {
    visionos:
      "radial-gradient(circle at 50% 45%, rgba(56,189,248,0.18), #0c0d10 78%)",
    heritage:
      "radial-gradient(circle at 50% 45%, rgba(198,151,73,0.24), #1a120b 78%)",
    minimal: "radial-gradient(circle at 50% 45%, #f4f4f5, #e4e4e7 85%)",
    product:
      "radial-gradient(circle at 50% 45%, rgba(16,185,129,0.22), #041510 78%)",
    menu: "radial-gradient(circle at 50% 45%, rgba(234,88,12,0.22), #140c08 78%)",
    event:
      "radial-gradient(circle at 50% 45%, rgba(139,92,246,0.24), #0d0718 78%)",
    businessCard:
      "radial-gradient(circle at 50% 45%, rgba(14,165,233,0.2), #060b14 78%)",
    realEstate:
      "radial-gradient(circle at 50% 45%, rgba(217,119,6,0.22), #110f0d 78%)",
  };

  return (
    <div
      className={cn(
        "relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden select-none",
        className,
      )}
      style={{ background: stageBgMap[tpl.id] ?? stageBgMap.visionos }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage: isLightStage
            ? "radial-gradient(circle, rgba(24,24,27,0.3) 1px, transparent 1px)"
            : "radial-gradient(circle, rgba(255,255,255,0.25) 1px, transparent 1px)",
          backgroundSize: "14px 14px",
        }}
      />

      <div className="relative h-full w-full p-3 transition-transform duration-300 group-hover:scale-[1.03]">
        {/* 1. VISIONOS: 3-Card Surround + Bottom Pill (Centered!) */}
        {tpl.id === "visionos" ? (
          <div className="flex h-full flex-col items-center justify-center gap-1.5">
            <div
              className="flex w-[52%] flex-col items-center rounded-md px-2 py-1"
              style={{
                background: tpl.previewBg,
                border: `1px solid ${tpl.previewBorder}`,
                color: tpl.previewText,
              }}
            >
              <span className="text-[7px] font-bold">Spatial Showcase</span>
              {!compact ? (
                <span className="text-[5px] opacity-65">VisionOS Glass</span>
              ) : null}
            </div>
            <div className="flex h-[46%] w-full items-center justify-center gap-1.5">
              <div
                className="flex h-[84%] w-[23%] flex-col justify-center gap-1 rounded-md p-1.5"
                style={{
                  background: tpl.previewBg,
                  border: `1px solid ${tpl.previewBorder}`,
                  transform: "perspective(220px) rotateY(14deg)",
                }}
              >
                <span className="h-1 w-3/4 rounded-full bg-sky-400" />
                <span className="h-1 w-full rounded-full bg-white/40" />
                <span className="h-1 w-2/3 rounded-full bg-white/25" />
              </div>
              <TargetBox starter={resolvedStarter} className="h-full" />
              <div
                className="flex h-[84%] w-[23%] flex-col justify-between rounded-md p-1.5"
                style={{
                  background: tpl.previewBg,
                  border: `1px solid ${tpl.previewBorder}`,
                  transform: "perspective(220px) rotateY(-14deg)",
                }}
              >
                <span className="h-1 w-4/5 rounded-full bg-white/50" />
                <span
                  className="block h-3 w-full rounded text-center text-[5px] leading-3 font-semibold text-white"
                  style={{ backgroundColor: tpl.accentColor }}
                >
                  Maps
                </span>
              </div>
            </div>
            <div
              className="w-fit rounded-full px-2 py-0.5 text-[5.5px] font-bold text-white"
              style={{ backgroundColor: tpl.accentColor }}
            >
              NEW • 2026
            </div>
          </div>
        ) : null}

        {/* 2. HERITAGE: Portrait Poster Center + Parchment Cards + Bottom Audio Guide */}
        {tpl.id === "heritage" ? (
          <div className="flex h-full flex-col items-center justify-center gap-1.5">
            <div className="flex h-[68%] w-full items-center justify-center gap-2">
              <div
                className="flex h-[74%] w-[26%] flex-col justify-center gap-1 rounded p-1.5"
                style={{
                  background: tpl.previewBg,
                  border: `1px solid ${tpl.previewBorder}`,
                  transform: "perspective(220px) rotateY(12deg)",
                }}
              >
                <span className="h-1 w-3/4 rounded-full bg-[#aa221b]" />
                <span className="h-1 w-full rounded-full bg-[#5b4129]/55" />
                <span className="h-1 w-2/3 rounded-full bg-[#5b4129]/40" />
              </div>
              <TargetBox starter={resolvedStarter} className="h-full" />
              <div
                className="flex h-[74%] w-[26%] flex-col justify-between rounded p-1.5"
                style={{
                  background: tpl.previewBg,
                  border: `1px solid ${tpl.previewBorder}`,
                  transform: "perspective(220px) rotateY(-12deg)",
                }}
              >
                <div className="space-y-1">
                  <span className="block h-1 w-4/5 rounded-full bg-[#5b4129]/60" />
                  <span className="block h-1 w-3/5 rounded-full bg-[#5b4129]/40" />
                </div>
                <span className="block h-2.5 w-full rounded bg-[#aa221b]" />
              </div>
            </div>

            {/* Bottom Audio Guide Waveform Bar */}
            <div
              className="flex w-[76%] items-center gap-1.5 rounded-md px-2 py-1"
              style={{
                background: tpl.previewBg,
                border: `1px solid ${tpl.previewBorder}`,
                color: tpl.previewText,
              }}
            >
              <span className="flex size-3.5 shrink-0 items-center justify-center rounded-full bg-[#aa221b] text-white">
                <Volume2 className="size-2" />
              </span>
              <div className="flex flex-1 items-end gap-0.5">
                {[4, 8, 5, 9, 6, 8, 4, 7, 5, 6].map((h, i) => (
                  <span
                    key={i}
                    className="w-0.5 rounded-full bg-[#aa221b]/80"
                    style={{ height: h }}
                  />
                ))}
              </div>
              <span className="font-mono text-[5.5px] opacity-75">02:15</span>
            </div>
          </div>
        ) : null}

        {/* 3. MINIMAL: True Square Target Left + Asymmetric Editorial Right Column */}
        {tpl.id === "minimal" ? (
          <div className="flex h-full items-center justify-center gap-2.5 px-2">
            <TargetBox starter={resolvedStarter} className="h-[78%]" />
            <div className="flex h-[78%] w-[38%] flex-col justify-between rounded-md border border-zinc-300 bg-white p-2 text-zinc-900 shadow-sm">
              <div>
                <p className="text-[7px] font-bold">Lookbook 26</p>
                <div className="my-1 h-px w-full bg-zinc-200" />
                <span className="block h-1 w-full rounded-full bg-zinc-300" />
                <span className="mt-1 block h-1 w-4/5 rounded-full bg-zinc-200" />
              </div>
              <span className="block h-3.5 w-full rounded bg-zinc-900 text-center text-[5.5px] leading-3.5 font-semibold text-white">
                Explore
              </span>
            </div>
          </div>
        ) : null}

        {/* 4. PRODUCT: Left Video Unbox + True-Ratio Target Center + Right Price/5★/Buy Stack */}
        {tpl.id === "product" ? (
          <div className="flex h-full items-center justify-center gap-2 px-1">
            <VideoMiniPlayer
              accent={tpl.accentColor}
              label="Unbox 360°"
              className="h-[70%] w-[27%]"
            />
            <TargetBox starter={resolvedStarter} className="h-[78%]" />
            <div className="flex h-[76%] w-[28%] flex-col justify-between gap-1">
              <div
                className="rounded p-1"
                style={{
                  background: tpl.previewBg,
                  border: `1px solid ${tpl.previewBorder}`,
                  color: tpl.previewText,
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[6px] font-bold">299K</span>
                  <span className="rounded bg-emerald-600 px-1 text-[4.5px] font-bold text-white">
                    -20%
                  </span>
                </div>
              </div>
              <div
                className="flex items-center justify-between rounded px-1.5 py-1"
                style={{
                  background: tpl.previewBg,
                  border: `1px solid ${tpl.previewBorder}`,
                }}
              >
                <span className="flex items-center gap-0.5 text-amber-400">
                  <Star className="size-2 fill-current" />
                  <span className="text-[5.5px] font-bold text-white">4.9</span>
                </span>
                <span className="text-[4.5px] text-emerald-200/70">2.4k</span>
              </div>
              <span
                className="block h-3.5 w-full rounded text-center text-[5.5px] leading-3.5 font-semibold text-white"
                style={{ backgroundColor: tpl.accentColor }}
              >
                Mua ngay
              </span>
            </div>
          </div>
        ) : null}

        {/* 5. MENU: Tall A5 Menu Center + Floating Rating/Price & Chef Note/Order flanking cleanly */}
        {tpl.id === "menu" ? (
          <div className="flex h-full items-center justify-center gap-2 px-1">
            <div className="flex h-[72%] w-[27%] flex-col justify-between gap-1.5">
              <div
                className="flex items-center justify-between rounded px-1.5 py-1.5"
                style={{
                  background: tpl.previewBg,
                  border: `1px solid ${tpl.previewBorder}`,
                }}
              >
                <span className="flex items-center gap-0.5">
                  <Star className="size-2 fill-amber-400 text-amber-400" />
                  <span className="text-[6px] font-bold text-white">4.9</span>
                </span>
                <span className="rounded bg-orange-600 px-1 text-[4.5px] font-bold text-white">
                  BEST
                </span>
              </div>
              <div
                className="flex flex-1 flex-col justify-center gap-1 rounded p-1.5"
                style={{
                  background: tpl.previewBg,
                  border: `1px solid ${tpl.previewBorder}`,
                  color: tpl.previewText,
                }}
              >
                <span className="text-[6px] font-bold">Wagyu A5</span>
                <span className="text-[5.5px] text-orange-300">385.000đ</span>
              </div>
            </div>

            <TargetBox starter={resolvedStarter} className="h-[84%]" />

            <div className="flex h-[72%] w-[27%] flex-col justify-between gap-1.5">
              <div
                className="flex flex-1 flex-col justify-center gap-1 rounded p-1.5"
                style={{
                  background: tpl.previewBg,
                  border: `1px solid ${tpl.previewBorder}`,
                  color: tpl.previewText,
                }}
              >
                <span className="text-[5.5px] font-semibold">Ghi chú bếp</span>
                <span className="text-[5px] opacity-75">520 kcal • Tiêu đen</span>
              </div>
              <span
                className="block rounded py-1 text-center text-[5.5px] font-bold text-white"
                style={{ backgroundColor: tpl.accentColor }}
              >
                Đặt bàn ngay
              </span>
            </div>
          </div>
        ) : null}

        {/* 6. EVENT: Tall 3:4 Poster Center-Left + Hero Video Trailer & Schedule/RSVP Stacked Right */}
        {tpl.id === "event" ? (
          <div className="flex h-full items-center justify-center gap-2.5 px-2">
            <TargetBox starter={resolvedStarter} className="h-[86%]" />

            <div className="flex h-[82%] w-[46%] flex-col justify-between gap-1.5">
              <div className="relative flex-1">
                <VideoMiniPlayer
                  accent={tpl.accentColor}
                  label="Trailer • 2026"
                  className="h-full w-full"
                />
                <span className="absolute top-1 right-1 rounded-full bg-violet-600 px-1.5 py-0.5 text-[4.5px] font-bold text-white shadow">
                  LIVE
                </span>
              </div>

              <div
                className="flex items-center justify-between gap-1 rounded px-2 py-1"
                style={{
                  background: tpl.previewBg,
                  border: `1px solid ${tpl.previewBorder}`,
                  color: tpl.previewText,
                }}
              >
                <span className="truncate text-[5.5px]">19:00 • Keynote</span>
                <span
                  className="shrink-0 rounded px-1.5 py-0.5 text-[5px] font-bold text-white"
                  style={{ backgroundColor: tpl.accentColor }}
                >
                  RSVP
                </span>
              </div>
            </div>
          </div>
        ) : null}

        {/* 7. BUSINESS CARD: 2 Top KPIs + 16:9 Namecard Center + Right Bio + Bottom Social Pill */}
        {tpl.id === "businessCard" ? (
          <div className="flex h-full flex-col items-center justify-center gap-1.5">
            <div className="grid w-[56%] grid-cols-2 gap-1.5">
              {[
                { val: "8+ Năm", sub: "Spatial UX" },
                { val: "50+", sub: "AR Projects" },
              ].map((stat) => (
                <div
                  key={stat.val}
                  className="rounded px-1.5 py-0.5 text-center"
                  style={{
                    background: tpl.previewBg,
                    border: `1px solid ${tpl.previewBorder}`,
                  }}
                >
                  <p className="text-[6.5px] font-bold text-sky-400">
                    {stat.val}
                  </p>
                  <p className="text-[4.5px] text-sky-100/65">{stat.sub}</p>
                </div>
              ))}
            </div>

            <div className="flex h-[44%] w-full items-center justify-center gap-1.5">
              <TargetBox starter={resolvedStarter} className="h-full" />
              <div
                className="flex h-full w-[28%] flex-col justify-center rounded p-1.5"
                style={{
                  background: tpl.previewBg,
                  border: `1px solid ${tpl.previewBorder}`,
                  color: tpl.previewText,
                }}
              >
                <p className="truncate text-[6px] font-bold">Minh Anh</p>
                <p className="truncate text-[4.5px] opacity-65">Design Lead</p>
                <span className="mt-1 block h-0.5 w-3/4 rounded-full bg-white/30" />
              </div>
            </div>

            <div
              className="flex w-[56%] items-center justify-between rounded-full px-2 py-0.5"
              style={{
                background: tpl.previewBg,
                border: `1px solid ${tpl.previewBorder}`,
                color: tpl.previewText,
              }}
            >
              <span className="text-[5.5px] font-medium">@minhanh.design</span>
              <span className="rounded-full bg-sky-500 px-1.5 py-0.5 text-[5px] font-bold text-white">
                Zalo
              </span>
            </div>
          </div>
        ) : null}

        {/* 8. REAL ESTATE: Top Flycam Video + Target Middle + 3-Col Specs Bottom */}
        {tpl.id === "realEstate" ? (
          <div className="flex h-full flex-col items-center justify-center gap-1.5">
            <VideoMiniPlayer
              accent={tpl.accentColor}
              label="Flycam 4K • Horizon Tower"
              className="h-9 w-[72%]"
            />

            <TargetBox starter={resolvedStarter} className="h-[38%]" />

            <div className="grid w-[78%] grid-cols-3 gap-1">
              <div
                className="rounded px-1 py-0.5 text-center"
                style={{
                  background: tpl.previewBg,
                  border: `1px solid ${tpl.previewBorder}`,
                }}
              >
                <p className="text-[6px] font-bold text-amber-400">78–125m²</p>
              </div>
              <div
                className="rounded px-1 py-0.5 text-center"
                style={{
                  background: tpl.previewBg,
                  border: `1px solid ${tpl.previewBorder}`,
                }}
              >
                <p className="text-[6px] font-bold text-amber-400">4.8 Tỷ</p>
              </div>
              <span
                className="flex items-center justify-center rounded text-[5.5px] font-bold text-white"
                style={{ backgroundColor: tpl.accentColor }}
              >
                Xem mẫu
              </span>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
