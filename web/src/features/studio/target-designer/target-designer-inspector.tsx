"use client";

import { useRef } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Check,
  CopyPlus,
  Download,
  LayoutTemplate,
  Loader2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { useTranslations } from "next-intl";
import {
  TARGET_ASPECT_PRESETS,
  TARGET_DESIGN_STARTERS,
  TARGET_PATTERNS,
  type TargetDesignStarter,
} from "@/constants/target-designer";
import type {
  CampaignFontFamily,
  TargetAspectPresetId,
  TargetDesign,
  TargetElement,
  TargetPatternStyle,
} from "@/types";
import { Button } from "@/components/ui/button";
import { ColorPicker } from "@/components/ui/color-picker";
import { Input } from "@/components/ui/input";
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
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { ARTrackabilityScore } from "./ar-score";
import { TargetTemplatesDialog } from "./target-templates-dialog";

interface TargetDesignerInspectorProps {
  campaignTitle: string;
  design: TargetDesign;
  selectedElement: TargetElement | null;
  arScore: ARTrackabilityScore;
  uploading: boolean;
  applying: boolean;
  justApplied: boolean;
  onChangeDesign: (next: TargetDesign) => void;
  onChangeAspect: (presetId: TargetAspectPresetId) => void;
  onSelectStarter: (starter: TargetDesignStarter) => void;
  onBoostAr: () => void;
  onApplyTarget: () => void;
  onDownloadPrint: () => void;
  onUpdateElement: (id: string, patch: Partial<TargetElement>) => void;
  onDuplicateElement: (id: string) => void;
  onDeleteElement: (id: string) => void;
  onUploadImage: (file: File) => Promise<string | null>;
}

function sliderVal(v: number | readonly number[]): number {
  return typeof v === "number" ? v : (v[0] ?? 0);
}

