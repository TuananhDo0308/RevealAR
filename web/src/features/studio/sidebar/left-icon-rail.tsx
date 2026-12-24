"use client";

import {
  ArrowLeft,
  HelpCircle,
  Layers2,
  LayoutGrid,
  Moon,
  Sparkles,
  Sun,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { LeftSidebarTab } from "@/types";
import { useTheme } from "@/components/theme-provider";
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

interface LeftIconRailProps {
  activeTab: LeftSidebarTab;
  showPanel: boolean;
  onSelectTab: (tab: LeftSidebarTab) => void;
  onRequestExit: () => void;
}

export function LeftIconRail({
  activeTab,
  showPanel,
  onSelectTab,
  onRequestExit,
}: LeftIconRailProps) {
  const t = useTranslations("studio");
  const { resolvedTheme, setTheme } = useTheme();

  const railItems: {
    id: LeftSidebarTab;
    label: string;
    icon: typeof Layers2;
  }[] = [
    { id: "layers", label: t("tabs.layers"), icon: Layers2 },
    { id: "blocks", label: t("tabs.blocks"), icon: LayoutGrid },
    { id: "templates", label: t("tabs.templates"), icon: Sparkles },
  ];

  const shortcuts = [
    { keys: "V / H", desc: t("shortcuts.selectHand") },
    { keys: "⌘G / ⇧⌘G", desc: t("shortcuts.groupUngroup") },
    { keys: "⌘C / ⌘V / ⌘D", desc: t("shortcuts.copyPasteDup") },
    { keys: "⌘Z / ⇧⌘Z", desc: t("shortcuts.undoRedo") },
    { keys: "Space", desc: t("shortcuts.spacePan") },
    { keys: "⇧1", desc: t("shortcuts.fitCenter") },
    { keys: "G", desc: t("shortcuts.toggleGrid") },
  ];

  return (
    <nav
      aria-label="Studio Navigation"
      className="flex h-full w-12 shrink-0 flex-col items-center justify-between border-r border-border bg-sidebar py-2.5 select-none"
    >
      {/* Top: App Logo + Primary Vertical Rail Tabs (Figma UI3 Style) */}
      <div className="flex flex-col items-center gap-2">
        <Tooltip>
          <TooltipTrigger
            render={
              <button
                type="button"
                onClick={onRequestExit}
                aria-label={t("backToDashboard")}
                className="group relative flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#2f7cf6] to-[#6366f1] text-white shadow-sm ring-1 ring-white/15 transition-transform hover:scale-105 active:scale-95"
              />
            }
          >
            {/* RevealAR Spatial Mark */}
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="size-4.5"
              aria-hidden="true"
            >
              <rect
                x="3.5"
                y="6"
                width="10.5"
                height="12"
                rx="2.5"
                fill="currentColor"
                fillOpacity="0.35"
              />
              <rect
                x="9.5"
                y="4"
                width="11"
                height="16"
                rx="2.8"
                stroke="currentColor"
                strokeWidth="1.9"
                fill="currentColor"
                fillOpacity="0.18"
              />
              <circle cx="15" cy="12" r="2.1" fill="currentColor" />
            </svg>
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={8} className="text-[11px]">
            RevealAR · {t("backToDashboard")}
          </TooltipContent>
        </Tooltip>

        <div className="my-0.5 h-px w-6 bg-border" />

        <div className="flex flex-col items-center gap-1">
          {railItems.map((item) => {
            const Icon = item.icon;
            const active = showPanel && activeTab === item.id;
            return (
              <Tooltip key={item.id}>
                <TooltipTrigger
                  render={
                    <button
                      type="button"
                      onClick={() => onSelectTab(item.id)}
                      aria-label={item.label}
                      className={cn(
                        "flex size-8 items-center justify-center rounded-lg transition-colors outline-none focus-visible:ring-1 focus-visible:ring-[#2f7cf6]",
                        active
                          ? "bg-[#2f7cf6]/15 text-[#2f7cf6] ring-1 ring-[#2f7cf6]/35 dark:text-[#60a5fa]"
                          : "text-muted-foreground hover:bg-accent hover:text-foreground",
                      )}
                    />
                  }
                >
                  <Icon className="size-4" />
                </TooltipTrigger>
                <TooltipContent
                  side="right"
                  sideOffset={8}
                  className="text-[11px]"
                >
                  {item.label}
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>
      </div>

      {/* Bottom: Theme Toggle + Shortcuts Help + Back to Dashboard */}
      <div className="flex flex-col items-center gap-1">
        <Tooltip>
          <TooltipTrigger
            render={
              <button
                type="button"
                onClick={() =>
                  setTheme(resolvedTheme === "dark" ? "light" : "dark")
                }
                aria-label={t("toggleTheme")}
                className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              />
            }
          >
            {resolvedTheme === "dark" ? (
              <Sun className="size-4" />
            ) : (
              <Moon className="size-4" />
            )}
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={8} className="text-[11px]">
            {t("toggleTheme")}
          </TooltipContent>
        </Tooltip>

        <Popover>
          <Tooltip>
            <TooltipTrigger
              render={
                <PopoverTrigger
                  render={
                    <button
                      type="button"
                      aria-label={t("shortcuts.title")}
                      className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                    />
                  }
                />
              }
            >
              <HelpCircle className="size-4" />
            </TooltipTrigger>
            <TooltipContent side="right" sideOffset={8} className="text-[11px]">
              {t("shortcuts.title")}
            </TooltipContent>
          </Tooltip>
          <PopoverContent
            side="right"
            align="end"
            sideOffset={10}
            className="w-60 p-3"
          >
            <p className="mb-2 text-xs font-semibold">{t("shortcuts.title")}</p>
            <div className="space-y-1.5">
              {shortcuts.map((s) => (
                <div
                  key={s.keys}
                  className="flex items-center justify-between gap-2 text-[11px]"
                >
                  <span className="text-muted-foreground">{s.desc}</span>
                  <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-foreground">
                    {s.keys}
                  </kbd>
                </div>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        <Tooltip>
          <TooltipTrigger
            render={
              <button
                type="button"
                onClick={onRequestExit}
                aria-label={t("backToDashboard")}
                className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              />
            }
          >
            <ArrowLeft className="size-4" />
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={8} className="text-[11px]">
            {t("backToDashboard")}
          </TooltipContent>
        </Tooltip>
      </div>
    </nav>
  );
}
