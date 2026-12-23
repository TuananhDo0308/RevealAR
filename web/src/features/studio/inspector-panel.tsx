"use client";

import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  CopyPlus,
  Eye,
  EyeOff,
  Scissors,
  Trash2,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { AlignAxis, InspectorPanelProps } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { BlockContentForm } from "./inspector/block-content-form";
import { BlockSpatialForm } from "./inspector/block-spatial-form";
import { CampaignInspector } from "./inspector/campaign-inspector";
import { FigmaStyleForm } from "./inspector/figma-style-form";

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between px-3.5 pt-3.5 pb-1.5">
      <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
        {children}
      </span>
    </div>
  );
}

export function InspectorPanel({
  campaign,
  activeTarget,
  selectedBlocks,
  uploading,
  onUpdateCampaign,
  onUpdateTarget,
  onUploadTargetImage,
  onUploadBlockImage,
  onUpdateBlock,
  onUpdateSelectedBlocks,
  onAlignSelected,
  onDetachBlock,
  onDuplicateSelected,
  onDeleteSelected,
}: InspectorPanelProps) {
  const t = useTranslations("studio.inspector");
  const tCommon = useTranslations("common");

  // 0 selected -> Project/Target properties
  if (selectedBlocks.length === 0) {
    return (
      <CampaignInspector
        campaign={campaign}
        activeTarget={activeTarget}
        uploading={uploading}
        onUpdateCampaign={onUpdateCampaign}
        onUpdateTarget={onUpdateTarget}
        onUploadTargetImage={onUploadTargetImage}
      />
    );
  }

  // Multi-select -> Photoshop/Figma Alignment & Batch Actions
  if (selectedBlocks.length > 1) {
    const alignButtons: {
      axis: AlignAxis;
      icon: typeof AlignStartVertical;
      label: string;
    }[] = [
      { axis: "left", icon: AlignStartVertical, label: t("alignLeft") },
      { axis: "centerX", icon: AlignCenterVertical, label: t("alignCenterX") },
      { axis: "right", icon: AlignEndVertical, label: t("alignRight") },
      { axis: "top", icon: AlignStartHorizontal, label: t("alignTop") },
      {
        axis: "centerY",
        icon: AlignCenterHorizontal,
        label: t("alignCenterY"),
      },
      { axis: "bottom", icon: AlignEndHorizontal, label: t("alignBottom") },
    ];

    const avgOpacity =
      selectedBlocks.reduce((acc, b) => acc + (b.style.opacity ?? 0.94), 0) /
      selectedBlocks.length;

    return (
      <aside className="flex h-full min-h-0 w-72 shrink-0 flex-col overflow-hidden border-l border-border bg-sidebar">
        <div className="flex shrink-0 items-center justify-between border-b border-border px-3.5 py-2.5">
          <h2 className="truncate text-xs font-semibold">
            {t("multiSelectTitle", { count: selectedBlocks.length })}
          </h2>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-xs"
              title={tCommon("duplicate")}
              onClick={onDuplicateSelected}
            >
              <CopyPlus className="size-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon-xs"
              title={tCommon("delete")}
              onClick={onDeleteSelected}
            >
              <Trash2 className="size-3.5 text-destructive" />
            </Button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <SectionTitle>{t("alignSection")}</SectionTitle>
          <div className="grid grid-cols-6 gap-1 px-3.5 pb-3.5">
            {alignButtons.map((btn) => {
              const Icon = btn.icon;
              return (
                <button
                  key={btn.axis}
                  type="button"
                  title={btn.label}
                  onClick={() => onAlignSelected(btn.axis)}
                  className="flex h-8 items-center justify-center rounded-md border border-white/[0.06] bg-white/[0.03] text-muted-foreground transition-colors hover:bg-white/[0.08] hover:text-foreground"
                >
                  <Icon className="size-3.5" />
                </button>
              );
            })}
          </div>

          <Separator className="bg-white/[0.06]" />

          <SectionTitle>{t("sectionAppearance")}</SectionTitle>
          <div className="space-y-3 px-3.5 pb-4">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <Label className="text-xs">{t("opacity")}</Label>
                <span className="font-mono text-muted-foreground">
                  {Math.round(avgOpacity * 100)}%
                </span>
              </div>
              <Slider
                min={0.2}
                max={1}
                step={0.02}
                value={[avgOpacity]}
                onValueChange={(v) => {
                  const val = typeof v === "number" ? v : (v[0] ?? 1);
                  onUpdateSelectedBlocks({ style: { opacity: val } });
                }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <Button
                variant="secondary"
                size="sm"
                className="h-8 text-xs"
                onClick={onDuplicateSelected}
              >
                <CopyPlus className="size-3.5" />
                {tCommon("duplicate")}
              </Button>
              <Button
                variant="destructive"
                size="sm"
                className="h-8 text-xs"
                onClick={onDeleteSelected}
              >
                <Trash2 className="size-3.5" />
                {tCommon("delete")}
              </Button>
            </div>
          </div>
        </div>
      </aside>
    );
  }

  // Single block -> Unified Figma Single-Scroll Inspector
  const block = selectedBlocks[0];
  const canDetach =
    block.type === "title" ||
    block.type === "info" ||
    block.type === "cta" ||
    (block.type === "card" &&
      Boolean(block.content.title?.trim() || block.content.body?.trim()));
  const hasContentSection = block.type !== "card" && block.type !== "group" && block.type !== "divider";
  const showFigmaSurfaceStyles = block.type !== "group" && block.type !== "divider";

  return (
    <aside className="flex h-full min-h-0 w-72 shrink-0 flex-col overflow-hidden border-l border-border bg-sidebar">
      {/* Compact Layer Header */}
      <div className="flex shrink-0 items-center gap-1.5 border-b border-border px-3 py-2">
        <Input
          value={block.label}
          onChange={(e) => onUpdateBlock(block.id, { label: e.target.value })}
          className="h-7 flex-1 border-transparent bg-transparent px-1.5 text-xs font-semibold hover:border-white/[0.1] focus-visible:border-ring"
        />
        <Button
          variant="ghost"
          size="icon-xs"
          title={t("visible")}
          onClick={() =>
            onUpdateBlock(block.id, { visible: !block.visible }, true)
          }
        >
          {block.visible ? (
            <Eye className="size-3.5 text-muted-foreground" />
          ) : (
            <EyeOff className="size-3.5 text-muted-foreground/50" />
          )}
        </Button>
        <Button
          variant="ghost"
          size="icon-xs"
          title={tCommon("duplicate")}
          onClick={onDuplicateSelected}
        >
          <CopyPlus className="size-3.5 text-muted-foreground" />
        </Button>
        <Button
          variant="ghost"
          size="icon-xs"
          title={tCommon("delete")}
          onClick={onDeleteSelected}
        >
          <Trash2 className="size-3.5 text-destructive" />
        </Button>
      </div>

      {/* Unified Scrollable Sections: Transform -> Detach (if legacy) -> Content/Typography -> Fill/Stroke/Effects -> Opacity */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        {canDetach ? (
          <div className="border-b border-white/[0.06] bg-[#2f7cf6]/8 p-3">
            <Button
              size="sm"
              className="h-7 w-full gap-1.5 bg-[#2f7cf6] text-[11px] font-medium text-white hover:bg-[#256be0]"
              onClick={() => onDetachBlock(block.id)}
            >
              <Scissors className="size-3.5" />
              {t("detachToLayers")}
            </Button>
            <p className="mt-1.5 text-[10px] leading-snug text-muted-foreground">
              {t("detachHint")}
            </p>
          </div>
        ) : null}

        <SectionTitle>{t("sectionTransform")}</SectionTitle>
        <BlockSpatialForm
          block={block}
          campaignAccent={campaign.settings.accentColor}
          section="transform"
          onUpdateBlock={onUpdateBlock}
        />

        {hasContentSection ? (
          <>
            <Separator className="bg-white/[0.06]" />
            <SectionTitle>
              {block.type === "text"
                ? t("sectionTypography")
                : t("sectionContent")}
            </SectionTitle>
            <BlockContentForm
              block={block}
              uploading={uploading}
              hideHeaderFields
              onUpdateBlock={onUpdateBlock}
              onUploadBlockImage={onUploadBlockImage}
            />
          </>
        ) : null}

        {showFigmaSurfaceStyles ? (
          <>
            <Separator className="bg-white/[0.06]" />
            <FigmaStyleForm
              block={block}
              campaignAccent={campaign.settings.accentColor}
              onUpdateBlock={onUpdateBlock}
            />
          </>
        ) : null}

        <Separator className="bg-white/[0.06]" />

        <SectionTitle>{t("sectionAppearance")}</SectionTitle>
        <BlockSpatialForm
          block={block}
          campaignAccent={campaign.settings.accentColor}
          section="appearance"
          onUpdateBlock={onUpdateBlock}
        />
      </div>
    </aside>
  );
}
