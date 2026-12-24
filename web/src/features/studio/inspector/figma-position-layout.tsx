"use client";

import { useState } from "react";
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalSpaceAround,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalSpaceAround,
  Blend,
  Eye,
  EyeOff,
  FlipHorizontal2,
  FlipVertical2,
  Link2,
  RotateCcw,
  Scan,
  Unlink2,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type {
  AlignAxis,
  DistributeAxis,
  FlipAxis,
  SpatialBlock,
} from "@/types";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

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

export function FigmaScrubInput({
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
      if (moved) onChange(latestVal, true);
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  return (
    <div
      title={label}
      className={cn(
        "flex h-7 items-center gap-1 rounded-md border bg-white/[0.04] px-1.5 transition-colors focus-within:border-[#2f7cf6]",
        scrubbing ? "border-[#2f7cf6] bg-[#2f7cf6]/10" : "border-white/[0.07]",
      )}
    >
      <span
        onPointerDown={handlePrefixPointerDown}
        className="flex h-full min-w-[16px] shrink-0 cursor-ew-resize items-center justify-center text-[11px] font-medium text-muted-foreground select-none hover:text-foreground"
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

interface AlignmentToolbarProps {
  canDistribute: boolean;
  onAlign: (axis: AlignAxis) => void;
  onDistribute: (axis: DistributeAxis) => void;
}

export function AlignmentToolbar({
  canDistribute,
  onAlign,
  onDistribute,
}: AlignmentToolbarProps) {
  const t = useTranslations("studio.inspector");

  const alignButtons: {
    axis: AlignAxis;
    icon: typeof AlignStartVertical;
    label: string;
  }[] = [
    { axis: "left", icon: AlignStartVertical, label: t("alignLeft") },
    { axis: "centerX", icon: AlignCenterVertical, label: t("alignCenterX") },
    { axis: "right", icon: AlignEndVertical, label: t("alignRight") },
    { axis: "top", icon: AlignStartHorizontal, label: t("alignTop") },
    { axis: "centerY", icon: AlignCenterHorizontal, label: t("alignCenterY") },
    { axis: "bottom", icon: AlignEndHorizontal, label: t("alignBottom") },
  ];

  return (
    <div className="space-y-1.5">
      <div className="grid grid-cols-6 gap-1">
        {alignButtons.map((btn) => {
          const Icon = btn.icon;
          return (
            <button
              key={btn.axis}
              type="button"
              title={btn.label}
              onClick={() => onAlign(btn.axis)}
              className="flex h-7 items-center justify-center rounded-md border border-white/[0.06] bg-white/[0.03] text-muted-foreground transition-colors hover:bg-white/[0.08] hover:text-foreground"
            >
              <Icon className="size-3.5" />
            </button>
          );
        })}
      </div>

      {canDistribute ? (
        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => onDistribute("horizontal")}
            className="flex h-7 items-center justify-center gap-1.5 rounded-md border border-white/[0.06] bg-white/[0.03] text-[11px] text-muted-foreground transition-colors hover:bg-white/[0.08] hover:text-foreground"
          >
            <AlignHorizontalSpaceAround className="size-3.5" />
            <span>{t("distributeH")}</span>
          </button>
          <button
            type="button"
            onClick={() => onDistribute("vertical")}
            className="flex h-7 items-center justify-center gap-1.5 rounded-md border border-white/[0.06] bg-white/[0.03] text-[11px] text-muted-foreground transition-colors hover:bg-white/[0.08] hover:text-foreground"
          >
            <AlignVerticalSpaceAround className="size-3.5" />
            <span>{t("distributeV")}</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}

interface FigmaPositionLayoutProps {
  block: SpatialBlock;
  onUpdateBlock: (
    id: string,
    patch: Partial<SpatialBlock>,
    commitHistory?: boolean,
  ) => void;
  onAlign: (axis: AlignAxis) => void;
  onDistribute: (axis: DistributeAxis) => void;
  onFlip: (axis: FlipAxis) => void;
}

export function FigmaPositionLayout({
  block,
  onUpdateBlock,
  onAlign,
  onDistribute,
  onFlip,
}: FigmaPositionLayoutProps) {
  const t = useTranslations("studio.inspector");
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
  const opacityPct = Math.round((block.style.opacity ?? 0.96) * 100);
  const isContainer = block.type === "card" || block.type === "group";

  const updateStyle = (
    patch: Partial<SpatialBlock["style"]>,
    commit = false,
  ) => {
    onUpdateBlock(block.id, { style: { ...block.style, ...patch } }, commit);
  };

  function handleWidthChange(nextW: number, commit = false) {
    if (lockAspect && block.width > 0) {
      const ratio = block.height / block.width;
      const nextH = round2(Math.max(0.06, Math.min(2.0, nextW * ratio)));
      onUpdateBlock(block.id, { width: nextW, height: nextH }, commit);
    } else {
      onUpdateBlock(block.id, { width: nextW }, commit);
    }
  }

  function handleHeightChange(nextH: number, commit = false) {
    if (lockAspect && block.height > 0) {
      const ratio = block.width / block.height;
      const nextW = round2(Math.max(0.12, Math.min(2.4, nextH * ratio)));
      onUpdateBlock(block.id, { width: nextW, height: nextH }, commit);
    } else {
      onUpdateBlock(block.id, { height: nextH }, commit);
    }
  }

  function handleUniformRadiusChange(val: number, commit = false) {
    const r = Math.max(0, Math.min(96, Math.round(val)));
    updateStyle({ borderRadius: r, borderRadii: undefined }, commit);
  }

  function handleCornerChange(
    idx: 0 | 1 | 2 | 3,
    val: number,
    commit = false,
  ) {
    const r = Math.max(0, Math.min(96, Math.round(val)));
    const next: [number, number, number, number] = [...radii] as [
      number,
      number,
      number,
      number,
    ];
    next[idx] = r;
    updateStyle({ borderRadii: next, borderRadius: next[0] }, commit);
  }

  return (
    <div>
      {/* 1. FIGMA POSITION SECTION */}
      <div className="space-y-2.5 px-3.5 py-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-foreground">
            {t("sectionPosition")}
          </span>
        </div>

        {/* 6-way Alignment Bar (Figma UI3) */}
        <AlignmentToolbar
          canDistribute={false}
          onAlign={onAlign}
          onDistribute={onDistribute}
        />

        {/* X / Y / Z Coordinates */}
        <div className="grid grid-cols-2 gap-1.5">
          <FigmaScrubInput
            prefix={<span className="font-mono text-[10px] text-red-400">X</span>}
            label={t("posX")}
            value={block.x}
            step={0.02}
            scrubStep={0.01}
            min={-2}
            max={2}
            onChange={(val, commit) =>
              onUpdateBlock(block.id, { x: val }, commit)
            }
          />
          <FigmaScrubInput
            prefix={<span className="font-mono text-[10px] text-emerald-400">Y</span>}
            label={t("posY")}
            value={block.y}
            step={0.02}
            scrubStep={0.01}
            min={-2}
            max={2}
            onChange={(val, commit) =>
              onUpdateBlock(block.id, { y: val }, commit)
            }
          />
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <FigmaScrubInput
            prefix={<span className="font-mono text-[10px] text-blue-400">Z</span>}
            label={t("depthZ")}
            value={block.z}
            step={0.01}
            scrubStep={0.005}
            min={0}
            max={0.6}
            suffix="m"
            onChange={(val, commit) =>
              onUpdateBlock(block.id, { z: val }, commit)
            }
          />
          <FigmaScrubInput
            prefix={<span className="text-[11px]">∠</span>}
            label={t("rotationY")}
            value={block.rotationY}
            step={1}
            scrubStep={0.5}
            min={-180}
            max={180}
            suffix="°"
            onChange={(val, commit) =>
              onUpdateBlock(block.id, { rotationY: val }, commit)
            }
          />
        </div>

        {/* Rotation Reset & Flip Horizontal / Flip Vertical (Figma UI3 Row) */}
        <div className="grid grid-cols-3 gap-1">
          <button
            type="button"
            title={t("resetRotation")}
            onClick={() => onUpdateBlock(block.id, { rotationY: 0 }, true)}
            className="flex h-7 items-center justify-center gap-1 rounded-md border border-white/[0.06] bg-white/[0.03] text-[10px] text-muted-foreground transition-colors hover:bg-white/[0.08] hover:text-foreground"
          >
            <RotateCcw className="size-3" />
            <span>0°</span>
          </button>
          <button
            type="button"
            title={t("flipH")}
            onClick={() => onFlip("horizontal")}
            className="flex h-7 items-center justify-center rounded-md border border-white/[0.06] bg-white/[0.03] text-muted-foreground transition-colors hover:bg-white/[0.08] hover:text-foreground"
          >
            <FlipHorizontal2 className="size-3.5" />
          </button>
          <button
            type="button"
            title={t("flipV")}
            onClick={() => onFlip("vertical")}
            className="flex h-7 items-center justify-center rounded-md border border-white/[0.06] bg-white/[0.03] text-muted-foreground transition-colors hover:bg-white/[0.08] hover:text-foreground"
          >
            <FlipVertical2 className="size-3.5" />
          </button>
        </div>
      </div>

      <Separator className="bg-white/[0.06]" />

      {/* 2. FIGMA LAYOUT SECTION */}
      <div className="space-y-2.5 px-3.5 py-3">
        <span className="text-[11px] font-semibold text-foreground">
          {t("sectionLayout")}
        </span>

        <div className="grid grid-cols-[1fr_1fr_auto] items-center gap-1.5">
          <FigmaScrubInput
            prefix={<span className="font-mono text-[10px]">W</span>}
            label={t("width")}
            value={block.width}
            step={0.02}
            scrubStep={0.01}
            min={0.12}
            max={2.4}
            onChange={handleWidthChange}
          />
          <FigmaScrubInput
            prefix={<span className="font-mono text-[10px]">H</span>}
            label={t("height")}
            value={block.height}
            step={0.02}
            scrubStep={0.01}
            min={0.05}
            max={2.0}
            onChange={handleHeightChange}
          />
          <button
            type="button"
            title={t("lockAspectRatio")}
            onClick={() => setLockAspect((v) => !v)}
            className={cn(
              "flex size-7 items-center justify-center rounded-md border transition-colors",
              lockAspect
                ? "border-[#2f7cf6] bg-[#2f7cf6]/20 text-[#60a5fa]"
                : "border-white/[0.07] bg-white/[0.03] text-muted-foreground hover:bg-white/[0.08] hover:text-foreground",
            )}
          >
            {lockAspect ? (
              <Link2 className="size-3.5" />
            ) : (
              <Unlink2 className="size-3.5" />
            )}
          </button>
        </div>

        {isContainer ? (
          <label className="flex cursor-pointer items-center gap-2 pt-0.5 text-xs text-muted-foreground hover:text-foreground">
            <Checkbox
              checked={Boolean(block.style.clipContent)}
              onCheckedChange={(checked) =>
                updateStyle({ clipContent: Boolean(checked) }, true)
              }
            />
            <span>{t("clipContent")}</span>
          </label>
        ) : null}
      </div>

      <Separator className="bg-white/[0.06]" />

      {/* 3. FIGMA APPEARANCE SECTION */}
      <div className="space-y-2.5 px-3.5 py-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-foreground">
            {t("sectionAppearance")}
          </span>
          <button
            type="button"
            title={t("toggleVisibility")}
            onClick={() =>
              onUpdateBlock(block.id, { visible: !block.visible }, true)
            }
            className="flex size-5 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-white/[0.08] hover:text-foreground"
          >
            {block.visible ? (
              <Eye className="size-3.5" />
            ) : (
              <EyeOff className="size-3.5 text-amber-400" />
            )}
          </button>
        </div>

        {/* Figma single-row Opacity % + Corner Radius + 4-Corner Toggle */}
        <div className="grid grid-cols-[1fr_1fr_auto] items-center gap-1.5">
          <FigmaScrubInput
            prefix={<Blend className="size-3" />}
            label={t("opacity")}
            value={opacityPct}
            step={1}
            scrubStep={1}
            min={5}
            max={100}
            suffix="%"
            onChange={(val, commit) =>
              updateStyle({ opacity: round2(val / 100) }, commit)
            }
          />
          <FigmaScrubInput
            prefix={<span className="font-mono text-[10px]">⌜</span>}
            label={t("borderRadius")}
            value={uniformRadius}
            step={1}
            scrubStep={0.5}
            min={0}
            max={96}
            onChange={handleUniformRadiusChange}
          />
          <button
            type="button"
            title={
              independentCorners ? t("linkCorners") : t("independentCorners")
            }
            onClick={() => {
              const next = !independentCorners;
              setIndependentCorners(next);
              if (next) {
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
              } else {
                updateStyle(
                  { borderRadius: radii[0], borderRadii: undefined },
                  true,
                );
              }
            }}
            className={cn(
              "flex size-7 items-center justify-center rounded-md border transition-colors",
              independentCorners
                ? "border-[#2f7cf6] bg-[#2f7cf6]/20 text-[#60a5fa]"
                : "border-white/[0.07] bg-white/[0.03] text-muted-foreground hover:bg-white/[0.08] hover:text-foreground",
            )}
          >
            <Scan className="size-3.5" />
          </button>
        </div>

        {/* Independent 4-Corner Grid (TL, TR, BL, BR) */}
        {independentCorners ? (
          <div className="grid grid-cols-2 gap-1.5 pt-0.5">
            <FigmaScrubInput
              prefix={<span className="font-mono text-[9px]">TL</span>}
              label={t("cornerTL")}
              value={radii[0]}
              step={1}
              scrubStep={0.5}
              min={0}
              max={96}
              onChange={(val, commit) => handleCornerChange(0, val, commit)}
            />
            <FigmaScrubInput
              prefix={<span className="font-mono text-[9px]">TR</span>}
              label={t("cornerTR")}
              value={radii[1]}
              step={1}
              scrubStep={0.5}
              min={0}
              max={96}
              onChange={(val, commit) => handleCornerChange(1, val, commit)}
            />
            <FigmaScrubInput
              prefix={<span className="font-mono text-[9px]">BL</span>}
              label={t("cornerBL")}
              value={radii[3]}
              step={1}
              scrubStep={0.5}
              min={0}
              max={96}
              onChange={(val, commit) => handleCornerChange(3, val, commit)}
            />
            <FigmaScrubInput
              prefix={<span className="font-mono text-[9px]">BR</span>}
              label={t("cornerBR")}
              value={radii[2]}
              step={1}
              scrubStep={0.5}
              min={0}
              max={96}
              onChange={(val, commit) => handleCornerChange(2, val, commit)}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
