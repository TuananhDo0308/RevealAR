"use client";

import { useEffect, useState } from "react";
import { Layers, Palette, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { STUDIO_ZOOM } from "@/constants/studio";
import type { StudioWorkspaceProps } from "@/types";
import { useWorkspaceSidebar } from "@/components/dashboard/workspace-sidebar-context";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useStudioState } from "./hooks/use-studio-state";
import { InspectorPanel } from "./inspector-panel";
import { BlocksTab } from "./sidebar/blocks-tab";
import { LayersTab } from "./sidebar/layers-tab";
import { TemplatesTab } from "./sidebar/templates-tab";
import { SpatialCanvas } from "./spatial-canvas";
import { StudioToolbar } from "./studio-toolbar";

export function StudioWorkspace({
  initialCampaign,
  initialTargets,
}: StudioWorkspaceProps) {
  const t = useTranslations("studio");
  const { setStudioSidebar, setStudioHeader } = useWorkspaceSidebar();

  const [showGrid, setShowGrid] = useState(true);
  const [preview3d, setPreview3d] = useState(false);
  const [zoom, setZoom] = useState<number>(STUDIO_ZOOM.default);

  const state = useStudioState(initialCampaign, initialTargets, {
    saveError: t("saveError"),
    uploadError: t("uploadError"),
  });

  // Morph the persistent Workspace Sidebar into Studio Tools
  useEffect(() => {
    setStudioSidebar(
      <Tabs
        defaultValue="layers"
        className="flex min-h-0 flex-1 flex-col overflow-hidden"
      >
        <div className="px-3 pt-2 pb-1">
          <TabsList className="grid w-full grid-cols-3 rounded-full">
            <TabsTrigger value="layers" className="rounded-full text-[11px]">
              <Layers className="size-3" />
              {t("tabs.layers")}
            </TabsTrigger>
            <TabsTrigger value="blocks" className="rounded-full text-[11px]">
              <Plus className="size-3" />
              {t("tabs.blocks")}
            </TabsTrigger>
            <TabsTrigger value="templates" className="rounded-full text-[11px]">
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
              selectedBlockId={state.selectedBlockId}
              uploading={state.uploading}
              onSelectTarget={state.selectTarget}
              onAddTarget={state.addTarget}
              onDeleteTarget={state.deleteTarget}
              onSelectBlock={state.setSelectedBlockId}
              onToggleBlockVisibility={(block) =>
                state.updateBlock(block.id, { visible: !block.visible }, true)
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
    );
  }, [
    setStudioSidebar,
    state.activeTarget,
    state.addBlock,
    state.addTarget,
    state.blocks,
    state.campaign.settings,
    state.deleteBlock,
    state.deleteTarget,
    state.duplicateBlock,
    state.selectTarget,
    state.selectedBlockId,
    state.setSelectedBlockId,
    state.switchTheme,
    state.targets,
    state.updateBlock,
    state.updateCampaign,
    state.uploading,
    t,
  ]);

  // Morph the persistent Workspace Topbar into Studio Toolbar
  useEffect(() => {
    setStudioHeader(
      <StudioToolbar
        campaign={state.campaign}
        targets={state.targets}
        dirty={state.dirty}
        saving={state.saving}
        canUndo={state.canUndo}
        canRedo={state.canRedo}
        showGrid={showGrid}
        preview3d={preview3d}
        zoom={zoom}
        onChangeTitle={(title) => state.updateCampaign({ title })}
        onUndo={state.undo}
        onRedo={state.redo}
        onToggleGrid={() => setShowGrid((g) => !g)}
        onTogglePreview3d={() => setPreview3d((p) => !p)}
        onChangeZoom={setZoom}
        onExportJson={state.exportJson}
        onSave={state.saveAll}
        onPublished={state.setCampaign}
      />
    );
  }, [
    preview3d,
    setStudioHeader,
    showGrid,
    state.campaign,
    state.canRedo,
    state.canUndo,
    state.dirty,
    state.exportJson,
    state.redo,
    state.saveAll,
    state.saving,
    state.setCampaign,
    state.targets,
    state.undo,
    state.updateCampaign,
    zoom,
  ]);

  // Restore Workspace Nav & Topbar smoothly when leaving /studio/[id]
  useEffect(() => {
    return () => {
      setStudioSidebar(null);
      setStudioHeader(null);
    };
  }, [setStudioHeader, setStudioSidebar]);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-3 pb-3 md:px-4 md:pb-4">
      {state.errorBanner ? (
        <div className="mb-2">
          <Alert variant="destructive" className="rounded-2xl py-2">
            <AlertDescription className="text-xs">
              {state.errorBanner}
            </AlertDescription>
          </Alert>
        </div>
      ) : null}

      <div className="flex min-h-0 flex-1 gap-3 overflow-hidden">
        {/* Interactive Spatial Canvas inside Floating Glass Frame */}
        <div className="liquid-glass flex min-w-0 flex-1 overflow-hidden rounded-3xl">
          {state.activeTarget ? (
            <SpatialCanvas
              imageUrl={state.activeTarget.imageUrl}
              aspectRatio={state.activeTarget.aspectRatio}
              blocks={state.activeTarget.blocks}
              selectedBlockId={state.selectedBlockId}
              theme={state.campaign.settings.theme}
              campaignAccent={state.campaign.settings.accentColor}
              showGrid={showGrid}
              preview3d={preview3d}
              zoom={zoom}
              onSelectBlock={state.setSelectedBlockId}
              onChangeBlock={state.updateBlock}
            />
          ) : null}
        </div>

        {/* Right Floating Glass Inspector Panel */}
        <div className="liquid-glass hidden overflow-hidden rounded-3xl lg:flex">
          <InspectorPanel
            campaign={state.campaign}
            activeTarget={state.activeTarget}
            selectedBlock={state.selectedBlock}
            uploading={state.uploading}
            onUpdateCampaign={state.updateCampaign}
            onUpdateTarget={state.updateTarget}
            onUploadTargetImage={state.replaceTargetImage}
            onUploadBlockImage={state.uploadBlockImage}
            onUpdateBlock={state.updateBlock}
            onDeleteBlock={state.deleteBlock}
          />
        </div>
      </div>
    </div>
  );
}
