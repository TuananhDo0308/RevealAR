"use client";

import {
  AtSign,
  ExternalLink,
  Hexagon,
  Image as ImageIcon,
  Play,
  Sparkles,
  Star,
  Volume2,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { BLOCK_CATEGORIES, BLOCK_DRAG_MIME } from "@/constants/studio";
import type { SpatialBlockType } from "@/types";

interface BlocksTabProps {
  onAddBlock: (type: SpatialBlockType) => void;
}

function ComponentMiniPreview({ type }: { type: SpatialBlockType }) {
  switch (type) {
    case "text":
      return (
        <div className="flex h-11 w-full flex-col items-center justify-center rounded-md bg-zinc-950/75 px-2">
          <span className="text-sm font-bold tracking-tight text-white">
            Aa Text
          </span>
        </div>
      );
    case "button":
      return (
        <div className="flex h-11 w-full items-center justify-center rounded-md bg-zinc-950/75 px-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-[#2f7cf6] px-2.5 py-1 text-[10px] font-medium text-white">
            Button
            <ExternalLink className="size-2.5" />
          </span>
        </div>
      );
    case "card":
      return (
        <div className="flex h-11 w-full items-center justify-center rounded-md bg-zinc-950/75 p-1.5">
          <div className="h-full w-full rounded border border-white/15 bg-white/[0.06] p-1.5">
            <div className="h-1.5 w-10 rounded-full bg-white/45" />
            <div className="mt-1 h-1 w-14 rounded-full bg-white/20" />
          </div>
        </div>
      );
    case "shape":
      return (
        <div className="flex h-11 w-full items-center justify-center gap-1.5 rounded-md bg-zinc-950/75 px-2">
          <span className="size-3.5 rounded-full bg-[#2f7cf6]" />
          <Hexagon className="size-4 fill-indigo-500/80 text-indigo-300" />
          <Star className="size-3.5 fill-amber-400 text-amber-300" />
        </div>
      );
    case "divider":
      return (
        <div className="flex h-11 w-full items-center justify-center rounded-md bg-zinc-950/75 px-3">
          <div className="h-[2px] w-full rounded-full bg-gradient-to-r from-transparent via-[#2f7cf6] to-transparent" />
        </div>
      );
    case "image":
      return (
        <div className="flex h-11 w-full items-center justify-center rounded-md bg-gradient-to-br from-zinc-900 to-zinc-950">
          <ImageIcon className="size-4 text-zinc-400" />
        </div>
      );
    case "video":
      return (
        <div className="flex h-11 w-full items-center justify-center rounded-md bg-gradient-to-br from-indigo-950/80 to-zinc-950">
          <span className="flex size-6 items-center justify-center rounded-full bg-white/15 text-white">
            <Play className="ml-0.5 size-3 fill-current" />
          </span>
        </div>
      );
    case "audio":
      return (
        <div className="flex h-11 w-full items-center justify-center gap-1.5 rounded-md bg-zinc-950/75 px-2.5">
          <Volume2 className="size-3.5 text-[#2f7cf6]" />
          <div className="flex items-end gap-0.5">
            {[6, 12, 9, 14, 8, 11, 6].map((h, i) => (
              <span
                key={i}
                className="w-0.5 rounded-full bg-white/60"
                style={{ height: h }}
              />
            ))}
          </div>
        </div>
      );
    case "price":
      return (
        <div className="flex h-11 w-full flex-col items-center justify-center rounded-md border border-emerald-500/20 bg-emerald-950/30 px-2">
          <span className="text-[11px] font-bold text-emerald-400">490k</span>
          <span className="text-[8px] text-zinc-500 line-through">650k</span>
        </div>
      );
    case "badge":
      return (
        <div className="flex h-11 w-full items-center justify-center rounded-md bg-zinc-950/75">
          <span className="rounded-full bg-emerald-500/90 px-2.5 py-0.5 text-[10px] font-semibold text-white">
            NEW
          </span>
        </div>
      );
    case "rating":
      return (
        <div className="flex h-11 w-full flex-col items-center justify-center gap-0.5 rounded-md bg-zinc-950/75">
          <div className="flex items-center gap-0.5 text-amber-400">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star key={i} className="size-2.5 fill-current" />
            ))}
          </div>
          <span className="text-[9px] font-medium text-zinc-400">4.9</span>
        </div>
      );
    case "stats":
      return (
        <div className="flex h-11 w-full flex-col items-center justify-center rounded-md bg-zinc-950/75">
          <span className="text-xs font-extrabold text-white">98%</span>
          <span className="text-[8px] text-zinc-500">KPI</span>
        </div>
      );
    case "social":
      return (
        <div className="flex h-11 w-full items-center justify-center rounded-md bg-zinc-950/75 px-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] px-2 py-0.5 text-[9px] text-zinc-200">
            <AtSign className="size-2.5 text-[#2f7cf6]" />
            revealar
          </span>
        </div>
      );
    case "title":
      return (
        <div className="flex h-11 w-full flex-col items-center justify-center rounded-md border border-white/10 bg-white/[0.04] px-2">
          <div className="h-1.5 w-14 rounded-full bg-white/70" />
          <div className="mt-1.5 h-1 w-10 rounded-full bg-white/30" />
        </div>
      );
    case "info":
      return (
        <div className="flex h-11 w-full flex-col justify-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2.5">
          <div className="flex items-center gap-1">
            <span className="size-1.5 rounded-full bg-blue-400" />
            <div className="h-1 w-12 rounded-full bg-white/60" />
          </div>
          <div className="flex items-center gap-1">
            <span className="size-1 rounded-full bg-blue-400/70" />
            <div className="h-1 w-10 rounded-full bg-white/25" />
          </div>
        </div>
      );
    case "cta":
      return (
        <div className="flex h-11 w-full flex-col justify-between rounded-md border border-white/10 bg-white/[0.04] p-1.5">
          <div className="h-1.5 w-10 rounded-full bg-white/50" />
          <div className="h-3 w-full rounded bg-[#2f7cf6]/80" />
        </div>
      );
    default:
      return (
        <div className="flex h-11 w-full items-center justify-center rounded-md bg-zinc-950/75">
          <Sparkles className="size-4 text-zinc-400" />
        </div>
      );
  }
}

export function BlocksTab({ onAddBlock }: BlocksTabProps) {
  const t = useTranslations("studio.blocks");

  return (
    <div className="space-y-4 p-2.5">
      <div className="px-0.5">
        <p className="text-[11px] leading-snug text-muted-foreground">
          {t("hint")}
        </p>
      </div>

      {BLOCK_CATEGORIES.map((category) => (
        <div key={category.id} className="space-y-2">
          <h4 className="px-0.5 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
            {t(`categories.${category.id}`)}
          </h4>

          <div className="grid grid-cols-2 gap-1.5">
            {category.items.map((type) => (
              <button
                key={type}
                type="button"
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData(BLOCK_DRAG_MIME, type);
                  e.dataTransfer.effectAllowed = "copy";
                }}
                onClick={() => onAddBlock(type)}
                title={t(`types.${type}.description`)}
                className="group flex cursor-grab flex-col gap-1.5 rounded-lg border border-white/[0.07] bg-white/[0.02] p-1.5 text-left transition-all hover:border-[#2f7cf6]/60 hover:bg-white/[0.06] active:cursor-grabbing"
              >
                <ComponentMiniPreview type={type} />
                <span className="truncate px-0.5 text-[11px] font-medium text-foreground">
                  {t(`types.${type}.name`)}
                </span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
