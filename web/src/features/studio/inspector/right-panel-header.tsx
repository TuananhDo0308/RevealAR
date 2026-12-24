"use client";

import {
  ChevronDown,
  Loader2,
  Play,
  Save,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type {
  Campaign,
  RightInspectorTab,
  StudioViewMode,
  Target,
} from "@/types";
import { PublishDialog } from "@/features/ar/publish-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface RightPanelHeaderProps {
  campaign: Campaign;
  targets: Target[];
  dirty: boolean;
  saving: boolean;
  viewMode: StudioViewMode;
  zoom: number;
  activeTab: RightInspectorTab;
  onChangeTab: (tab: RightInspectorTab) => void;
  onChangeViewMode: (mode: StudioViewMode) => void;
  onChangeZoom: (zoom: number) => void;
  onSave: () => Promise<boolean>;
  onPublished: (campaign: Campaign) => void;
}

const ZOOM_PRESETS = [0.5, 0.75, 1, 1.25, 1.5, 2];

export function RightPanelHeader({
  campaign,
  targets,
  dirty,
  saving,
  viewMode,
  zoom,
  activeTab,
  onChangeTab,
  onChangeViewMode,
  onChangeZoom,
  onSave,
  onPublished,
}: RightPanelHeaderProps) {
  const t = useTranslations("studio");
  const tCommon = useTranslations("common");
  const isPreview = viewMode === "preview";

  return (
    <div className="shrink-0 border-b border-border bg-sidebar">
      {/* Row 1: Preview Play + Save + Publish (Figma UI3 Top-Right Bar) */}
      <div className="flex h-11 items-center justify-between gap-1.5 border-b border-white/[0.06] px-3">
        <div className="flex items-center gap-1">
          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  onClick={() => onChangeViewMode(isPreview ? "3d" : "preview")}
                  aria-label={t("modePreview")}
                  className={cn(
                    "flex size-7 items-center justify-center rounded-md transition-colors",
                    isPreview
                      ? "bg-[#2f7cf6] text-white"
                      : "text-muted-foreground hover:bg-white/[0.08] hover:text-foreground",
                  )}
                />
              }
            >
              <Play className="size-3.5" />
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={6} className="text-[11px]">
              {t("modePreview")}
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => onSave()}
                  aria-label={tCommon("save")}
                  className={cn(
                    "relative flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium transition-colors",
                    dirty
                      ? "bg-white/[0.08] text-foreground hover:bg-white/[0.12]"
                      : "text-muted-foreground hover:bg-white/[0.06] hover:text-foreground",
                    "disabled:opacity-50",
                  )}
                />
              }
            >
              {saving ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Save className="size-3.5" />
              )}
              <span>{tCommon("save")}</span>
              {dirty ? (
                <span className="size-1.5 rounded-full bg-[#2f7cf6]" />
              ) : null}
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={6} className="text-[11px]">
              {dirty ? t("unsavedBadge") : tCommon("save")}
            </TooltipContent>
          </Tooltip>
        </div>

        <PublishDialog
          campaign={campaign}
          targets={targets}
          onSaveBeforePublish={onSave}
          onPublished={onPublished}
        />
      </div>

      {/* Row 2: Design / Project Tabs + Zoom Dropdown (Figma UI3 Subheader) */}
      <div className="flex h-9 items-center justify-between px-3">
        <div className="flex items-center gap-3">
          {(
            [
              { id: "design", label: t("inspector.tabDesign") },
              { id: "project", label: t("inspector.tabProject") },
            ] as const
          ).map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab(item.id)}
                className={cn(
                  "relative flex h-9 items-center text-xs transition-colors",
                  active
                    ? "font-semibold text-foreground"
                    : "font-medium text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
                {active ? (
                  <span className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[#2f7cf6]" />
                ) : null}
              </button>
            );
          })}
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                className="flex h-6 items-center gap-0.5 rounded px-1.5 font-mono text-[11px] text-muted-foreground transition-colors hover:bg-white/[0.06] hover:text-foreground"
              />
            }
          >
            <span>{Math.round(zoom * 100)}%</span>
            <ChevronDown className="size-3 opacity-70" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={6} className="w-32">
            {ZOOM_PRESETS.map((z) => (
              <DropdownMenuItem
                key={z}
                onClick={() => onChangeZoom(z)}
                className="justify-between font-mono text-xs"
              >
                <span>{Math.round(z * 100)}%</span>
                {Math.abs(zoom - z) < 0.02 ? (
                  <span className="size-1.5 rounded-full bg-[#2f7cf6]" />
                ) : null}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => onChangeZoom(1)}
              className="text-xs"
            >
              {t("inspector.zoomFit")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
