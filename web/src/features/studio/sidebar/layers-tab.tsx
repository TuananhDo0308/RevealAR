"use client";

import { useRef } from "react";
import { Copy, Eye, EyeOff, Loader2, Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import type { SpatialBlock, Target } from "@/types";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

interface LayersTabProps {
  targets: Target[];
  activeTarget: Target | null;
  blocks: SpatialBlock[];
  selectedBlockId: string | null;
  uploading: boolean;
  onSelectTarget: (id: string) => void;
  onAddTarget: (file: File) => void;
  onDeleteTarget: (id: string) => void;
  onSelectBlock: (id: string) => void;
  onToggleBlockVisibility: (block: SpatialBlock) => void;
  onDuplicateBlock: (block: SpatialBlock) => void;
  onDeleteBlock: (id: string) => void;
}

export function LayersTab({
  targets,
  activeTarget,
  blocks,
  selectedBlockId,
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

  return (
    <div className="space-y-4 p-3">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-muted-foreground">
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
          <Button
            variant="outline"
            size="xs"
            disabled={uploading}
            onClick={() => addTargetInputRef.current?.click()}
          >
            {uploading ? (
              <Loader2 className="size-3 animate-spin" />
            ) : (
              <Plus className="size-3" />
            )}
            {t("targets.addTarget")}
          </Button>
        </div>

        <div className="space-y-1.5">
          {targets.map((tgt, idx) => {
            const isCurrent = tgt.id === activeTarget?.id;
            return (
              <div
                key={tgt.id}
                onClick={() => onSelectTarget(tgt.id)}
                className={`group flex cursor-pointer items-center gap-2 rounded-lg border p-1.5 transition-colors ${
                  isCurrent
                    ? "border-primary bg-primary/5"
                    : "border-transparent hover:bg-muted/60"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={tgt.imageUrl}
                  alt={tgt.name}
                  className="h-9 w-12 shrink-0 rounded object-cover"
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

      <Separator />

      <div className="space-y-2">
        <span className="text-xs font-semibold text-muted-foreground">
          {t("layers.heading", { count: blocks.length })}
        </span>

        {blocks.length === 0 ? (
          <p className="rounded-lg border border-dashed p-3 text-center text-xs text-muted-foreground">
            {t("layers.empty")}
          </p>
        ) : (
          <div className="space-y-1">
            {blocks.map((block) => {
              const isSelected = block.id === selectedBlockId;
              return (
                <div
                  key={block.id}
                  onClick={() => onSelectBlock(block.id)}
                  className={`group flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1.5 text-xs transition-colors ${
                    isSelected
                      ? "bg-primary/10 font-medium text-primary"
                      : "hover:bg-muted"
                  }`}
                >
                  <span className="flex-1 truncate">{block.label}</span>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleBlockVisibility(block);
                    }}
                  >
                    {block.visible ? (
                      <Eye className="size-3 text-muted-foreground" />
                    ) : (
                      <EyeOff className="size-3 text-muted-foreground/60" />
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    title={tCommon("duplicate")}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDuplicateBlock(block);
                    }}
                    className="opacity-0 group-hover:opacity-100"
                  >
                    <Copy className="size-3 text-muted-foreground" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    title={tCommon("delete")}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteBlock(block.id);
                    }}
                    className="opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="size-3 text-destructive" />
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
