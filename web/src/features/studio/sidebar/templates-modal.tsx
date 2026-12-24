"use client";

import { useState } from "react";
import { Check, LayoutTemplate, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ThemePreset } from "@/types";
import { TemplateVisualPreview } from "@/components/dashboard/template-visual-preview";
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

      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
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
                  "group flex flex-col overflow-hidden rounded-xl border bg-card transition-colors",
                  active
                    ? "border-[#0d99ff] ring-1 ring-[#0d99ff]/30"
                    : "border-border hover:border-foreground/25",
                )}
              >
                <TemplateVisualPreview tpl={tpl} />

                <div className="flex flex-1 flex-col gap-3 border-t border-border p-3">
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
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#0d99ff] text-white">
                        <Check className="size-3" />
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-auto grid grid-cols-2 gap-2">
                    <Button
                      size="sm"
                      variant="outline"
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
                      className="h-8 bg-[#0d99ff] text-xs text-white hover:bg-[#0b87e3]"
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
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
