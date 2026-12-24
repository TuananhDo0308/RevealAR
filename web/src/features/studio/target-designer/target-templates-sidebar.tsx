"use client";

import { useMemo, useState } from "react";
import {
  CopyPlus,
  Expand,
  Image as ImageIcon,
  Minus,
  QrCode,
  ShieldCheck,
  Square,
  Trash2,
  Type,
} from "lucide-react";
import { useTranslations } from "next-intl";
import {
  TARGET_DESIGN_STARTERS,
  type TargetDesignStarter,
} from "@/constants/target-designer";
import type {
  TargetDesign,
  TargetElement,
  TargetElementType,
  TargetTemplateCategory,
} from "@/types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { TargetTemplatePreview } from "./target-template-preview";
import { TargetTemplatesDialog } from "./target-templates-dialog";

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
              <div className="min-w-0">
                <p className="truncate text-[11px] font-medium text-foreground">
                  {tRoot(st.nameKey)}
                </p>
              </div>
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

function elementIcon(type: TargetElement["type"]) {
  switch (type) {
    case "text":
      return Type;
    case "shape":
      return Square;
    case "image":
      return ImageIcon;
    case "qrBadge":
      return QrCode;
    case "divider":
      return Minus;
  }
}

interface TargetLayersSidebarProps {
  design: TargetDesign;
  selectedElementId: string | null;
  onSelectElement: (id: string | null) => void;
  onDuplicateElement: (id: string) => void;
  onDeleteElement: (id: string) => void;
}

export function TargetLayersSidebar({
  design,
  selectedElementId,
  onSelectElement,
  onDuplicateElement,
  onDeleteElement,
}: TargetLayersSidebarProps) {
  const t = useTranslations("studio.targetDesigner");
  const tCommon = useTranslations("common");

  return (
    <div className="space-y-2 p-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-foreground">
          {t("layersHeading", { count: design.elements.length })}
        </span>
      </div>

      {design.elements.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-3 text-center text-[11px] text-muted-foreground">
          {t("layersEmpty")}
        </p>
      ) : (
        <div className="space-y-0.5">
          {[...design.elements].reverse().map((el) => {
            const Icon = elementIcon(el.type);
            const selected = el.id === selectedElementId;
            return (
              <div
                key={el.id}
                onClick={() => onSelectElement(el.id)}
                className={cn(
                  "group flex h-8 cursor-pointer items-center gap-2 rounded-md px-2 text-xs transition-colors",
                  selected
                    ? "bg-[#0d99ff]/15 font-medium text-[#0d99ff]"
                    : "text-foreground/85 hover:bg-muted/70",
                )}
              >
                <Icon className="size-3.5 shrink-0 opacity-75" />
                <span className="min-w-0 flex-1 truncate">{el.label}</span>
                <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    title={tCommon("duplicate")}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDuplicateElement(el.id);
                    }}
                  >
                    <CopyPlus className="size-3" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    title={tCommon("delete")}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteElement(el.id);
                    }}
                  >
                    <Trash2 className="size-3 text-destructive" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface TargetElementsSidebarProps {
  onAddElement: (type: TargetElementType) => void;
}

export function TargetElementsSidebar({
  onAddElement,
}: TargetElementsSidebarProps) {
  const t = useTranslations("studio.targetDesigner");

  const items: {
    type: TargetElementType;
    icon: typeof Type;
    title: string;
    desc: string;
  }[] = [
    {
      type: "text",
      icon: Type,
      title: t("addText"),
      desc: t("elementDescs.text"),
    },
    {
      type: "shape",
      icon: Square,
      title: t("addShape"),
      desc: t("elementDescs.shape"),
    },
    {
      type: "image",
      icon: ImageIcon,
      title: t("addImage"),
      desc: t("elementDescs.image"),
    },
    {
      type: "qrBadge",
      icon: QrCode,
      title: t("addQrBadge"),
      desc: t("elementDescs.qrBadge"),
    },
    {
      type: "divider",
      icon: Minus,
      title: t("addDivider"),
      desc: t("elementDescs.divider"),
    },
  ];

  return (
    <div className="space-y-3 p-3">
      <div>
        <span className="text-[11px] font-semibold text-foreground">
          {t("elementsTitle")}
        </span>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          {t("elementsHint")}
        </p>
      </div>

      <div className="space-y-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.type}
              type="button"
              onClick={() => onAddElement(item.type)}
              className="flex w-full items-start gap-2.5 rounded-lg border border-border bg-card p-2.5 text-left transition-colors hover:border-[#0d99ff] hover:bg-accent/40"
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                <Icon className="size-3.5" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium text-foreground">
                  {item.title}
                </p>
                <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                  {item.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
