"use client";

import { useMemo, useState } from "react";
import {
  Expand,
  Folder,
  Hexagon,
  Image as ImageIcon,
  QrCode,
  ShieldCheck,
  Star,
} from "lucide-react";
import { useTranslations } from "next-intl";
import {
  TARGET_DESIGN_STARTERS,
  type TargetDesignStarter,
} from "@/constants/target-designer";
import type { TargetElementType, TargetTemplateCategory } from "@/types";
import { cn } from "@/lib/utils";
import { TargetTemplatePreview } from "./target-template-preview";
import { TargetTemplatesDialog } from "./target-templates-dialog";

export const TARGET_ELEMENT_DRAG_MIME = "application/x-revealar-target-el";

interface TargetTemplatesSidebarProps {
  campaignTitle: string;
  onSelectStarter: (starter: TargetDesignStarter) => void;
}

export function TargetTemplatesSidebar({
  campaignTitle,
  onSelectStarter,
}: TargetTemplatesSidebarProps) {
  const t = useTranslations("studio.targetDesigner");
  const tRoot = useTranslations();
  const [category, setCategory] = useState<"all" | TargetTemplateCategory>(
    "all",
  );

  const filtered = useMemo(
    () =>
      category === "all"
        ? TARGET_DESIGN_STARTERS
        : TARGET_DESIGN_STARTERS.filter((s) => s.category === category),
    [category],
  );

  const categories: { id: "all" | TargetTemplateCategory; label: string }[] = [
    { id: "all", label: t("categories.allShort") },
    { id: "brand", label: t("categories.brandShort") },
    { id: "event", label: t("categories.eventShort") },
    { id: "commerce", label: t("categories.commerceShort") },
    { id: "exhibition", label: t("categories.exhibitionShort") },
  ];

  return (
    <div className="space-y-3 p-3 pb-6">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-foreground">
          {t("sidebarTitle")} ({TARGET_DESIGN_STARTERS.length})
        </span>
        <TargetTemplatesDialog
          campaignTitle={campaignTitle}
          onSelectStarter={onSelectStarter}
          trigger={
            <button
              type="button"
              title={t("openFullGallery")}
              className="inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <Expand className="size-3" />
              <span>{t("openFullGallery")}</span>
            </button>
          }
        />
      </div>

      {/* Compact category pills */}
      <div className="flex flex-wrap gap-1">
        {categories.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={cn(
                "h-6 rounded-md px-2 text-[10px] transition-colors",
                active
                  ? "bg-foreground font-medium text-background"
                  : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Scrollable visual template cards */}
      <div className="space-y-2.5">
        {filtered.map((st) => (
          <button
            key={st.id}
            type="button"
            onClick={() => onSelectStarter(st)}
            className="group flex w-full flex-col overflow-hidden rounded-lg border border-border bg-card text-left transition-colors hover:border-[#0d99ff]"
          >
            <TargetTemplatePreview
              starter={st}
              sampleTitle={campaignTitle}
              compact
            />
            <div className="flex items-center justify-between gap-1.5 border-t border-border px-2.5 py-2">
              <p className="truncate text-[11px] font-medium text-foreground">
                {tRoot(st.nameKey)}
              </p>
              <span className="inline-flex shrink-0 items-center gap-0.5 font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="size-2.5" />
                {st.arScoreEstimate}
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

function TargetElementMiniPreview({ type }: { type: TargetElementType }) {
  switch (type) {
    case "text":
      return (
        <div className="flex h-11 w-full items-center justify-center rounded-md bg-zinc-950/80 px-2">
          <span className="text-sm font-bold tracking-tight text-white">
            Aa Text
          </span>
        </div>
      );
    case "shape":
      return (
        <div className="flex h-11 w-full items-center justify-center gap-1.5 rounded-md bg-zinc-950/80 px-2">
          <span className="size-3.5 rounded-full bg-[#2f7cf6]" />
          <Hexagon className="size-4 fill-indigo-500/80 text-indigo-300" />
          <Star className="size-3.5 fill-amber-400 text-amber-300" />
        </div>
      );
    case "image":
      return (
        <div className="flex h-11 w-full items-center justify-center rounded-md bg-gradient-to-br from-zinc-900 to-zinc-950">
          <ImageIcon className="size-4 text-zinc-400" />
        </div>
      );
    case "qrBadge":
      return (
        <div className="flex h-11 w-full items-center justify-center rounded-md bg-zinc-950/80">
          <span className="flex items-center gap-1 rounded bg-white px-1.5 py-0.5 text-[9px] font-bold text-zinc-950">
            <QrCode className="size-3" />
            AR
          </span>
        </div>
      );
    case "divider":
      return (
        <div className="flex h-11 w-full items-center justify-center rounded-md bg-zinc-950/80 px-3">
          <div className="h-[2px] w-full rounded-full bg-gradient-to-r from-transparent via-[#2f7cf6] to-transparent" />
        </div>
      );
    case "group":
      return (
        <div className="flex h-11 w-full items-center justify-center rounded-md bg-zinc-950/80 p-1.5">
          <div className="flex h-full w-full items-center justify-center gap-1 rounded border border-dashed border-[#2f7cf6]/60 bg-[#2f7cf6]/10 text-[9px] font-medium text-blue-300">
            <Folder className="size-3" />
            <span>Group</span>
          </div>
        </div>
      );
  }
}

interface TargetElementsSidebarProps {
  onAddElement: (type: TargetElementType) => void;
}

export function TargetElementsSidebar({
  onAddElement,
}: TargetElementsSidebarProps) {
  const t = useTranslations("studio.targetDesigner");
  const tBlocks = useTranslations("studio.blocks");
  const tStudio = useTranslations("studio");

  const groups: {
    id: string;
    heading: string;
    items: { type: TargetElementType; title: string; desc: string }[];
  }[] = [
    {
      id: "basic",
      heading: tBlocks("categories.basic"),
      items: [
        {
          type: "text",
          title: t("addText"),
          desc: t("elementDescs.text"),
        },
        {
          type: "shape",
          title: t("addShape"),
          desc: t("elementDescs.shape"),
        },
        {
          type: "image",
          title: t("addImage"),
          desc: t("elementDescs.image"),
        },
        {
          type: "divider",
          title: t("addDivider"),
          desc: t("elementDescs.divider"),
        },
      ],
    },
    {
      id: "special",
      heading: tBlocks("categories.presets"),
      items: [
        {
          type: "qrBadge",
          title: t("addQrBadge"),
          desc: t("elementDescs.qrBadge"),
        },
        {
          type: "group",
          title: tStudio("createGroup"),
          desc: tStudio("blocks.types.group.description"),
        },
      ],
    },
  ];

  return (
    <div className="space-y-4 p-2.5">
      <div className="px-0.5">
        <p className="text-[11px] leading-snug text-muted-foreground">
          {t("elementsHint")}
        </p>
      </div>

      {groups.map((group) => (
        <div key={group.id} className="space-y-2">
          <h4 className="px-0.5 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
            {group.heading}
          </h4>

          <div className="grid grid-cols-2 gap-1.5">
            {group.items.map((item) => (
              <button
                key={item.type}
                type="button"
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData(TARGET_ELEMENT_DRAG_MIME, item.type);
                  e.dataTransfer.effectAllowed = "copy";
                }}
                onClick={() => onAddElement(item.type)}
                title={item.desc}
                className="group flex cursor-grab flex-col gap-1.5 rounded-lg border border-border bg-card/70 p-1.5 text-left transition-all hover:border-[#2f7cf6]/60 hover:bg-accent/50 active:cursor-grabbing"
              >
                <TargetElementMiniPreview type={item.type} />
                <span className="truncate px-0.5 text-[11px] font-medium text-foreground">
                  {item.title}
                </span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
