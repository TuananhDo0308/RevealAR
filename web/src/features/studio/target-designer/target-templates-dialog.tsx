"use client";

import { useMemo, useState } from "react";
import { LayoutTemplate, ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  TARGET_ASPECT_PRESETS,
  TARGET_DESIGN_STARTERS,
  type TargetDesignStarter,
} from "@/constants/target-designer";
import type { TargetAspectPresetId, TargetTemplateCategory } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { TargetTemplatePreview } from "./target-template-preview";

interface TargetTemplatesDialogProps {
  campaignTitle: string;
  onSelectStarter: (starter: TargetDesignStarter) => void;
  trigger?: React.ReactElement;
}

export function TargetTemplatesDialog({
  campaignTitle,
  onSelectStarter,
  trigger,
}: TargetTemplatesDialogProps) {
  const t = useTranslations("studio.targetDesigner");
  const tRoot = useTranslations();

  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<"all" | TargetTemplateCategory>(
    "all",
  );
  const [ratio, setRatio] = useState<"all" | TargetAspectPresetId>("all");

  const filtered = useMemo(
    () =>
      TARGET_DESIGN_STARTERS.filter((st) => {
        if (category !== "all" && st.category !== category) return false;
        if (ratio !== "all" && st.aspectId !== ratio) return false;
        return true;
      }),
    [category, ratio],
  );

  const categories: { id: "all" | TargetTemplateCategory; label: string }[] = [
    { id: "all", label: t("categories.all") },
    { id: "brand", label: t("categories.brand") },
    { id: "event", label: t("categories.event") },
    { id: "commerce", label: t("categories.commerce") },
    { id: "exhibition", label: t("categories.exhibition") },
  ];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? (
        <DialogTrigger render={trigger} />
      ) : (
        <DialogTrigger
          render={
            <button
              type="button"
              className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium text-foreground transition-colors hover:bg-accent"
            />
          }
        >
          <LayoutTemplate className="size-3.5 text-muted-foreground" />
          <span>{t("starterButton")}</span>
          <span className="rounded bg-muted px-1 font-mono text-[10px] text-muted-foreground">
            {TARGET_DESIGN_STARTERS.length}
          </span>
        </DialogTrigger>
      )}

      <DialogContent className="flex max-h-[86vh] flex-col overflow-hidden sm:max-w-4xl">
        <DialogHeader className="shrink-0">
          <DialogTitle>{t("galleryTitle")}</DialogTitle>
          <DialogDescription>{t("gallerySubtitle")}</DialogDescription>
        </DialogHeader>

        {/* Filter Bar: Category Tabs + Aspect Ratio Chips */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <div className="flex flex-wrap items-center gap-1">
            {categories.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={cn(
                    "h-7 rounded-md px-2.5 text-xs transition-colors",
                    active
                      ? "bg-foreground font-medium text-background"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-center rounded-md bg-muted/70 p-0.5">
            <button
              type="button"
              onClick={() => setRatio("all")}
              className={cn(
                "h-6 rounded px-2 font-mono text-[10px] font-medium transition-colors",
                ratio === "all"
                  ? "bg-background text-foreground shadow-2xs dark:bg-white/[0.14]"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t("allRatios")}
            </button>
            {TARGET_ASPECT_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setRatio(p.id)}
                className={cn(
                  "h-6 rounded px-2 font-mono text-[10px] font-medium transition-colors",
                  ratio === p.id
                    ? "bg-background text-foreground shadow-2xs dark:bg-white/[0.14]"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {p.ratioLabel}
              </button>
            ))}
          </div>
        </div>

        {/* Visual Template Grid */}
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <div className="flex h-44 items-center justify-center text-xs text-muted-foreground">
              {t("noMatchingTemplates")}
            </div>
          ) : (
            <div className="grid gap-3.5 py-2 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((st) => (
                <div
                  key={st.id}
                  className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-foreground/30"
                >
                  <TargetTemplatePreview
                    starter={st}
                    sampleTitle={campaignTitle}
                  />

                  <div className="flex flex-1 flex-col gap-2.5 border-t border-border p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-foreground">
                          {tRoot(st.nameKey)}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
                          {tRoot(st.descriptionKey)}
                        </p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-0.5 rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                        <ShieldCheck className="size-2.5" />
                        {st.arScoreEstimate}
                      </span>
                    </div>

                    <Button
                      type="button"
                      size="sm"
                      className="mt-auto h-7 w-full bg-[#0d99ff] text-[11px] font-medium text-white hover:bg-[#0b87e3]"
                      onClick={() => {
                        onSelectStarter(st);
                        setOpen(false);
                      }}
                    >
                      {t("useTemplate")}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
