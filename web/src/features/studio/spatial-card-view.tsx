"use client";

import { ExternalLink, MapPin, MessageCircle, Phone } from "lucide-react";
import type { SpatialBlock, ThemePreset } from "@/db/schema";

interface SpatialCardViewProps {
  block: SpatialBlock;
  theme: ThemePreset;
  campaignAccent: string;
  editing?: boolean;
  onUpdateContent?: (
    patch: Partial<SpatialBlock["content"]>,
    commitHistory?: boolean,
  ) => void;
  onExitEdit?: () => void;
}

function getCtaIcon(type?: string) {
  switch (type) {
    case "maps":
      return <MapPin className="size-3 shrink-0" />;
    case "phone":
      return <Phone className="size-3 shrink-0" />;
    case "zalo":
      return <MessageCircle className="size-3 shrink-0" />;
    default:
      return <ExternalLink className="size-3 shrink-0" />;
  }
}

export function SpatialCardView({
  block,
  theme,
  campaignAccent,
  editing = false,
  onUpdateContent,
  onExitEdit,
}: SpatialCardViewProps) {
  const accent = block.style.accentColor || campaignAccent || "#6366f1";
  const borderRadius = block.style.borderRadius ?? 16;
  const opacity = block.style.opacity ?? 0.94;

  const isHeritage = theme === "heritage";
  const isMinimal = theme === "minimal";
  const isProduct = theme === "product";

  const surfaceStyle: React.CSSProperties = isHeritage
    ? {
        background:
          "linear-gradient(155deg, rgba(253,247,228,0.98), rgba(242,226,182,0.96))",
        color: "#2a1a0e",
        border: "1.5px solid #c69749",
        boxShadow:
          "inset 0 0 0 3px rgba(198,151,73,0.22), 0 10px 28px rgba(42,26,14,0.28)",
        borderRadius,
        opacity,
      }
    : isMinimal
      ? {
          background: "rgba(255,255,255,0.97)",
          color: "#09090b",
          border: "1px solid rgba(24,24,27,0.14)",
          boxShadow: "0 10px 28px rgba(0,0,0,0.12)",
          borderRadius,
          opacity,
        }
      : isProduct
        ? {
            background:
              "linear-gradient(145deg, rgba(9,24,18,0.94), rgba(6,16,12,0.96))",
            color: "#ecfdf5",
            border: `1px solid ${accent}66`,
            boxShadow: `0 12px 30px rgba(0,0,0,0.42), inset 0 1px 0 rgba(255,255,255,0.12)`,
            backdropFilter: "blur(14px)",
            borderRadius,
            opacity,
          }
        : {
            // VisionOS Glass
            background:
              "linear-gradient(145deg, rgba(24,24,27,0.82), rgba(9,9,11,0.9))",
            color: "#fafafa",
            border: "1px solid rgba(255,255,255,0.18)",
            boxShadow:
              "0 12px 32px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.16)",
            backdropFilter: "blur(16px)",
            borderRadius,
            opacity,
          };

  const mutedTextClass = isHeritage
    ? "text-[#5b4129]"
    : isMinimal
      ? "text-zinc-600"
      : "text-zinc-300";

  const inlineInputClass =
    "w-full rounded bg-black/20 px-1 py-0.5 outline-none ring-1 ring-white/30 focus:ring-[#2f7cf6]";

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      e.stopPropagation();
      onExitEdit?.();
    }
  }

  if (block.type === "badge") {
    return (
      <div
        className="flex h-full w-full items-center justify-center px-3 font-semibold tracking-wide text-white shadow-lg"
        style={{
          backgroundColor: accent,
          borderRadius,
          opacity,
          fontSize: "12px",
        }}
      >
        {editing ? (
          <input
            autoFocus
            value={block.content.badgeText || ""}
            onChange={(e) =>
              onUpdateContent?.({ badgeText: e.target.value }, false)
            }
            onBlur={() => onUpdateContent?.({}, true)}
            onKeyDown={(e) => {
              if (e.key === "Enter") onExitEdit?.();
              handleKeyDown(e);
            }}
            onPointerDown={(e) => e.stopPropagation()}
            className="w-full bg-transparent text-center font-semibold text-white outline-none"
          />
        ) : (
          <span className="truncate">{block.content.badgeText || "NEW"}</span>
        )}
      </div>
    );
  }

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

        {editing ? (
          <div
            className="space-y-1"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <input
              autoFocus
              value={block.content.title || ""}
              onChange={(e) =>
                onUpdateContent?.({ title: e.target.value }, false)
              }
              onBlur={() => onUpdateContent?.({}, true)}
              onKeyDown={(e) => {
                if (e.key === "Enter") onExitEdit?.();
                handleKeyDown(e);
              }}
              className={`${inlineInputClass} text-center text-sm font-bold leading-tight`}
            />
            <input
              value={block.content.subtitle || ""}
              onChange={(e) =>
                onUpdateContent?.({ subtitle: e.target.value }, false)
              }
              onBlur={() => onUpdateContent?.({}, true)}
              onKeyDown={(e) => {
                if (e.key === "Enter") onExitEdit?.();
                handleKeyDown(e);
              }}
              placeholder="Phụ đề..."
              className={`${inlineInputClass} text-center text-[11px] ${mutedTextClass}`}
            />
          </div>
        ) : (
          <>
            <h3 className="truncate text-sm font-bold leading-tight">
              {block.content.title || block.label}
            </h3>
            {block.content.subtitle ? (
              <p className={`mt-0.5 truncate text-[11px] ${mutedTextClass}`}>
                {block.content.subtitle}
              </p>
            ) : null}
          </>
        )}
      </div>
    );
  }

  return (
    <div
      className="flex h-full w-full flex-col justify-between overflow-hidden p-3.5"
      style={surfaceStyle}
    >
      <div className="min-h-0 space-y-1.5 overflow-hidden">
        <div className="flex items-center gap-1.5">
          <span
            className="inline-block size-2 shrink-0 rounded-full"
            style={{ backgroundColor: accent }}
          />
          {editing ? (
            <input
              autoFocus
              value={block.content.title || ""}
              onChange={(e) =>
                onUpdateContent?.({ title: e.target.value }, false)
              }
              onBlur={() => onUpdateContent?.({}, true)}
              onKeyDown={handleKeyDown}
              onPointerDown={(e) => e.stopPropagation()}
              className={`${inlineInputClass} text-xs font-semibold tracking-tight`}
            />
          ) : (
            <h4 className="truncate text-xs font-semibold tracking-tight">
              {block.content.title || block.label}
            </h4>
          )}
        </div>

        {editing ? (
          <textarea
            rows={3}
            value={block.content.body || ""}
            onChange={(e) =>
              onUpdateContent?.({ body: e.target.value }, false)
            }
            onBlur={() => onUpdateContent?.({}, true)}
            onKeyDown={handleKeyDown}
            onPointerDown={(e) => e.stopPropagation()}
            placeholder="Nội dung mô tả..."
            className={`${inlineInputClass} resize-none text-[11px] leading-relaxed ${mutedTextClass}`}
          />
        ) : block.content.body ? (
          <p
            className={`line-clamp-3 whitespace-pre-line text-[11px] leading-relaxed ${mutedTextClass}`}
          >
            {block.content.body}
          </p>
        ) : null}

        {!editing &&
        block.type === "info" &&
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

      {block.type === "cta" && (block.content.ctaLabel || editing) ? (
        <div
          className="mt-2 flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-white shadow-sm"
          style={{ backgroundColor: accent }}
        >
          {getCtaIcon(block.content.ctaType)}
          {editing ? (
            <input
              value={block.content.ctaLabel || ""}
              onChange={(e) =>
                onUpdateContent?.({ ctaLabel: e.target.value }, false)
              }
              onBlur={() => onUpdateContent?.({}, true)}
              onKeyDown={(e) => {
                if (e.key === "Enter") onExitEdit?.();
                handleKeyDown(e);
              }}
              onPointerDown={(e) => e.stopPropagation()}
              className="w-full bg-transparent text-center text-[11px] font-medium text-white outline-none"
            />
          ) : (
            <span className="truncate">{block.content.ctaLabel}</span>
          )}
        </div>
      ) : null}
    </div>
  );
}
