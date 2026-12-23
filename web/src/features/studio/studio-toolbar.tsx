"use client";

import Link from "next/link";
import {
  Box,
  ClipboardPaste,
  Copy,
  CopyPlus,
  Download,
  Grid3X3,
  Hand,
  Image as ImageIcon,
  Loader2,
  Menu,
  MousePointer2,
  MousePointerClick,
  PanelLeft,
  Play,
  Redo2,
  Save,
  Square,
  Tag,
  Trash2,
  Type,
  Undo2,
  Video,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { STUDIO_BG_SWATCHES, STUDIO_ZOOM } from "@/constants/studio";
import type {
  Campaign,
  CanvasTool2D,
  SpatialBlockType,
  Target,
} from "@/types";
import { PublishDialog } from "@/features/ar/publish-dialog";
import { Button } from "@/components/ui/button";
import { ColorPicker } from "@/components/ui/color-picker";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export type StudioViewMode = "2d" | "3d" | "preview";

interface StudioToolbarProps {
  campaign: Campaign;
  targets: Target[];
  dirty: boolean;
  saving: boolean;
  canUndo: boolean;
  canRedo: boolean;
  canPaste: boolean;
  hasSelection: boolean;
  showGrid: boolean;
  showLeftPanel: boolean;
  viewMode: StudioViewMode;
  canvasTool: CanvasTool2D;
  studioBg: string;
  zoom: number;
  onChangeTitle: (title: string) => void;
  onToggleLeftPanel: () => void;
  onChangeViewMode: (mode: StudioViewMode) => void;
  onChangeCanvasTool: (tool: CanvasTool2D) => void;
  onChangeStudioBg: (color: string) => void;
  onAddBlock: (type: SpatialBlockType) => void;
  onCopy: () => void;
  onPaste: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onToggleGrid: () => void;
  onChangeZoom: (zoom: number) => void;
  onExportJson: () => void;
  onSave: () => Promise<boolean>;
  onPublished: (campaign: Campaign) => void;
}

function ToolIconButton({
  label,
  active,
  disabled,
  destructive,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  destructive?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            disabled={disabled}
            onClick={onClick}
            aria-label={label}
            className={cn(
              "flex size-7 items-center justify-center rounded-md outline-none transition-colors focus-visible:ring-1 focus-visible:ring-[#2f7cf6]",
              active
                ? "bg-[#2f7cf6] text-white shadow-xs"
                : destructive
                  ? "text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
                  : "text-muted-foreground hover:bg-white/[0.08] hover:text-foreground",
              "disabled:pointer-events-none disabled:opacity-30",
            )}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={6} className="text-[11px]">
        {label}
      </TooltipContent>
    </Tooltip>
  );
}

export function StudioToolbar({
  campaign,
  targets,
  dirty,
  saving,
  canUndo,
  canRedo,
  canPaste,
  hasSelection,
  showGrid,
  showLeftPanel,
  viewMode,
  canvasTool,
  studioBg,
  zoom,
  onChangeTitle,
  onToggleLeftPanel,
  onChangeViewMode,
  onChangeCanvasTool,
  onChangeStudioBg,
  onAddBlock,
  onCopy,
  onPaste,
  onDuplicate,
  onDelete,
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
      {/* Left: Back + Title + Left Panel Toggle + Mode Switcher */}
      <div className="flex min-w-0 items-center gap-1.5">
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                nativeButton={false}
                className="size-7 text-muted-foreground hover:text-foreground"
                render={<Link href="/dashboard" />}
              />
            }
          >
            <Menu className="size-4" />
          </TooltipTrigger>
          <TooltipContent side="bottom" className="text-[11px]">
            {t("backToDashboard")}
          </TooltipContent>
        </Tooltip>

        <Input
          value={campaign.title}
          onChange={(e) => onChangeTitle(e.target.value)}
          className="h-7 w-28 border-transparent bg-transparent px-1.5 text-[13px] font-medium hover:border-white/[0.1] focus-visible:border-ring sm:w-40"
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

        <div className="hidden sm:block">
          <ToolIconButton
            label={t("toggleLeftPanel")}
            active={!showLeftPanel}
            onClick={onToggleLeftPanel}
          >
            <PanelLeft className="size-3.5" />
          </ToolIconButton>
        </div>

        {/* Mode Switcher: 2D / 3D / Preview */}
        <div className="ml-1 hidden items-center gap-0.5 rounded-lg border border-white/[0.06] bg-white/[0.03] p-0.5 md:flex">
          {modeTabs.map((tab) => {
            const Icon = tab.icon;
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeViewMode(tab.id)}
                className={cn(
                  "flex h-6 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium outline-none transition-colors",
                  active
                    ? "bg-[#2f7cf6] text-white shadow-xs"
                    : "text-muted-foreground hover:bg-white/[0.05] hover:text-foreground",
                )}
              >
                <Icon className="size-3" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Center: Select/Hand + Quick Insert + Clipboard/Edit Shortcuts */}
      <div className="hidden items-center gap-0.5 rounded-lg border border-white/[0.07] bg-white/[0.03] p-0.5 xl:flex">
        {viewMode === "2d" ? (
          <>
            <ToolIconButton
              label={t("selectTool")}
              active={canvasTool === "select"}
              onClick={() => onChangeCanvasTool("select")}
            >
              <MousePointer2 className="size-3.5" />
            </ToolIconButton>
            <ToolIconButton
              label={t("handTool")}
              active={canvasTool === "hand"}
              onClick={() => onChangeCanvasTool("hand")}
            >
              <Hand className="size-3.5" />
            </ToolIconButton>
            <span className="mx-1 h-4 w-px bg-white/[0.08]" />
          </>
        ) : null}

        {quickTools.map((tool) => {
          const Icon = tool.icon;
          return (
            <ToolIconButton
              key={tool.type}
              label={`+ ${tool.label}`}
              onClick={() => onAddBlock(tool.type)}
            >
              <Icon className="size-3.5" />
            </ToolIconButton>
          );
        })}

        <span className="mx-1 h-4 w-px bg-white/[0.08]" />

        <ToolIconButton
          label={t("copySelected")}
          disabled={!hasSelection}
          onClick={onCopy}
        >
          <Copy className="size-3.5" />
        </ToolIconButton>
        <ToolIconButton
          label={t("pasteSelected")}
          disabled={!canPaste}
          onClick={onPaste}
        >
          <ClipboardPaste className="size-3.5" />
        </ToolIconButton>
        <ToolIconButton
          label={t("duplicateSelected")}
          disabled={!hasSelection}
          onClick={onDuplicate}
        >
          <CopyPlus className="size-3.5" />
        </ToolIconButton>
        <ToolIconButton
          label={t("deleteSelected")}
          disabled={!hasSelection}
          destructive
          onClick={onDelete}
        >
          <Trash2 className="size-3.5" />
        </ToolIconButton>

        <span className="mx-1 h-4 w-px bg-white/[0.08]" />

        <ToolIconButton
          label={t("toggleGrid")}
          active={showGrid}
          onClick={onToggleGrid}
        >
          <Grid3X3 className="size-3.5" />
        </ToolIconButton>

        <ColorPicker
          value={studioBg}
          onChange={onChangeStudioBg}
          swatches={STUDIO_BG_SWATCHES}
          compact
          label={t("studioBg")}
          align="center"
          className="h-7 border-transparent bg-transparent px-1.5 hover:bg-white/[0.08]"
        />

        <ToolIconButton
          label={t("undo")}
          disabled={!canUndo}
          onClick={onUndo}
        >
          <Undo2 className="size-3.5" />
        </ToolIconButton>
        <ToolIconButton
          label={t("redo")}
          disabled={!canRedo}
          onClick={onRedo}
        >
          <Redo2 className="size-3.5" />
        </ToolIconButton>
      </div>

      {/* Right: Zoom + Export + Save + Primary Publish */}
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

        <ToolIconButton label={t("exportJson")} onClick={onExportJson}>
          <Download className="size-3.5" />
        </ToolIconButton>

        <Button
          size="sm"
          variant={dirty ? "default" : "secondary"}
          disabled={saving || !dirty}
          onClick={onSave}
          className={cn(
            "h-7 gap-1.5 rounded-md px-2.5 text-xs font-medium",
            dirty
              ? "bg-[#2f7cf6] text-white hover:bg-[#256be0]"
              : "bg-white/[0.07] text-muted-foreground",
          )}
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
