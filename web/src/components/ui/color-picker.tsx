"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

const DEFAULT_SWATCHES = [
  "#2f7cf6",
  "#6366f1",
  "#8b5cf6",
  "#ec4899",
  "#ef4444",
  "#f97316",
  "#eab308",
  "#10b981",
  "#06b6d4",
  "#c69749",
  "#ffffff",
  "#18181b",
];

function normalizeHex(raw: string, fallback = "#2f7cf6"): string {
  const cleaned = raw.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toLowerCase()}`;
  }
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split("")
      .map((c) => `${c}${c}`)
      .join("");
    return `#${expanded.toLowerCase()}`;
  }
  return fallback;
}

function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const safe = normalizeHex(hex).slice(1);
  const r = Number.parseInt(safe.slice(0, 2), 16) / 255;
  const g = Number.parseInt(safe.slice(2, 4), 16) / 255;
  const b = Number.parseInt(safe.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
  }

  return {
    h: Math.round(h),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function hslToHex(h: number, s: number, l: number): string {
  const sn = s / 100;
  const ln = l / 100;
  const a = sn * Math.min(ln, 1 - ln);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = ln - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

interface ColorPickerProps {
  value: string;
  onChange: (hex: string) => void;
  swatches?: { color: string; label?: string }[] | string[];
  compact?: boolean;
  label?: string;
  align?: "start" | "center" | "end";
  className?: string;
}

export function ColorPicker({
  value,
  onChange,
  swatches = DEFAULT_SWATCHES,
  compact = false,
  label,
  align = "end",
  className,
}: ColorPickerProps) {
  const safeHex = normalizeHex(value);
  const [hexDraft, setHexDraft] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const hsl = hexToHsl(safeHex);
  const displayHex = (hexDraft ?? safeHex).toUpperCase();

  const normalizedSwatches = swatches.map((s) =>
    typeof s === "string" ? { color: s, label: s } : s,
  );

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(safeHex.toUpperCase());
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <Popover onOpenChange={(open) => !open && setHexDraft(null)}>
      <PopoverTrigger
        render={
          <button
            type="button"
            title={label}
            className={cn(
              compact
                ? "flex h-7 items-center gap-1.5 rounded-md border border-white/[0.08] bg-white/[0.04] px-2 text-xs text-muted-foreground transition-colors hover:bg-white/[0.08] hover:text-foreground"
                : "flex h-8 w-full items-center gap-2 rounded-md border border-white/[0.08] bg-white/[0.03] px-2.5 text-left transition-colors hover:border-white/[0.18]",
              className,
            )}
          />
        }
      >
        <span
          className="size-4 shrink-0 rounded-[4px] border border-white/20 shadow-xs"
          style={{ backgroundColor: safeHex }}
        />
        {!compact ? (
          <span className="flex-1 truncate font-mono text-[11px] font-medium text-foreground">
            {safeHex.toUpperCase()}
          </span>
        ) : label ? (
          <span className="hidden max-w-20 truncate text-[11px] sm:inline">
            {label}
          </span>
        ) : null}
      </PopoverTrigger>

      <PopoverContent align={align} sideOffset={8} className="w-64 space-y-3 p-3">
        {/* Live Preview Bar + Hex Input */}
        <div className="flex items-center gap-2">
          <div
            className="size-8 shrink-0 rounded-lg border border-white/15 shadow-inner"
            style={{ backgroundColor: safeHex }}
          />
          <Input
            value={displayHex}
            onChange={(e) => {
              const raw = e.target.value;
              setHexDraft(raw);
              const cleaned = raw.trim().replace(/^#/, "");
              if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
                onChange(`#${cleaned.toLowerCase()}`);
              }
            }}
            onBlur={() => setHexDraft(null)}
            className="h-8 flex-1 font-mono text-xs uppercase"
            maxLength={7}
          />
          <button
            type="button"
            onClick={handleCopy}
            className="flex size-8 shrink-0 items-center justify-center rounded-md border border-white/[0.08] bg-white/[0.04] text-muted-foreground transition-colors hover:bg-white/[0.08] hover:text-foreground"
          >
            {copied ? (
              <Check className="size-3.5 text-emerald-400" />
            ) : (
              <Copy className="size-3.5" />
            )}
          </button>
        </div>

        {/* Hue & Lightness Sliders */}
        <div className="space-y-2.5">
          <div className="space-y-1">
            <div className="flex justify-between text-[10px] text-muted-foreground">
              <span>Hue</span>
              <span className="font-mono">{hsl.h}°</span>
            </div>
            <div
              className="rounded-full p-0.5"
              style={{
                background:
                  "linear-gradient(to right, #ef4444, #eab308, #22c55e, #06b6d4, #3b82f6, #a855f7, #ef4444)",
              }}
            >
              <Slider
                min={0}
                max={359}
                step={1}
                value={[hsl.h]}
                onValueChange={(v) => {
                  const nextH = typeof v === "number" ? v : (v[0] ?? 0);
                  setHexDraft(null);
                  onChange(
                    hslToHex(
                      nextH,
                      Math.max(hsl.s, 45),
                      Math.min(82, Math.max(24, hsl.l)),
                    ),
                  );
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <div className="flex justify-between text-[10px] text-muted-foreground">
                <span>Sat</span>
                <span className="font-mono">{hsl.s}%</span>
              </div>
              <Slider
                min={0}
                max={100}
                step={1}
                value={[hsl.s]}
                onValueChange={(v) => {
                  const nextS = typeof v === "number" ? v : (v[0] ?? 50);
                  setHexDraft(null);
                  onChange(hslToHex(hsl.h, nextS, hsl.l));
                }}
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[10px] text-muted-foreground">
                <span>Light</span>
                <span className="font-mono">{hsl.l}%</span>
              </div>
              <Slider
                min={4}
                max={98}
                step={1}
                value={[hsl.l]}
                onValueChange={(v) => {
                  const nextL = typeof v === "number" ? v : (v[0] ?? 50);
                  setHexDraft(null);
                  onChange(hslToHex(hsl.h, hsl.s, nextL));
                }}
              />
            </div>
          </div>
        </div>

        {/* Curated Swatches */}
        <div className="grid grid-cols-6 gap-1.5 pt-0.5">
          {normalizedSwatches.map((sw) => {
            const norm = normalizeHex(sw.color);
            const active = norm === safeHex;
            return (
              <button
                key={sw.color}
                type="button"
                title={sw.label}
                onClick={() => {
                  setHexDraft(null);
                  onChange(norm);
                }}
                className={cn(
                  "flex h-7 w-full items-center justify-center rounded-md border transition-transform hover:scale-105",
                  active
                    ? "border-white ring-2 ring-[#2f7cf6]"
                    : "border-white/15",
                )}
                style={{ backgroundColor: norm }}
              >
                {active ? (
                  <Check
                    className={cn(
                      "size-3.5",
                      hexToHsl(norm).l > 65 ? "text-zinc-900" : "text-white",
                    )}
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
