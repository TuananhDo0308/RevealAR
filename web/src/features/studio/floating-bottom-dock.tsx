"use client";

import {
  Box,
  ClipboardPaste,
  Copy,
  CopyPlus,
  FolderPlus,
  Grid3X3,
  Group,
  Hand,
  Hash,
  Image as ImageIcon,
  Minus,
  MousePointer2,
  MousePointerClick,
  PenTool,
  Play,
  QrCode,
  Redo2,
  Scissors,
  Square,
  Tag,
  Trash2,
  Type,
  Undo2,
  Ungroup,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { STUDIO_BG_SWATCHES } from "@/constants/studio";
import type {
  CanvasTool2D,
  SpatialBlock,
  SpatialBlockType,
  StudioViewMode,
  TargetElement,
  TargetElementType,
} from "@/types";
import { ColorPicker } from "@/components/ui/color-picker";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface FloatingBottomDockProps {
  viewMode: StudioViewMode;
  canvasTool: CanvasTool2D;
  showGrid: boolean;
  studioBg: string;
  canUndo: boolean;
  canRedo: boolean;
  canPaste: boolean;
  canUngroup: boolean;
  selectedBlocks: SpatialBlock[];
  onChangeViewMode: (mode: StudioViewMode) => void;
  onChangeCanvasTool: (tool: CanvasTool2D) => void;
  onAddBlock: (type: SpatialBlockType) => void;
  onToggleGrid: () => void;
  onChangeStudioBg: (color: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onCopy: () => void;
  onPaste: () => void;
  onDuplicate: () => void;
  onGroup: () => void;
  onUngroup: () => void;
  onDetachBlock: (id: string) => void;
  onDelete: () => void;
  selectedTargetElement?: TargetElement | null;
  onAddTargetElement?: (type: TargetElementType) => void;
  onDuplicateTargetElement?: (id: string) => void;
  onDeleteTargetElement?: (id: string) => void;
}

function DockIconButton({
  label,
  active,
  accentActive,
  disabled,
  destructive,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  accentActive?: boolean;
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
              "flex size-8 items-center justify-center rounded-lg transition-colors outline-none focus-visible:ring-1 focus-visible:ring-ring",
              active
                ? accentActive
                  ? "bg-[#0d99ff] text-white shadow-2xs"
                  : "bg-accent text-foreground shadow-2xs"
                : destructive
                  ? "text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
                  : "text-foreground/75 hover:bg-accent/70 hover:text-foreground",
              "disabled:pointer-events-none disabled:opacity-30",
            )}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={8} className="text-[11px]">
        {label}
      </TooltipContent>
    </Tooltip>
  );
}

