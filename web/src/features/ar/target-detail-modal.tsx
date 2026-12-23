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
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/65 p-3 backdrop-blur-sm sm:items-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-white/15 bg-zinc-900 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-44 w-full bg-zinc-950">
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
            className="absolute top-3 right-3 flex size-8 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="max-h-[55dvh] space-y-4 overflow-y-auto p-5">
          <div>
            <h2 className="text-lg font-bold">{target.name}</h2>
            <p className="text-xs text-zinc-400">{campaign.title}</p>
          </div>

          {target.blocks
            .filter(
              (b) =>
                b.visible &&
                b.type !== "group" &&
                b.type !== "divider" &&
                Boolean(
                  b.content.text ||
                    b.content.title ||
                    b.content.subtitle ||
                    b.content.body ||
                    b.content.bullets?.length ||
                    b.content.ctaLabel ||
                    b.content.price ||
                    b.content.badgeText,
                ),
            )
            .map((block) => (
              <div
                key={block.id}
                className="space-y-1.5 rounded-xl border border-white/10 bg-white/5 p-3.5"
              >
                {block.content.text ? (
                  <p className="whitespace-pre-line text-sm font-medium text-white">
                    {block.content.text}
                  </p>
                ) : null}
                {block.content.title ? (
                  <h3 className="text-sm font-semibold">
                    {block.content.title}
                  </h3>
                ) : null}
                {block.content.subtitle ? (
                  <p className="text-xs text-zinc-400">
                    {block.content.subtitle}
                  </p>
                ) : null}
                {block.content.price ? (
                  <p className="text-base font-bold text-white">
                    {block.content.price}
                  </p>
                ) : null}
                {block.content.body ? (
                  <p className="whitespace-pre-line text-xs leading-relaxed text-zinc-200">
                    {block.content.body}
                  </p>
                ) : null}
                {block.content.bullets?.length ? (
                  <ul className="space-y-1 pt-1 text-xs text-zinc-300">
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
                {(block.type === "cta" || block.type === "button") &&
                block.content.ctaLabel ? (
                  <a
                    href={formatCtaHref(block)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onCtaClick(block)}
                    className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-white"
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
