"use client";

import { Check, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import type {
  CampaignFontFamily,
  CampaignSettings,
  CardSurfaceStyle,
  TemplateDefinition,
  ThemePreset,
} from "@/types";
import { Button } from "@/components/ui/button";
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
import { STUDIO_TEMPLATES } from "../templates";

interface TemplatesTabProps {
  settings: CampaignSettings;
  onUpdateSettings: (patch: Partial<CampaignSettings>) => void;
  onSwitchTheme: (theme: ThemePreset, resetLayout: boolean) => void;
}

function TemplateVisualMiniStage({ tpl }: { tpl: TemplateDefinition }) {
  return (
    <div
      className="relative flex h-24 w-full items-center justify-center overflow-hidden rounded-lg border border-white/[0.08] p-2"
      style={{
        background:
          "radial-gradient(circle at 50% 40%, rgba(47,124,246,0.12), rgba(10,10,12,0.96))",
      }}
    >
      {/* Top Miniature Title Card */}
      <div
        className="absolute top-1.5 left-1/2 flex h-4 w-24 -translate-x-1/2 items-center justify-center rounded px-1.5"
        style={{
          background: tpl.previewBg,
          border: `1px solid ${tpl.previewBorder}`,
        }}
      >
        <span
          className="h-1 w-12 rounded-full opacity-80"
          style={{ backgroundColor: tpl.previewText }}
        />
      </div>

      {/* Left Miniature Info Card */}
      <div
        className="absolute top-7 left-2 flex h-11 w-12 flex-col justify-center gap-1 rounded p-1.5"
        style={{
          background: tpl.previewBg,
          border: `1px solid ${tpl.previewBorder}`,
          transform: "perspective(180px) rotateY(14deg)",
        }}
      >
        <span
          className="h-1 w-6 rounded-full"
          style={{ backgroundColor: tpl.accentColor }}
        />
        <span
          className="h-0.5 w-8 rounded-full opacity-60"
          style={{ backgroundColor: tpl.previewText }}
        />
        <span
          className="h-0.5 w-7 rounded-full opacity-40"
          style={{ backgroundColor: tpl.previewText }}
        />
      </div>

      {/* Center Target Image Miniature */}
      <div className="relative h-10 w-16 overflow-hidden rounded border border-white/25 bg-gradient-to-br from-sky-900 via-teal-800 to-emerald-950 shadow-md">
        <span className="absolute top-0.5 left-0.5 h-1.5 w-1.5 border-t border-l border-white/80" />
        <span className="absolute right-0.5 bottom-0.5 h-1.5 w-1.5 border-r border-b border-white/80" />
      </div>

      {/* Right Miniature CTA Card */}
      <div
        className="absolute top-7 right-2 flex h-11 w-12 flex-col justify-between rounded p-1.5"
        style={{
          background: tpl.previewBg,
          border: `1px solid ${tpl.previewBorder}`,
          transform: "perspective(180px) rotateY(-14deg)",
        }}
      >
        <span
          className="h-0.5 w-7 rounded-full opacity-65"
          style={{ backgroundColor: tpl.previewText }}
        />
        <span
          className="h-2.5 w-full rounded-[3px]"
          style={{ backgroundColor: tpl.accentColor }}
        />
      </div>

      {/* Bottom Miniature Badge */}
      <div
        className="absolute bottom-1.5 left-1/2 h-3 w-12 -translate-x-1/2 rounded-full"
        style={{ backgroundColor: tpl.accentColor }}
      />
    </div>
  );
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
      {/* Section 1: Global Theme Customizer */}
      <div className="space-y-3">
        <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
          {t("themeStyleTitle")}
        </span>

        {/* Accent Color Picker (shadcn) */}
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

        {/* Global Font Family */}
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

        {/* Heading Weight */}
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
                  "h-7 rounded-md text-[11px] capitalize transition-colors",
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

        {/* Card Surface Material */}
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

        {/* Default Card Corner Radius */}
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

      <Separator className="bg-white/[0.06]" />

      {/* Section 2: Visual Templates Showcase */}
      <div className="space-y-2.5">
        <div>
          <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
            {t("templatesTitle")}
          </span>
          <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground/80">
            {t("applyLayoutHint")}
          </p>
        </div>

        <div className="space-y-3">
          {STUDIO_TEMPLATES.map((tpl) => {
            const active = settings.theme === tpl.id;
            return (
              <div
                key={tpl.id}
                className={cn(
                  "space-y-2 rounded-xl border p-2 transition-colors",
                  active
                    ? "border-[#2f7cf6] bg-[#2f7cf6]/8"
                    : "border-white/[0.07] bg-white/[0.02]",
                )}
              >
                <TemplateVisualMiniStage tpl={tpl} />

                <div className="flex items-center justify-between gap-2 px-0.5">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-foreground">
                      {tRoot(tpl.nameKey)}
                    </p>
                    <p className="line-clamp-1 text-[10px] text-muted-foreground">
                      {tRoot(tpl.descriptionKey)}
                    </p>
                  </div>
                  {active ? (
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#2f7cf6] text-white">
                      <Check className="size-3" />
                    </span>
                  ) : null}
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <Button
                    size="xs"
                    variant="secondary"
                    className="h-7 bg-white/[0.06] text-[11px] hover:bg-white/[0.12]"
                    onClick={() => onSwitchTheme(tpl.id, false)}
                  >
                    {t("switchTheme")}
                  </Button>
                  <Button
                    size="xs"
                    className="h-7 bg-[#2f7cf6] text-[11px] text-white hover:bg-[#256be0]"
                    onClick={() => onSwitchTheme(tpl.id, true)}
                  >
                    <Sparkles className="size-3" />
                    {t("applyLayout")}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
