"use client";

import { useMemo, useRef, useState } from "react";
import {
  Copy,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  Loader2,
  MousePointerClick,
  Plus,
  Search,
  Square,
  Tag,
  Trash2,
  Type,
  Video,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { SpatialBlock, SpatialBlockType, Target } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

interface LayersTabProps {
  targets: Target[];
  activeTarget: Target | null;
  blocks: SpatialBlock[];
  selectedBlockIds: string[];
  uploading: boolean;
  onSelectTarget: (id: string) => void;
  onAddTarget: (file: File) => void;
  onDeleteTarget: (id: string) => void;
  onSelectBlock: (id: string, additive?: boolean) => void;
  onToggleBlockVisibility: (block: SpatialBlock) => void;
  onDuplicateBlock: (block: SpatialBlock) => void;
  onDeleteBlock: (id: string) => void;
}

const BLOCK_ICONS: Record<SpatialBlockType, typeof Type> = {
  text: Type,
  button: MousePointerClick,
  card: Square,
  image: ImageIcon,
  video: Video,
  badge: Tag,
  title: Type,
  info: FileText,
  cta: MousePointerClick,
};

export function LayersTab({
  targets,
  activeTarget,
  blocks,
  selectedBlockIds,
  uploading,
  onSelectTarget,
  onAddTarget,
  onDeleteTarget,
  onSelectBlock,
  onToggleBlockVisibility,
  onDuplicateBlock,
  onDeleteBlock,
}: LayersTabProps) {
  const t = useTranslations("studio");
  const tCommon = useTranslations("common");
  const addTargetInputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");

  const filteredBlocks = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return blocks;
    return blocks.filter((b) => b.label.toLowerCase().includes(q));
  }, [blocks, query]);

  return (
    <div className="space-y-3 p-2.5">
      {/* Scenes / AR Targets */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-semibold tracking-wide text-muted-foreground">
            {t("targets.heading", { count: targets.length })}
          </span>
          <input
            ref={addTargetInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onAddTarget(file);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => addTargetInputRef.current?.click()}
            title={t("targets.addTarget")}
            className="flex size-5 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-white/[0.08] hover:text-foreground disabled:opacity-40"
          >
            {uploading ? (
              <Loader2 className="size-3 animate-spin" />
            ) : (
              <Plus className="size-3.5" />
            )}
          </button>
        </div>

        <div className="space-y-0.5">
          {targets.map((tgt, idx) => {
            const isCurrent = tgt.id === activeTarget?.id;
            return (
              <div
                key={tgt.id}
                onClick={() => onSelectTarget(tgt.id)}
                className={cn(
                  "group flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1.5 transition-colors",
                  isCurrent
                    ? "bg-white/[0.09] text-foreground"
                    : "text-muted-foreground hover:bg-white/[0.04] hover:text-foreground",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={tgt.imageUrl}
                  alt={tgt.name}
                  className="h-7 w-10 shrink-0 rounded border border-white/[0.08] object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium">
                    #{idx} {tgt.name}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {tgt.blocks.length} thẻ AR
                  </p>
                </div>
                {targets.length > 1 ? (
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    title={t("targets.deleteTarget")}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteTarget(tgt.id);
                    }}
                    className="opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="size-3 text-destructive" />
                  </Button>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      <Separator className="bg-white/[0.06]" />

      {/* Spline-style Search Input */}
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("searchObjects")}
          className="h-7 rounded-md border-white/[0.07] bg-white/[0.04] pl-8 text-xs"
        />
      </div>

      {/* Objects / Spatial Blocks Tree */}
      <div className="space-y-1">
        <span className="px-1 text-[11px] font-semibold tracking-wide text-muted-foreground">
          {t("layers.heading", { count: blocks.length })}
        </span>

        {filteredBlocks.length === 0 ? (
          <p className="rounded-lg border border-dashed border-white/[0.08] p-3 text-center text-[11px] text-muted-foreground">
            {t("layers.empty")}
          </p>
        ) : (
          <div className="space-y-0.5">
            {filteredBlocks.map((block) => {
              const isSelected = selectedBlockIds.includes(block.id);
              const Icon = BLOCK_ICONS[block.type] ?? FileText;
              return (
                <div
                  key={block.id}
                  onClick={(e) =>
                    onSelectBlock(block.id, e.shiftKey || e.metaKey || e.ctrlKey)
                  }
                  className={cn(
                    "group flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs transition-colors",
                    isSelected
                      ? "bg-[#2f7cf6]/25 font-medium text-blue-300"
                      : "text-muted-foreground hover:bg-white/[0.05] hover:text-foreground",
                  )}
                >
                  <Icon className="size-3.5 shrink-0 opacity-80" />
                  <span className="flex-1 truncate">{block.label}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleBlockVisibility(block);
                    }}
                    className="flex size-5 items-center justify-center rounded opacity-60 hover:bg-white/[0.08] hover:opacity-100"
                  >
                    {block.visible ? (
                      <Eye className="size-3" />
                    ) : (
                      <EyeOff className="size-3" />
                    )}
                  </button>
                  <button
                    type="button"
                    title={tCommon("duplicate")}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDuplicateBlock(block);
                    }}
                    className="hidden size-5 items-center justify-center rounded opacity-60 hover:bg-white/[0.08] hover:opacity-100 group-hover:flex"
                  >
                    <Copy className="size-3" />
                  </button>
                  <button
                    type="button"
                    title={tCommon("delete")}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteBlock(block.id);
                    }}
                    className="hidden size-5 items-center justify-center rounded text-destructive/80 hover:bg-white/[0.08] hover:text-destructive group-hover:flex"
                  >
                    <Trash2 className="size-3" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
