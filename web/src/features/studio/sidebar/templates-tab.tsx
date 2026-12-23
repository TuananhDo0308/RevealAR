"use client";

import { useTranslations } from "next-intl";
import type { ThemePreset } from "@/types";
import { STUDIO_TEMPLATES } from "../templates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

interface TemplatesTabProps {
  currentTheme: ThemePreset;
  accentColor: string;
  onChangeAccent: (color: string) => void;
  onSwitchTheme: (theme: ThemePreset, resetLayout: boolean) => void;
}

export function TemplatesTab({
  currentTheme,
  accentColor,
  onChangeAccent,
  onSwitchTheme,
}: TemplatesTabProps) {
  const t = useTranslations("studio.templatesPanel");
  const tRoot = useTranslations();

  return (
    <div className="space-y-4 p-3">
      <div className="space-y-2">
        <Label className="text-xs">{t("accentColor")}</Label>
        <div className="flex items-center gap-2">
          <input
            type="color"
            className="h-8 w-10 cursor-pointer rounded border bg-transparent p-0.5"
            value={accentColor}
            onChange={(e) => onChangeAccent(e.target.value)}
          />
          <Input
            value={accentColor}
            onChange={(e) => onChangeAccent(e.target.value)}
          />
        </div>
      </div>

      <Separator />

      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold">{t("heading")}</h3>
        {STUDIO_TEMPLATES.map((tpl) => {
          const isCurrent = currentTheme === tpl.id;
          return (
            <div
              key={tpl.id}
              className={`rounded-lg border p-2.5 transition-colors ${
                isCurrent ? "border-primary bg-primary/5" : ""
              }`}
            >
              <div
                className="mb-2 flex h-12 items-center justify-between rounded-md px-3 text-xs font-semibold"
                style={{
                  background: tpl.previewBg,
                  color: tpl.previewText,
                  border: `1px solid ${tpl.previewBorder}`,
                }}
              >
                <span>{tRoot(tpl.nameKey)}</span>
                <span
                  className="size-3 rounded-full"
                  style={{ backgroundColor: tpl.accentColor }}
                />
              </div>
              <p className="text-[11px] text-muted-foreground">
                {tRoot(tpl.descriptionKey)}
              </p>
              <div className="mt-2 flex gap-1.5">
                <Button
                  size="xs"
                  variant={isCurrent ? "secondary" : "outline"}
                  className="flex-1"
                  onClick={() => onSwitchTheme(tpl.id, false)}
                >
                  {t("switchTheme")}
                </Button>
                <Button
                  size="xs"
                  variant="ghost"
                  title={t("applyLayoutHint")}
                  onClick={() => onSwitchTheme(tpl.id, true)}
                >
                  {t("applyLayout")}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
