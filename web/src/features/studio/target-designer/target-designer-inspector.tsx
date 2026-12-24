"use client";

import { useRef } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  CopyPlus,
  Loader2,
  Trash2,
  Upload,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { TARGET_PATTERNS } from "@/constants/target-designer";
import type {
  CampaignFontFamily,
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

interface TargetDesignerInspectorProps {
  design: TargetDesign;
  selectedElement: TargetElement | null;
  uploading: boolean;
  onChangeDesign: (next: TargetDesign) => void;
  onUpdateElement: (id: string, patch: Partial<TargetElement>) => void;
  onDuplicateElement: (id: string) => void;
  onDeleteElement: (id: string) => void;
  onUploadImage: (file: File) => Promise<string | null>;
}

function sliderVal(v: number | readonly number[]): number {
  return typeof v === "number" ? v : (v[0] ?? 0);
}

export function TargetDesignerInspector({
  design,
  selectedElement,
  uploading,
  onChangeDesign,
  onUpdateElement,
  onDuplicateElement,
  onDeleteElement,
  onUploadImage,
}: TargetDesignerInspectorProps) {
  const t = useTranslations("studio.targetDesigner");
  const tCommon = useTranslations("common");
  const bgFileRef = useRef<HTMLInputElement>(null);
  const elFileRef = useRef<HTMLInputElement>(null);

  if (!selectedElement) {
    return (
      <div className="space-y-5 p-3.5 pb-8">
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
                  onChange={(bgColor) => onChangeDesign({ ...design, bgColor })}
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
                    onChangeDesign({ ...design, patternOpacity: sliderVal(v) })
                  }
                />
              </div>
            </>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 p-3.5 pb-8">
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
      {selectedElement.type === "text" || selectedElement.type === "qrBadge" ? (
        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground">
            {t("textContent")}
          </Label>
          {selectedElement.type === "text" ? (
            <Textarea
              rows={3}
              value={selectedElement.text ?? ""}
              onChange={(e) =>
                onUpdateElement(selectedElement.id, { text: e.target.value })
              }
              className="text-xs"
            />
          ) : (
            <Input
              value={selectedElement.text ?? ""}
              onChange={(e) =>
                onUpdateElement(selectedElement.id, { text: e.target.value })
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
              if (url) onUpdateElement(selectedElement.id, { imageUrl: url });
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
                selectedElement.fill && selectedElement.fill !== "transparent"
                  ? selectedElement.fill
                  : "#0d99ff"
              }
              onChange={(fill) => onUpdateElement(selectedElement.id, { fill })}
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
              onUpdateElement(selectedElement.id, { opacity: sliderVal(v) })
            }
          />
        </div>
      </div>
    </div>
  );
}
