"use client";

import { useState } from "react";
import {
  ArrowLeftRight,
  ArrowUpDown,
  CornerUpLeft,
  Layers2,
  Link2,
  MoveHorizontal,
  MoveVertical,
  RotateCw,
  Scan,
  Unlink2,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { SpatialBlock } from "@/types";
import { ColorPicker } from "@/components/ui/color-picker";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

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

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function FigmaNumberInput({
  icon,
  label,
  value,
  step = 0.02,
  suffix,
  onChange,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  step?: number;
  suffix?: string;
  onChange: (val: number) => void;
}) {
  return (
    <div
      title={label}
      className="flex h-7 items-center gap-1.5 rounded-md border border-white/[0.07] bg-white/[0.03] px-2 transition-colors focus-within:border-[#2f7cf6]"
    >
      <span className="flex shrink-0 items-center text-muted-foreground select-none">
        {icon}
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
      {suffix ? (
        <span className="shrink-0 text-[10px] text-muted-foreground select-none">
          {suffix}
        </span>
      ) : null}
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
  const [lockAspect, setLockAspect] = useState(false);
  const [independentCorners, setIndependentCorners] = useState(() =>
    Boolean(block.style.borderRadii),
  );

  const uniformRadius = block.style.borderRadius ?? 16;
  const radii: [number, number, number, number] = block.style.borderRadii ?? [
    uniformRadius,
    uniformRadius,
    uniformRadius,
    uniformRadius,
  ];

  const updateStyle = (
    patch: Partial<SpatialBlock["style"]>,
    commit = false,
  ) => {
    onUpdateBlock(block.id, { style: { ...block.style, ...patch } }, commit);
  };

  function handleWidthChange(nextW: number) {
    const clampedW = round2(Math.max(0.16, Math.min(2.0, nextW)));
    if (lockAspect && block.width > 0) {
      const ratio = block.height / block.width;
      const nextH = round2(Math.max(0.05, Math.min(1.6, clampedW * ratio)));
      onUpdateBlock(block.id, { width: clampedW, height: nextH });
    } else {
      onUpdateBlock(block.id, { width: clampedW });
    }
  }

  function handleHeightChange(nextH: number) {
    const clampedH = round2(Math.max(0.05, Math.min(1.6, nextH)));
    if (lockAspect && block.height > 0) {
      const ratio = block.width / block.height;
      const nextW = round2(Math.max(0.16, Math.min(2.0, clampedH * ratio)));
      onUpdateBlock(block.id, { width: nextW, height: clampedH });
    } else {
      onUpdateBlock(block.id, { height: clampedH });
    }
  }

  function handleToggleCorners() {
    if (independentCorners) {
      setIndependentCorners(false);
      updateStyle(
        { borderRadius: radii[0], borderRadii: undefined },
        true,
      );
    } else {
      setIndependentCorners(true);
      updateStyle(
        {
          borderRadii: [
            uniformRadius,
            uniformRadius,
            uniformRadius,
            uniformRadius,
          ],
        },
        true,
      );
    }
  }

  function handleCornerChange(index: 0 | 1 | 2 | 3, val: number) {
    const clamped = Math.max(0, Math.min(64, Math.round(val)));
    const next: [number, number, number, number] = [...radii];
    next[index] = clamped;
    updateStyle({ borderRadii: next, borderRadius: next[0] });
  }

  const showTransform = section === "all" || section === "transform";
  const showAppearance = section === "all" || section === "appearance";

  return (
    <div className="space-y-3 px-3.5 pb-4">
      {showTransform ? (
        <>
          {/* Figma Position X / Y */}
          <div className="grid grid-cols-2 gap-1.5">
            <FigmaNumberInput
              icon={<MoveHorizontal className="size-3" />}
              label={t("posX")}
              value={Number(block.x.toFixed(2))}
              onChange={(v) => onUpdateBlock(block.id, { x: round2(v) })}
            />
            <FigmaNumberInput
              icon={<MoveVertical className="size-3" />}
              label={t("posY")}
              value={Number(block.y.toFixed(2))}
              onChange={(v) => onUpdateBlock(block.id, { y: round2(v) })}
            />
          </div>

          {/* Figma Width / Height + Lock Proportions */}
          <div className="flex items-center gap-1.5">
            <div className="grid flex-1 grid-cols-2 gap-1.5">
              <FigmaNumberInput
                icon={<ArrowLeftRight className="size-3" />}
                label={t("width")}
                value={Number(block.width.toFixed(2))}
                onChange={handleWidthChange}
              />
              <FigmaNumberInput
                icon={<ArrowUpDown className="size-3" />}
                label={t("height")}
                value={Number(block.height.toFixed(2))}
                onChange={handleHeightChange}
              />
            </div>
            <button
              type="button"
              title={t("lockAspect")}
              onClick={() => setLockAspect((v) => !v)}
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-md border transition-colors",
                lockAspect
                  ? "border-[#2f7cf6] bg-[#2f7cf6]/20 text-blue-300"
                  : "border-white/[0.07] bg-white/[0.03] text-muted-foreground hover:text-foreground",
              )}
            >
              {lockAspect ? (
                <Link2 className="size-3.5" />
              ) : (
                <Unlink2 className="size-3.5" />
              )}
            </button>
          </div>

          {/* 3D Depth Z + Y-Axis Rotation */}
          <div className="grid grid-cols-2 gap-1.5">
            <FigmaNumberInput
              icon={<Layers2 className="size-3" />}
              label={t("posZ")}
              step={0.01}
              suffix="m"
              value={Number(block.z.toFixed(2))}
              onChange={(v) =>
                onUpdateBlock(block.id, {
                  z: round2(Math.max(0, Math.min(0.4, v))),
                })
              }
            />
            <FigmaNumberInput
              icon={<RotateCw className="size-3" />}
              label={t("rotationY")}
              step={1}
              suffix="°"
              value={block.rotationY}
              onChange={(v) =>
                onUpdateBlock(block.id, {
                  rotationY: Math.max(-60, Math.min(60, Math.round(v))),
                })
              }
            />
          </div>

          {/* Quick Depth & Tilt Sliders */}
          <div className="space-y-2 pt-0.5">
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
          {/* Figma-style Corner Radius (Uniform <-> Independent 4 Corners) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-[11px] text-muted-foreground">
                {t("borderRadius")}
              </Label>
              <button
                type="button"
                title={
                  independentCorners
                    ? t("linkCorners")
                    : t("independentCorners")
                }
                onClick={handleToggleCorners}
                className={cn(
                  "flex size-6 items-center justify-center rounded border transition-colors",
                  independentCorners
                    ? "border-[#2f7cf6] bg-[#2f7cf6]/20 text-blue-300"
                    : "border-white/[0.07] bg-white/[0.03] text-muted-foreground hover:text-foreground",
                )}
              >
                <Scan className="size-3" />
              </button>
            </div>

            {!independentCorners ? (
              <div className="flex items-center gap-2">
                <div className="w-24 shrink-0">
                  <FigmaNumberInput
                    icon={<CornerUpLeft className="size-3" />}
                    label={t("borderRadius")}
                    step={1}
                    suffix="px"
                    value={uniformRadius}
                    onChange={(v) =>
                      updateStyle({
                        borderRadius: Math.max(0, Math.min(64, Math.round(v))),
                        borderRadii: undefined,
                      })
                    }
                  />
                </div>
                <div className="flex-1">
                  <Slider
                    min={0}
                    max={40}
                    step={1}
                    value={[Math.min(40, uniformRadius)]}
                    onValueChange={(v) =>
                      updateStyle({
                        borderRadius: sliderNum(v),
                        borderRadii: undefined,
                      })
                    }
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-1.5">
                <FigmaNumberInput
                  icon={<span className="text-[11px] leading-none">⌜</span>}
                  label="Top-Left"
                  step={1}
                  suffix="px"
                  value={radii[0]}
                  onChange={(v) => handleCornerChange(0, v)}
                />
                <FigmaNumberInput
                  icon={<span className="text-[11px] leading-none">⌝</span>}
                  label="Top-Right"
                  step={1}
                  suffix="px"
                  value={radii[1]}
                  onChange={(v) => handleCornerChange(1, v)}
                />
                <FigmaNumberInput
                  icon={<span className="text-[11px] leading-none">⌞</span>}
                  label="Bottom-Left"
                  step={1}
                  suffix="px"
                  value={radii[3]}
                  onChange={(v) => handleCornerChange(3, v)}
                />
                <FigmaNumberInput
                  icon={<span className="text-[11px] leading-none">⌟</span>}
                  label="Bottom-Right"
                  step={1}
                  suffix="px"
                  value={radii[2]}
                  onChange={(v) => handleCornerChange(2, v)}
                />
              </div>
            )}
          </div>

          {/* Opacity */}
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

          {/* Shadcn Color Picker */}
          <div className="space-y-1.5">
            <Label className="text-[11px] text-muted-foreground">
              {t("blockAccent")}
            </Label>
            <ColorPicker
              value={accentColor}
              onChange={(hex) => updateStyle({ accentColor: hex })}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
