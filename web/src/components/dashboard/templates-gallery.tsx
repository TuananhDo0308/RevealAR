"use client";

import { ArrowUpRight, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ThemePreset } from "@/db/schema";
import { STUDIO_TEMPLATES } from "@/features/studio/templates";

interface TemplatesGalleryProps {
  onSelectTemplate: (theme: ThemePreset) => void;
}

export function TemplatesGallery({ onSelectTemplate }: TemplatesGalleryProps) {
  const t = useTranslations("dashboard.templatesSection");
  const tRoot = useTranslations();

  return (
    <div className="grid gap-x-5 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {STUDIO_TEMPLATES.map((tpl) => (
        <button
          key={tpl.id}
          type="button"
          onClick={() => onSelectTemplate(tpl.id)}
          className="group flex flex-col text-left"
        >
          <div
            className="relative flex aspect-[16/10] w-full flex-col justify-between overflow-hidden rounded-xl border border-white/[0.07] p-4 transition-all duration-200 group-hover:border-white/20"
            style={{
              background: tpl.previewBg,
              color: tpl.previewText,
            }}
          >
            <div className="flex items-center justify-between">
              <span
                className="inline-flex size-6 items-center justify-center rounded-md border border-white/15 bg-black/35 backdrop-blur-sm"
                style={{ color: tpl.accentColor }}
              >
                <Sparkles className="size-3.5" />
              </span>
              <span className="inline-flex translate-y-1 items-center gap-1 rounded-md bg-black/75 px-2 py-1 text-[11px] font-medium text-white opacity-0 transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
                {t("useTemplate")}
                <ArrowUpRight className="size-3" />
              </span>
            </div>

            <div
              className="rounded-lg px-3 py-2 backdrop-blur-md"
              style={{
                border: `1px solid ${tpl.previewBorder}`,
                background: "rgba(0,0,0,0.22)",
              }}
            >
              <p className="truncate text-xs font-semibold">
                {tRoot(tpl.nameKey)}
              </p>
              <p className="mt-0.5 line-clamp-1 text-[11px] opacity-75">
                {tRoot(tpl.descriptionKey)}
              </p>
            </div>
          </div>

          <div className="mt-2.5 px-0.5">
            <p className="truncate text-[13px] font-medium text-foreground">
              {tRoot(tpl.nameKey)}
            </p>
            <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
              {tRoot(tpl.descriptionKey)}
            </p>
          </div>
        </button>
      ))}
    </div>
  );
}
