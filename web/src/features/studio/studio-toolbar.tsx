"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Box,
  Download,
  Grid3X3,
  Loader2,
  Redo2,
  Save,
  Undo2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { STUDIO_ZOOM } from "@/constants/studio";
import type { Campaign, Target } from "@/types";
import { PublishDialog } from "@/features/ar/publish-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";

interface StudioToolbarProps {
  campaign: Campaign;
  targets: Target[];
  dirty: boolean;
  saving: boolean;
  canUndo: boolean;
  canRedo: boolean;
  showGrid: boolean;
  preview3d: boolean;
  zoom: number;
  onChangeTitle: (title: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onToggleGrid: () => void;
  onTogglePreview3d: () => void;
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
  preview3d,
  zoom,
  onChangeTitle,
  onUndo,
  onRedo,
  onToggleGrid,
  onTogglePreview3d,
  onChangeZoom,
  onExportJson,
  onSave,
  onPublished,
}: StudioToolbarProps) {
  const t = useTranslations("studio");
  const tCommon = useTranslations("common");

  return (
    <header className="flex h-13 shrink-0 items-center justify-between gap-2 border-b px-3">
      <div className="flex min-w-0 items-center gap-2">
        <Button variant="ghost" size="sm" render={<Link href="/dashboard" />}>
          <ArrowLeft className="size-4" />
          <span className="hidden sm:inline">{t("backToDashboard")}</span>
        </Button>
        <Separator orientation="vertical" className="h-5" />
        <Input
          value={campaign.title}
          onChange={(e) => onChangeTitle(e.target.value)}
          className="h-8 w-44 border-transparent bg-transparent px-2 text-sm font-semibold hover:border-border focus-visible:border-ring sm:w-60"
        />
        <Badge
          variant={dirty ? "secondary" : "outline"}
          className="text-[11px]"
        >
          {saving
            ? tCommon("saving")
            : dirty
              ? tCommon("unsaved")
              : tCommon("saved")}
        </Badge>
      </div>

      <div className="hidden items-center gap-1 md:flex">
        <Button
          variant="ghost"
          size="icon-sm"
          title={t("undo")}
          disabled={!canUndo}
          onClick={onUndo}
        >
          <Undo2 className="size-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          title={t("redo")}
          disabled={!canRedo}
          onClick={onRedo}
        >
          <Redo2 className="size-4" />
        </Button>
        <Separator orientation="vertical" className="mx-1 h-5" />
        <Button
          variant={showGrid ? "secondary" : "ghost"}
          size="sm"
          onClick={onToggleGrid}
        >
          <Grid3X3 className="size-3.5" />
          {t("toggleGrid")}
        </Button>
        <Button
          variant={preview3d ? "default" : "outline"}
          size="sm"
          onClick={onTogglePreview3d}
        >
          <Box className="size-3.5" />
          {preview3d ? t("preview2d") : t("preview3d")}
        </Button>
        <Separator orientation="vertical" className="mx-1 h-5" />
        <Button
          variant="ghost"
          size="icon-sm"
          title={t("zoomOut")}
          onClick={() =>
            onChangeZoom(
              Math.max(
                STUDIO_ZOOM.min,
                Math.round((zoom - STUDIO_ZOOM.step) * 10) / 10
              )
            )
          }
        >
          <ZoomOut className="size-4" />
        </Button>
        <button
          type="button"
          title={t("resetZoom")}
          onClick={() => onChangeZoom(STUDIO_ZOOM.default)}
          className="w-11 text-center font-mono text-xs text-muted-foreground hover:text-foreground"
        >
          {Math.round(zoom * 100)}%
        </button>
        <Button
          variant="ghost"
          size="icon-sm"
          title={t("zoomIn")}
          onClick={() =>
            onChangeZoom(
              Math.min(
                STUDIO_ZOOM.max,
                Math.round((zoom + STUDIO_ZOOM.step) * 10) / 10
              )
            )
          }
        >
          <ZoomIn className="size-4" />
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={onExportJson}>
          <Download className="size-3.5" />
          <span className="hidden lg:inline">{t("exportJson")}</span>
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={saving || !dirty}
          onClick={onSave}
        >
          {saving ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Save className="size-3.5" />
          )}
          {tCommon("save")}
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
