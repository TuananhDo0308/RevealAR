"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { STUDIO_ZOOM } from "@/constants/studio";
import type { CanvasTool2D, StudioWorkspaceProps } from "@/types";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import { useStudioState } from "./hooks/use-studio-state";
import { InspectorPanel } from "./inspector-panel";
import { BlocksTab } from "./sidebar/blocks-tab";
import { LayersTab } from "./sidebar/layers-tab";
import { TemplatesTab } from "./sidebar/templates-tab";
import { PreviewQrCard } from "./preview-qr-card";
import { StudioToolbar, type StudioViewMode } from "./studio-toolbar";

type LeftSidebarTab = "layers" | "blocks" | "templates";

const KonvaCanvas2D = dynamic(
  () =>
    import("./canvas/konva-canvas-2d").then((mod) => ({
      default: mod.KonvaCanvas2D,
    })),
  {
    ssr: false,
    loading: () => (
      <div className="flex flex-1 items-center justify-center bg-[#0c0c0e] text-xs text-muted-foreground">
        <Loader2 className="mr-2 size-4 animate-spin" />
        Loading 2D Canvas...
      </div>
    ),
  },
);

const SpatialViewport3D = dynamic(
  () =>
    import("./spatial-viewport-3d").then((mod) => ({
      default: mod.SpatialViewport3D,
    })),
  {
    ssr: false,
    loading: () => (
      <div className="flex flex-1 items-center justify-center bg-[#0c0c0e] text-xs text-muted-foreground">
        <Loader2 className="mr-2 size-4 animate-spin" />
        Loading 3D Space...
      </div>
    ),
  },
);