export function FloatingBottomDock({
  viewMode,
  canvasTool,
  showGrid,
  studioBg,
  canUndo,
  canRedo,
  canPaste,
  canUngroup,
  selectedBlocks,
  onChangeViewMode,
  onChangeCanvasTool,
  onAddBlock,
  onToggleGrid,
  onChangeStudioBg,
  onUndo,
  onRedo,
  onCopy,
  onPaste,
  onDuplicate,
  onGroup,
  onUngroup,
  onDetachBlock,
  onDelete,
  selectedTargetElement,
  onAddTargetElement,
  onDuplicateTargetElement,
  onDeleteTargetElement,
}: FloatingBottomDockProps) {
  const t = useTranslations("studio");
  const tTarget = useTranslations("studio.targetDesigner");
  const tCommon = useTranslations("common");
  const hasSelection = selectedBlocks.length > 0;
  const singleSelected =
    selectedBlocks.length === 1 ? selectedBlocks[0] : null;
  const canDetachSingle = Boolean(
    singleSelected &&
      (singleSelected.type === "title" ||
        singleSelected.type === "info" ||
        singleSelected.type === "cta" ||
        (singleSelected.type === "card" &&
          (singleSelected.content.title?.trim() ||
            singleSelected.content.body?.trim()))),
  );

  const quickCreateTools: {
    type: SpatialBlockType;
    icon: typeof Hash;
    label: string;
  }[] = [
    { type: "card", icon: Hash, label: t("blocks.types.card.name") },
    { type: "text", icon: Type, label: t("blocks.types.text.name") },
    {
      type: "button",
      icon: MousePointerClick,
      label: t("blocks.types.button.name"),
    },
    { type: "image", icon: ImageIcon, label: t("blocks.types.image.name") },
    { type: "badge", icon: Tag, label: t("blocks.types.badge.name") },
  ];

  const targetCreateTools: {
    type: TargetElementType;
    icon: typeof Type;
    label: string;
  }[] = [
    { type: "text", icon: Type, label: tTarget("addText") },
    { type: "shape", icon: Square, label: tTarget("addShape") },
    { type: "image", icon: ImageIcon, label: tTarget("addImage") },
    { type: "qrBadge", icon: QrCode, label: tTarget("addQrBadge") },
    { type: "divider", icon: Minus, label: tTarget("addDivider") },
  ];

  const modes: {
    id: StudioViewMode;
    label: string;
    icon: typeof Square;
  }[] = [
    { id: "target", label: t("modeTarget"), icon: PenTool },
    { id: "2d", label: t("mode2D"), icon: Square },
    { id: "3d", label: t("mode3D"), icon: Box },
    { id: "preview", label: t("modePreview"), icon: Play },
  ];

  const showSpatialTools = viewMode === "2d" || viewMode === "3d";

  return (
    <div className="pointer-events-none absolute bottom-4 left-1/2 z-30 flex -translate-x-1/2 flex-col items-center gap-2">
      {/* Contextual Selection Pill for Target Mode */}
      {viewMode === "target" &&
      selectedTargetElement &&
      onDuplicateTargetElement &&
      onDeleteTargetElement ? (
        <div className="pointer-events-auto flex items-center gap-0.5 rounded-xl border border-border bg-popover/95 px-1.5 py-1 shadow-xl backdrop-blur-md">
          <button
            type="button"
            onClick={() => onDuplicateTargetElement(selectedTargetElement.id)}
            className="flex h-7 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium text-popover-foreground transition-colors hover:bg-accent"
          >
            <CopyPlus className="size-3.5 text-muted-foreground" />
            <span>{tCommon("duplicate")}</span>
          </button>
          <span className="mx-0.5 h-4 w-px bg-border" />
          <button
            type="button"
            onClick={() => onDeleteTargetElement(selectedTargetElement.id)}
            title={tCommon("delete")}
            className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive"
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      ) : null}

      {/* Contextual Selection Pill (Figma UI3 upper floating bar) */}
      {hasSelection && showSpatialTools ? (
        <div className="pointer-events-auto flex items-center gap-0.5 rounded-xl border border-border bg-popover/95 px-1.5 py-1 shadow-xl backdrop-blur-md">
          <button
            type="button"
            onClick={onCopy}
            className="flex h-7 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium text-popover-foreground transition-colors hover:bg-accent"
          >
            <Copy className="size-3.5 text-muted-foreground" />
            <span>{t("copyShortcut")}</span>
          </button>
          {canPaste ? (
            <button
              type="button"
              onClick={onPaste}
              className="flex h-7 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium text-popover-foreground transition-colors hover:bg-accent"
            >
              <ClipboardPaste className="size-3.5 text-muted-foreground" />
              <span>{t("pasteShortcut")}</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={onDuplicate}
            className="flex h-7 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium text-popover-foreground transition-colors hover:bg-accent"
          >
            <CopyPlus className="size-3.5 text-muted-foreground" />
            <span>{tCommon("duplicate")}</span>
          </button>

          <span className="mx-0.5 h-4 w-px bg-border" />

          <button
            type="button"
            onClick={onGroup}
            className="flex h-7 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium text-popover-foreground transition-colors hover:bg-accent"
          >
            <Group className="size-3.5 text-muted-foreground" />
            <span>{t("groupShortcut")}</span>
          </button>
          {canUngroup ? (
            <button
              type="button"
              onClick={onUngroup}
              className="flex h-7 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium text-popover-foreground transition-colors hover:bg-accent"
            >
              <Ungroup className="size-3.5 text-muted-foreground" />
              <span>{t("ungroupShortcut")}</span>
            </button>
          ) : null}
          {canDetachSingle && singleSelected ? (
            <button
              type="button"
              onClick={() => onDetachBlock(singleSelected.id)}
              className="flex h-7 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium text-[#2f7cf6] transition-colors hover:bg-[#2f7cf6]/15 dark:text-blue-300"
            >
              <Scissors className="size-3.5" />
              <span>{t("inspector.detachLayers")}</span>
            </button>
          ) : null}

          <span className="mx-0.5 h-4 w-px bg-border" />

          <button
            type="button"
            onClick={onDelete}
            title={tCommon("delete")}
            className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive"
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      ) : null}

      {/* Main Figma UI3 Floating Bottom Dock */}
      <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-border bg-popover/95 px-1.5 py-1.5 shadow-[0_8px_28px_rgba(0,0,0,0.12)] backdrop-blur-md dark:shadow-[0_14px_38px_rgba(0,0,0,0.55)]">
        {/* Select & Hand Tools (2D Mode) */}
        {viewMode === "2d" ? (
          <>
            <DockIconButton
              label={t("toolSelect")}
              active={canvasTool === "select"}
              accentActive
              onClick={() => onChangeCanvasTool("select")}
            >
              <MousePointer2 className="size-4" />
            </DockIconButton>
            <DockIconButton
              label={t("toolHand")}
              active={canvasTool === "hand"}
              accentActive
              onClick={() => onChangeCanvasTool("hand")}
            >
              <Hand className="size-4" />
            </DockIconButton>
            <span className="mx-1 h-5 w-px bg-border" />
          </>
        ) : null}

        {/* Target Mode Quick Insert Tools (unified bottom dock like 2D/3D) */}
        {viewMode === "target" && onAddTargetElement ? (
          <>
            {targetCreateTools.map((tool) => {
              const Icon = tool.icon;
              return (
                <DockIconButton
                  key={tool.type}
                  label={tool.label}
                  onClick={() => onAddTargetElement(tool.type)}
                >
                  <Icon className="size-4" />
                </DockIconButton>
              );
            })}
            <span className="mx-1 h-5 w-px bg-border" />
            <ColorPicker
              value={studioBg}
              onChange={onChangeStudioBg}
              swatches={STUDIO_BG_SWATCHES}
              iconOnly
              label={t("studioBackdrop")}
              align="center"
              className="size-8 rounded-lg border-transparent bg-transparent hover:bg-accent/70"
            />
            <span className="mx-1 h-5 w-px bg-border" />
          </>
        ) : null}

        {/* Quick Insert Tools (like Figma Frame / Shape / Text / Image) */}
        {showSpatialTools ? (
          <>
            {quickCreateTools.map((tool) => {
              const Icon = tool.icon;
              return (
                <DockIconButton
                  key={tool.type}
                  label={tool.label}
                  onClick={() => onAddBlock(tool.type)}
                >
                  <Icon className="size-4" />
                </DockIconButton>
              );
            })}
            <DockIconButton label={t("createGroup")} onClick={onGroup}>
              <FolderPlus className="size-4" />
            </DockIconButton>

            <span className="mx-1 h-5 w-px bg-white/[0.09]" />

            {/* Undo / Redo / Grid / Studio Backdrop */}
            <DockIconButton
              label={t("undo")}
              disabled={!canUndo}
              onClick={onUndo}
            >
              <Undo2 className="size-4" />
            </DockIconButton>
            <DockIconButton
              label={t("redo")}
              disabled={!canRedo}
              onClick={onRedo}
            >
              <Redo2 className="size-4" />
            </DockIconButton>
            <DockIconButton
              label={t("grid")}
              active={showGrid}
              onClick={onToggleGrid}
            >
              <Grid3X3 className="size-4" />
            </DockIconButton>
            <ColorPicker
              value={studioBg}
              onChange={onChangeStudioBg}
              swatches={STUDIO_BG_SWATCHES}
              iconOnly
              label={t("studioBackdrop")}
              align="center"
              className="size-8 rounded-lg border-transparent bg-transparent hover:bg-white/[0.08]"
            />

            <span className="mx-1 h-5 w-px bg-border" />
          </>
        ) : null}

        {/* View Mode Switcher (2D / 3D / Preview — right section of dock like Figma Dev Mode) */}
        <div className="flex items-center gap-0.5 rounded-lg bg-muted/70 p-0.5">
          {modes.map((m) => {
            const Icon = m.icon;
            const active = viewMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onChangeViewMode(m.id)}
                className={cn(
                  "flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-medium transition-colors",
                  active
                    ? "bg-background text-foreground shadow-2xs dark:bg-white/[0.14]"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-3.5" />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
