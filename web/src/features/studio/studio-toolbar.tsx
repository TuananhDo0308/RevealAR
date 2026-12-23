"use client";

import Link from "next/link";
import {
  Box,
  Download,
  Grid3X3,
  Image as ImageIcon,
  Loader2,
  Menu,
  MousePointerClick,
  PanelLeft,
  Play,
  Redo2,
  Save,
  Square,
  Tag,
  Type,
  Undo2,
  Video,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { STUDIO_ZOOM } from "@/constants/studio";
import type { Campaign, SpatialBlockType, Target } from "@/types";
import { PublishDialog } from "@/features/ar/publish-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type StudioViewMode = "2d" | "3d" | "preview";

interface StudioToolbarProps {
  campaign: Campaign;
  targets: Target[];
  dirty: boolean;
  saving: boolean;
  canUndo: boolean;
  canRedo: boolean;
  showGrid: boolean;
  showLeftPanel: boolean;
  viewMode: StudioViewMode;
  zoom: number;
  onChangeTitle: (title: string) => void;
  onToggleLeftPanel: () => void;
  onChangeViewMode: (mode: StudioViewMode) => void;
  onAddBlock: (type: SpatialBlockType) => void;
  onUndo: () => void;
  onRedo: () => void;
  onToggleGrid: () => void;
  onChangeZoom: (zoom: number) => void;
  onExportJson: () => void;
  onSave: () => Promise<boolean>;
  onPublished: (campaign: Campaign) => void;
}

export function StudioToolbar({
  campaign,
  targets,
  dirty,
  saving,
  canUndo,
  canRedo,
  showGrid,
  showLeftPanel,
  viewMode,
  zoom,
  onChangeTitle,
  onToggleLeftPanel,
  onChangeViewMode,
  onAddBlock,
  onUndo,
  onRedo,
  onToggleGrid,
  onChangeZoom,
  onExportJson,
  onSave,
  onPublished,
}: StudioToolbarProps) {
  const t = useTranslations("studio");
  const tCommon = useTranslations("common");

  const quickTools: {
    type: SpatialBlockType;
    icon: typeof Type;
    label: string;
  }[] = [
    { type: "text", icon: Type, label: t("blocks.types.text.name") },
    {
      type: "button",
      icon: MousePointerClick,
      label: t("blocks.types.button.name"),
    },
    { type: "card", icon: Square, label: t("blocks.types.card.name") },
    { type: "image", icon: ImageIcon, label: t("blocks.types.image.name") },
    { type: "video", icon: Video, label: t("blocks.types.video.name") },
    { type: "badge", icon: Tag, label: t("blocks.types.badge.name") },
  ];

  const modeTabs: {
    id: StudioViewMode;
    label: string;
    icon: typeof Box;
  }[] = [
    { id: "2d", label: t("mode2d"), icon: Square },
    { id: "3d", label: t("mode3d"), icon: Box },
    { id: "preview", label: t("modePreview"), icon: Play },
  ];

  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border bg-sidebar px-2.5 text-sidebar-foreground">
      {/* Left: Dashboard Menu + Project Title + Left Panel Toggle + Mode Tabs */}
      <div className="flex min-w-0 items-center gap-1.5">
        <Button
          variant="ghost"
          size="icon-sm"
          nativeButton={false}
          title={t("backToDashboard")}
          className="size-7 text-muted-foreground hover:text-foreground"
          render={<Link href="/dashboard" />}
        >
          <Menu className="size-4" />
        </Button>

        <Input
          value={campaign.title}
          onChange={(e) => onChangeTitle(e.target.value)}
          className="h-7 w-32 border-transparent bg-transparent px-1.5 text-[13px] font-medium hover:border-white/[0.1] focus-visible:border-ring sm:w-44"
        />

        <span
          title={
            saving
              ? tCommon("saving")
              : dirty
                ? tCommon("unsaved")
                : tCommon("saved")
          }
          className={cn(
            "size-1.5 shrink-0 rounded-full",
            saving
              ? "animate-pulse bg-amber-400"
              : dirty
                ? "bg-amber-400"
                : "bg-emerald-500/80",
          )}
        />

        <button
          type="button"
          onClick={onToggleLeftPanel}
          title={t("toggleLeftPanel")}
          className={cn(
            "ml-1 hidden size-7 items-center justify-center rounded-md transition-colors sm:flex",
            showLeftPanel
              ? "text-muted-foreground hover:bg-white/[0.06] hover:text-foreground"
              : "bg-white/[0.08] text-foreground",
          )}
        >
          <PanelLeft className="size-3.5" />
        </button>

        {/* Spline-style Mode Switcher: 2D / 3D / Preview */}
        <div className="ml-2 hidden items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5 md:flex">
          {modeTabs.map((tab) => {
            const Icon = tab.icon;
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeViewMode(tab.id)}
                className={cn(
                  "flex h-6 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors",
                  active
                    ? "bg-white/[0.12] text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-3" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Center: Spline Floating Tool Strip */}
      <div className="hidden items-center gap-0.5 rounded-lg border border-white/[0.06] bg-white/[0.03] p-0.5 lg:flex">
        {quickTools.map((tool) => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.type}
              type="button"
              onClick={() => onAddBlock(tool.type)}
              title={tool.label}
              className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-white/[0.08] hover:text-foreground"
            >
              <Icon className="size-3.5" />
            </button>
          );
        })}

        <span className="mx-1 h-4 w-px bg-white/[0.08]" />

        <button
          type="button"
          onClick={onToggleGrid}
          title={t("toggleGrid")}
          className={cn(
            "flex size-7 items-center justify-center rounded-md transition-colors",
            showGrid
              ? "bg-white/[0.12] text-foreground"
              : "text-muted-foreground hover:bg-white/[0.08] hover:text-foreground",
          )}
        >
          <Grid3X3 className="size-3.5" />
        </button>

        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title={t("undo")}
          className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-white/[0.08] hover:text-foreground disabled:opacity-35"
        >
          <Undo2 className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          title={t("redo")}
          className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-white/[0.08] hover:text-foreground disabled:opacity-35"
        >
          <Redo2 className="size-3.5" />
        </button>
      </div>

      {/* Right: Zoom % + Save + Export JSON + Publish */}
      <div className="flex items-center gap-1.5">
        {viewMode === "2d" ? (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  className="hidden h-7 items-center rounded-md px-2 font-mono text-xs text-muted-foreground transition-colors hover:bg-white/[0.06] hover:text-foreground sm:flex"
                />
              }
            >
              {Math.round(zoom * 100)}%
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-32">
              {[0.5, 0.75, 1, 1.25, 1.5].map((z) => (
                <DropdownMenuItem key={z} onClick={() => onChangeZoom(z)}>
                  {Math.round(z * 100)}%
                </DropdownMenuItem>
              ))}
              <DropdownMenuItem
                onClick={() => onChangeZoom(STUDIO_ZOOM.default)}
              >
                {t("resetZoom")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}

        <Button
          size="icon-sm"
          variant="ghost"
          title={t("exportJson")}
          onClick={onExportJson}
          className="hidden size-7 text-muted-foreground hover:text-foreground lg:inline-flex"
        >
          <Download className="size-3.5" />
        </Button>

        <Button
          size="sm"
          variant="secondary"
          disabled={saving || !dirty}
          onClick={onSave}
          className="h-7 gap-1.5 rounded-md bg-white/[0.07] px-2.5 text-xs hover:bg-white/[0.12]"
        >
          {saving ? (
            <Loader2 className="size-3 animate-spin" />
          ) : (
            <Save className="size-3" />
          )}
          <span className="hidden sm:inline">{tCommon("save")}</span>
        </Button>

        <PublishDialog
          campaign={campaign}
          targets={targets}
          onSaveBeforePublish={onSave}
          onPublished={onPublished}
        />
      </div>
    </header>
  );
}
