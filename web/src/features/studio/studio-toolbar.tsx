"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Box,
  Download,
  Grid3X3,
  Layers,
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
import { LiquidGlassSegmented } from "@/components/ui/liquid-glass-segmented";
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
    <div className="shrink-0 px-3 pt-2.5 pb-1.5">
      <header className="liquid-glass-pill flex h-13 items-center justify-between gap-2 px-3">
        <div className="flex min-w-0 items-center gap-2">
          <Button variant="ghost" size="sm" render={<Link href="/dashboard" />}>
            <ArrowLeft className="size-4" />
            <span className="hidden sm:inline">{t("backToDashboard")}</span>
          </Button>
          <Separator orientation="vertical" className="h-5" />
          <Input
            value={campaign.title}
            onChange={(e) => onChangeTitle(e.target.value)}
            className="h-8 w-40 rounded-full border-transparent bg-transparent px-3 text-sm font-semibold shadow-none hover:border-border focus-visible:border-ring sm:w-56"
          />
          <Badge
            variant={dirty ? "secondary" : "outline"}
            className="rounded-full px-2.5 text-[11px]"
          >
            {saving
              ? tCommon("saving")
              : dirty
                ? tCommon("unsaved")
                : tCommon("saved")}
          </Badge>
        </div>

        <div className="hidden items-center gap-1.5 lg:flex">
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

          <LiquidGlassSegmented
            value={preview3d ? "3d" : "2d"}
            onChange={(mode) => {
              if ((mode === "3d") !== preview3d) onTogglePreview3d();
            }}
            itemWidth={116}
            height={32}
            options={[
              {
                value: "2d",
                label: t("preview2d"),
                icon: <Layers className="size-3.5" />,
              },
              {
                value: "3d",
                label: t("preview3d"),
                icon: <Box className="size-3.5" />,
              },
            ]}
          />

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
            className="tabular-nums w-11 text-center font-mono text-xs text-muted-foreground hover:text-foreground"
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
            <span className="hidden xl:inline">{t("exportJson")}</span>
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
    </div>
  );
}
