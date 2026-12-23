"use client";

import { useTranslations } from "next-intl";
import type {
  CampaignFontFamily,
  CampaignSettings,
  CardSurfaceStyle,
  ThemePreset,
} from "@/types";
import { ColorPicker } from "@/components/ui/color-picker";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import { TemplatesModal } from "./templates-modal";

interface TemplatesTabProps {
  settings: CampaignSettings;
  onUpdateSettings: (patch: Partial<CampaignSettings>) => void;
  onSwitchTheme: (theme: ThemePreset, resetLayout: boolean) => void;
}

export function TemplatesTab({
  settings,
  onUpdateSettings,
  onSwitchTheme,
}: TemplatesTabProps) {
  const t = useTranslations("studio.templatesPanel");
  const tRoot = useTranslations();

  const fontFamily: CampaignFontFamily = settings.fontFamily ?? "sans";
  const headingWeight = settings.headingWeight ?? "bold";
  const surfaceStyle: CardSurfaceStyle = settings.surfaceStyle ?? "glass";
  const defaultRadius = settings.defaultRadius ?? 16;

  return (
    <div className="space-y-4 p-3">
      {/* Templates Modal Trigger Card */}
      <div className="space-y-2 rounded-xl border border-white/[0.08] bg-white/[0.02] p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
            {t("templatesTitle")}
          </span>
          <span className="truncate rounded-md bg-[#2f7cf6]/15 px-1.5 py-0.5 text-[10px] font-medium text-blue-300">
            {tRoot(`templates.${settings.theme}.name`)}
          </span>
        </div>
        <p className="text-[11px] leading-snug text-muted-foreground">
          {t("applyLayoutHint")}
        </p>
        <TemplatesModal
          currentTheme={settings.theme}
          onSwitchTheme={onSwitchTheme}
        />
      </div>

      <Separator className="bg-white/[0.06]" />

      {/* Global Theme Customizer */}
      <div className="space-y-3.5">
        <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
          {t("themeStyleTitle")}
        </span>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">
            {t("accentColor")}
          </Label>
          <ColorPicker
            value={settings.accentColor}
            onChange={(accentColor) => onUpdateSettings({ accentColor })}
            align="start"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">
            {t("fontFamily")}
          </Label>
          <Select
            value={fontFamily}
            onValueChange={(v) =>
              onUpdateSettings({ fontFamily: v as CampaignFontFamily })
            }
          >
            <SelectTrigger className="h-8 w-full text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="sans">{t("fonts.sans")}</SelectItem>
              <SelectItem value="heading">{t("fonts.heading")}</SelectItem>
              <SelectItem value="serif">{t("fonts.serif")}</SelectItem>
              <SelectItem value="mono">{t("fonts.mono")}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">
            {t("headingWeight")}
          </Label>
          <div className="grid grid-cols-3 gap-1 rounded-lg border border-white/[0.06] bg-white/[0.03] p-0.5">
            {(["semibold", "bold", "extrabold"] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => onUpdateSettings({ headingWeight: w })}
                className={cn(
                  "h-7 rounded-md text-[11px] transition-colors",
                  headingWeight === w
                    ? "bg-[#2f7cf6] font-medium text-white"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {w === "semibold" ? "Semi" : w === "bold" ? "Bold" : "Extra"}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">
            {t("surfaceStyle")}
          </Label>
          <div className="grid grid-cols-3 gap-1 rounded-lg border border-white/[0.06] bg-white/[0.03] p-0.5">
            {(["glass", "solid", "outline"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onUpdateSettings({ surfaceStyle: s })}
                className={cn(
                  "h-7 rounded-md text-[11px] transition-colors",
                  surfaceStyle === s
                    ? "bg-[#2f7cf6] font-medium text-white"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t(`surfaces.${s}`)}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <Label className="text-xs text-muted-foreground">
              {t("defaultRadius")}
            </Label>
            <span className="font-mono text-[11px] text-muted-foreground">
              {defaultRadius}px
            </span>
          </div>
          <Slider
            min={0}
            max={32}
            step={2}
            value={[defaultRadius]}
            onValueChange={(v) => {
              const next = typeof v === "number" ? v : (v[0] ?? 16);
              onUpdateSettings({ defaultRadius: next });
            }}
          />
        </div>
      </div>
    </div>
  );
}
