"use client";

import { useTranslations } from "next-intl";
import type { SpatialBlock } from "@/types";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";

interface BlockSpatialFormProps {
  block: SpatialBlock;
  campaignAccent: string;
  section?: "all" | "transform" | "appearance";
  onUpdateBlock: (
    id: string,
    patch: Partial<SpatialBlock>,
    commitHistory?: boolean,
  ) => void;
}

function sliderNum(val: number | readonly number[]): number {
  return typeof val === "number" ? val : (val[0] ?? 0);
}

function NumericField({
  prefix,
  value,
  step = 0.02,
  onChange,
}: {
  prefix: string;
  value: number;
  step?: number;
  onChange: (val: number) => void;
}) {
  return (
    <div className="flex h-7 items-center rounded-md border border-white/[0.07] bg-white/[0.03] px-2 focus-within:border-[#2f7cf6]">
      <span className="mr-1.5 text-[10px] font-medium text-muted-foreground select-none">
        {prefix}
      </span>
      <input
        type="number"
        step={step}
        value={Number.isFinite(value) ? value : 0}
        onChange={(e) => {
          const parsed = Number.parseFloat(e.target.value);
          if (!Number.isNaN(parsed)) onChange(parsed);
        }}
        className="w-full min-w-0 bg-transparent text-right font-mono text-[11px] text-foreground outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
    </div>
  );
}

export function BlockSpatialForm({
  block,
  campaignAccent,
  section = "all",
  onUpdateBlock,
}: BlockSpatialFormProps) {
  const t = useTranslations("studio.inspector");
  const accentColor = block.style.accentColor || campaignAccent;

  const updateStyle = (patch: Partial<SpatialBlock["style"]>) => {
    onUpdateBlock(block.id, { style: { ...block.style, ...patch } });
  };

  const showTransform = section === "all" || section === "transform";
  const showAppearance = section === "all" || section === "appearance";

  return (
    <div className="space-y-3 px-3.5 pb-4">
      {showTransform ? (
        <>
          {/* Compact Photoshop/Figma 2-col numeric grid */}
          <div className="grid grid-cols-2 gap-1.5">
            <NumericField
              prefix="X"
              value={Number(block.x.toFixed(2))}
              onChange={(v) => onUpdateBlock(block.id, { x: v })}
            />
            <NumericField
              prefix="Y"
              value={Number(block.y.toFixed(2))}
              onChange={(v) => onUpdateBlock(block.id, { y: v })}
            />
            <NumericField
              prefix="W"
              value={Number(block.width.toFixed(2))}
              onChange={(v) =>
                onUpdateBlock(block.id, {
                  width: Math.max(0.16, Math.min(2.0, v)),
                })
              }
            />
            <NumericField
              prefix="H"
              value={Number(block.height.toFixed(2))}
              onChange={(v) =>
                onUpdateBlock(block.id, {
                  height: Math.max(0.08, Math.min(1.6, v)),
                })
              }
            />
            <NumericField
              prefix="Z"
              step={0.01}
              value={Number(block.z.toFixed(2))}
              onChange={(v) =>
                onUpdateBlock(block.id, { z: Math.max(0, Math.min(0.4, v)) })
              }
            />
            <NumericField
              prefix="°"
              step={1}
              value={block.rotationY}
              onChange={(v) =>
                onUpdateBlock(block.id, {
                  rotationY: Math.max(-60, Math.min(60, Math.round(v))),
                })
              }
            />
          </div>

          <div className="space-y-2.5 pt-1">
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <Label className="text-[11px] text-muted-foreground">
                  {t("posZ")}
                </Label>
                <span className="font-mono text-muted-foreground">
                  {block.z.toFixed(2)}m
                </span>
              </div>
              <Slider
                min={0}
                max={0.25}
                step={0.01}
                value={[block.z]}
                onValueChange={(v) =>
                  onUpdateBlock(block.id, { z: sliderNum(v) })
                }
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <Label className="text-[11px] text-muted-foreground">
                  {t("rotationY")}
                </Label>
                <span className="font-mono text-muted-foreground">
                  {block.rotationY}°
                </span>
              </div>
              <Slider
                min={-45}
                max={45}
                step={1}
                value={[block.rotationY]}
                onValueChange={(v) =>
                  onUpdateBlock(block.id, { rotationY: sliderNum(v) })
                }
              />
            </div>
          </div>
        </>
      ) : null}

      {showAppearance ? (
        <div className="space-y-3">
          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <Label className="text-[11px] text-muted-foreground">
                {t("borderRadius")}
              </Label>
              <span className="font-mono text-muted-foreground">
                {block.style.borderRadius ?? 16}px
              </span>
            </div>
            <Slider
              min={0}
              max={32}
              step={2}
              value={[block.style.borderRadius ?? 16]}
              onValueChange={(v) =>
                updateStyle({ borderRadius: sliderNum(v) })
              }
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <Label className="text-[11px] text-muted-foreground">
                {t("opacity")}
              </Label>
              <span className="font-mono text-muted-foreground">
                {Math.round((block.style.opacity ?? 0.94) * 100)}%
              </span>
            </div>
            <Slider
              min={0.2}
              max={1}
              step={0.02}
              value={[block.style.opacity ?? 0.94]}
              onValueChange={(v) => updateStyle({ opacity: sliderNum(v) })}
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-[11px] text-muted-foreground">
              {t("blockAccent")}
            </Label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                className="h-7 w-9 cursor-pointer rounded border border-white/[0.1] bg-transparent p-0.5"
                value={accentColor}
                onChange={(e) => updateStyle({ accentColor: e.target.value })}
              />
              <Input
                value={accentColor}
                onChange={(e) => updateStyle({ accentColor: e.target.value })}
                className="h-7 font-mono text-xs"
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