export function TargetDesignerInspector({
  campaignTitle,
  design,
  selectedElement,
  arScore,
  uploading,
  applying,
  justApplied,
  onChangeDesign,
  onChangeAspect,
  onSelectStarter,
  onBoostAr,
  onApplyTarget,
  onDownloadPrint,
  onUpdateElement,
  onDuplicateElement,
  onDeleteElement,
  onUploadImage,
}: TargetDesignerInspectorProps) {
  const t = useTranslations("studio.targetDesigner");
  const tCommon = useTranslations("common");
  const bgFileRef = useRef<HTMLInputElement>(null);
  const elFileRef = useRef<HTMLInputElement>(null);

  const scoreTone =
    arScore.rating === "excellent"
      ? "text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10"
      : arScore.rating === "good"
        ? "text-amber-600 dark:text-amber-400 border-amber-500/30 bg-amber-500/10"
        : "text-destructive border-destructive/30 bg-destructive/10";

  return (
    <div className="pb-8">
      {/* Top Action & AR Score Panel (Unified on Right Inspector) */}
      <div className="space-y-2.5 border-b border-border p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div
            className={cn(
              "inline-flex h-6 items-center gap-1.5 rounded-md border px-2 font-mono text-[11px] font-semibold",
              scoreTone,
            )}
            title={t("scoreHint")}
          >
            <ShieldCheck className="size-3.5" />
            <span>
              AR {arScore.score}/100 · {t(`rating.${arScore.rating}`)}
            </span>
          </div>

          {arScore.score < 78 ? (
            <button
              type="button"
              onClick={onBoostAr}
              className="inline-flex h-6 items-center gap-1 rounded-md border border-border bg-muted/60 px-2 text-[11px] font-medium text-foreground transition-colors hover:bg-accent"
            >
              <Sparkles className="size-3 text-[#0d99ff]" />
              <span>{t("boostAr")}</span>
            </button>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <Button
            type="button"
            size="sm"
            disabled={applying}
            onClick={onApplyTarget}
            className="h-8 bg-[#0d99ff] text-[11px] font-medium text-white hover:bg-[#0b87e3]"
          >
            {applying ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : justApplied ? (
              <Check className="size-3.5" />
            ) : null}
            <span className="truncate">
              {justApplied ? t("applied") : t("applyTarget")}
            </span>
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onDownloadPrint}
            className="h-8 text-[11px]"
          >
            <Download className="size-3.5" />
            <span className="truncate">{t("downloadPrint")}</span>
          </Button>
        </div>
      </div>

      {!selectedElement ? (
        <div className="space-y-5 p-3.5">
          {/* Print Size / Aspect Ratio + Templates Gallery */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-foreground">
                {t("sizeSection")}
              </span>
              <span className="font-mono text-[10px] text-muted-foreground">
                {design.width} × {design.height}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1 rounded-lg border border-border bg-muted/50 p-0.5">
              {TARGET_ASPECT_PRESETS.map((p) => {
                const active = design.presetId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onChangeAspect(p.id)}
                    className={cn(
                      "h-7 rounded-md font-mono text-[11px] transition-colors",
                      active
                        ? "bg-background font-semibold text-foreground shadow-2xs dark:bg-white/[0.12]"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {p.ratioLabel}
                  </button>
                );
              })}
            </div>

            <TargetTemplatesDialog
              campaignTitle={campaignTitle}
              onSelectStarter={onSelectStarter}
              trigger={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 w-full justify-between text-xs"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <LayoutTemplate className="size-3.5 text-muted-foreground" />
                    <span>{t("starterButton")}</span>
                  </span>
                  <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                    {TARGET_DESIGN_STARTERS.length}
                  </span>
                </Button>
              }
            />
          </div>

          <Separator className="bg-border" />

          {/* Artboard Background */}
          <div className="space-y-3">
            <span className="text-[11px] font-semibold text-foreground">
              {t("bgSection")}
            </span>

            <div className="grid grid-cols-3 gap-0.5 rounded-lg border border-border bg-muted/50 p-0.5">
              {(["solid", "gradient", "image"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() =>
                    onChangeDesign({ ...design, backgroundType: mode })
                  }
                  className={cn(
                    "h-7 rounded-md text-[11px] transition-colors",
                    design.backgroundType === mode
                      ? "bg-background font-medium text-foreground shadow-2xs dark:bg-white/[0.12]"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t(`bgModes.${mode}`)}
                </button>
              ))}
            </div>

            {design.backgroundType === "solid" ? (
              <ColorPicker
                value={design.bgColor}
                onChange={(bgColor) => onChangeDesign({ ...design, bgColor })}
              />
            ) : design.backgroundType === "gradient" ? (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-1.5">
                  <ColorPicker
                    value={design.bgColor}
                    onChange={(bgColor) =>
                      onChangeDesign({ ...design, bgColor })
                    }
                  />
                  <ColorPicker
                    value={design.bgColorTo}
                    onChange={(bgColorTo) =>
                      onChangeDesign({ ...design, bgColorTo })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <Label className="text-[11px] text-muted-foreground">
                      {t("angle")}
                    </Label>
                    <span className="font-mono text-muted-foreground">
                      {design.bgAngle}°
                    </span>
                  </div>
                  <Slider
                    min={0}
                    max={360}
                    step={5}
                    value={[design.bgAngle]}
                    onValueChange={(v) =>
                      onChangeDesign({ ...design, bgAngle: sliderVal(v) })
                    }
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <input
                  ref={bgFileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    const url = await onUploadImage(file);
                    if (url) {
                      onChangeDesign({
                        ...design,
                        backgroundType: "image",
                        bgImageUrl: url,
                      });
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploading}
                  onClick={() => bgFileRef.current?.click()}
                  className="h-8 w-full text-xs"
                >
                  {uploading ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Upload className="size-3.5" />
                  )}
                  {t("uploadBgPhoto")}
                </Button>
              </div>
            )}
          </div>

          <Separator className="bg-border" />

          {/* AR Tracking Pattern Enhancer */}
          <div className="space-y-3">
            <div>
              <span className="text-[11px] font-semibold text-foreground">
                {t("patternSection")}
              </span>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {t("patternHint")}
              </p>
            </div>

            <Select
              value={design.pattern}
              onValueChange={(v) =>
                onChangeDesign({ ...design, pattern: v as TargetPatternStyle })
              }
            >
              <SelectTrigger className="h-8 w-full text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TARGET_PATTERNS.map((p) => (
                  <SelectItem key={p} value={p}>
                    {t(`patterns.${p}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {design.pattern !== "none" ? (
              <>
                <ColorPicker
                  value={design.patternColor}
                  onChange={(patternColor) =>
                    onChangeDesign({ ...design, patternColor })
                  }
                />
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <Label className="text-[11px] text-muted-foreground">
                      {t("opacity")}
                    </Label>
                    <span className="font-mono text-muted-foreground">
                      {Math.round(design.patternOpacity * 100)}%
                    </span>
                  </div>
                  <Slider
                    min={0.05}
                    max={0.75}
                    step={0.02}
                    value={[design.patternOpacity]}
                    onValueChange={(v) =>
                      onChangeDesign({
                        ...design,
                        patternOpacity: sliderVal(v),
                      })
                    }
                  />
                </div>
              </>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="space-y-4 p-3.5">
          <div className="flex items-center gap-1.5 border-b border-border pb-2.5">
            <Input
              value={selectedElement.label}
              onChange={(e) =>
                onUpdateElement(selectedElement.id, { label: e.target.value })
              }
              className="h-7 min-w-0 flex-1 border-transparent bg-transparent px-1.5 text-xs font-semibold hover:bg-muted/50 focus-visible:border-ring"
            />
            <Button
              variant="ghost"
              size="icon-xs"
              title={tCommon("duplicate")}
              onClick={() => onDuplicateElement(selectedElement.id)}
            >
              <CopyPlus className="size-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon-xs"
              title={tCommon("delete")}
              onClick={() => onDeleteElement(selectedElement.id)}
            >
              <Trash2 className="size-3.5 text-destructive" />
            </Button>
          </div>

          {/* Text / QR Badge Label */}
          {selectedElement.type === "text" ||
          selectedElement.type === "qrBadge" ? (
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">
                {t("textContent")}
              </Label>
              {selectedElement.type === "text" ? (
                <Textarea
                  rows={3}
                  value={selectedElement.text ?? ""}
                  onChange={(e) =>
                    onUpdateElement(selectedElement.id, {
                      text: e.target.value,
                    })
                  }
                  className="text-xs"
                />
              ) : (
                <Input
                  value={selectedElement.text ?? ""}
                  onChange={(e) =>
                    onUpdateElement(selectedElement.id, {
                      text: e.target.value,
                    })
                  }
                  className="h-8 text-xs"
                />
              )}
            </div>
          ) : null}

          {/* Typography for Text */}
          {selectedElement.type === "text" ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-[11px] text-muted-foreground">
                    {t("fontFamily")}
                  </Label>
                  <Select
                    value={selectedElement.fontFamily ?? "sans"}
                    onValueChange={(v) =>
                      onUpdateElement(selectedElement.id, {
                        fontFamily: v as CampaignFontFamily,
                      })
                    }
                  >
                    <SelectTrigger className="h-7 w-full text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sans">Be Vietnam</SelectItem>
                      <SelectItem value="heading">Plus Jakarta</SelectItem>
                      <SelectItem value="serif">Serif</SelectItem>
                      <SelectItem value="mono">Mono</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px] text-muted-foreground">
                    {t("fontSize")}
                  </Label>
                  <Input
                    type="number"
                    min={10}
                    max={96}
                    value={selectedElement.fontSize ?? 28}
                    onChange={(e) => {
                      const val = Number.parseInt(e.target.value, 10);
                      if (!Number.isNaN(val)) {
                        onUpdateElement(selectedElement.id, {
                          fontSize: Math.max(10, Math.min(96, val)),
                        });
                      }
                    }}
                    className="h-7 font-mono text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-0.5 rounded-lg border border-border bg-muted/50 p-0.5">
                {(
                  [
                    { id: "left", icon: AlignLeft },
                    { id: "center", icon: AlignCenter },
                    { id: "right", icon: AlignRight },
                  ] as const
                ).map((a) => {
                  const Icon = a.icon;
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() =>
                        onUpdateElement(selectedElement.id, { align: a.id })
                      }
                      className={cn(
                        "flex h-6 items-center justify-center rounded transition-colors",
                        (selectedElement.align ?? "left") === a.id
                          ? "bg-background text-foreground shadow-2xs dark:bg-white/[0.12]"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <Icon className="size-3.5" />
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1">
                <Label className="text-[11px] text-muted-foreground">
                  {t("textColor")}
                </Label>
                <ColorPicker
                  value={selectedElement.color || "#ffffff"}
                  onChange={(color) =>
                    onUpdateElement(selectedElement.id, { color })
                  }
                />
              </div>
            </div>
          ) : null}

          {/* Image / Logo Upload */}
          {selectedElement.type === "image" ? (
            <div className="space-y-2">
              <input
                ref={elFileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  const url = await onUploadImage(file);
                  if (url)
                    onUpdateElement(selectedElement.id, { imageUrl: url });
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploading}
                onClick={() => elFileRef.current?.click()}
                className="h-8 w-full text-xs"
              >
                {uploading ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Upload className="size-3.5" />
                )}
                {t("uploadLogo")}
              </Button>
            </div>
          ) : null}

          {/* Fill & Border for Shape / Divider / QR Badge */}
          {selectedElement.type === "shape" ||
          selectedElement.type === "divider" ||
          selectedElement.type === "qrBadge" ? (
            <div className="space-y-3">
              <div className="space-y-1">
                <Label className="text-[11px] text-muted-foreground">
                  {t("fillColor")}
                </Label>
                <ColorPicker
                  value={
                    selectedElement.fill &&
                    selectedElement.fill !== "transparent"
                      ? selectedElement.fill
                      : "#0d99ff"
                  }
                  onChange={(fill) =>
                    onUpdateElement(selectedElement.id, { fill })
                  }
                />
              </div>

              {selectedElement.type === "qrBadge" ? (
                <div className="space-y-1">
                  <Label className="text-[11px] text-muted-foreground">
                    {t("textColor")}
                  </Label>
                  <ColorPicker
                    value={selectedElement.color || "#09090b"}
                    onChange={(color) =>
                      onUpdateElement(selectedElement.id, { color })
                    }
                  />
                </div>
              ) : null}

              {selectedElement.type === "shape" ? (
                <div className="space-y-1">
                  <Label className="text-[11px] text-muted-foreground">
                    {t("strokeColor")}
                  </Label>
                  <ColorPicker
                    value={selectedElement.stroke || "#ffffff"}
                    onChange={(stroke) =>
                      onUpdateElement(selectedElement.id, {
                        stroke,
                        strokeWidth: selectedElement.strokeWidth || 2,
                      })
                    }
                  />
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Corner Radius & Opacity */}
          <div className="space-y-3 pt-1">
            {selectedElement.type !== "text" ? (
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <Label className="text-[11px] text-muted-foreground">
                    {t("radius")}
                  </Label>
                  <span className="font-mono text-muted-foreground">
                    {selectedElement.borderRadius ?? 0}px
                  </span>
                </div>
                <Slider
                  min={0}
                  max={64}
                  step={2}
                  value={[selectedElement.borderRadius ?? 0]}
                  onValueChange={(v) =>
                    onUpdateElement(selectedElement.id, {
                      borderRadius: sliderVal(v),
                    })
                  }
                />
              </div>
            ) : null}

            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <Label className="text-[11px] text-muted-foreground">
                  {t("opacity")}
                </Label>
                <span className="font-mono text-muted-foreground">
                  {Math.round((selectedElement.opacity ?? 1) * 100)}%
                </span>
              </div>
              <Slider
                min={0.1}
                max={1}
                step={0.05}
                value={[selectedElement.opacity ?? 1]}
                onValueChange={(v) =>
                  onUpdateElement(selectedElement.id, {
                    opacity: sliderVal(v),
                  })
                }
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
