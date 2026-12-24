"use client";

import {
  Circle,
  Hexagon,
  RectangleHorizontal,
  Square,
  Star,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { TargetShapeKind } from "@/types";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

interface DynamicShapeSectionProps {
  shapeKind?: TargetShapeKind;
  shapeSides?: number;
  shapeInnerRatio?: number;
  onChange: (
    patch: {
      shapeKind?: TargetShapeKind;
      shapeSides?: number;
      shapeInnerRatio?: number;
    },
    commit?: boolean,
  ) => void;
}

function sliderVal(v: number | readonly number[]): number {
  return typeof v === "number" ? v : (v[0] ?? 0);
}

export function DynamicShapeSection({
  shapeKind = "rect",
  shapeSides,
  shapeInnerRatio,
  onChange,
}: DynamicShapeSectionProps) {
  const t = useTranslations("studio.targetDesigner");

  const options: {
    id: TargetShapeKind;
    icon: typeof Square;
    label: string;
  }[] = [
    { id: "rect", icon: Square, label: t("shapeKinds.rect") },
    { id: "ellipse", icon: Circle, label: t("shapeKinds.ellipse") },
    { id: "pill", icon: RectangleHorizontal, label: t("shapeKinds.pill") },
    { id: "polygon", icon: Hexagon, label: t("shapeKinds.polygon") },
    { id: "star", icon: Star, label: t("shapeKinds.star") },
  ];

  const isPoly = shapeKind === "polygon";
  const isStar = shapeKind === "star";
  const currentSides = shapeSides ?? (isStar ? 5 : 6);
  const currentInner = shapeInnerRatio ?? 0.45;

  return (
    <div className="space-y-2.5 px-3.5 py-3">
      <span className="block text-[11px] font-semibold text-foreground">
        {t("shapeSection")}
      </span>

      <div className="grid grid-cols-5 gap-1">
        {options.map((item) => {
          const Icon = item.icon;
          const active = shapeKind === item.id;
          return (
            <button
              key={item.id}
              type="button"
              title={item.label}
              onClick={() =>
                onChange(
                  {
                    shapeKind: item.id,
                    ...(item.id === "polygon" && !shapeSides
                      ? { shapeSides: 6 }
                      : {}),
                    ...(item.id === "star"
                      ? {
                          shapeSides: shapeSides ?? 5,
                          shapeInnerRatio: shapeInnerRatio ?? 0.45,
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

      {isPoly || isStar ? (
        <div className="space-y-2.5 pt-1">
          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <Label className="text-[11px] text-muted-foreground">
                {isStar ? t("shapePoints") : t("shapeSides")}
              </Label>
              <span className="font-mono text-muted-foreground">
                {currentSides}
              </span>
            </div>
            <Slider
              min={3}
              max={isStar ? 16 : 12}
              step={1}
              value={[currentSides]}
              onValueChange={(v) =>
                onChange({ shapeSides: Math.round(sliderVal(v)) }, true)
              }
            />
          </div>

          {isStar ? (
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <Label className="text-[11px] text-muted-foreground">
                  {t("shapeInnerRatio")}
                </Label>
                <span className="font-mono text-muted-foreground">
                  {Math.round(currentInner * 100)}%
                </span>
              </div>
              <Slider
                min={0.2}
                max={0.85}
                step={0.02}
                value={[currentInner]}
                onValueChange={(v) =>
                  onChange({ shapeInnerRatio: sliderVal(v) }, true)
                }
              />
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
