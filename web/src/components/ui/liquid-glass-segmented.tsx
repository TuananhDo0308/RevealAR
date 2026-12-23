"use client";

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

/**
 * Apple iOS 26 Liquid Glass Segmented Control.
 * Uses a sliding translucent glass thumb behind crisp, un-warped labels
 * (no SVG displacement distortion over small UI typography).
 */
export function LiquidGlassSegmented<T extends string>({
  options,
  value,
  onChange,
  itemWidth = 108,
  height = 36,
  className = "",
}: LiquidGlassSegmentedProps<T>) {
  const activeIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );
  const count = Math.max(1, options.length);

  return (
    <div
      role="tablist"
      className={`relative inline-grid items-center rounded-full border border-white/75 bg-black/[0.045] p-1 shadow-[inset_0_1px_2px_rgba(15,23,42,0.06)] backdrop-blur-xl dark:border-white/15 dark:bg-white/[0.08] ${className}`}
      style={{
        gridTemplateColumns: `repeat(${count}, ${itemWidth}px)`,
        height,
      }}
    >
      {/* Sliding Liquid Glass Pill Indicator */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1 bottom-1 left-1 rounded-full border border-white/90 bg-gradient-to-b from-white/95 to-white/75 shadow-[inset_0_1px_0.5px_rgba(255,255,255,1),0_3px_10px_-2px_rgba(15,23,42,0.12),0_1px_2px_rgba(15,23,42,0.06)] backdrop-blur-2xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] dark:border-white/25 dark:from-white/22 dark:to-white/12 dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.4),0_4px_14px_rgba(0,0,0,0.4)]"
        style={{
          width: `calc((100% - 8px) / ${count})`,
          transform: `translateX(${activeIndex * 100}%)`,
        }}
      />

      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(option.value)}
            className={`relative z-10 flex h-full items-center justify-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-colors duration-200 ${
              isActive
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground/85"
            }`}
          >
            {option.icon}
            <span className="truncate">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
