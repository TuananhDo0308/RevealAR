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
        "relative overflow-hidden rounded-[5px] border border-white/30 shadow-lg",
        className,
      )}
      style={{ background: bgStyle }}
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
              <QrCode className="size-[70%]" strokeWidth={2.4} />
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
                fontSize: isHeadline ? "5.2px" : "3.6px",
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
        className="flex size-5 items-center justify-center rounded-full text-white shadow"
        style={{ backgroundColor: accent }}
      >
        <Play className="ml-0.5 size-2.5 fill-current" />
      </span>
      <span className="mt-1 max-w-[90%] truncate text-[6px] font-medium text-white/80">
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
    visionos: "radial-gradient(circle at 50% 35%, rgba(99,102,241,0.22), #0c0d10 78%)",
    heritage: "radial-gradient(circle at 50% 35%, rgba(198,151,73,0.26), #1a120b 78%)",
    minimal: "radial-gradient(circle at 50% 35%, #f4f4f5, #e4e4e7 85%)",
    product: "radial-gradient(circle at 50% 35%, rgba(16,185,129,0.24), #041510 78%)",
    menu: "radial-gradient(circle at 50% 35%, rgba(234,88,12,0.24), #140c08 78%)",
    event: "radial-gradient(circle at 50% 35%, rgba(124,58,237,0.28), #0d0718 78%)",
    businessCard: "radial-gradient(circle at 50% 35%, rgba(14,165,233,0.24), #060b14 78%)",
    realEstate: "radial-gradient(circle at 50% 35%, rgba(217,119,6,0.24), #110f0d 78%)",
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

      <div className="relative h-full w-full p-2.5 transition-transform duration-300 group-hover:scale-[1.03]">
        {/* 1. VISIONOS: 3-Card Surround + Bottom Pill */}
        {tpl.id === "visionos" ? (
          <>
            <div
              className="mx-auto flex w-[56%] flex-col items-center rounded-md px-2 py-1"
              style={{
                background: tpl.previewBg,
                border: `1px solid ${tpl.previewBorder}`,
                color: tpl.previewText,
              }}
            >
              <span className="text-[7.5px] font-bold">Spatial Showcase</span>
              {!compact ? (
                <span className="text-[5.5px] opacity-65">VisionOS Glass</span>
              ) : null}
            </div>
            <div className="mt-1.5 flex items-center justify-center gap-1.5">
              <div
                className="flex h-12 w-[25%] flex-col justify-center gap-1 rounded-md p-1.5"
                style={{
                  background: tpl.previewBg,
                  border: `1px solid ${tpl.previewBorder}`,
                  transform: "perspective(220px) rotateY(14deg)",
                }}
              >
                <span className="h-1 w-3/4 rounded-full bg-indigo-400" />
                <span className="h-1 w-full rounded-full bg-white/40" />
                <span className="h-1 w-2/3 rounded-full bg-white/25" />
              </div>
              <TargetBox
                starter={resolvedStarter}
                className="h-12 w-[38%]"
              />
              <div
                className="flex h-12 w-[25%] flex-col justify-between rounded-md p-1.5"
                style={{
                  background: tpl.previewBg,
                  border: `1px solid ${tpl.previewBorder}`,
                  transform: "perspective(220px) rotateY(-14deg)",
                }}
              >
                <span className="h-1 w-4/5 rounded-full bg-white/50" />
                <span
                  className="block h-3 w-full rounded text-center text-[5.5px] leading-3 font-semibold text-white"
                  style={{ backgroundColor: tpl.accentColor }}
                >
                  Maps
                </span>
              </div>
            </div>
            <div
              className="mx-auto mt-1.5 w-fit rounded-full px-2 py-0.5 text-[6px] font-bold text-white"
              style={{ backgroundColor: tpl.accentColor }}
            >
              NEW • 2026
            </div>
          </>
        ) : null}

        {/* 2. HERITAGE: Parchment Cards + Bottom Audio Waveform Guide */}
        {tpl.id === "heritage" ? (
          <>
            <div
              className="mx-auto w-[58%] rounded px-2 py-0.5 text-center text-[7px] font-bold"
              style={{
                background: tpl.previewBg,
                border: `1px solid ${tpl.previewBorder}`,
                color: tpl.previewText,
              }}
            >
              Di Sản Văn Hóa
            </div>
            <div className="mt-1.5 flex items-center justify-center gap-1.5">
              <div
                className="flex h-11 w-[24%] flex-col justify-center gap-1 rounded p-1"
                style={{
                  background: tpl.previewBg,
                  border: `1px solid ${tpl.previewBorder}`,
                  transform: "perspective(220px) rotateY(12deg)",
                }}
              >
                <span className="h-1 w-3/4 rounded-full bg-[#aa221b]" />
                <span className="h-1 w-full rounded-full bg-[#5b4129]/50" />
              </div>
              <TargetBox
                starter={resolvedStarter}
                className="h-11 w-[36%]"
              />
              <div
                className="flex h-11 w-[24%] flex-col justify-between rounded p-1"
                style={{
                  background: tpl.previewBg,
                  border: `1px solid ${tpl.previewBorder}`,
                  transform: "perspective(220px) rotateY(-12deg)",
                }}
              >
                <span className="h-1 w-4/5 rounded-full bg-[#5b4129]/55" />
                <span className="block h-2.5 w-full rounded bg-[#aa221b]" />
              </div>
            </div>
            {/* Bottom Audio Guide Waveform Bar */}
            <div
              className="mx-auto mt-1.5 flex w-[76%] items-center gap-1.5 rounded-md px-2 py-1"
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
              <span className="font-mono text-[6px] opacity-75">02:15</span>
            </div>
          </>
        ) : null}

        {/* 3. MINIMAL: Asymmetric Editorial Right Column */}
        {tpl.id === "minimal" ? (
          <div className="flex h-full items-center justify-center gap-2.5 px-2">
            <TargetBox
              starter={resolvedStarter}
              className="h-[72%] w-[44%]"
            />
            <div className="flex h-[78%] w-[40%] flex-col justify-between rounded-md border border-zinc-300 bg-white p-2 text-zinc-900 shadow-sm">
              <div>
                <p className="text-[7.5px] font-bold">Lookbook 26</p>
                <div className="my-1 h-px w-full bg-zinc-200" />
                <span className="block h-1 w-full rounded-full bg-zinc-300" />
                <span className="mt-1 block h-1 w-4/5 rounded-full bg-zinc-200" />
              </div>
              <span className="block h-3.5 w-full rounded bg-zinc-900 text-center text-[6px] leading-3.5 font-semibold text-white">
                Explore
              </span>
            </div>
          </div>
        ) : null}

        {/* 4. PRODUCT: Left Video Unbox + Right Price/5★/Buy Stack */}
        {tpl.id === "product" ? (
          <div className="flex h-full items-center justify-center gap-1.5 px-1">
            <VideoMiniPlayer
              accent={tpl.accentColor}
              label="Unbox 360°"
              className="h-[68%] w-[28%]"
            />
            <TargetBox
              starter={resolvedStarter}
              className="h-[62%] w-[34%]"
            />
            <div className="flex h-[74%] w-[29%] flex-col justify-between gap-1">
              <div
                className="rounded p-1"
                style={{
                  background: tpl.previewBg,
                  border: `1px solid ${tpl.previewBorder}`,
                  color: tpl.previewText,
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[6.5px] font-bold">299K</span>
                  <span className="rounded bg-emerald-600 px-1 text-[5px] font-bold text-white">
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
                  <span className="text-[6px] font-bold text-white">4.9</span>
                </span>
                <span className="text-[5px] text-emerald-200/70">2.4k</span>
              </div>
              <span
                className="block h-3.5 w-full rounded text-center text-[6px] leading-3.5 font-semibold text-white"
                style={{ backgroundColor: tpl.accentColor }}
              >
                Mua ngay
              </span>
            </div>
          </div>
        ) : null}

        {/* 5. MENU: Top Rating + Price Cards & Bottom Chef Note + Order CTA */}
        {tpl.id === "menu" ? (
          <div className="flex h-full flex-col items-center justify-between py-0.5">
            <div className="flex w-[86%] items-center justify-between gap-1.5">
              <div
                className="flex items-center gap-1 rounded px-1.5 py-1"
                style={{
                  background: tpl.previewBg,
                  border: `1px solid ${tpl.previewBorder}`,
                }}
              >
                <Star className="size-2.5 fill-amber-400 text-amber-400" />
                <span className="text-[6.5px] font-bold text-white">4.9</span>
              </div>
              <div
                className="flex flex-1 items-center justify-between rounded px-2 py-1"
                style={{
                  background: tpl.previewBg,
                  border: `1px solid ${tpl.previewBorder}`,
                  color: tpl.previewText,
                }}
              >
                <span className="truncate text-[6.5px] font-bold">
                  Wagyu A5 • 385K
                </span>
                <span className="rounded bg-orange-600 px-1 text-[5px] font-bold text-white">
                  BEST
                </span>
              </div>
            </div>

            <TargetBox
              starter={resolvedStarter}
              className="h-11 w-[46%]"
            />

            <div className="flex w-[86%] items-center gap-1.5">
              <div
                className="flex-1 rounded px-2 py-1 text-[6px]"
                style={{
                  background: tpl.previewBg,
                  border: `1px solid ${tpl.previewBorder}`,
                  color: tpl.previewText,
                }}
              >
                520 kcal • Sốt tiêu đen
              </div>
              <span
                className="rounded px-2 py-1 text-[6px] font-bold text-white"
                style={{ backgroundColor: tpl.accentColor }}
              >
                Đặt bàn
              </span>
            </div>
          </div>
        ) : null}

        {/* 6. EVENT: Hero Video Trailer ON TOP + Target Middle + Schedule & RSVP Bottom */}
        {tpl.id === "event" ? (
          <div className="flex h-full flex-col items-center justify-between py-0.5">
            <div className="relative w-[78%]">
              <VideoMiniPlayer
                accent={tpl.accentColor}
                label="Trailer • Tech Summit 26"
                className="h-10 w-full"
              />
              <span className="absolute -top-1 -right-1 rounded-full bg-violet-600 px-1.5 py-0.5 text-[5.5px] font-bold text-white shadow">
                LIVE
              </span>
            </div>

            <TargetBox
              starter={resolvedStarter}
              className="h-9 w-[44%]"
            />

            <div className="flex w-[86%] items-center gap-1.5">
              <div
                className="flex-1 rounded px-2 py-1 text-[6px]"
                style={{
                  background: tpl.previewBg,
                  border: `1px solid ${tpl.previewBorder}`,
                  color: tpl.previewText,
                }}
              >
                18:00 • Keynote & Expo
              </div>
              <span
                className="rounded px-2 py-1 text-[6px] font-bold text-white"
                style={{ backgroundColor: tpl.accentColor }}
              >
                RSVP
              </span>
            </div>
          </div>
        ) : null}

        {/* 7. BUSINESS CARD: 2 Top KPI Stats + Right Bio + Bottom Social Pill */}
        {tpl.id === "businessCard" ? (
          <div className="flex h-full flex-col items-center justify-between py-0.5">
            <div className="grid w-[78%] grid-cols-2 gap-1.5">
              {[
                { val: "8+ Năm", sub: "Spatial UX" },
                { val: "50+", sub: "AR Projects" },
              ].map((stat) => (
                <div
                  key={stat.val}
                  className="rounded px-2 py-1 text-center"
                  style={{
                    background: tpl.previewBg,
                    border: `1px solid ${tpl.previewBorder}`,
                  }}
                >
                  <p className="text-[7px] font-bold text-sky-400">{stat.val}</p>
                  <p className="text-[5px] text-sky-100/65">{stat.sub}</p>
                </div>
              ))}
            </div>

            <div className="flex w-[84%] items-center justify-center gap-1.5">
              <TargetBox
                starter={resolvedStarter}
                className="h-10 w-[48%]"
              />
              <div
                className="flex h-10 w-[40%] flex-col justify-center rounded p-1.5"
                style={{
                  background: tpl.previewBg,
                  border: `1px solid ${tpl.previewBorder}`,
                  color: tpl.previewText,
                }}
              >
                <p className="truncate text-[6.5px] font-bold">Minh Anh</p>
                <p className="truncate text-[5px] opacity-65">Design Lead</p>
              </div>
            </div>

            <div
              className="flex w-[78%] items-center justify-between rounded-full px-2 py-0.5"
              style={{
                background: tpl.previewBg,
                border: `1px solid ${tpl.previewBorder}`,
                color: tpl.previewText,
              }}
            >
              <span className="text-[6px] font-medium">@minhanh.design</span>
              <span className="rounded-full bg-sky-500 px-1.5 py-0.5 text-[5.5px] font-bold text-white">
                Zalo
              </span>
            </div>
          </div>
        ) : null}

        {/* 8. REAL ESTATE: Top Flycam Video + Target Middle + 2 KPIs & Tour CTA Bottom */}
        {tpl.id === "realEstate" ? (
          <div className="flex h-full flex-col items-center justify-between py-0.5">
            <VideoMiniPlayer
              accent={tpl.accentColor}
              label="Flycam 4K • Horizon Tower"
              className="h-10 w-[80%]"
            />

            <TargetBox
              starter={resolvedStarter}
              className="h-9 w-[46%]"
            />

            <div className="grid w-[88%] grid-cols-3 gap-1">
              <div
                className="rounded px-1 py-0.5 text-center"
                style={{
                  background: tpl.previewBg,
                  border: `1px solid ${tpl.previewBorder}`,
                }}
              >
                <p className="text-[6.5px] font-bold text-amber-400">78–125m²</p>
              </div>
              <div
                className="rounded px-1 py-0.5 text-center"
                style={{
                  background: tpl.previewBg,
                  border: `1px solid ${tpl.previewBorder}`,
                }}
              >
                <p className="text-[6.5px] font-bold text-amber-400">4.8 Tỷ</p>
              </div>
              <span
                className="flex items-center justify-center rounded text-[6px] font-bold text-white"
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