export function StudioWorkspace({
  initialCampaign,
  initialTargets,
}: StudioWorkspaceProps) {
  const t = useTranslations("studio");

  const [showGrid, setShowGrid] = useState(true);
  const [showLeftPanel, setShowLeftPanel] = useState(true);
  const [leftTab, setLeftTab] = useState<LeftSidebarTab>("layers");
  const [viewMode, setViewMode] = useState<StudioViewMode>("3d");
  const [canvasTool, setCanvasTool] = useState<CanvasTool2D>("select");
  const [zoom, setZoom] = useState<number>(STUDIO_ZOOM.default);

  const state = useStudioState(initialCampaign, initialTargets, {
    saveError: t("saveError"),
    uploadError: t("uploadError"),
  });

  const studioBg = state.campaign.settings.studioBg || "#0c0c0e";

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (
        el &&
        (el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.isContentEditable)
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key === "v") setCanvasTool("select");
      else if (key === "h") setCanvasTool("hand");
      else if (key === "g") setShowGrid((g) => !g);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const leftTabs: { id: LeftSidebarTab; label: string }[] = [
    { id: "layers", label: t("tabs.layers") },
    { id: "blocks", label: t("tabs.blocks") },
    { id: "templates", label: t("tabs.templates") },
  ];

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-background text-foreground">
      <StudioToolbar
        campaign={state.campaign}
        targets={state.targets}
        dirty={state.dirty}
        saving={state.saving}
        canUndo={state.canUndo}
        canRedo={state.canRedo}
        canPaste={state.canPaste}
        canUngroup={state.canUngroup}
        hasSelection={state.selectedBlockIds.length > 0}
        showGrid={showGrid}
        showLeftPanel={showLeftPanel}
        viewMode={viewMode}
        canvasTool={canvasTool}
        studioBg={studioBg}
        zoom={zoom}
        onChangeTitle={(title) => state.updateCampaign({ title })}
        onToggleLeftPanel={() => setShowLeftPanel((v) => !v)}
        onChangeViewMode={setViewMode}
        onChangeCanvasTool={setCanvasTool}
        onChangeStudioBg={(nextBg) =>
          state.updateCampaign({
            settings: { ...state.campaign.settings, studioBg: nextBg },
          })
        }
        onCopy={state.copySelectedBlocks}
        onPaste={state.pasteBlocks}
        onDuplicate={state.duplicateSelectedBlocks}
        onGroup={state.groupSelectedBlocks}
        onUngroup={state.ungroupSelectedBlocks}
        onDelete={state.deleteSelectedBlocks}
        onUndo={state.undo}
        onRedo={state.redo}
        onToggleGrid={() => setShowGrid((g) => !g)}
        onChangeZoom={setZoom}
        onExportJson={state.exportJson}
        onSave={state.saveAll}
        onPublished={state.setCampaign}
      />

      {state.errorBanner ? (
        <div className="border-b bg-destructive/10 px-4 py-2">
          <Alert variant="destructive" className="py-2">
            <AlertDescription className="text-xs">
              {state.errorBanner}
            </AlertDescription>
          </Alert>
        </div>
      ) : null}

      <div className="flex min-h-0 flex-1 overflow-hidden">
        {showLeftPanel ? (
          <aside className="flex h-full min-h-0 w-64 shrink-0 flex-col overflow-hidden border-r border-border bg-sidebar">
            {/* Clean Figma/Spline Underline Tab Strip */}
            <div className="grid h-10 shrink-0 grid-cols-3 border-b border-border px-1">
              {leftTabs.map((tab) => {
                const active = leftTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setLeftTab(tab.id)}
                    className={cn(
                      "relative flex items-center justify-center text-xs transition-colors",
                      active
                        ? "font-semibold text-foreground"
                        : "font-medium text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <span className="truncate">{tab.label}</span>
                    {active ? (
                      <span className="absolute right-2 bottom-0 left-2 h-[2px] rounded-full bg-[#2f7cf6]" />
                    ) : null}
                  </button>
                );
              })}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto">
              {leftTab === "layers" ? (
                <LayersTab
                  targets={state.targets}
                  activeTarget={state.activeTarget}
                  blocks={state.blocks}
                  selectedBlockIds={state.selectedBlockIds}
                  uploading={state.uploading}
                  onSelectTarget={state.selectTarget}
                  onAddTarget={state.addTarget}
                  onDeleteTarget={state.deleteTarget}
                  onAddBlock={state.addBlock}
                  onCreateGroup={state.groupSelectedBlocks}
                  onReparentBlock={state.reparentBlock}
                  onSelectBlock={state.selectBlock}
                  onRenameBlock={(id, label) =>
                    state.updateBlock(id, { label }, true)
                  }
                  onToggleBlockVisibility={(block) =>
                    state.updateBlock(
                      block.id,
                      { visible: !block.visible },
                      true,
                    )
                  }
                  onToggleBlockLock={(block) =>
                    state.updateBlock(
                      block.id,
                      { locked: !block.locked },
                      true,
                    )
                  }
                  onToggleBlockCollapse={(block) =>
                    state.updateBlock(
                      block.id,
                      { collapsed: !block.collapsed },
                      false,
                    )
                  }
                  onDeleteBlock={state.deleteBlock}
                />
              ) : leftTab === "blocks" ? (
                <BlocksTab onAddBlock={state.addBlock} />
              ) : (
                <TemplatesTab
                  settings={state.campaign.settings}
                  onUpdateSettings={(patch) =>
                    state.updateCampaign({
                      settings: { ...state.campaign.settings, ...patch },
                    })
                  }
                  onSwitchTheme={state.switchTheme}
                />
              )}
            </div>
          </aside>
        ) : null}

        {state.activeTarget ? (
          viewMode === "2d" ? (
            <KonvaCanvas2D
              imageUrl={state.activeTarget.imageUrl}
              aspectRatio={state.activeTarget.aspectRatio}
              blocks={state.activeTarget.blocks}
              selectedBlockIds={state.selectedBlockIds}
              settings={state.campaign.settings}
              showGrid={showGrid}
              tool={canvasTool}
              studioBg={studioBg}
              zoom={zoom}
              onZoomChange={setZoom}
              onSelectBlock={state.selectBlock}
              onSelectMany={state.setSelectedBlockIds}
              onMoveBlocksByDelta={state.moveBlocksByDelta}
              onBatchUpdateBlocks={state.batchUpdateBlocks}
              onDropBlock={state.addBlock}
            />
          ) : (
            <div className="relative flex min-w-0 flex-1">
              <SpatialViewport3D
                imageUrl={state.activeTarget.imageUrl}
                aspectRatio={state.activeTarget.aspectRatio}
                blocks={state.activeTarget.blocks}
                selectedBlockIds={state.selectedBlockIds}
                settings={state.campaign.settings}
                showGrid={showGrid}
                studioBg={studioBg}
                previewOnly={viewMode === "preview"}
                onSelectBlock={state.selectBlock}
                onMoveBlocksByDelta={state.moveBlocksByDelta}
                onRotateBlocksAroundPivot={state.rotateBlocksAroundPivot}
                onDropBlock={state.addBlock}
                onChangeBlock={state.updateBlock}
              />
              {viewMode === "preview" ? (
                <PreviewQrCard campaign={state.campaign} dirty={state.dirty} />
              ) : null}
            </div>
          )
        ) : null}

        <InspectorPanel
          campaign={state.campaign}
          activeTarget={state.activeTarget}
          selectedBlocks={state.selectedBlocks}
          uploading={state.uploading}
          onUpdateCampaign={state.updateCampaign}
          onUpdateTarget={state.updateTarget}
          onUploadTargetImage={state.replaceTargetImage}
          onUploadBlockImage={state.uploadBlockImage}
          onUpdateBlock={state.updateBlock}
          onUpdateSelectedBlocks={state.updateSelectedBlocks}
          onAlignSelected={state.alignSelectedBlocks}
          onDetachBlock={state.detachBlock}
          onDuplicateSelected={state.duplicateSelectedBlocks}
          onDeleteSelected={state.deleteSelectedBlocks}
        />
      </div>
    </div>
  );
}
