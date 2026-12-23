"use client";

import { useState } from "react";
import { HexColorPicker } from "react-colorful";
import { Check, Copy, PaintBucket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const DEFAULT_SWATCHES = [
  "#2f7cf6",
  "#6366f1",
  "#8b5cf6",
  "#ec4899",
  "#ef4444",
  "#f97316",
  "#10b981",
  "#06b6d4",
  "#c69749",
  "#ffffff",
  "#71717a",
  "#18181b",
];

function normalizeHex(raw: string, fallback = "#2f7cf6"): string {
  const cleaned = raw.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toLowerCase()}`;
  }
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return `#${cleaned
      .split("")
      .map((c) => `${c}${c}`)
      .join("")
      .toLowerCase()}`;
  }
  return fallback;
}

function isLightColor(hex: string): boolean {
  const clean = normalizeHex(hex).slice(1);
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 165;
}

interface ColorPickerProps {
  value: string;
  onChange: (hex: string) => void;
  swatches?: { color: string; label?: string }[] | string[];
  iconOnly?: boolean;
  label?: string;
  align?: "start" | "center" | "end";
  className?: string;
}

export function ColorPicker({
  value,
  onChange,
  swatches = DEFAULT_SWATCHES,
  iconOnly = false,
  label,
  align = "end",
  className,
}: ColorPickerProps) {
  const safeHex = normalizeHex(value);
  const [hexDraft, setHexDraft] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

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

  const triggerButton = iconOnly ? (
    <Tooltip>
      <TooltipTrigger
        render={
          <PopoverTrigger
            render={
              <button
                type="button"
                aria-label={label}
                className={cn(
                  "relative flex size-7 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-white/[0.08] hover:text-foreground focus-visible:ring-1 focus-visible:ring-[#2f7cf6]",
                  className,
                )}
              />
            }
          />
        }
      >
        <PaintBucket className="size-3.5" />
        <span
          className="absolute right-1 bottom-1 size-2 rounded-full border border-black/60 ring-1 ring-white/40"
          style={{ backgroundColor: safeHex }}
        />
      </TooltipTrigger>
      {label ? (
        <TooltipContent side="bottom" sideOffset={6} className="text-[11px]">
          {label}
        </TooltipContent>
      ) : null}
    </Tooltip>
  ) : (
    <PopoverTrigger
      render={
        <button
          type="button"
          className={cn(
            "flex h-8 w-full items-center gap-2 rounded-md border border-input bg-transparent px-2.5 text-left transition-colors hover:border-foreground/30",
            className,
          )}
        />
      }
    >
      <span
        className="size-4 shrink-0 rounded-[4px] border border-white/20 shadow-xs"
        style={{ backgroundColor: safeHex }}
      />
      <span className="flex-1 truncate font-mono text-xs text-foreground">
        {safeHex.toUpperCase()}
      </span>
    </PopoverTrigger>
  );

  return (
    <Popover onOpenChange={(open) => !open && setHexDraft(null)}>
      {triggerButton}

      <PopoverContent
        align={align}
        sideOffset={8}
        className="shadcn-color-picker w-60 space-y-3 p-3"
      >
        {label ? (
          <p className="text-xs font-medium text-foreground">{label}</p>
        ) : null}

        <HexColorPicker
          color={safeHex}
          onChange={(next) => {
            setHexDraft(null);
            onChange(next.toLowerCase());
          }}
        />

        <div className="flex items-center gap-1.5">
          <span
            className="size-8 shrink-0 rounded-md border border-white/15"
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
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={handleCopy}
            className="size-8 shrink-0"
          >
            {copied ? (
              <Check className="size-3.5 text-emerald-400" />
            ) : (
              <Copy className="size-3.5" />
            )}
          </Button>
        </div>

        <div className="grid grid-cols-6 gap-1.5">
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
                  "flex h-6 w-full items-center justify-center rounded-md border transition-transform hover:scale-105",
                  active
                    ? "border-white ring-2 ring-[#2f7cf6]"
                    : "border-white/15",
                )}
                style={{ backgroundColor: norm }}
              >
                {active ? (
                  <Check
                    className={cn(
                      "size-3",
                      isLightColor(norm) ? "text-zinc-900" : "text-white",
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
