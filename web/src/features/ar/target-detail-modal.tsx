"use client";

import { ExternalLink, MapPin, MessageCircle, Phone, X } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Campaign, SpatialBlock, Target } from "@/types";

interface TargetDetailModalProps {
  campaign: Campaign;
  target: Target;
  onClose: () => void;
  onCtaClick: (block: SpatialBlock) => void;
}

function formatCtaHref(block: SpatialBlock): string {
  const raw = (block.content.ctaUrl || "").trim();
  if (!raw) return "#";
  if (block.content.ctaType === "phone" && !raw.startsWith("tel:")) {
    return `tel:${raw.replace(/\s+/g, "")}`;
  }
  if (block.content.ctaType === "zalo" && !raw.startsWith("http")) {
    return `https://zalo.me/${raw.replace(/\D/g, "")}`;
  }
  return raw;
}

function getCtaIcon(type?: string) {
  switch (type) {
    case "maps":
      return <MapPin className="size-4 shrink-0" />;
    case "phone":
      return <Phone className="size-4 shrink-0" />;
    case "zalo":
      return <MessageCircle className="size-4 shrink-0" />;
    default:
      return <ExternalLink className="size-4 shrink-0" />;
  }
}

export function TargetDetailModal({
  campaign,
  target,
  onClose,
  onCtaClick,
}: TargetDetailModalProps) {
  const t = useTranslations("scanner");

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/45 p-3 backdrop-blur-md sm:items-center"
      onClick={onClose}
    >
      {/* Optical Liquid Glass Sheet over Live Camera */}
      <div
        className="w-full max-w-md overflow-hidden rounded-3xl border border-white/35 bg-gradient-to-br from-white/22 via-slate-900/55 to-slate-950/68 p-2.5 text-white shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.68),inset_0_-1px_1px_rgba(255,255,255,0.14),0_28px_64px_-14px_rgba(0,0,0,0.62)] backdrop-blur-3xl backdrop-saturate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-44 w-full overflow-hidden rounded-2xl bg-black/40">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={target.imageUrl}
            alt={target.name}
            className="h-full w-full object-cover"
          />
          <button
            type="button"
            aria-label={t("closeModal")}
            onClick={onClose}
            className="absolute top-3 right-3 flex size-8 items-center justify-center rounded-full border border-white/30 bg-black/45 text-white shadow-lg backdrop-blur-xl transition active:scale-95"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="max-h-[55dvh] space-y-3 overflow-y-auto px-2.5 pt-4 pb-2">
          <div>
            <h2 className="text-lg font-bold tracking-tight">{target.name}</h2>
            <p className="text-xs text-white/65">{campaign.title}</p>
          </div>

          {target.blocks
            .filter((b) => b.visible)
            .map((block) => (
              <div
                key={block.id}
                className="space-y-1.5 rounded-2xl border border-white/18 bg-white/10 p-3.5 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.28)] backdrop-blur-md"
              >
                {block.content.title ? (
                  <h3 className="text-sm font-semibold">
                    {block.content.title}
                  </h3>
                ) : null}
                {block.content.subtitle ? (
                  <p className="text-xs text-white/65">
                    {block.content.subtitle}
                  </p>
                ) : null}
                {block.content.body ? (
                  <p className="whitespace-pre-line text-xs leading-relaxed text-white/85">
                    {block.content.body}
                  </p>
                ) : null}
                {block.content.bullets?.length ? (
                  <ul className="space-y-1 pt-1 text-xs text-white/85">
                    {block.content.bullets.map((item, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span
                          className="mt-1.5 size-1.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor:
                              block.style.accentColor ||
                              campaign.settings.accentColor,
                          }}
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
                {block.type === "cta" && block.content.ctaLabel ? (
                  <a
                    href={formatCtaHref(block)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onCtaClick(block)}
                    className="mt-2 flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium text-white shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.45),0_8px_20px_-6px_rgba(0,0,0,0.45)] transition active:scale-95"
                    style={{
                      backgroundColor:
                        block.style.accentColor ||
                        campaign.settings.accentColor,
                    }}
                  >
                    {getCtaIcon(block.content.ctaType)}
                    {block.content.ctaLabel}
                  </a>
                ) : null}
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
