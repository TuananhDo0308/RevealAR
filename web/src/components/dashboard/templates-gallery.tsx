"use client";

import { useState } from "react";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  TARGET_DESIGN_STARTERS,
  type TargetDesignStarter,
} from "@/constants/target-designer";
import type { TargetTemplateCategory, ThemePreset } from "@/types";
import { STUDIO_TEMPLATES } from "@/features/studio/templates";
import { TargetTemplatePreview } from "@/features/studio/target-designer/target-template-preview";
import { cn } from "@/lib/utils";
import { TemplateVisualPreview } from "./template-visual-preview";

type ScenarioCategory = "all" | TargetTemplateCategory;
type GalleryScope = "all" | "targets" | "spatial";

const AR_TEMPLATE_CATEGORY_MAP: Record<ThemePreset, TargetTemplateCategory> = {
  visionos: "exhibition",
  heritage: "exhibition",
  minimal: "brand",
  product: "commerce",
  menu: "commerce",
  event: "event",
  businessCard: "brand",
  realEstate: "commerce",
};

interface TemplatesGalleryProps {
  onSelectTemplate: (theme: ThemePreset) => void;
  onSelectTargetTemplate?: (starter: TargetDesignStarter) => void;
}

export function TemplatesGallery({
  onSelectTemplate,
  onSelectTargetTemplate,
}: TemplatesGalleryProps) {
  const t = useTranslations("dashboard.templatesSection");
  const tTarget = useTranslations("studio.targetDesigner");
  const tRoot = useTranslations();

  const [scope, setScope] = useState<GalleryScope>("all");
  const [category, setCategory] = useState<ScenarioCategory>("all");

  const categories: { id: ScenarioCategory; label: string }[] = [
    { id: "all", label: t("categories.all") },
    { id: "commerce", label: t("categories.commerce") },
    { id: "brand", label: t("categories.brand") },
    { id: "event", label: t("categories.event") },
    { id: "exhibition", label: t("categories.exhibition") },
  ];

  const visibleTargets =
    category === "all"
      ? TARGET_DESIGN_STARTERS
      : TARGET_DESIGN_STARTERS.filter((st) => st.category === category);

  const visibleSpatial =
    category === "all"
      ? STUDIO_TEMPLATES
      : STUDIO_TEMPLATES.filter(
          (tpl) => AR_TEMPLATE_CATEGORY_MAP[tpl.id] === category,
        );

  return (
    <div className="space-y-6">
      {/* Scope Switcher + Scenario Category Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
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

        <div className="inline-flex items-center rounded-lg border border-border bg-muted/50 p-0.5">
          {(
            [
              { id: "all", label: t("scopes.all") },
              { id: "targets", label: t("scopes.targets") },
              { id: "spatial", label: t("scopes.spatial") },
            ] as const
          ).map((item) => {
            const active = scope === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setScope(item.id)}
                className={cn(
                  "h-6 rounded-md px-2.5 text-[11px] font-medium transition-colors",
                  active
                    ? "bg-background text-foreground shadow-2xs dark:bg-white/[0.12]"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Section 1: Complete Scenarios & Print Target Templates (10) */}
      {scope !== "spatial" && visibleTargets.length > 0 ? (
        <section className="space-y-3">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                {t("targetSectionTitle")}
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t("targetSectionSubtitle")}
              </p>
            </div>
            <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
              {visibleTargets.length}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleTargets.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() =>
                  onSelectTargetTemplate
                    ? onSelectTargetTemplate(st)
                    : onSelectTemplate(st.pairedTheme)
                }
                className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card text-left transition-colors hover:border-foreground/25"
              >
                <div className="relative w-full">
                  <TargetTemplatePreview starter={st} />
                  <span className="pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded bg-background/85 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-600 ring-1 ring-border backdrop-blur-xs dark:text-emerald-400">
                    <ShieldCheck className="size-2.5" />
                    AR {st.arScoreEstimate}
                  </span>
                  <span className="pointer-events-none absolute right-2.5 bottom-2.5 inline-flex translate-y-1 items-center gap-1 rounded-md bg-black/75 px-2 py-1 text-[11px] font-medium text-white opacity-0 backdrop-blur-sm transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
                    {tTarget("useTemplate")}
                    <ArrowUpRight className="size-3" />
                  </span>
                </div>

                <div className="flex items-start gap-2.5 border-t border-border px-3 py-2.5">
                  <span
                    className="mt-1 size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: st.accentColor }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-foreground">
                      {tRoot(st.nameKey)}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
                      {tRoot(st.descriptionKey)}
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {/* Section 2: Spatial 3D AR Card Layouts (8) */}
      {scope !== "targets" && visibleSpatial.length > 0 ? (
        <section className="space-y-3">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                {t("spatialSectionTitle")}
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t("spatialSectionSubtitle")}
              </p>
            </div>
            <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
              {visibleSpatial.length}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleSpatial.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onSelectTemplate(tpl.id)}
                className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card text-left transition-colors hover:border-foreground/25"
              >
                <div className="relative w-full">
                  <TemplateVisualPreview tpl={tpl} />
                  <span className="pointer-events-none absolute top-2.5 right-2.5 inline-flex translate-y-1 items-center gap-1 rounded-md bg-black/75 px-2 py-1 text-[11px] font-medium text-white opacity-0 backdrop-blur-sm transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
                    {t("useTemplate")}
                    <ArrowUpRight className="size-3" />
                  </span>
                </div>

                <div className="flex items-start gap-2.5 border-t border-border px-3 py-2.5">
                  <span
                    className="mt-1 size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: tpl.accentColor }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-foreground">
                      {tRoot(tpl.nameKey)}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
                      {tRoot(tpl.descriptionKey)}
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
