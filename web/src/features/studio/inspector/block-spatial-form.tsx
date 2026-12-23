"use client";

import { useTranslations } from "next-intl";
import type { SpatialBlock } from "@/types";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";

interface BlockSpatialFormProps {
  block: SpatialBlock;
  campaignAccent: string;
  onUpdateBlock: (
    id: string,
    patch: Partial<SpatialBlock>,
    commitHistory?: boolean
  ) => void;
}

function sliderNum(val: number | readonly number[]): number {
  return typeof val === "number" ? val : (val[0] ?? 0);
}

export function BlockSpatialForm({
  block,
  campaignAccent,
  onUpdateBlock,
}: BlockSpatialFormProps) {
  const t = useTranslations("studio.inspector");
  const accentColor = block.style.accentColor || campaignAccent;

  const updateStyle = (patch: Partial<SpatialBlock["style"]>) => {
    onUpdateBlock(block.id, { style: { ...block.style, ...patch } });
  };

  return (
    <div className="space-y-4 p-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <Label className="text-xs">{t("posX")}</Label>
            <span className="font-mono text-muted-foreground">
              {block.x.toFixed(2)}
            </span>
          </div>
          <Slider
            min={-1.5}
            max={1.5}
            step={0.02}
            value={[block.x]}
            onValueChange={(v) => onUpdateBlock(block.id, { x: sliderNum(v) })}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <Label className="text-xs">{t("posY")}</Label>
            <span className="font-mono text-muted-foreground">
              {block.y.toFixed(2)}
            </span>
          </div>
          <Slider
            min={-1.2}
            max={1.2}
            step={0.02}
            value={[block.y]}
            onValueChange={(v) => onUpdateBlock(block.id, { y: sliderNum(v) })}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between text-xs">
          <Label className="text-xs">{t("posZ")}</Label>
          <span className="font-mono text-muted-foreground">
            {block.z.toFixed(2)}m
          </span>
        </div>
        <Slider
          min={0}
          max={0.25}
          step={0.01}
          value={[block.z]}
          onValueChange={(v) => onUpdateBlock(block.id, { z: sliderNum(v) })}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <Label className="text-xs">{t("width")}</Label>
            <span className="font-mono text-muted-foreground">
              {block.width.toFixed(2)}
            </span>
          </div>
          <Slider
            min={0.2}
            max={1.6}
            step={0.02}
            value={[block.width]}
            onValueChange={(v) =>
              onUpdateBlock(block.id, { width: sliderNum(v) })
            }
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <Label className="text-xs">{t("height")}</Label>
            <span className="font-mono text-muted-foreground">
              {block.height.toFixed(2)}
            </span>
          </div>
          <Slider
            min={0.1}
            max={1.2}
            step={0.02}
            value={[block.height]}
            onValueChange={(v) =>
              onUpdateBlock(block.id, { height: sliderNum(v) })
            }
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between text-xs">
          <Label className="text-xs">{t("rotationY")}</Label>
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

      <Separator />

      <div className="space-y-1.5">
        <div className="flex justify-between text-xs">
          <Label className="text-xs">{t("borderRadius")}</Label>
          <span className="font-mono text-muted-foreground">
            {block.style.borderRadius ?? 16}px
          </span>
        </div>
        <Slider
          min={0}
          max={32}
          step={2}
          value={[block.style.borderRadius ?? 16]}
          onValueChange={(v) => updateStyle({ borderRadius: sliderNum(v) })}
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between text-xs">
          <Label className="text-xs">{t("opacity")}</Label>
          <span className="font-mono text-muted-foreground">
            {Math.round((block.style.opacity ?? 0.94) * 100)}%
          </span>
        </div>
        <Slider
          min={0.4}
          max={1}
          step={0.02}
          value={[block.style.opacity ?? 0.94]}
          onValueChange={(v) => updateStyle({ opacity: sliderNum(v) })}
        />
      </div>

      <div className="space-y-2">
        <Label className="text-xs">{t("blockAccent")}</Label>
        <div className="flex items-center gap-2">
          <input
            type="color"
            className="h-8 w-10 cursor-pointer rounded border bg-transparent p-0.5"
            value={accentColor}
            onChange={(e) => updateStyle({ accentColor: e.target.value })}
          />
          <Input
            value={accentColor}
            onChange={(e) => updateStyle({ accentColor: e.target.value })}
          />
        </div>
      </div>
    </div>
  );
}
