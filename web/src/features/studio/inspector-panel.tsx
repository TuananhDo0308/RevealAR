"use client";

import { useState } from "react";
import {
  CopyPlus,
  Download,
  FlipHorizontal2,
  FlipVertical2,
  ImageDown,
  Scissors,
  Trash2,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { InspectorPanelProps, RightInspectorTab } from "@/types";
import { renderBlockToDataUrl } from "@/features/ar/spatial-canvas-texture";
import { Button } from "@/components/ui/button";
import { ColorPicker } from "@/components/ui/color-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { BlockContentForm } from "./inspector/block-content-form";
import { CampaignInspector } from "./inspector/campaign-inspector";
import { DynamicShapeSection } from "./inspector/dynamic-shape-section";
import {
  AlignmentToolbar,
  FigmaPositionLayout,
} from "./inspector/figma-position-layout";
import { FigmaStyleForm } from "./inspector/figma-style-form";
import { RightPanelHeader } from "./inspector/right-panel-header";
import { TargetDesignerInspector } from "./target-designer/target-designer-inspector";

export function InspectorPanel({
  campaign,
  targets,
  activeTarget,
  selectedBlocks,
  dirty,
  saving,
  uploading,
  viewMode,
  zoom,
  onChangeViewMode,
  onChangeZoom,
  onSave,
  onPublished,
  onExportJson,
  onUpdateCampaign,
  onUpdateTarget,
  onUploadTargetImage,
  onUploadBlockImage,
  onUpdateBlock,
  onUpdateSelectedBlocks,
  onAlignSelected,
  onDistributeSelected,
  onFlipSelected,
  onDetachBlock,
  onDuplicateSelected,
  onDeleteSelected,
  targetDesign,
  selectedTargetElements,
  targetArScore,
  applyingTarget,
  justAppliedTarget,
  onChangeTargetDesign,
  onChangeTargetAspect,
  onSelectTargetStarter,
  onBoostTargetAr,
  onApplyTarget,
  onDownloadTargetPrint,
  onUpdateTargetElement,
  onUpdateSelectedTargetElements,
  onAlignTargetElements,
  onDistributeTargetElements,
  onFlipTargetElements,
  onDuplicateSelectedTargetElements,
  onDeleteSelectedTargetElements,
  onUploadTargetAsset,
  onOpenTargetDesigner,
}: InspectorPanelProps) {
  const t = useTranslations("studio.inspector");
  const tCommon = useTranslations("common");
  const [tab, setTab] = useState<RightInspectorTab>("design");
  const [exportingPng, setExportingPng] = useState(false);

  const effectiveTab: RightInspectorTab =
    viewMode === "target"
      ? tab
      : selectedBlocks.length === 0
        ? "project"
        : tab;

  async function handleExportBlockPng() {
    const block = selectedBlocks[0];
    if (!block || block.type === "group") return;
    setExportingPng(true);
    try {
      const dataUrl = await renderBlockToDataUrl(
        block,
        campaign.settings.theme,
        campaign.settings.accentColor,
        campaign.settings,
      );
      if (!dataUrl) return;
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `${block.label || block.type}.png`;
      a.click();
    } finally {
      setExportingPng(false);
    }
  }

  const singleBlock = selectedBlocks.length === 1 ? selectedBlocks[0] : null;
  const hasDetachableContent = Boolean(
    singleBlock &&
      (singleBlock.type === "title" ||
        singleBlock.type === "info" ||
        singleBlock.type === "cta" ||
        (singleBlock.type === "card" &&
          (singleBlock.content.title?.trim() ||
            singleBlock.content.body?.trim()))),
  );
  const showContentSection = Boolean(
    singleBlock &&
      singleBlock.type !== "group" &&
      singleBlock.type !== "divider" &&
      singleBlock.type !== "shape" &&
      !(
        singleBlock.type === "card" &&
        !singleBlock.content.title?.trim() &&
        !singleBlock.content.body?.trim()
      ),
  );
  const showAccentSwatch = Boolean(
    singleBlock &&
      (singleBlock.type === "button" ||
        singleBlock.type === "badge" ||
        singleBlock.type === "divider" ||
        singleBlock.type === "stats" ||
        singleBlock.type === "audio" ||
        singleBlock.type === "social" ||
        singleBlock.type === "cta"),
  );

  return (
    <aside className="flex h-full min-h-0 w-[272px] shrink-0 flex-col overflow-hidden border-l border-border bg-sidebar">
      <RightPanelHeader
        campaign={campaign}
        targets={targets}
        dirty={dirty}
        saving={saving}
        viewMode={viewMode}
        zoom={zoom}
        activeTab={effectiveTab}
        onChangeTab={setTab}
        onChangeViewMode={onChangeViewMode}
        onChangeZoom={onChangeZoom}
        onSave={onSave}
        onPublished={onPublished}
      />

      <div className="min-h-0 flex-1 overflow-y-auto">
        {viewMode === "target" &&
        effectiveTab === "design" &&
        targetDesign &&
        onChangeTargetDesign &&
        onChangeTargetAspect &&
        onSelectTargetStarter &&
        onBoostTargetAr &&
        onApplyTarget &&
        onDownloadTargetPrint &&
        onUpdateTargetElement &&
        onUpdateSelectedTargetElements &&
        onAlignTargetElements &&
        onDistributeTargetElements &&
        onFlipTargetElements &&
        onDuplicateSelectedTargetElements &&
        onDeleteSelectedTargetElements &&
        onUploadTargetAsset ? (
          <TargetDesignerInspector
            campaignTitle={campaign.title}
            design={targetDesign}
            selectedElements={selectedTargetElements ?? []}
            arScore={targetArScore ?? { score: 90, rating: "excellent" }}
            uploading={uploading}
            applying={Boolean(applyingTarget)}
            justApplied={Boolean(justAppliedTarget)}
            onChangeDesign={onChangeTargetDesign}
            onChangeAspect={onChangeTargetAspect}
            onSelectStarter={onSelectTargetStarter}
            onBoostAr={onBoostTargetAr}
            onApplyTarget={onApplyTarget}
            onDownloadPrint={onDownloadTargetPrint}
            onUpdateElement={onUpdateTargetElement}
            onUpdateSelectedElements={onUpdateSelectedTargetElements}
            onAlignSelected={onAlignTargetElements}
            onDistributeSelected={onDistributeTargetElements}
            onFlipSelected={onFlipTargetElements}
            onDuplicateSelected={onDuplicateSelectedTargetElements}
            onDeleteSelected={onDeleteSelectedTargetElements}
            onUploadImage={onUploadTargetAsset}
          />
        ) : effectiveTab === "project" || selectedBlocks.length === 0 ? (
          <>
            <CampaignInspector
              campaign={campaign}
              activeTarget={activeTarget}
              uploading={uploading}
              onUpdateCampaign={onUpdateCampaign}
              onUpdateTarget={onUpdateTarget}
              onUploadTargetImage={onUploadTargetImage}
              onOpenTargetDesigner={onOpenTargetDesigner}
            />
            <Separator className="bg-white/[0.06]" />
            <div className="space-y-2 px-3.5 py-3">
              <span className="text-[11px] font-semibold text-foreground">
                {t("sectionExport")}
              </span>
              <Button
                variant="outline"
                size="sm"
                className="h-8 w-full text-xs"
                onClick={onExportJson}
              >
                <Download className="size-3.5" />
                {t("exportCampaignJson")}
              </Button>
            </div>
          </>
        ) : selectedBlocks.length > 1 ? (
          /* Multi-Select Figma UI3 Inspector */
          <div>
            <div className="flex items-center justify-between border-b border-white/[0.06] px-3.5 py-2.5">
              <span className="truncate text-xs font-semibold text-foreground">
                {t("multiSelectTitle", { count: selectedBlocks.length })}
              </span>
              <div className="flex items-center gap-0.5">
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

            <div className="space-y-2.5 px-3.5 py-3">
              <span className="text-[11px] font-semibold text-foreground">
                {t("sectionPosition")}
              </span>
              <AlignmentToolbar
                canDistribute={selectedBlocks.length >= 3}
                onAlign={onAlignSelected}
                onDistribute={onDistributeSelected}
              />
              <div className="grid grid-cols-2 gap-1 pt-0.5">
                <button
                  type="button"
                  onClick={() => onFlipSelected("horizontal")}
                  className="flex h-7 items-center justify-center gap-1.5 rounded-md border border-white/[0.06] bg-white/[0.03] text-[11px] text-muted-foreground transition-colors hover:bg-white/[0.08] hover:text-foreground"
                >
                  <FlipHorizontal2 className="size-3.5" />
                  <span>{t("flipH")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onFlipSelected("vertical")}
                  className="flex h-7 items-center justify-center gap-1.5 rounded-md border border-white/[0.06] bg-white/[0.03] text-[11px] text-muted-foreground transition-colors hover:bg-white/[0.08] hover:text-foreground"
                >
                  <FlipVertical2 className="size-3.5" />
                  <span>{t("flipV")}</span>
                </button>
              </div>
            </div>

            <Separator className="bg-white/[0.06]" />

            <div className="space-y-3 px-3.5 py-3">
              <span className="text-[11px] font-semibold text-foreground">
                {t("sectionAppearance")}
              </span>
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <Label className="text-xs text-muted-foreground">
                    {t("opacity")}
                  </Label>
                  <span className="font-mono text-muted-foreground">
                    {Math.round(
                      (selectedBlocks.reduce(
                        (acc, b) => acc + (b.style.opacity ?? 0.94),
                        0,
                      ) /
                        selectedBlocks.length) *
                        100,
                    )}
                    %
                  </span>
                </div>
                <Slider
                  min={0.1}
                  max={1}
                  step={0.02}
                  value={[
                    selectedBlocks.reduce(
                      (acc, b) => acc + (b.style.opacity ?? 0.94),
                      0,
                    ) / selectedBlocks.length,
                  ]}
                  onValueChange={(v) => {
                    const val = typeof v === "number" ? v : (v[0] ?? 1);
                    onUpdateSelectedBlocks({ style: { opacity: val } });
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  {t("accentColor")}
                </Label>
                <ColorPicker
                  value={campaign.settings.accentColor}
                  onChange={(hex) =>
                    onUpdateSelectedBlocks({ style: { accentColor: hex } }, true)
                  }
                />
              </div>
            </div>
          </div>
        ) : singleBlock ? (
          /* Single Block Figma UI3 Inspector */
          <div className="pb-6">
            {/* Object Header (like Figma "Frame" / "Text" row) */}
            <div className="flex items-center gap-1.5 border-b border-white/[0.06] px-3 py-2">
              <Input
                value={singleBlock.label}
                onChange={(e) =>
                  onUpdateBlock(singleBlock.id, { label: e.target.value })
                }
                onBlur={() => onUpdateBlock(singleBlock.id, {}, true)}
                className="h-7 min-w-0 flex-1 border-transparent bg-transparent px-1.5 text-xs font-semibold hover:bg-white/[0.04] focus-visible:border-[#2f7cf6] focus-visible:bg-white/[0.05]"
              />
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

            {hasDetachableContent ? (
              <div className="border-b border-white/[0.06] px-3.5 py-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onDetachBlock(singleBlock.id)}
                  className="h-7 w-full gap-1.5 border-[#2f7cf6]/35 bg-[#2f7cf6]/10 text-[11px] text-blue-300 hover:bg-[#2f7cf6]/20 hover:text-white"
                >
                  <Scissors className="size-3" />
                  {t("detachLayers")}
                </Button>
              </div>
            ) : null}

            {/* Position + Layout + Appearance */}
            <FigmaPositionLayout
              block={singleBlock}
              onUpdateBlock={onUpdateBlock}
              onAlign={onAlignSelected}
              onDistribute={onDistributeSelected}
              onFlip={onFlipSelected}
            />

            {/* Shared Dynamic Shape Section for Shape & Card blocks */}
            {singleBlock.type === "shape" || singleBlock.type === "card" ? (
              <>
                <Separator className="bg-border" />
                <DynamicShapeSection
                  shapeKind={singleBlock.style.shapeKind ?? "rect"}
                  shapeSides={singleBlock.style.shapeSides}
                  shapeInnerRatio={singleBlock.style.shapeInnerRatio}
                  onChange={(patch, commit) =>
                    onUpdateBlock(
                      singleBlock.id,
                      { style: { ...singleBlock.style, ...patch } },
                      commit,
                    )
                  }
                />
              </>
            ) : null}

            {/* Content (for blocks with text/media/CTA) */}
            {showContentSection ? (
              <>
                <Separator className="bg-white/[0.06]" />
                <div className="px-3.5 py-3">
                  <span className="mb-2 block text-[11px] font-semibold text-foreground">
                    {t("sectionContent")}
                  </span>
                  <BlockContentForm
                    block={singleBlock}
                    uploading={uploading}
                    onUpdateBlock={onUpdateBlock}
                    onUploadBlockImage={onUploadBlockImage}
                  />
                </div>
              </>
            ) : null}

            {/* Accent Color for button/badge/divider/etc. */}
            {showAccentSwatch ? (
              <>
                <Separator className="bg-white/[0.06]" />
                <div className="space-y-1.5 px-3.5 py-3">
                  <span className="block text-[11px] font-semibold text-foreground">
                    {t("accentColor")}
                  </span>
                  <ColorPicker
                    value={
                      singleBlock.style.accentColor ||
                      campaign.settings.accentColor
                    }
                    onChange={(hex) =>
                      onUpdateBlock(
                        singleBlock.id,
                        { style: { ...singleBlock.style, accentColor: hex } },
                        true,
                      )
                    }
                  />
                </div>
              </>
            ) : null}

            {/* Fill, Stroke, Effects & Typography */}
            {singleBlock.type !== "group" && singleBlock.type !== "divider" ? (
              <>
                <Separator className="bg-white/[0.06]" />
                <FigmaStyleForm
                  block={singleBlock}
                  onUpdateBlock={onUpdateBlock}
                />
              </>
            ) : null}

            {/* Export Section (Figma UI3 bottom Export) */}
            <Separator className="bg-white/[0.06]" />
            <div className="space-y-2 px-3.5 py-3">
              <span className="block text-[11px] font-semibold text-foreground">
                {t("sectionExport")}
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {singleBlock.type !== "group" ? (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={exportingPng}
                    onClick={handleExportBlockPng}
                    className="h-7 text-[11px]"
                  >
                    <ImageDown className="size-3" />
                    PNG
                  </Button>
                ) : null}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onExportJson}
                  className={
                    singleBlock.type === "group"
                      ? "col-span-2 h-7 text-[11px]"
                      : "h-7 text-[11px]"
                  }
                >
                  <Download className="size-3" />
                  JSON
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </aside>
  );
}
