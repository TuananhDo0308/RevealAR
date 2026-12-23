"use client";

import { Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import type { SpatialBlock } from "@/types";
import { ColorPicker } from "@/components/ui/color-picker";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

interface FigmaStyleFormProps {
  block: SpatialBlock;
  campaignAccent: string;
  onUpdateBlock: (
    id: string,
    patch: Partial<SpatialBlock>,
    commitHistory?: boolean,
  ) => void;
}

function sliderNum(val: number | readonly number[]): number {
  return typeof val === "number" ? val : (val[0] ?? 0);
}

function FigmaSectionHeader({
  title,
  enabled,
  addLabel,
  removeLabel,
  onToggle,
}: {
  title: string;
  enabled: boolean;
  addLabel: string;
  removeLabel: string;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between px-3.5 pt-3 pb-2">
      <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
        {title}
      </span>
      <button
        type="button"
        title={enabled ? removeLabel : addLabel}
        onClick={onToggle}
        className="flex size-5 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-white/[0.08] hover:text-foreground"
      >
        {enabled ? <Minus className="size-3" /> : <Plus className="size-3" />}
      </button>
    </div>
  );
}

export function FigmaStyleForm({
  block,
  campaignAccent,
  onUpdateBlock,
}: FigmaStyleFormProps) {
  const t = useTranslations("studio.inspector");
  const st = block.style;

  const updateStyle = (
    patch: Partial<SpatialBlock["style"]>,
    commit = false,
  ) => {
    onUpdateBlock(block.id, { style: { ...block.style, ...patch } }, commit);
  };

  const hasFill = st.fillType !== undefined && st.fillType !== "none";
  const fillMode = st.fillType ?? "none";
  const hasStroke = Boolean(st.strokeEnabled);
  const hasShadow = Boolean(st.shadowEnabled);

  return (
    <div>
      {/* 1. FIGMA FILL SECTION */}
      <FigmaSectionHeader
        title={t("sectionFill")}
        enabled={hasFill}
        addLabel={t("addFill")}
        removeLabel={t("removeFill")}
        onToggle={() => {
          if (hasFill) {
            updateStyle({ fillType: "none" }, true);
          } else {
            updateStyle(
              {
                fillType: "solid",
                fillColor: st.fillColor || "#18181b",
                fillOpacity: st.fillOpacity ?? 0.9,
              },
              true,
            );
          }
        }}
      />

      {hasFill ? (
        <div className="space-y-2.5 px-3.5 pb-3.5">
          {/* Solid / Gradient / None */}
          <div className="grid grid-cols-2 gap-1 rounded-lg border border-white/[0.06] bg-white/[0.03] p-0.5">
            {(["solid", "gradient"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() =>
                  updateStyle(
                    {
                      fillType: mode,
                      fillColor: st.fillColor || "#18181b",
                      ...(mode === "gradient"
                        ? {
                            fillGradientTo: st.fillGradientTo || "#09090b",
                            fillGradientAngle: st.fillGradientAngle ?? 145,
                          }
                        : {}),
                    },
                    true,
                  )
                }
                className={cn(
                  "h-6 rounded-md text-[11px] transition-colors",
                  fillMode === mode
                    ? "bg-[#2f7cf6] font-medium text-white"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {mode === "solid" ? t("fillSolid") : t("fillGradient")}
              </button>
            ))}
          </div>

          {fillMode === "solid" ? (
            <ColorPicker
              value={st.fillColor || "#18181b"}
              onChange={(hex) => updateStyle({ fillColor: hex })}
            />
          ) : (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-1.5">
                <ColorPicker
                  value={st.fillColor || "#18181b"}
                  onChange={(hex) => updateStyle({ fillColor: hex })}
                />
                <ColorPicker
                  value={st.fillGradientTo || "#09090b"}
                  onChange={(hex) => updateStyle({ fillGradientTo: hex })}
                />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <Label className="text-[11px] text-muted-foreground">
                    {t("fillAngle")}
                  </Label>
                  <span className="font-mono text-muted-foreground">
                    {st.fillGradientAngle ?? 145}°
                  </span>
                </div>
                <Slider
                  min={0}
                  max={360}
                  step={5}
                  value={[st.fillGradientAngle ?? 145]}
                  onValueChange={(v) =>
                    updateStyle({ fillGradientAngle: sliderNum(v) })
                  }
                />
              </div>
            </div>
          )}

          {/* Fill Opacity */}
          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <Label className="text-[11px] text-muted-foreground">
                {t("fillOpacity")}
              </Label>
              <span className="font-mono text-muted-foreground">
                {Math.round((st.fillOpacity ?? 0.9) * 100)}%
              </span>
            </div>
            <Slider
              min={0.05}
              max={1}
              step={0.05}
              value={[st.fillOpacity ?? 0.9]}
              onValueChange={(v) => updateStyle({ fillOpacity: sliderNum(v) })}
            />
          </div>
        </div>
      ) : null}

      <Separator className="bg-white/[0.06]" />

      {/* 2. FIGMA STROKE / BORDER SECTION */}
      <FigmaSectionHeader
        title={t("sectionStroke")}
        enabled={hasStroke}
        addLabel={t("addStroke")}
        removeLabel={t("removeStroke")}
        onToggle={() => {
          if (hasStroke) {
            updateStyle({ strokeEnabled: false }, true);
          } else {
            updateStyle(
              {
                strokeEnabled: true,
                strokeColor: st.strokeColor || "#ffffff",
                strokeWidth: st.strokeWidth ?? 1,
                strokeStyle: st.strokeStyle ?? "solid",
              },
              true,
            );
          }
        }}
      />

      {hasStroke ? (
        <div className="space-y-2.5 px-3.5 pb-3.5">
          <ColorPicker
            value={st.strokeColor || "#ffffff"}
            onChange={(hex) => updateStyle({ strokeColor: hex })}
          />

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <Label className="text-[11px] text-muted-foreground">
                  {t("strokeWidth")}
                </Label>
                <span className="font-mono text-muted-foreground">
                  {st.strokeWidth ?? 1}px
                </span>
              </div>
              <Slider
                min={1}
                max={8}
                step={1}
                value={[st.strokeWidth ?? 1]}
                onValueChange={(v) =>
                  updateStyle({ strokeWidth: sliderNum(v) })
                }
              />
            </div>

            <div className="flex items-end">
              <div className="grid w-full grid-cols-2 gap-0.5 rounded-md border border-white/[0.06] bg-white/[0.03] p-0.5">
                {(["solid", "dashed"] as const).map((style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => updateStyle({ strokeStyle: style }, true)}
                    className={cn(
                      "h-6 rounded text-[10px] transition-colors",
                      (st.strokeStyle ?? "solid") === style
                        ? "bg-[#2f7cf6] font-medium text-white"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {style === "solid" ? t("strokeSolid") : t("strokeDashed")}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <Separator className="bg-white/[0.06]" />

      {/* 3. FIGMA EFFECTS (DROP SHADOW & BACKDROP BLUR) */}
      <FigmaSectionHeader
        title={t("sectionEffects")}
        enabled={hasShadow}
        addLabel={t("addShadow")}
        removeLabel={t("removeShadow")}
        onToggle={() => {
          if (hasShadow) {
            updateStyle({ shadowEnabled: false }, true);
          } else {
            updateStyle(
              {
                shadowEnabled: true,
                shadowColor: st.shadowColor || "#000000",
                shadowBlur: st.shadowBlur ?? 24,
                shadowY: st.shadowY ?? 10,
              },
              true,
            );
          }
        }}
      />

      <div className="space-y-2.5 px-3.5 pb-3.5">
        {hasShadow ? (
          <>
            <ColorPicker
              value={st.shadowColor || "#000000"}
              onChange={(hex) => updateStyle({ shadowColor: hex })}
            />
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <Label className="text-[11px] text-muted-foreground">
                    {t("shadowBlur")}
                  </Label>
                  <span className="font-mono text-muted-foreground">
                    {st.shadowBlur ?? 24}
                  </span>
                </div>
                <Slider
                  min={0}
                  max={48}
                  step={2}
                  value={[st.shadowBlur ?? 24]}
                  onValueChange={(v) =>
                    updateStyle({ shadowBlur: sliderNum(v) })
                  }
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <Label className="text-[11px] text-muted-foreground">
                    {t("shadowY")}
                  </Label>
                  <span className="font-mono text-muted-foreground">
                    {st.shadowY ?? 10}
                  </span>
                </div>
                <Slider
                  min={0}
                  max={28}
                  step={1}
                  value={[st.shadowY ?? 10]}
                  onValueChange={(v) => updateStyle({ shadowY: sliderNum(v) })}
                />
              </div>
            </div>
          </>
        ) : null}

        {/* Glass Backdrop Blur */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px]">
            <Label className="text-[11px] text-muted-foreground">
              {t("backdropBlur")}
            </Label>
            <span className="font-mono text-muted-foreground">
              {st.backdropBlur ?? 14}px
            </span>
          </div>
          <Slider
            min={0}
            max={32}
            step={2}
            value={[st.backdropBlur ?? 14]}
            onValueChange={(v) => updateStyle({ backdropBlur: sliderNum(v) })}
          />
        </div>

        {/* Layer Accent Color for non-pure-card interactive elements */}
        {block.type !== "card" && block.type !== "text" ? (
          <div className="space-y-1.5 pt-1">
            <Label className="text-[11px] text-muted-foreground">
              {t("blockAccent")}
            </Label>
            <ColorPicker
              value={st.accentColor || campaignAccent}
              onChange={(hex) => updateStyle({ accentColor: hex })}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
