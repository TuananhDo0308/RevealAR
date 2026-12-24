"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { STUDIO_ZOOM } from "@/constants/studio";
import type {
  CanvasTool2D,
  LeftSidebarTab,
  StudioViewMode,
  StudioWorkspaceProps,
} from "@/types";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useTheme } from "@/components/theme-provider";
import { FloatingBottomDock } from "./floating-bottom-dock";
import { useStudioState } from "./hooks/use-studio-state";
import { InspectorPanel } from "./inspector-panel";
import { PreviewQrCard } from "./preview-qr-card";
import { BlocksTab } from "./sidebar/blocks-tab";
import { LayersTab } from "./sidebar/layers-tab";
import { LeftIconRail } from "./sidebar/left-icon-rail";
import { LeftProjectHeader } from "./sidebar/left-project-header";
import { TemplatesTab } from "./sidebar/templates-tab";
import { UnsavedChangesDialog } from "./unsaved-changes-dialog";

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

const NEUTRAL_STUDIO_BGS = new Set([
  "#0c0c0e",
  "#111114",
  "#141417",
  "#e4e4e7",
  "#f3f4f6",
  "#f8fafc",
]);

export function StudioWorkspace({
  initialCampaign,
  initialTargets,
}: StudioWorkspaceProps) {
  const router = useRouter();
  const t = useTranslations("studio");

  const [showGrid, setShowGrid] = useState(true);
  const [showLeftPanel, setShowLeftPanel] = useState(true);
  const [leftTab, setLeftTab] = useState<LeftSidebarTab>("layers");
  const [viewMode, setViewMode] = useState<StudioViewMode>("2d");
  const [canvasTool, setCanvasTool] = useState<CanvasTool2D>("select");
  const [zoom, setZoom] = useState<number>(STUDIO_ZOOM.default);
  const [unsavedDialogOpen, setUnsavedDialogOpen] = useState(false);

  const state = useStudioState(initialCampaign, initialTargets, {
    saveError: t("saveError"),
    uploadError: t("uploadError"),
  });
  const { resolvedTheme } = useTheme();

  const [customBackdrop, setCustomBackdrop] = useState<{
    theme: "light" | "dark";
    color: string;
  } | null>(() => {
    const saved = initialCampaign.settings.studioBg?.toLowerCase();
    if (!saved || NEUTRAL_STUDIO_BGS.has(saved)) return null;
    return { theme: "dark", color: saved };
  });

  const studioBg =
    customBackdrop && customBackdrop.theme === resolvedTheme
      ? customBackdrop.color
      : resolvedTheme === "light"
        ? "#f3f4f6"
        : "#111114";

  // Browser-level guard for refresh / tab close / browser back when dirty
  useEffect(() => {
    if (!state.dirty) return;
    function onBeforeUnload(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [state.dirty]);

  // Tool hotkeys (V / H / G / Cmd+S)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const el = e.target as HTMLElement | null;
      if (
        el &&
        (el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.isContentEditable)
      ) {
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        state.saveAll();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === "v") setCanvasTool("select");
      else if (key === "h") setCanvasTool("hand");
      else if (key === "g") setShowGrid((g) => !g);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [state]);

  const handleRequestExit = useCallback(() => {
    if (state.dirty) {
      setUnsavedDialogOpen(true);
    } else {
      router.push("/dashboard");
    }
  }, [router, state.dirty]);

  const handleSelectRailTab = useCallback(
    (tab: LeftSidebarTab) => {
      if (showLeftPanel && leftTab === tab) {
        setShowLeftPanel(false);
      } else {
        setLeftTab(tab);
        setShowLeftPanel(true);
      }
    },
    [leftTab, showLeftPanel],
  );

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground">
      {/* Far-Left Figma UI3 Slim Icon Rail (App Logo + Vertical Tabs) */}
      <LeftIconRail
        activeTab={leftTab}
        showPanel={showLeftPanel}
        onSelectTab={handleSelectRailTab}
        onRequestExit={handleRequestExit}
      />

      {/* Collapsible Left Drawer (Project Header + Layers / Blocks / Templates) */}
      {showLeftPanel ? (
        <aside className="flex h-full min-h-0 w-60 shrink-0 flex-col overflow-hidden border-r border-border bg-sidebar">
          <LeftProjectHeader
            campaign={state.campaign}
            dirty={state.dirty}
            saving={state.saving}
            onChangeTitle={(title) => state.updateCampaign({ title })}
            onSave={state.saveAll}
            onExportJson={state.exportJson}
            onCollapsePanel={() => setShowLeftPanel(false)}
            onRequestExit={handleRequestExit}
          />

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
                  state.updateBlock(block.id, { visible: !block.visible }, true)
                }
                onToggleBlockLock={(block) =>
                  state.updateBlock(block.id, { locked: !block.locked }, true)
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

      {/* Full-Height Center Canvas + Floating Bottom Dock */}
      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {state.errorBanner ? (
          <div className="absolute top-3 left-1/2 z-40 w-full max-w-md -translate-x-1/2 px-4">
            <Alert variant="destructive" className="py-2 shadow-lg">
              <AlertDescription className="text-xs">
                {state.errorBanner}
              </AlertDescription>
            </Alert>
          </div>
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
            <div className="relative flex min-h-0 min-w-0 flex-1">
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

        <FloatingBottomDock
          viewMode={viewMode}
          canvasTool={canvasTool}
          showGrid={showGrid}
          studioBg={studioBg}
          canUndo={state.canUndo}
          canRedo={state.canRedo}
          canPaste={state.canPaste}
          canUngroup={state.canUngroup}
          selectedBlocks={state.selectedBlocks}
          onChangeViewMode={setViewMode}
          onChangeCanvasTool={setCanvasTool}
          onAddBlock={state.addBlock}
          onToggleGrid={() => setShowGrid((g) => !g)}
          onChangeStudioBg={(nextBg) => {
            setCustomBackdrop({ theme: resolvedTheme, color: nextBg });
            state.updateCampaign({
              settings: { ...state.campaign.settings, studioBg: nextBg },
            });
          }}
          onUndo={state.undo}
          onRedo={state.redo}
          onCopy={state.copySelectedBlocks}
          onPaste={state.pasteBlocks}
          onDuplicate={state.duplicateSelectedBlocks}
          onGroup={state.groupSelectedBlocks}
          onUngroup={state.ungroupSelectedBlocks}
          onDetachBlock={state.detachBlock}
          onDelete={state.deleteSelectedBlocks}
        />
      </div>

      {/* Right Figma UI3 Inspector */}
      <InspectorPanel
        campaign={state.campaign}
        targets={state.targets}
        activeTarget={state.activeTarget}
        selectedBlocks={state.selectedBlocks}
        dirty={state.dirty}
        saving={state.saving}
        uploading={state.uploading}
        viewMode={viewMode}
        zoom={zoom}
        onChangeViewMode={setViewMode}
        onChangeZoom={setZoom}
        onSave={state.saveAll}
        onPublished={state.setCampaign}
        onExportJson={state.exportJson}
        onUpdateCampaign={state.updateCampaign}
        onUpdateTarget={state.updateTarget}
        onUploadTargetImage={state.replaceTargetImage}
        onUploadBlockImage={state.uploadBlockImage}
        onUpdateBlock={state.updateBlock}
        onUpdateSelectedBlocks={state.updateSelectedBlocks}
        onAlignSelected={state.alignSelectedBlocks}
        onDistributeSelected={state.distributeSelectedBlocks}
        onFlipSelected={state.flipSelectedBlocks}
        onDetachBlock={state.detachBlock}
        onDuplicateSelected={state.duplicateSelectedBlocks}
        onDeleteSelected={state.deleteSelectedBlocks}
      />

      {/* Unsaved Changes Confirmation Dialog */}
      <UnsavedChangesDialog
        open={unsavedDialogOpen}
        saving={state.saving}
        onOpenChange={setUnsavedDialogOpen}
        onSaveAndExit={async () => {
          const ok = await state.saveAll();
          if (ok) {
            setUnsavedDialogOpen(false);
            router.push("/dashboard");
          }
        }}
        onDiscardAndExit={() => {
          setUnsavedDialogOpen(false);
          router.push("/dashboard");
        }}
      />
    </div>
  );
}
