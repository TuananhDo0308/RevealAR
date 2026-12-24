"use client";

import { useState } from "react";
import { ArrowUpRight, Loader2, ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  TARGET_DESIGN_STARTERS,
  type TargetDesignStarter,
} from "@/constants/target-designer";
import type { TargetTemplateCategory } from "@/types";
import { getTemplateById } from "@/features/studio/templates";
import { cn } from "@/lib/utils";
import { TemplateVisualPreview } from "./template-visual-preview";

type ScenarioCategory = "all" | TargetTemplateCategory;

interface TemplatesGalleryProps {
  creatingId?: string | null;
  onSelectScenario: (starter: TargetDesignStarter) => void;
}

export function TemplatesGallery({
  creatingId = null,
  onSelectScenario,
}: TemplatesGalleryProps) {
  const t = useTranslations("dashboard.templatesSection");
  const tRoot = useTranslations();

  const [category, setCategory] = useState<ScenarioCategory>("all");

  const categories: { id: ScenarioCategory; label: string }[] = [
    { id: "all", label: t("categories.all") },
    { id: "commerce", label: t("categories.commerce") },
    { id: "brand", label: t("categories.brand") },
    { id: "event", label: t("categories.event") },
    { id: "exhibition", label: t("categories.exhibition") },
  ];

  const visibleScenarios =
    category === "all"
      ? TARGET_DESIGN_STARTERS
      : TARGET_DESIGN_STARTERS.filter((st) => st.category === category);

  return (
    <div className="space-y-5">
      {/* Header Subtitle + Scenario Category Filter Pills */}
      <div className="space-y-3">
        <p className="text-xs text-muted-foreground">
          {t("targetSectionSubtitle")}
        </p>

        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={cn(
                  "h-7 rounded-md px-2.5 text-xs font-medium transition-colors",
                  active
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Unified Complete AR Scenario Cards (Real Target Artwork + Floating 3D AR Cards) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {visibleScenarios.map((st) => {
          const pairedTpl = getTemplateById(st.pairedTheme);
          const isCreating = creatingId === st.id;
          return (
            <button
              key={st.id}
              type="button"
              disabled={creatingId !== null}
              onClick={() => onSelectScenario(st)}
              className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card text-left transition-colors hover:border-foreground/30 disabled:pointer-events-none disabled:opacity-65"
            >
              <div className="relative w-full">
                <TemplateVisualPreview tpl={pairedTpl} targetStarter={st} />

                {/* Hover / Creating Action Pill */}
                <span
                  className={cn(
                    "pointer-events-none absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md bg-black/80 px-2 py-1 text-[11px] font-medium text-white backdrop-blur-sm transition-all duration-150",
                    isCreating
                      ? "translate-y-0 opacity-100"
                      : "translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100",
                  )}
                >
                  {isCreating ? (
                    <>
                      <Loader2 className="size-3 animate-spin" />
                      <span>{t("creatingInstant")}</span>
                    </>
                  ) : (
                    <>
                      <span>{t("useTemplate")}</span>
                      <ArrowUpRight className="size-3" />
                    </>
                  )}
                </span>
              </div>

              <div className="flex flex-col gap-1 border-t border-border px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: st.accentColor }}
                    />
                    <p className="truncate text-[13px] font-medium text-foreground">
                      {tRoot(st.nameKey)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <span className="rounded bg-muted px-1 py-0.5 font-mono text-[9px] font-medium text-muted-foreground">
                      {st.ratioLabel}
                    </span>
                    <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/10 px-1 py-0.5 font-mono text-[9px] font-medium text-emerald-600 dark:text-emerald-400">
                      <ShieldCheck className="size-2.5" />
                      {st.arScoreEstimate}
                    </span>
                  </div>
                </div>
                <p className="line-clamp-1 text-[11px] text-muted-foreground">
                  {tRoot(st.descriptionKey)}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
