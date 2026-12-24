"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ThemePreset } from "@/types";
import { STUDIO_TEMPLATES } from "@/features/studio/templates";
import { cn } from "@/lib/utils";
import { TemplateVisualPreview } from "./template-visual-preview";

type TemplateCategory = "all" | "exhibition" | "commerce" | "brand";

const TEMPLATE_CATEGORY_MAP: Record<ThemePreset, Exclude<TemplateCategory, "all">> = {
  visionos: "exhibition",
  heritage: "exhibition",
  minimal: "brand",
  product: "commerce",
  menu: "commerce",
  event: "brand",
  businessCard: "brand",
  realEstate: "commerce",
};

interface TemplatesGalleryProps {
  onSelectTemplate: (theme: ThemePreset) => void;
}

export function TemplatesGallery({ onSelectTemplate }: TemplatesGalleryProps) {
  const t = useTranslations("dashboard.templatesSection");
  const tRoot = useTranslations();
  const [category, setCategory] = useState<TemplateCategory>("all");

  const categories: { id: TemplateCategory; label: string }[] = [
    { id: "all", label: t("categories.all") },
    { id: "exhibition", label: t("categories.exhibition") },
    { id: "commerce", label: t("categories.commerce") },
    { id: "brand", label: t("categories.brand") },
  ];

  const visibleTemplates =
    category === "all"
      ? STUDIO_TEMPLATES
      : STUDIO_TEMPLATES.filter((tpl) => TEMPLATE_CATEGORY_MAP[tpl.id] === category);

  return (
    <div className="space-y-5">
      {/* Category Filter Pills */}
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

      {/* Figma-style Bordered Template Cards with Spatial AR Preview */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {visibleTemplates.map((tpl) => (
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
                className="mt-0.5 size-2.5 shrink-0 rounded-full"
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
    </div>
  );
}
