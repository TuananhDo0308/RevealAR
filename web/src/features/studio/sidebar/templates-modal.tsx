"use client";

import { useState } from "react";
import { Check, LayoutTemplate, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import type { TemplateDefinition, ThemePreset } from "@/types";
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
import { STUDIO_TEMPLATES } from "../templates";

interface TemplatesModalProps {
  currentTheme: ThemePreset;
  onSwitchTheme: (theme: ThemePreset, resetLayout: boolean) => void;
  trigger?: React.ReactNode;
}

function TemplateVisualStage({ tpl }: { tpl: TemplateDefinition }) {
  return (
    <div
      className="relative flex h-36 w-full items-center justify-center overflow-hidden rounded-lg border border-white/[0.08] p-3"
      style={{
        background:
          "radial-gradient(circle at 50% 40%, rgba(47,124,246,0.14), rgba(10,10,12,0.97))",
      }}
    >
      {/* Top Title Card */}
      <div
        className="absolute top-2.5 left-1/2 flex h-6 w-36 -translate-x-1/2 flex-col items-center justify-center gap-0.5 rounded-md px-2"
        style={{
          background: tpl.previewBg,
          border: `1px solid ${tpl.previewBorder}`,
        }}
      >
        <span
          className="h-1.5 w-16 rounded-full opacity-85"
          style={{ backgroundColor: tpl.previewText }}
        />
        <span
          className="h-0.5 w-10 rounded-full opacity-45"
          style={{ backgroundColor: tpl.previewText }}
        />
      </div>

      {/* Left Info Card */}
      <div
        className="absolute top-10 left-3 flex h-16 w-18 flex-col justify-center gap-1.5 rounded-md p-2"
        style={{
          background: tpl.previewBg,
          border: `1px solid ${tpl.previewBorder}`,
          transform: "perspective(220px) rotateY(14deg)",
        }}
      >
        <span
          className="h-1.5 w-9 rounded-full"
          style={{ backgroundColor: tpl.accentColor }}
        />
        <span
          className="h-1 w-12 rounded-full opacity-60"
          style={{ backgroundColor: tpl.previewText }}
        />
        <span
          className="h-1 w-10 rounded-full opacity-40"
          style={{ backgroundColor: tpl.previewText }}
        />
      </div>

      {/* Center Target Image */}
      <div className="relative h-14 w-24 overflow-hidden rounded-md border border-white/25 bg-gradient-to-br from-sky-900 via-teal-800 to-emerald-950 shadow-lg">
        <span className="absolute top-1 left-1 h-2 w-2 border-t border-l border-white/80" />
        <span className="absolute top-1 right-1 h-2 w-2 border-t border-r border-white/80" />
        <span className="absolute bottom-1 left-1 h-2 w-2 border-b border-l border-white/80" />
        <span className="absolute right-1 bottom-1 h-2 w-2 border-r border-b border-white/80" />
      </div>

      {/* Right CTA Card */}
      <div
        className="absolute top-10 right-3 flex h-16 w-18 flex-col justify-between rounded-md p-2"
        style={{
          background: tpl.previewBg,
          border: `1px solid ${tpl.previewBorder}`,
          transform: "perspective(220px) rotateY(-14deg)",
        }}
      >
        <div className="space-y-1">
          <span
            className="block h-1 w-10 rounded-full opacity-70"
            style={{ backgroundColor: tpl.previewText }}
          />
          <span
            className="block h-1 w-8 rounded-full opacity-40"
            style={{ backgroundColor: tpl.previewText }}
          />
        </div>
        <span
          className="block h-3.5 w-full rounded"
          style={{ backgroundColor: tpl.accentColor }}
        />
      </div>

      {/* Bottom Badge */}
      <div
        className="absolute bottom-2.5 left-1/2 h-4 w-16 -translate-x-1/2 rounded-full shadow"
        style={{ backgroundColor: tpl.accentColor }}
      />
    </div>
  );
}

export function TemplatesModal({
  currentTheme,
  onSwitchTheme,
  trigger,
}: TemplatesModalProps) {
  const t = useTranslations("studio.templatesPanel");
  const tRoot = useTranslations();
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          trigger ? (
            (trigger as React.ReactElement)
          ) : (
            <Button
              variant="outline"
              size="sm"
              className="h-8 w-full justify-center gap-1.5 text-xs"
            />
          )
        }
      >
        {!trigger ? (
          <>
            <LayoutTemplate className="size-3.5" />
            <span>{t("templatesTitle")}</span>
          </>
        ) : null}
      </DialogTrigger>

      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("templatesTitle")}</DialogTitle>
          <DialogDescription>{t("applyLayoutHint")}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 pt-1 sm:grid-cols-2">
          {STUDIO_TEMPLATES.map((tpl) => {
            const active = currentTheme === tpl.id;
            return (
              <div
                key={tpl.id}
                className={cn(
                  "flex flex-col gap-3 rounded-xl border p-3 transition-colors",
                  active
                    ? "border-[#2f7cf6] bg-[#2f7cf6]/8"
                    : "border-white/[0.08] bg-white/[0.02] hover:border-white/[0.16]",
                )}
              >
                <TemplateVisualStage tpl={tpl} />

                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {tRoot(tpl.nameKey)}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                      {tRoot(tpl.descriptionKey)}
                    </p>
                  </div>
                  {active ? (
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#2f7cf6] text-white">
                      <Check className="size-3" />
                    </span>
                  ) : null}
                </div>

                <div className="mt-auto grid grid-cols-2 gap-2 pt-1">
                  <Button
                    size="sm"
                    variant="secondary"
                    className="h-8 text-xs"
                    onClick={() => {
                      onSwitchTheme(tpl.id, false);
                      setOpen(false);
                    }}
                  >
                    {t("switchTheme")}
                  </Button>
                  <Button
                    size="sm"
                    className="h-8 bg-[#2f7cf6] text-xs text-white hover:bg-[#256be0]"
                    onClick={() => {
                      onSwitchTheme(tpl.id, true);
                      setOpen(false);
                    }}
                  >
                    <Sparkles className="size-3.5" />
                    {t("applyLayout")}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
