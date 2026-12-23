"use client";

import { LiquidGlass } from "liquid-glass-web-react";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
}

interface LiquidGlassSegmentedProps<T extends string> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  itemWidth?: number;
  height?: number;
  className?: string;
}

export function LiquidGlassSegmented<T extends string>({
  options,
  value,
  onChange,
  itemWidth = 104,
  height = 36,
  className = "",
}: LiquidGlassSegmentedProps<T>) {
  const activeIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );
  const lensX =
    options.length > 0 ? (activeIndex + 0.5) / options.length : 0.5;

  return (
    <div
      className={`inline-flex overflow-hidden rounded-full border border-white/60 bg-black/[0.04] p-0.5 shadow-inner dark:border-white/15 dark:bg-white/[0.06] ${className}`}
    >
      <LiquidGlass
        x={lensX}
        y={0.5}
        width={itemWidth - 4}
        height={height - 4}
        radius="auto"
        strength={0.09}
        chromaticAberration={0.22}
        curvature={0.75}
        glow={0.14}
        edgeHighlight={0.34}
      >
        <div
          className="grid items-center"
          style={{
            gridTemplateColumns: `repeat(${options.length}, ${itemWidth}px)`,
            height,
          }}
        >
          {options.map((option) => {
            const isActive = option.value === value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => onChange(option.value)}
                className={`flex h-full items-center justify-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-colors ${
                  isActive
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground/80"
                }`}
              >
                {option.icon}
                <span className="truncate">{option.label}</span>
              </button>
            );
          })}
        </div>
      </LiquidGlass>
    </div>
  );
}
