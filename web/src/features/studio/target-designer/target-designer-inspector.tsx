"use client";

import { useRef, useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Blend,
  Check,
  Circle,
  CopyPlus,
  Download,
  Eye,
  EyeOff,
  FlipHorizontal2,
  FlipVertical2,
  Hexagon,
  LayoutTemplate,
  Link2,
  Loader2,
  RectangleHorizontal,
  RotateCcw,
  Scan,
  ShieldCheck,
  Sparkles,
  Square,
  Star,
  Trash2,
  Unlink2,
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
  AlignAxis,
  CampaignFontFamily,
  DistributeAxis,
  FlipAxis,
  TargetAspectPresetId,
  TargetDesign,
  TargetElement,
  TargetPatternStyle,
  TargetShapeKind,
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  AlignmentToolbar,
  FigmaScrubInput,
} from "../inspector/figma-position-layout";
import type { ARTrackabilityScore } from "./ar-score";
import { TargetTemplatesDialog } from "./target-templates-dialog";

interface TargetDesignerInspectorProps {
  campaignTitle: string;
  design: TargetDesign;
  selectedElements: TargetElement[];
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
  onUpdateElement: (
    id: string,
    patch: Partial<TargetElement>,
    recordHistory?: boolean,
  ) => void;
  onUpdateSelectedElements: (
    patch: Partial<TargetElement>,
    recordHistory?: boolean,
  ) => void;
  onAlignSelected: (axis: AlignAxis) => void;
  onDistributeSelected: (axis: DistributeAxis) => void;
  onFlipSelected: (axis: FlipAxis) => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onUploadImage: (file: File) => Promise<string | null>;
}

function sliderVal(v: number | readonly number[]): number {
  return typeof v === "number" ? v : (v[0] ?? 0);
}

