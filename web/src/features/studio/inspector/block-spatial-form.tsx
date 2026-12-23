"use client";

import { useState } from "react";
import {
  ArrowLeftRight,
  ArrowUpDown,
  CornerUpLeft,
  Link2,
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

interface FigmaScrubInputProps {
  prefix: React.ReactNode;
  label: string;
  value: number;
  step?: number;
  scrubStep?: number;
  min?: number;
  max?: number;
  suffix?: string;
  onChange: (val: number, commit?: boolean) => void;
}

function FigmaScrubInput({
  prefix,
  label,
  value,
  step = 0.02,
  scrubStep = 0.01,
  min = -Infinity,
  max = Infinity,
  suffix,
  onChange,
}: FigmaScrubInputProps) {
  const [scrubbing, setScrubbing] = useState(false);

  function clamp(v: number): number {
    const bounded = Math.max(min, Math.min(max, v));
    return step >= 1 ? Math.round(bounded) : round2(bounded);
  }

  function handlePrefixPointerDown(e: React.PointerEvent<HTMLSpanElement>) {
    e.preventDefault();
    const startX = e.clientX;
    const startVal = Number.isFinite(value) ? value : 0;
    let latestVal = startVal;
    let moved = false;

    setScrubbing(true);
    document.body.style.cursor = "ew-resize";

    function onMove(ev: PointerEvent) {
      const dx = ev.clientX - startX;
      if (Math.abs(dx) > 1) moved = true;
      const mult = ev.shiftKey ? 5 : ev.altKey ? 0.25 : 1;
      latestVal = clamp(startVal + dx * scrubStep * mult);
      onChange(latestVal, false);
    }

    function onUp() {
      setScrubbing(false);
      document.body.style.cursor = "";
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (moved) {
        onChange(latestVal, true);
      }
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  return (
    <div
      title={label}
      className={cn(
        "flex h-7 items-center gap-1 rounded-md border bg-white/[0.03] px-1.5 transition-colors focus-within:border-[#2f7cf6]",
        scrubbing ? "border-[#2f7cf6] bg-[#2f7cf6]/10" : "border-white/[0.07]",
      )}
    >
      <span
        onPointerDown={handlePrefixPointerDown}
        className="flex h-full min-w-[18px] shrink-0 cursor-ew-resize items-center justify-center rounded text-[11px] font-semibold text-muted-foreground select-none hover:text-foreground"
      >
        {prefix}
      </span>
      <input
        type="number"
        step={step}
        value={Number.isFinite(value) ? value : 0}
        onChange={(e) => {
          const parsed = Number.parseFloat(e.target.value);
          if (!Number.isNaN(parsed)) onChange(clamp(parsed), false);
        }}
        onBlur={() => onChange(clamp(value), true)}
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

  function handleWidthChange(nextW: number, commit = false) {
    const clampedW = round2(Math.max(0.16, Math.min(2.0, nextW)));
    if (lockAspect && block.width > 0) {
      const ratio = block.height / block.width;
      const nextH = round2(Math.max(0.05, Math.min(1.6, clampedW * ratio)));
      onUpdateBlock(block.id, { width: clampedW, height: nextH }, commit);
    } else {
      onUpdateBlock(block.id, { width: clampedW }, commit);
    }
  }

  function handleHeightChange(nextH: number, commit = false) {
    const clampedH = round2(Math.max(0.05, Math.min(1.6, nextH)));
    if (lockAspect && block.height > 0) {
      const ratio = block.width / block.height;
      const nextW = round2(Math.max(0.16, Math.min(2.0, clampedH * ratio)));
      onUpdateBlock(block.id, { width: nextW, height: clampedH }, commit);
    } else {
      onUpdateBlock(block.id, { height: clampedH }, commit);
    }
  }

  function handleToggleCorners() {
    if (independentCorners) {
      setIndependentCorners(false);
      updateStyle({ borderRadius: radii[0], borderRadii: undefined }, true);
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

  function handleCornerChange(
    index: 0 | 1 | 2 | 3,
    val: number,
    commit = false,
  ) {
    const clamped = Math.max(0, Math.min(64, Math.round(val)));
    const next: [number, number, number, number] = [...radii];
    next[index] = clamped;
    updateStyle({ borderRadii: next, borderRadius: next[0] }, commit);
  }

  const showTransform = section === "all" || section === "transform";
  const showAppearance = section === "all" || section === "appearance";

  return (
    <div className="space-y-2.5 px-3.5 pb-4">
      {showTransform ? (
        <>
          {/* Scrubbable X / Y / Z Row (Explicit X, Y, Z axis letters) */}
          <div className="grid grid-cols-3 gap-1.5">
            <FigmaScrubInput
              prefix={<span className="text-red-400/90">X</span>}
              label={t("posX")}
              value={Number(block.x.toFixed(2))}
              step={0.02}
              scrubStep={0.006}
              min={-2}
              max={2}
              onChange={(v, commit) =>
                onUpdateBlock(block.id, { x: v }, commit)
              }
            />
            <FigmaScrubInput
              prefix={<span className="text-emerald-400/90">Y</span>}
              label={t("posY")}
              value={Number(block.y.toFixed(2))}
              step={0.02}
              scrubStep={0.006}
              min={-2}
              max={2}
              onChange={(v, commit) =>
                onUpdateBlock(block.id, { y: v }, commit)
              }
            />
            <FigmaScrubInput
              prefix={<span className="text-blue-400/90">Z</span>}
              label={t("posZ")}
              value={Number(block.z.toFixed(2))}
              step={0.01}
              scrubStep={0.002}
              min={0}
              max={0.4}
              onChange={(v, commit) =>
                onUpdateBlock(block.id, { z: v }, commit)
              }
            />
          </div>

          {/* Scrubbable Width / Height + Lock Proportions */}
          <div className="flex items-center gap-1.5">
            <div className="grid flex-1 grid-cols-2 gap-1.5">
              <FigmaScrubInput
                prefix={<ArrowLeftRight className="size-3" />}
                label={t("width")}
                value={Number(block.width.toFixed(2))}
                step={0.02}
                scrubStep={0.005}
                min={0.16}
                max={2.0}
                onChange={handleWidthChange}
              />
              <FigmaScrubInput
                prefix={<ArrowUpDown className="size-3" />}
                label={t("height")}
                value={Number(block.height.toFixed(2))}
                step={0.02}
                scrubStep={0.005}
                min={0.05}
                max={1.6}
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

          {/* Scrubbable Rotation Y + Corner Radius Quick Row */}
          <div className="grid grid-cols-2 gap-1.5">
            <FigmaScrubInput
              prefix={<RotateCw className="size-3" />}
              label={t("rotationY")}
              value={block.rotationY}
              step={1}
              scrubStep={0.4}
              min={-60}
              max={60}
              suffix="°"
              onChange={(v, commit) =>
                onUpdateBlock(block.id, { rotationY: Math.round(v) }, commit)
              }
            />
            <div className="flex items-center gap-1">
              <div className="flex-1">
                <FigmaScrubInput
                  prefix={<CornerUpLeft className="size-3" />}
                  label={t("borderRadius")}
                  value={uniformRadius}
                  step={1}
                  scrubStep={0.3}
                  min={0}
                  max={64}
                  suffix="px"
                  onChange={(v, commit) =>
                    updateStyle(
                      {
                        borderRadius: Math.round(v),
                        borderRadii: undefined,
                      },
                      commit,
                    )
                  }
                />
              </div>
              <button
                type="button"
                title={
                  independentCorners
                    ? t("linkCorners")
                    : t("independentCorners")
                }
                onClick={handleToggleCorners}
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-md border transition-colors",
                  independentCorners
                    ? "border-[#2f7cf6] bg-[#2f7cf6]/20 text-blue-300"
                    : "border-white/[0.07] bg-white/[0.03] text-muted-foreground hover:text-foreground",
                )}
              >
                <Scan className="size-3" />
              </button>
            </div>
          </div>

          {/* Independent 4-Corner Scrubbable Grid when unlinked */}
          {independentCorners ? (
            <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-white/[0.06] bg-white/[0.02] p-2">
              <FigmaScrubInput
                prefix={<span className="text-xs leading-none">⌜</span>}
                label="Top-Left"
                step={1}
                scrubStep={0.3}
                min={0}
                max={64}
                suffix="px"
                value={radii[0]}
                onChange={(v, commit) => handleCornerChange(0, v, commit)}
              />
              <FigmaScrubInput
                prefix={<span className="text-xs leading-none">⌝</span>}
                label="Top-Right"
                step={1}
                scrubStep={0.3}
                min={0}
                max={64}
                suffix="px"
                value={radii[1]}
                onChange={(v, commit) => handleCornerChange(1, v, commit)}
              />
              <FigmaScrubInput
                prefix={<span className="text-xs leading-none">⌞</span>}
                label="Bottom-Left"
                step={1}
                scrubStep={0.3}
                min={0}
                max={64}
                suffix="px"
                value={radii[3]}
                onChange={(v, commit) => handleCornerChange(3, v, commit)}
              />
              <FigmaScrubInput
                prefix={<span className="text-xs leading-none">⌟</span>}
                label="Bottom-Right"
                step={1}
                scrubStep={0.3}
                min={0}
                max={64}
                suffix="px"
                value={radii[2]}
                onChange={(v, commit) => handleCornerChange(2, v, commit)}
              />
            </div>
          ) : null}
        </>
      ) : null}

      {showAppearance ? (
        <div className="space-y-3">
          {/* Opacity */}
          <div className="space-y-1.5">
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
