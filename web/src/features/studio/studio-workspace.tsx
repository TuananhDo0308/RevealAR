"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Layers, Loader2, Palette, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { STUDIO_ZOOM } from "@/constants/studio";
import type { CanvasTool2D, StudioWorkspaceProps } from "@/types";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useStudioState } from "./hooks/use-studio-state";
import { InspectorPanel } from "./inspector-panel";
import { BlocksTab } from "./sidebar/blocks-tab";
import { LayersTab } from "./sidebar/layers-tab";
import { TemplatesTab } from "./sidebar/templates-tab";
import { SpatialCanvas2D } from "./spatial-canvas-2d";
import { StudioToolbar, type StudioViewMode } from "./studio-toolbar";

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
  const [viewMode, setViewMode] = useState<StudioViewMode>("3d");
  const [canvasTool, setCanvasTool] = useState<CanvasTool2D>("select");
  const [zoom, setZoom] = useState<number>(STUDIO_ZOOM.default);

  const state = useStudioState(initialCampaign, initialTargets, {
    saveError: t("saveError"),
    uploadError: t("uploadError"),
  });

  // Tool & grid shortcuts: V (Select), H (Hand/Pan), G (Toggle Grid)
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
        hasSelection={state.selectedBlockIds.length > 0}
        showGrid={showGrid}
        showLeftPanel={showLeftPanel}
        viewMode={viewMode}
        canvasTool={canvasTool}
        zoom={zoom}
        onChangeTitle={(title) => state.updateCampaign({ title })}
        onToggleLeftPanel={() => setShowLeftPanel((v) => !v)}
        onChangeViewMode={setViewMode}
        onChangeCanvasTool={setCanvasTool}
        onAddBlock={state.addBlock}
        onCopy={state.copySelectedBlocks}
        onPaste={state.pasteBlocks}
        onDuplicate={state.duplicateSelectedBlocks}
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

      <div className="flex min-h-0 flex-1">
        {showLeftPanel ? (
          <aside className="flex w-64 shrink-0 flex-col border-r border-border bg-sidebar">
            <Tabs
              defaultValue="layers"
              className="flex flex-1 flex-col overflow-hidden"
            >
              <div className="border-b border-border px-2.5 py-2">
                <TabsList className="grid h-7 w-full grid-cols-3 bg-white/[0.04] p-0.5">
                  <TabsTrigger value="layers" className="h-6 text-[11px]">
                    <Layers className="size-3" />
                    {t("tabs.layers")}
                  </TabsTrigger>
                  <TabsTrigger value="blocks" className="h-6 text-[11px]">
                    <Plus className="size-3" />
                    {t("tabs.blocks")}
                  </TabsTrigger>
                  <TabsTrigger value="templates" className="h-6 text-[11px]">
                    <Palette className="size-3" />
                    {t("tabs.templates")}
                  </TabsTrigger>
                </TabsList>
              </div>

              <ScrollArea className="flex-1">
                <TabsContent value="layers" className="mt-0">
                  <LayersTab
                    targets={state.targets}
                    activeTarget={state.activeTarget}
                    blocks={state.blocks}
                    selectedBlockIds={state.selectedBlockIds}
                    uploading={state.uploading}
                    onSelectTarget={state.selectTarget}
                    onAddTarget={state.addTarget}
                    onDeleteTarget={state.deleteTarget}
                    onSelectBlock={state.selectBlock}
                    onToggleBlockVisibility={(block) =>
                      state.updateBlock(
                        block.id,
                        { visible: !block.visible },
                        true,
                      )
                    }
                    onDuplicateBlock={state.duplicateBlock}
                    onDeleteBlock={state.deleteBlock}
                  />
                </TabsContent>

                <TabsContent value="blocks" className="mt-0">
                  <BlocksTab onAddBlock={state.addBlock} />
                </TabsContent>

                <TabsContent value="templates" className="mt-0">
                  <TemplatesTab
                    currentTheme={state.campaign.settings.theme}
                    accentColor={state.campaign.settings.accentColor}
                    onChangeAccent={(accentColor) =>
                      state.updateCampaign({
                        settings: { ...state.campaign.settings, accentColor },
                      })
                    }
                    onSwitchTheme={state.switchTheme}
                  />
                </TabsContent>
              </ScrollArea>
            </Tabs>
          </aside>
        ) : null}

        {state.activeTarget ? (
          viewMode === "2d" ? (
            <SpatialCanvas2D
              imageUrl={state.activeTarget.imageUrl}
              aspectRatio={state.activeTarget.aspectRatio}
              blocks={state.activeTarget.blocks}
              selectedBlockIds={state.selectedBlockIds}
              theme={state.campaign.settings.theme}
              campaignAccent={state.campaign.settings.accentColor}
              showGrid={showGrid}
              tool={canvasTool}
              zoom={zoom}
              onZoomChange={setZoom}
              onSelectBlock={state.selectBlock}
              onSelectMany={state.setSelectedBlockIds}
              onMoveBlocksByDelta={state.moveBlocksByDelta}
              onDropBlock={state.addBlock}
              onChangeBlock={state.updateBlock}
            />
          ) : (
            <SpatialViewport3D
              imageUrl={state.activeTarget.imageUrl}
              aspectRatio={state.activeTarget.aspectRatio}
              blocks={state.activeTarget.blocks}
              selectedBlockIds={state.selectedBlockIds}
              theme={state.campaign.settings.theme}
              campaignAccent={state.campaign.settings.accentColor}
              showGrid={showGrid}
              previewOnly={viewMode === "preview"}
              onSelectBlock={state.selectBlock}
              onMoveBlocksByDelta={state.moveBlocksByDelta}
              onDropBlock={state.addBlock}
              onChangeBlock={state.updateBlock}
            />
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
          onDuplicateSelected={state.duplicateSelectedBlocks}
          onDeleteSelected={state.deleteSelectedBlocks}
        />
      </div>
    </div>
  );
}