export function TargetDesignerInspector({
  campaignTitle,
  design,
  selectedElements,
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
  onUpdateSelectedElements,
  onAlignSelected,
  onDistributeSelected,
  onFlipSelected,
  onDuplicateSelected,
  onDeleteSelected,
  onUploadImage,
}: TargetDesignerInspectorProps) {
  const t = useTranslations("studio.targetDesigner");
  const tInsp = useTranslations("studio.inspector");
  const tCommon = useTranslations("common");
  const bgFileRef = useRef<HTMLInputElement>(null);
  const elFileRef = useRef<HTMLInputElement>(null);

  const [lockRatio, setLockRatio] = useState(false);
  const [independentCorners, setIndependentCorners] = useState(false);

  const singleEl = selectedElements.length === 1 ? selectedElements[0] : null;

  const scoreTone =
    arScore.rating === "excellent"
      ? "text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10"
      : arScore.rating === "good"
        ? "text-amber-600 dark:text-amber-400 border-amber-500/30 bg-amber-500/10"
        : "text-destructive border-destructive/30 bg-destructive/10";

  function handleResize(
    el: TargetElement,
    dim: "width" | "height",
    nextVal: number,
    commit?: boolean,
  ) {
    const safe = Math.max(dim === "width" ? 16 : 4, Math.round(nextVal));
    if (!lockRatio) {
      onUpdateElement(el.id, { [dim]: safe }, commit);
      return;
    }
    const ratio = el.width / Math.max(1, el.height);
    if (dim === "width") {
      onUpdateElement(
        el.id,
        { width: safe, height: Math.max(4, Math.round(safe / ratio)) },
        commit,
      );
    } else {
      onUpdateElement(
        el.id,
        { height: safe, width: Math.max(16, Math.round(safe * ratio)) },
        commit,
      );
    }
  }

  return (
    <div className="pb-8">
      {/* Top Action & AR Score Header */}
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

      {/* 0 Selected -> Artboard Settings */}
      {selectedElements.length === 0 ? (
        <div className="space-y-5 p-3.5">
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
      ) : selectedElements.length > 1 ? (
        /* Multi-Select Figma UI3 Inspector */
        <div>
          <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
            <span className="truncate text-xs font-semibold text-foreground">
              {tInsp("multiSelectTitle", { count: selectedElements.length })}
            </span>
            <div className="flex items-center gap-0.5">
              <Button
                variant="ghost"
                size="icon-xs"
                title={tCommon("duplicate")}
                onClick={onDuplicateSelected}
              >
                <CopyPlus className="size-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon-xs"
                title={tCommon("delete")}
                onClick={onDeleteSelected}
              >
                <Trash2 className="size-3.5 text-destructive" />
              </Button>
            </div>
          </div>

          <div className="space-y-2.5 px-3.5 py-3">
            <span className="text-[11px] font-semibold text-foreground">
              {tInsp("sectionPosition")}
            </span>
            <AlignmentToolbar
              canDistribute={selectedElements.length >= 3}
              onAlign={onAlignSelected}
              onDistribute={onDistributeSelected}
            />
            <div className="grid grid-cols-2 gap-1 pt-0.5">
              <button
                type="button"
                onClick={() => onFlipSelected("horizontal")}
                className="flex h-7 items-center justify-center gap-1.5 rounded-md border border-border bg-muted/40 text-[11px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <FlipHorizontal2 className="size-3.5" />
                <span>{tInsp("flipH")}</span>
              </button>
              <button
                type="button"
                onClick={() => onFlipSelected("vertical")}
                className="flex h-7 items-center justify-center gap-1.5 rounded-md border border-border bg-muted/40 text-[11px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <FlipVertical2 className="size-3.5" />
                <span>{tInsp("flipV")}</span>
              </button>
            </div>
          </div>

          <Separator className="bg-border" />

          <div className="space-y-3 px-3.5 py-3">
            <span className="text-[11px] font-semibold text-foreground">
              {tInsp("sectionAppearance")}
            </span>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <Label className="text-xs text-muted-foreground">
                  {tInsp("opacity")}
                </Label>
                <span className="font-mono text-muted-foreground">
                  {Math.round(
                    (selectedElements.reduce(
                      (acc, e) => acc + (e.opacity ?? 1),
                      0,
                    ) /
                      selectedElements.length) *
                      100,
                  )}
                  %
                </span>
              </div>
              <Slider
                min={0.1}
                max={1}
                step={0.05}
                value={[
                  selectedElements.reduce(
                    (acc, e) => acc + (e.opacity ?? 1),
                    0,
                  ) / selectedElements.length,
                ]}
                onValueChange={(v) =>
                  onUpdateSelectedElements({ opacity: sliderVal(v) }, true)
                }
              />
            </div>
          </div>
        </div>
      ) : singleEl ? (
        /* Single Element Figma UI3 Inspector (2D Position/Layout/Appearance/Style — No Z axis) */
        <div>
          {/* Name + Duplicate / Delete Header */}
          <div className="flex items-center gap-1.5 border-b border-border px-3 py-2">
            <Input
              value={singleEl.label}
              onChange={(e) =>
                onUpdateElement(singleEl.id, { label: e.target.value })
              }
              onBlur={() => onUpdateElement(singleEl.id, {}, true)}
              className="h-7 min-w-0 flex-1 border-transparent bg-transparent px-1.5 text-xs font-semibold hover:bg-muted/50 focus-visible:border-[#2f7cf6]"
            />
            <Button
              variant="ghost"
              size="icon-xs"
              title={tCommon("duplicate")}
              onClick={onDuplicateSelected}
            >
              <CopyPlus className="size-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon-xs"
              title={tCommon("delete")}
              onClick={onDeleteSelected}
            >
              <Trash2 className="size-3.5 text-destructive" />
            </Button>
          </div>

          {/* DYNAMIC SHAPE CONTROLS (Rect / Ellipse / Pill / Polygon / Star + Sides & Inner Ratio) */}
          {singleEl.type === "shape" ? (
            <>
              <div className="space-y-2.5 px-3.5 py-3">
                <span className="block text-[11px] font-semibold text-foreground">
                  {t("shapeSection")}
                </span>
                <div className="grid grid-cols-5 gap-1">
                  {(
                    [
                      { id: "rect", icon: Square, label: t("shapeKinds.rect") },
                      {
                        id: "ellipse",
                        icon: Circle,
                        label: t("shapeKinds.ellipse"),
                      },
                      {
                        id: "pill",
                        icon: RectangleHorizontal,
                        label: t("shapeKinds.pill"),
                      },
                      {
                        id: "polygon",
                        icon: Hexagon,
                        label: t("shapeKinds.polygon"),
                      },
                      { id: "star", icon: Star, label: t("shapeKinds.star") },
                    ] as {
                      id: TargetShapeKind;
                      icon: typeof Square;
                      label: string;
                    }[]
                  ).map((item) => {
                    const Icon = item.icon;
                    const active = (singleEl.shapeKind ?? "rect") === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        title={item.label}
                        onClick={() =>
                          onUpdateElement(
                            singleEl.id,
                            {
                              shapeKind: item.id,
                              ...(item.id === "polygon" && !singleEl.shapeSides
                                ? { shapeSides: 6 }
                                : {}),
                              ...(item.id === "star"
                                ? {
                                    shapeSides: singleEl.shapeSides ?? 5,
                                    shapeInnerRatio:
                                      singleEl.shapeInnerRatio ?? 0.45,
                                  }
                                : {}),
                            },
                            true,
                          )
                        }
                        className={cn(
                          "flex h-7 items-center justify-center rounded-md border transition-colors",
                          active
                            ? "border-[#0d99ff] bg-[#0d99ff]/15 text-[#0d99ff]"
                            : "border-border bg-muted/40 text-muted-foreground hover:bg-accent hover:text-foreground",
                        )}
                      >
                        <Icon className="size-3.5" />
                      </button>
                    );
                  })}
                </div>

                {(singleEl.shapeKind === "polygon" ||
                  singleEl.shapeKind === "star") ? (
                  <div className="space-y-2.5 pt-1">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <Label className="text-[11px] text-muted-foreground">
                          {singleEl.shapeKind === "star"
                            ? t("shapePoints")
                            : t("shapeSides")}
                        </Label>
                        <span className="font-mono text-muted-foreground">
                          {singleEl.shapeSides ??
                            (singleEl.shapeKind === "star" ? 5 : 6)}
                        </span>
                      </div>
                      <Slider
                        min={3}
                        max={singleEl.shapeKind === "star" ? 16 : 12}
                        step={1}
                        value={[
                          singleEl.shapeSides ??
                            (singleEl.shapeKind === "star" ? 5 : 6),
                        ]}
                        onValueChange={(v) =>
                          onUpdateElement(
                            singleEl.id,
                            { shapeSides: Math.round(sliderVal(v)) },
                            true,
                          )
                        }
                      />
                    </div>

                    {singleEl.shapeKind === "star" ? (
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <Label className="text-[11px] text-muted-foreground">
                            {t("shapeInnerRatio")}
                          </Label>
                          <span className="font-mono text-muted-foreground">
                            {Math.round(
                              (singleEl.shapeInnerRatio ?? 0.45) * 100,
                            )}
                            %
                          </span>
                        </div>
                        <Slider
                          min={0.2}
                          max={0.85}
                          step={0.02}
                          value={[singleEl.shapeInnerRatio ?? 0.45]}
                          onValueChange={(v) =>
                            onUpdateElement(
                              singleEl.id,
                              { shapeInnerRatio: sliderVal(v) },
                              true,
                            )
                          }
                        />
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
              <Separator className="bg-border" />
            </>
          ) : null}

          {/* POSITION (Align 6 + X / Y + Rotation + Flip — NO Z!) */}
          <div className="space-y-2.5 px-3.5 py-3">
            <span className="block text-[11px] font-semibold text-foreground">
              {tInsp("sectionPosition")}
            </span>

            <AlignmentToolbar
              canDistribute={false}
              onAlign={onAlignSelected}
              onDistribute={onDistributeSelected}
            />

            <div className="grid grid-cols-2 gap-1.5">
              <FigmaScrubInput
                prefix="X"
                label={tInsp("posX")}
                value={singleEl.x}
                step={1}
                scrubStep={1}
                onChange={(v, commit) =>
                  onUpdateElement(singleEl.id, { x: Math.round(v) }, commit)
                }
              />
              <FigmaScrubInput
                prefix="Y"
                label={tInsp("posY")}
                value={singleEl.y}
                step={1}
                scrubStep={1}
                onChange={(v, commit) =>
                  onUpdateElement(singleEl.id, { y: Math.round(v) }, commit)
                }
              />
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <FigmaScrubInput
                prefix="∠"
                label={tInsp("rotationY")}
                value={singleEl.rotation ?? 0}
                step={1}
                scrubStep={1}
                min={-180}
                max={180}
                suffix="°"
                onChange={(v, commit) =>
                  onUpdateElement(
                    singleEl.id,
                    { rotation: Math.round(v) },
                    commit,
                  )
                }
              />
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  title={tInsp("resetRotation")}
                  onClick={() =>
                    onUpdateElement(singleEl.id, { rotation: 0 }, true)
                  }
                  className="flex h-7 items-center justify-center rounded-md border border-border bg-muted/40 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <RotateCcw className="size-3" />
                </button>
                <button
                  type="button"
                  title={tInsp("flipH")}
                  onClick={() => onFlipSelected("horizontal")}
                  className="flex h-7 items-center justify-center rounded-md border border-border bg-muted/40 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <FlipHorizontal2 className="size-3" />
                </button>
                <button
                  type="button"
                  title={tInsp("flipV")}
                  onClick={() => onFlipSelected("vertical")}
                  className="flex h-7 items-center justify-center rounded-md border border-border bg-muted/40 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <FlipVertical2 className="size-3" />
                </button>
              </div>
            </div>
          </div>

          <Separator className="bg-border" />

          {/* LAYOUT (W / H + Lock Aspect Ratio) */}
          <div className="space-y-2.5 px-3.5 py-3">
            <span className="block text-[11px] font-semibold text-foreground">
              {tInsp("sectionLayout")}
            </span>
            <div className="flex items-center gap-1.5">
              <div className="grid flex-1 grid-cols-2 gap-1.5">
                <FigmaScrubInput
                  prefix="W"
                  label={tInsp("width")}
                  value={singleEl.width}
                  step={1}
                  scrubStep={1}
                  min={16}
                  max={2400}
                  onChange={(v, commit) =>
                    handleResize(singleEl, "width", v, commit)
                  }
                />
                <FigmaScrubInput
                  prefix="H"
                  label={tInsp("height")}
                  value={singleEl.height}
                  step={1}
                  scrubStep={1}
                  min={4}
                  max={2400}
                  onChange={(v, commit) =>
                    handleResize(singleEl, "height", v, commit)
                  }
                />
              </div>
              <button
                type="button"
                title={tInsp("lockAspectRatio")}
                onClick={() => setLockRatio((v) => !v)}
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-md border transition-colors",
                  lockRatio
                    ? "border-[#2f7cf6] bg-[#2f7cf6]/15 text-[#2f7cf6]"
                    : "border-border bg-muted/40 text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                {lockRatio ? (
                  <Link2 className="size-3.5" />
                ) : (
                  <Unlink2 className="size-3.5" />
                )}
              </button>
            </div>
          </div>

          <Separator className="bg-border" />

          {/* APPEARANCE (Visibility, Opacity, Corner Radius + 4-corner toggle) */}
          <div className="space-y-2.5 px-3.5 py-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-foreground">
                {tInsp("sectionAppearance")}
              </span>
              <button
                type="button"
                title={tInsp("toggleVisibility")}
                onClick={() =>
                  onUpdateElement(
                    singleEl.id,
                    { visible: singleEl.visible === false ? true : false },
                    true,
                  )
                }
                className="flex size-6 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                {singleEl.visible === false ? (
                  <EyeOff className="size-3.5" />
                ) : (
                  <Eye className="size-3.5" />
                )}
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <div className="grid flex-1 grid-cols-2 gap-1.5">
                <FigmaScrubInput
                  prefix={<Blend className="size-3" />}
                  label={tInsp("opacity")}
                  value={Math.round((singleEl.opacity ?? 1) * 100)}
                  step={1}
                  scrubStep={1}
                  min={5}
                  max={100}
                  suffix="%"
                  onChange={(v, commit) =>
                    onUpdateElement(
                      singleEl.id,
                      { opacity: Math.round(v) / 100 },
                      commit,
                    )
                  }
                />
                {singleEl.type !== "text" && singleEl.type !== "group" ? (
                  <FigmaScrubInput
                    prefix="⌜"
                    label={tInsp("borderRadius")}
                    value={singleEl.borderRadius ?? 0}
                    step={1}
                    scrubStep={1}
                    min={0}
                    max={200}
                    onChange={(v, commit) => {
                      const r = Math.round(v);
                      onUpdateElement(
                        singleEl.id,
                        { borderRadius: r, borderRadii: [r, r, r, r] },
                        commit,
                      );
                    }}
                  />
                ) : (
                  <div />
                )}
              </div>

              {singleEl.type !== "text" && singleEl.type !== "group" ? (
                <button
                  type="button"
                  title={tInsp("independentCorners")}
                  onClick={() => setIndependentCorners((v) => !v)}
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-md border transition-colors",
                    independentCorners
                      ? "border-[#2f7cf6] bg-[#2f7cf6]/15 text-[#2f7cf6]"
                      : "border-border bg-muted/40 text-muted-foreground hover:bg-accent hover:text-foreground",
                  )}
                >
                  <Scan className="size-3.5" />
                </button>
              ) : null}
            </div>

            {independentCorners &&
            singleEl.type !== "text" &&
            singleEl.type !== "group" ? (
              <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                {(
                  [
                    { idx: 0, label: "TL" },
                    { idx: 1, label: "TR" },
                    { idx: 3, label: "BL" },
                    { idx: 2, label: "BR" },
                  ] as const
                ).map((corner) => {
                  const base = singleEl.borderRadius ?? 0;
                  const radii: [number, number, number, number] =
                    singleEl.borderRadii ?? [base, base, base, base];
                  return (
                    <FigmaScrubInput
                      key={corner.label}
                      prefix={corner.label}
                      label={corner.label}
                      value={radii[corner.idx]}
                      step={1}
                      scrubStep={1}
                      min={0}
                      max={200}
                      onChange={(v, commit) => {
                        const next: [number, number, number, number] = [
                          ...radii,
                        ];
                        next[corner.idx] = Math.round(v);
                        onUpdateElement(
                          singleEl.id,
                          { borderRadii: next, borderRadius: next[0] },
                          commit,
                        );
                      }}
                    />
                  );
                })}
              </div>
            ) : null}
          </div>

          {/* CONTENT (Text / QR Label / Image Upload) */}
          {singleEl.type === "text" ||
          singleEl.type === "qrBadge" ||
          singleEl.type === "image" ? (
            <>
              <Separator className="bg-border" />
              <div className="space-y-2.5 px-3.5 py-3">
                <span className="block text-[11px] font-semibold text-foreground">
                  {tInsp("sectionContent")}
                </span>

                {singleEl.type === "text" ? (
                  <Textarea
                    rows={3}
                    value={singleEl.text ?? ""}
                    onChange={(e) =>
                      onUpdateElement(singleEl.id, { text: e.target.value })
                    }
                    onBlur={() => onUpdateElement(singleEl.id, {}, true)}
                    className="text-xs"
                  />
                ) : singleEl.type === "qrBadge" ? (
                  <Input
                    value={singleEl.text ?? ""}
                    onChange={(e) =>
                      onUpdateElement(singleEl.id, { text: e.target.value })
                    }
                    onBlur={() => onUpdateElement(singleEl.id, {}, true)}
                    className="h-8 text-xs"
                  />
                ) : (
                  <div>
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
                        if (url) {
                          onUpdateElement(singleEl.id, { imageUrl: url }, true);
                        }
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
                )}
              </div>
            </>
          ) : null}

          {/* TYPOGRAPHY (Text) */}
          {singleEl.type === "text" ? (
            <>
              <Separator className="bg-border" />
              <div className="space-y-3 px-3.5 py-3">
                <span className="block text-[11px] font-semibold text-foreground">
                  {tInsp("sectionTypography")}
                </span>

                <Select
                  value={singleEl.fontFamily ?? "sans"}
                  onValueChange={(v) =>
                    onUpdateElement(
                      singleEl.id,
                      { fontFamily: v as CampaignFontFamily },
                      true,
                    )
                  }
                >
                  <SelectTrigger className="h-7 w-full text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sans">Be Vietnam Pro</SelectItem>
                    <SelectItem value="heading">Plus Jakarta Sans</SelectItem>
                    <SelectItem value="serif">Serif</SelectItem>
                    <SelectItem value="mono">JetBrains Mono</SelectItem>
                  </SelectContent>
                </Select>

                <div className="grid grid-cols-2 gap-1.5">
                  <Select
                    value={singleEl.fontWeight ?? "bold"}
                    onValueChange={(v) =>
                      onUpdateElement(
                        singleEl.id,
                        {
                          fontWeight: v as TargetElement["fontWeight"],
                        },
                        true,
                      )
                    }
                  >
                    <SelectTrigger className="h-7 w-full text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="normal">Regular</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="semibold">SemiBold</SelectItem>
                      <SelectItem value="bold">Bold</SelectItem>
                    </SelectContent>
                  </Select>

                  <FigmaScrubInput
                    prefix="T"
                    label={t("fontSize")}
                    value={singleEl.fontSize ?? 28}
                    step={1}
                    scrubStep={1}
                    min={10}
                    max={120}
                    onChange={(v, commit) =>
                      onUpdateElement(
                        singleEl.id,
                        { fontSize: Math.round(v) },
                        commit,
                      )
                    }
                  />
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <FigmaScrubInput
                    prefix="↕"
                    label={tInsp("lineHeight")}
                    value={singleEl.lineHeight ?? 1.25}
                    step={0.05}
                    scrubStep={0.02}
                    min={0.8}
                    max={2.4}
                    onChange={(v, commit) =>
                      onUpdateElement(singleEl.id, { lineHeight: v }, commit)
                    }
                  />
                  <FigmaScrubInput
                    prefix="↔"
                    label={tInsp("letterSpacing")}
                    value={singleEl.letterSpacing ?? 0}
                    step={0.5}
                    scrubStep={0.2}
                    min={-4}
                    max={16}
                    onChange={(v, commit) =>
                      onUpdateElement(
                        singleEl.id,
                        { letterSpacing: v },
                        commit,
                      )
                    }
                  />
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
                          onUpdateElement(singleEl.id, { align: a.id }, true)
                        }
                        className={cn(
                          "flex h-6 items-center justify-center rounded transition-colors",
                          (singleEl.align ?? "left") === a.id
                            ? "bg-background text-foreground shadow-2xs dark:bg-white/[0.12]"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        <Icon className="size-3.5" />
                      </button>
                    );
                  })}
                </div>

                <ColorPicker
                  value={singleEl.color || "#ffffff"}
                  onChange={(color) =>
                    onUpdateElement(singleEl.id, { color }, true)
                  }
                />
              </div>
            </>
          ) : null}

          {/* FILL (Shape / Divider / QR Badge) */}
          {singleEl.type === "shape" ||
          singleEl.type === "divider" ||
          singleEl.type === "qrBadge" ? (
            <>
              <Separator className="bg-border" />
              <div className="space-y-3 px-3.5 py-3">
                <span className="block text-[11px] font-semibold text-foreground">
                  {tInsp("sectionFill")}
                </span>

                {singleEl.type === "shape" ? (
                  <div className="grid grid-cols-3 gap-0.5 rounded-lg border border-border bg-muted/50 p-0.5">
                    {(["none", "solid", "gradient"] as const).map((mode) => {
                      const cur =
                        singleEl.fillType ??
                        (singleEl.fill === "transparent" ? "none" : "solid");
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() =>
                            onUpdateElement(
                              singleEl.id,
                              {
                                fillType: mode,
                                ...(mode === "none"
                                  ? { fill: "transparent" }
                                  : singleEl.fill === "transparent"
                                    ? { fill: "#0d99ff" }
                                    : {}),
                              },
                              true,
                            )
                          }
                          className={cn(
                            "h-6 rounded text-[11px] transition-colors",
                            cur === mode
                              ? "bg-background font-medium text-foreground shadow-2xs dark:bg-white/[0.12]"
                              : "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {mode === "none"
                            ? tInsp("fillNone")
                            : mode === "solid"
                              ? tInsp("fillSolid")
                              : tInsp("fillGradient")}
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                {singleEl.fillType !== "none" &&
                singleEl.fill !== "transparent" ? (
                  singleEl.type === "shape" &&
                  singleEl.fillType === "gradient" ? (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-1.5">
                        <ColorPicker
                          value={singleEl.fill || "#0d99ff"}
                          onChange={(fill) =>
                            onUpdateElement(singleEl.id, { fill }, true)
                          }
                        />
                        <ColorPicker
                          value={singleEl.fillGradientTo || "#6366f1"}
                          onChange={(fillGradientTo) =>
                            onUpdateElement(
                              singleEl.id,
                              { fillGradientTo },
                              true,
                            )
                          }
                        />
                      </div>
                      <FigmaScrubInput
                        prefix="∠"
                        label={tInsp("fillAngle")}
                        value={singleEl.fillGradientAngle ?? 135}
                        step={5}
                        scrubStep={2}
                        min={0}
                        max={360}
                        suffix="°"
                        onChange={(v, commit) =>
                          onUpdateElement(
                            singleEl.id,
                            { fillGradientAngle: Math.round(v) },
                            commit,
                          )
                        }
                      />
                    </div>
                  ) : (
                    <ColorPicker
                      value={singleEl.fill || "#0d99ff"}
                      onChange={(fill) =>
                        onUpdateElement(singleEl.id, { fill }, true)
                      }
                    />
                  )
                ) : null}

                {singleEl.type === "qrBadge" ? (
                  <div className="space-y-1">
                    <Label className="text-[11px] text-muted-foreground">
                      {t("textColor")}
                    </Label>
                    <ColorPicker
                      value={singleEl.color || "#09090b"}
                      onChange={(color) =>
                        onUpdateElement(singleEl.id, { color }, true)
                      }
                    />
                  </div>
                ) : null}
              </div>
            </>
          ) : null}

          {/* STROKE (Shape / Image) */}
          {singleEl.type === "shape" || singleEl.type === "image" ? (
            <>
              <Separator className="bg-border" />
              <div className="space-y-2.5 px-3.5 py-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-foreground">
                    {tInsp("sectionStroke")}
                  </span>
                  <Switch
                    checked={(singleEl.strokeWidth ?? 0) > 0}
                    onCheckedChange={(checked) =>
                      onUpdateElement(
                        singleEl.id,
                        checked
                          ? {
                              stroke: singleEl.stroke || "#ffffff",
                              strokeWidth: Math.max(2, singleEl.strokeWidth ?? 2),
                            }
                          : { strokeWidth: 0 },
                        true,
                      )
                    }
                  />
                </div>

                {(singleEl.strokeWidth ?? 0) > 0 ? (
                  <div className="space-y-2">
                    <ColorPicker
                      value={singleEl.stroke || "#ffffff"}
                      onChange={(stroke) =>
                        onUpdateElement(singleEl.id, { stroke }, true)
                      }
                    />
                    <div className="grid grid-cols-2 gap-1.5">
                      <FigmaScrubInput
                        prefix="W"
                        label={tInsp("strokeWidth")}
                        value={singleEl.strokeWidth ?? 2}
                        step={0.5}
                        scrubStep={0.5}
                        min={0.5}
                        max={20}
                        onChange={(v, commit) =>
                          onUpdateElement(
                            singleEl.id,
                            { strokeWidth: v },
                            commit,
                          )
                        }
                      />
                      <Select
                        value={singleEl.strokeStyle ?? "solid"}
                        onValueChange={(v) =>
                          onUpdateElement(
                            singleEl.id,
                            { strokeStyle: v as "solid" | "dashed" },
                            true,
                          )
                        }
                      >
                        <SelectTrigger className="h-7 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="solid">
                            {tInsp("strokeSolid")}
                          </SelectItem>
                          <SelectItem value="dashed">
                            {tInsp("strokeDashed")}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                ) : null}
              </div>
            </>
          ) : null}

          {/* EFFECTS (Drop Shadow) */}
          {singleEl.type !== "group" && singleEl.type !== "divider" ? (
            <>
              <Separator className="bg-border" />
              <div className="space-y-2.5 px-3.5 py-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-foreground">
                    {tInsp("sectionEffects")}
                  </span>
                  <Switch
                    checked={Boolean(singleEl.shadowEnabled)}
                    onCheckedChange={(shadowEnabled) =>
                      onUpdateElement(
                        singleEl.id,
                        {
                          shadowEnabled,
                          shadowBlur: singleEl.shadowBlur ?? 16,
                          shadowY: singleEl.shadowY ?? 6,
                          shadowColor: singleEl.shadowColor || "#000000",
                        },
                        true,
                      )
                    }
                  />
                </div>

                {singleEl.shadowEnabled ? (
                  <div className="grid grid-cols-2 gap-1.5">
                    <FigmaScrubInput
                      prefix="B"
                      label={tInsp("shadowBlur")}
                      value={singleEl.shadowBlur ?? 16}
                      step={1}
                      scrubStep={1}
                      min={0}
                      max={64}
                      onChange={(v, commit) =>
                        onUpdateElement(
                          singleEl.id,
                          { shadowBlur: Math.round(v) },
                          commit,
                        )
                      }
                    />
                    <FigmaScrubInput
                      prefix="Y"
                      label={tInsp("shadowY")}
                      value={singleEl.shadowY ?? 6}
                      step={1}
                      scrubStep={1}
                      min={-32}
                      max={48}
                      onChange={(v, commit) =>
                        onUpdateElement(
                          singleEl.id,
                          { shadowY: Math.round(v) },
                          commit,
                        )
                      }
                    />
                  </div>
                ) : null}
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
