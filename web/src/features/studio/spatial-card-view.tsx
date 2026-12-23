"use client";

import {
  AtSign,
  ExternalLink,
  MapPin,
  MessageCircle,
  Phone,
  Play,
  Star,
  Volume2,
} from "lucide-react";
import type {
  CampaignFontFamily,
  CampaignSettings,
  SpatialBlock,
  ThemePreset,
} from "@/types";

interface SpatialCardViewProps {
  block: SpatialBlock;
  theme: ThemePreset;
  campaignAccent: string;
  settings?: CampaignSettings;
}

function getCtaIcon(type?: string) {
  switch (type) {
    case "maps":
      return <MapPin className="size-3.5 shrink-0" />;
    case "phone":
      return <Phone className="size-3.5 shrink-0" />;
    case "zalo":
      return <MessageCircle className="size-3.5 shrink-0" />;
    default:
      return <ExternalLink className="size-3.5 shrink-0" />;
  }
}

function resolveFontStack(family?: CampaignFontFamily): string | undefined {
  switch (family) {
    case "heading":
      return "var(--font-plus-jakarta-sans), var(--font-be-vietnam-pro), sans-serif";
    case "serif":
      return "Georgia, 'Times New Roman', serif";
    case "mono":
      return "var(--font-jetbrains-mono), ui-monospace, monospace";
    default:
      return "var(--font-be-vietnam-pro), ui-sans-serif, sans-serif";
  }
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim().replace(/^#/, "");
  if (clean.length !== 6) return `rgba(24,24,27,${alpha})`;
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

export function resolveBlockBorderRadiusCss(
  block: SpatialBlock,
  defaultRadius = 16,
): string {
  if (block.style.borderRadii) {
    const [tl, tr, br, bl] = block.style.borderRadii;
    return `${tl}px ${tr}px ${br}px ${bl}px`;
  }
  const r = block.style.borderRadius ?? defaultRadius;
  return `${r}px`;
}

export function SpatialCardView({
  block,
  theme,
  campaignAccent,
  settings,
}: SpatialCardViewProps) {
  const accent = block.style.accentColor || campaignAccent || "#2f7cf6";
  const borderRadius = resolveBlockBorderRadiusCss(
    block,
    settings?.defaultRadius ?? 16,
  );
  const opacity = block.style.opacity ?? 0.94;
  const fontFamily = resolveFontStack(settings?.fontFamily);
  const headingWeight =
    settings?.headingWeight === "extrabold"
      ? 800
      : settings?.headingWeight === "semibold"
        ? 600
        : 700;
  const surfaceMode = settings?.surfaceStyle ?? "glass";

  const isHeritage = theme === "heritage";
  const isMinimal = theme === "minimal";
  const isProduct = theme === "product";

  const baseSurface: React.CSSProperties = isHeritage
    ? {
        background:
          "linear-gradient(155deg, rgba(253,247,228,0.98), rgba(242,226,182,0.96))",
        color: "#2a1a0e",
        border: "1.5px solid #c69749",
        boxShadow:
          "inset 0 0 0 3px rgba(198,151,73,0.22), 0 10px 28px rgba(42,26,14,0.28)",
      }
    : isMinimal
      ? {
          background: "rgba(255,255,255,0.97)",
          color: "#09090b",
          border: "1px solid rgba(24,24,27,0.14)",
          boxShadow: "0 10px 28px rgba(0,0,0,0.12)",
        }
      : isProduct
        ? {
            background:
              "linear-gradient(145deg, rgba(9,24,18,0.94), rgba(6,16,12,0.96))",
            color: "#ecfdf5",
            border: `1px solid ${accent}66`,
            boxShadow:
              "0 12px 30px rgba(0,0,0,0.42), inset 0 1px 0 rgba(255,255,255,0.12)",
            backdropFilter: "blur(14px)",
          }
        : {
            background:
              "linear-gradient(145deg, rgba(24,24,27,0.84), rgba(9,9,11,0.92))",
            color: "#fafafa",
            border: "1px solid rgba(255,255,255,0.18)",
            boxShadow:
              "0 12px 32px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.16)",
            backdropFilter: "blur(16px)",
          };

  const surfaceStyle: React.CSSProperties = {
    ...baseSurface,
    ...(surfaceMode === "solid"
      ? {
          background: isHeritage
            ? "#f7ebd0"
            : isMinimal
              ? "#ffffff"
              : "#18181b",
          backdropFilter: "none",
        }
      : surfaceMode === "outline"
        ? {
            background: isMinimal
              ? "rgba(255,255,255,0.22)"
              : "rgba(9,9,11,0.28)",
            border: `1.5px solid ${accent}`,
          }
        : {}),
    // Figma Fill overrides
    ...(block.style.fillType === "none"
      ? { background: "transparent" }
      : block.style.fillType === "solid"
        ? {
            background: hexToRgba(
              block.style.fillColor || "#18181b",
              block.style.fillOpacity ?? 0.9,
            ),
          }
        : block.style.fillType === "gradient"
          ? {
              background: `linear-gradient(${block.style.fillGradientAngle ?? 145}deg, ${hexToRgba(
                block.style.fillColor || "#18181b",
                block.style.fillOpacity ?? 0.9,
              )}, ${hexToRgba(
                block.style.fillGradientTo || "#09090b",
                block.style.fillOpacity ?? 0.9,
              )})`,
            }
          : {}),
    // Figma Stroke overrides
    ...(block.style.strokeEnabled === false
      ? { border: "none" }
      : block.style.strokeEnabled === true
        ? {
            border: `${block.style.strokeWidth ?? 1}px ${block.style.strokeStyle ?? "solid"} ${hexToRgba(
              block.style.strokeColor || "#ffffff",
              0.35,
            )}`,
          }
        : {}),
    // Figma Effects overrides
    ...(block.style.shadowEnabled === false
      ? { boxShadow: "none" }
      : block.style.shadowEnabled === true
        ? {
            boxShadow: `0 ${block.style.shadowY ?? 10}px ${block.style.shadowBlur ?? 24}px ${hexToRgba(
              block.style.shadowColor || "#000000",
              0.48,
            )}`,
          }
        : {}),
    ...(block.style.backdropBlur !== undefined
      ? {
          backdropFilter:
            block.style.backdropBlur > 0
              ? `blur(${block.style.backdropBlur}px)`
              : "none",
        }
      : {}),
    borderRadius,
    opacity,
    fontFamily,
  };

  const mutedTextClass = isHeritage
    ? "text-[#5b4129]"
    : isMinimal
      ? "text-zinc-600"
      : "text-zinc-300";

  // 0. Logical Group Container (dashed Figma/Spline group box)
  if (block.type === "group") {
    return (
      <div className="pointer-events-none flex h-full w-full items-start justify-start rounded-xl border border-dashed border-white/25 bg-white/[0.02] p-1.5">
        <span className="rounded bg-black/55 px-1.5 py-0.5 text-[9px] font-medium text-zinc-400">
          {block.label}
        </span>
      </div>
    );
  }

  // 1. Freeform Text Layer (Full Figma Typography + optional Fill/Stroke/Shadow)
  if (block.type === "text") {
    const fontWeightMap = {
      normal: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
    };
    const align = block.style.textAlign ?? "center";
    const textBg =
      block.style.fillType === "solid"
        ? hexToRgba(
            block.style.fillColor || "#18181b",
            block.style.fillOpacity ?? 0.9,
          )
        : block.style.fillType === "gradient"
          ? `linear-gradient(${block.style.fillGradientAngle ?? 145}deg, ${hexToRgba(
              block.style.fillColor || "#18181b",
              block.style.fillOpacity ?? 0.9,
            )}, ${hexToRgba(
              block.style.fillGradientTo || "#09090b",
              block.style.fillOpacity ?? 0.9,
            )})`
          : "transparent";

    return (
      <div
        className="flex h-full w-full items-center overflow-hidden px-2 py-1"
        style={{
          justifyContent:
            align === "left"
              ? "flex-start"
              : align === "right"
                ? "flex-end"
                : "center",
          textAlign: align,
          background: textBg,
          border: block.style.strokeEnabled
            ? `${block.style.strokeWidth ?? 1}px ${block.style.strokeStyle ?? "solid"} ${hexToRgba(
                block.style.strokeColor || "#ffffff",
                0.45,
              )}`
            : undefined,
          borderRadius: block.style.fillType && block.style.fillType !== "none" ? borderRadius : undefined,
          color: block.style.textColor || "#ffffff",
          fontSize: `${block.style.fontSize ?? 20}px`,
          fontWeight: fontWeightMap[block.style.fontWeight ?? "bold"],
          fontFamily: resolveFontStack(
            block.style.fontFamily ?? settings?.fontFamily,
          ),
          opacity,
          lineHeight: block.style.lineHeight ?? 1.25,
          letterSpacing: block.style.letterSpacing
            ? `${block.style.letterSpacing}px`
            : undefined,
          textShadow: block.style.shadowEnabled
            ? `0 ${block.style.shadowY ?? 4}px ${block.style.shadowBlur ?? 12}px ${hexToRgba(
                block.style.shadowColor || "#000000",
                0.65,
              )}`
            : "0 2px 10px rgba(0,0,0,0.45)",
        }}
      >
        <span className="w-full whitespace-pre-wrap break-words">
          {block.content.text || block.content.title || block.label}
        </span>
      </div>
    );
  }

  // 2. Divider
  if (block.type === "divider") {
    return (
      <div
        className="flex h-full w-full items-center justify-center px-1"
        style={{ opacity }}
      >
        <div
          className="h-[3px] w-full rounded-full"
          style={{
            background: `linear-gradient(90deg, transparent, ${accent}, transparent)`,
          }}
        />
      </div>
    );
  }

  // 3. Standalone Button
  if (block.type === "button") {
    return (
      <div
        className="flex h-full w-full items-center justify-center gap-2 px-4 font-semibold text-white shadow-lg"
        style={{
          backgroundColor: accent,
          borderRadius,
          opacity,
          fontFamily,
          fontSize: "13px",
        }}
      >
        {getCtaIcon(block.content.ctaType)}
        <span className="truncate">
          {block.content.ctaLabel || block.label}
        </span>
      </div>
    );
  }

  // 4. Audio / Voice Guide
  if (block.type === "audio") {
    return (
      <div
        className="flex h-full w-full items-center gap-2.5 px-3 py-2"
        style={surfaceStyle}
      >
        <span
          className="flex size-8 shrink-0 items-center justify-center rounded-full text-white shadow"
          style={{ backgroundColor: accent }}
        >
          <Volume2 className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p
            className="truncate text-xs leading-tight"
            style={{ fontWeight: headingWeight }}
          >
            {block.content.title || block.label}
          </p>
          <div className="mt-1 flex items-end gap-0.5">
            {[5, 10, 7, 13, 8, 12, 6, 11, 7, 9, 5].map((h, i) => (
              <span
                key={i}
                className="w-1 rounded-full opacity-75"
                style={{ height: h, backgroundColor: accent }}
              />
            ))}
          </div>
        </div>
        {block.content.audioDuration ? (
          <span className={`font-mono text-[10px] ${mutedTextClass}`}>
            {block.content.audioDuration}
          </span>
        ) : null}
      </div>
    );
  }

  // 5. Price Card
  if (block.type === "price") {
    return (
      <div
        className="flex h-full w-full flex-col justify-between overflow-hidden p-3"
        style={surfaceStyle}
      >
        <div className="flex items-center justify-between gap-2">
          <span className={`truncate text-[11px] font-medium ${mutedTextClass}`}>
            {block.content.title || block.label}
          </span>
          {block.content.badgeText ? (
            <span
              className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
              style={{ backgroundColor: accent }}
            >
              {block.content.badgeText}
            </span>
          ) : null}
        </div>
        <div className="flex items-baseline gap-2">
          <span
            className="truncate text-lg leading-none"
            style={{ fontWeight: headingWeight }}
          >
            {block.content.price || "0đ"}
          </span>
          {block.content.originalPrice ? (
            <span className={`truncate text-[11px] line-through opacity-65`}>
              {block.content.originalPrice}
            </span>
          ) : null}
        </div>
      </div>
    );
  }

  // 6. Rating 5★
  if (block.type === "rating") {
    const score = block.content.rating ?? 4.9;
    return (
      <div
        className="flex h-full w-full items-center justify-between gap-2 px-3 py-2"
        style={surfaceStyle}
      >
        <div className="flex items-center gap-0.5 text-amber-400">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              className={`size-3.5 ${i < Math.round(score) ? "fill-current" : "opacity-30"}`}
            />
          ))}
        </div>
        <div className="min-w-0 text-right">
          <p className="text-xs leading-none" style={{ fontWeight: headingWeight }}>
            {score.toFixed(1)}
          </p>
          {block.content.reviewCount ? (
            <p className={`mt-0.5 truncate text-[10px] ${mutedTextClass}`}>
              {block.content.reviewCount}
            </p>
          ) : null}
        </div>
      </div>
    );
  }

  // 7. Stats / KPI
  if (block.type === "stats") {
    return (
      <div
        className="flex h-full w-full flex-col items-center justify-center overflow-hidden p-3 text-center"
        style={surfaceStyle}
      >
        <span
          className="truncate text-2xl leading-none"
          style={{ color: accent, fontWeight: headingWeight }}
        >
          {block.content.statValue || "98%"}
        </span>
        {block.content.statLabel ? (
          <span className={`mt-1 truncate text-[11px] ${mutedTextClass}`}>
            {block.content.statLabel}
          </span>
        ) : null}
      </div>
    );
  }

  // 8. Social Bar
  if (block.type === "social") {
    return (
      <div
        className="flex h-full w-full items-center justify-between gap-2 px-3 py-1.5"
        style={surfaceStyle}
      >
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            className="flex size-6 shrink-0 items-center justify-center rounded-full text-white"
            style={{ backgroundColor: accent }}
          >
            <AtSign className="size-3.5" />
          </span>
          <span className="truncate text-xs font-medium">
            {block.content.title || "@revealar"}
          </span>
        </div>
        {block.content.ctaLabel ? (
          <span
            className="shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold text-white"
            style={{ backgroundColor: accent }}
          >
            {block.content.ctaLabel}
          </span>
        ) : null}
      </div>
    );
  }

  // 9. Freeform Card Container
  if (block.type === "card") {
    const hasTitle = Boolean(block.content.title?.trim());
    const hasBody = Boolean(block.content.body?.trim());
    return (
      <div
        className="flex h-full w-full flex-col justify-start overflow-hidden p-3.5"
        style={surfaceStyle}
      >
        {hasTitle ? (
          <h4
            className="truncate text-xs tracking-tight"
            style={{ fontWeight: headingWeight }}
          >
            {block.content.title}
          </h4>
        ) : null}
        {hasBody ? (
          <p
            className={`${hasTitle ? "mt-1.5" : ""} line-clamp-5 whitespace-pre-line text-[11px] leading-relaxed ${mutedTextClass}`}
          >
            {block.content.body}
          </p>
        ) : null}
      </div>
    );
  }

  // 10. Video Block
  if (block.type === "video") {
    return (
      <div
        className="relative flex h-full w-full items-center justify-center overflow-hidden bg-zinc-950"
        style={{
          borderRadius,
          opacity,
          fontFamily,
          border: "1px solid rgba(255,255,255,0.16)",
        }}
      >
        {block.content.videoUrl ? (
          <video
            src={block.content.videoUrl}
            poster={block.content.imageUrl || undefined}
            muted
            loop
            playsInline
            autoPlay
            className="h-full w-full object-cover"
          />
        ) : block.content.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={block.content.imageUrl}
            alt={block.content.title || block.label}
            className="h-full w-full object-cover opacity-80"
            draggable={false}
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-indigo-950/60 via-zinc-950 to-zinc-900" />
        )}

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-black/25">
          <span
            className="flex size-10 items-center justify-center rounded-full text-white shadow-lg backdrop-blur-md"
            style={{ backgroundColor: `${accent}dd` }}
          >
            <Play className="ml-0.5 size-4 fill-current" />
          </span>
          {block.content.title ? (
            <span className="max-w-[85%] truncate rounded-full bg-black/65 px-2.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
              {block.content.title}
            </span>
          ) : null}
        </div>
      </div>
    );
  }

  // 11. Badge Pill
  if (block.type === "badge") {
    return (
      <div
        className="flex h-full w-full items-center justify-center px-3 font-semibold tracking-wide text-white shadow-lg"
        style={{
          backgroundColor: accent,
          borderRadius,
          opacity,
          fontFamily,
          fontSize: "12px",
        }}
      >
        <span className="truncate">{block.content.badgeText || "NEW"}</span>
      </div>
    );
  }

  // 12. Image Frame
  if (block.type === "image") {
    return (
      <div
        className="relative flex h-full w-full items-center justify-center overflow-hidden p-1.5"
        style={surfaceStyle}
      >
        {block.content.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={block.content.imageUrl}
            alt={block.content.title || block.label}
            className="h-full w-full rounded-[inherit] object-cover"
            draggable={false}
          />
        ) : (
          <span className={`text-xs ${mutedTextClass}`}>
            {block.content.title || "Image"}
          </span>
        )}
      </div>
    );
  }

  // 13. Title Banner
  if (block.type === "title") {
    return (
      <div
        className="flex h-full w-full flex-col justify-center overflow-hidden px-4 py-2 text-center"
        style={surfaceStyle}
      >
        {isHeritage ? (
          <div
            className="mx-auto mb-1 h-1 w-12 rounded-full"
            style={{ backgroundColor: accent }}
          />
        ) : null}
        <h3
          className="truncate text-sm leading-tight"
          style={{ fontWeight: headingWeight }}
        >
          {block.content.title || block.label}
        </h3>
        {block.content.subtitle ? (
          <p className={`mt-0.5 truncate text-[11px] ${mutedTextClass}`}>
            {block.content.subtitle}
          </p>
        ) : null}
      </div>
    );
  }

  // 14. Info & CTA Preset Cards
  return (
    <div
      className="flex h-full w-full flex-col justify-between overflow-hidden p-3.5"
      style={surfaceStyle}
    >
      <div className="min-h-0 space-y-1.5 overflow-hidden">
        {block.content.title ? (
          <div className="flex items-center gap-1.5">
            <span
              className="inline-block size-2 shrink-0 rounded-full"
              style={{ backgroundColor: accent }}
            />
            <h4
              className="truncate text-xs tracking-tight"
              style={{ fontWeight: headingWeight }}
            >
              {block.content.title}
            </h4>
          </div>
        ) : null}

        {block.content.body ? (
          <p
            className={`line-clamp-3 whitespace-pre-line text-[11px] leading-relaxed ${mutedTextClass}`}
          >
            {block.content.body}
          </p>
        ) : null}

        {block.type === "info" &&
        block.content.bullets &&
        block.content.bullets.length > 0 ? (
          <ul className="space-y-1 pt-0.5">
            {block.content.bullets.slice(0, 4).map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-1.5 text-[10.5px] leading-snug"
              >
                <span
                  className="mt-1 size-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: accent }}
                />
                <span className="line-clamp-2">{item}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {block.type === "cta" && block.content.ctaLabel ? (
        <div
          className="mt-2 flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-white shadow-sm"
          style={{ backgroundColor: accent }}
        >
          {getCtaIcon(block.content.ctaType)}
          <span className="truncate">{block.content.ctaLabel}</span>
        </div>
      ) : null}
    </div>
  );
}
