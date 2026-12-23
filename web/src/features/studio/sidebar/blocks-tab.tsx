"use client";

import {
  ExternalLink,
  Image as ImageIcon,
  Play,
  Sparkles,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { BLOCK_DRAG_MIME, BLOCK_TYPES_ORDER } from "@/constants/studio";
import type { SpatialBlockType } from "@/types";

interface BlocksTabProps {
  onAddBlock: (type: SpatialBlockType) => void;
}

function ComponentMiniPreview({ type }: { type: SpatialBlockType }) {
  switch (type) {
    case "text":
      return (
        <div className="flex h-12 w-full flex-col items-center justify-center rounded-md bg-zinc-950/70 px-2">
          <span className="text-sm font-bold tracking-tight text-white">
            Aa Text
          </span>
          <span className="text-[9px] text-zinc-500">Freeform</span>
        </div>
      );
    case "button":
      return (
        <div className="flex h-12 w-full items-center justify-center rounded-md bg-zinc-950/70 px-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-[#2f7cf6] px-2.5 py-1 text-[10px] font-medium text-white shadow-sm">
            Button
            <ExternalLink className="size-2.5" />
          </span>
        </div>
      );
    case "card":
      return (
        <div className="flex h-12 w-full items-center justify-center rounded-md bg-zinc-950/70 p-2">
          <div className="h-full w-full rounded-md border border-white/15 bg-white/[0.06] p-1.5">
            <div className="h-1.5 w-10 rounded-full bg-white/40" />
            <div className="mt-1 h-1 w-14 rounded-full bg-white/15" />
          </div>
        </div>
      );
    case "image":
      return (
        <div className="flex h-12 w-full items-center justify-center rounded-md bg-gradient-to-br from-zinc-900 to-zinc-950">
          <ImageIcon className="size-4 text-zinc-400" />
        </div>
      );
    case "video":
      return (
        <div className="flex h-12 w-full items-center justify-center rounded-md bg-gradient-to-br from-indigo-950/70 to-zinc-950">
          <span className="flex size-6 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm">
            <Play className="ml-0.5 size-3 fill-current" />
          </span>
        </div>
      );
    case "badge":
      return (
        <div className="flex h-12 w-full items-center justify-center rounded-md bg-zinc-950/70">
          <span className="rounded-full bg-emerald-500/90 px-2.5 py-0.5 text-[10px] font-semibold text-white">
            NEW
          </span>
        </div>
      );
    case "title":
      return (
        <div className="flex h-12 w-full flex-col items-center justify-center rounded-md border border-white/10 bg-white/[0.04] px-2">
          <div className="h-1.5 w-14 rounded-full bg-white/70" />
          <div className="mt-1.5 h-1 w-10 rounded-full bg-white/30" />
        </div>
      );
    case "info":
      return (
        <div className="flex h-12 w-full flex-col justify-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2.5">
          <div className="flex items-center gap-1">
            <span className="size-1.5 rounded-full bg-blue-400" />
            <div className="h-1 w-12 rounded-full bg-white/60" />
          </div>
          <div className="flex items-center gap-1">
            <span className="size-1 rounded-full bg-blue-400/70" />
            <div className="h-1 w-10 rounded-full bg-white/25" />
          </div>
          <div className="flex items-center gap-1">
            <span className="size-1 rounded-full bg-blue-400/70" />
            <div className="h-1 w-8 rounded-full bg-white/25" />
          </div>
        </div>
      );
    case "cta":
      return (
        <div className="flex h-12 w-full flex-col justify-between rounded-md border border-white/10 bg-white/[0.04] p-1.5">
          <div className="h-1.5 w-10 rounded-full bg-white/50" />
          <div className="h-3 w-full rounded bg-[#2f7cf6]/80" />
        </div>
      );
    default:
      return (
        <div className="flex h-12 w-full items-center justify-center rounded-md bg-zinc-950/70">
          <Sparkles className="size-4 text-zinc-400" />
        </div>
      );
  }
}

export function BlocksTab({ onAddBlock }: BlocksTabProps) {
  const t = useTranslations("studio.blocks");

  return (
    <div className="space-y-3 p-2.5">
      <div className="px-0.5">
        <h3 className="text-[11px] font-semibold tracking-wide text-muted-foreground">
          {t("heading")}
        </h3>
        <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground/80">
          {t("hint")}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {BLOCK_TYPES_ORDER.map((type) => (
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
            className="group flex cursor-grab flex-col gap-1.5 rounded-lg border border-white/[0.07] bg-white/[0.02] p-1.5 text-left transition-all hover:border-white/[0.2] hover:bg-white/[0.06] active:cursor-grabbing"
          >
            <ComponentMiniPreview type={type} />
            <span className="truncate px-0.5 text-[11px] font-medium text-foreground">
              {t(`types.${type}.name`)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
