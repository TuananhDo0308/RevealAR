"use client";

import { useState } from "react";
import { Layers, Palette, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { STUDIO_ZOOM } from "@/constants/studio";
import type { StudioWorkspaceProps } from "@/types";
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

  const [showGrid, setShowGrid] = useState(true);
  const [preview3d, setPreview3d] = useState(false);
  const [zoom, setZoom] = useState<number>(STUDIO_ZOOM.default);

  const state = useStudioState(initialCampaign, initialTargets, {
    saveError: t("saveError"),
    uploadError: t("uploadError"),
  });

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-background text-foreground">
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

      {state.errorBanner ? (
        <div className="border-b bg-destructive/5 px-4 py-2">
          <Alert variant="destructive" className="py-2">
            <AlertDescription className="text-xs">
              {state.errorBanner}
            </AlertDescription>
          </Alert>
        </div>
      ) : null}

      <div className="flex min-h-0 flex-1">
        <aside className="flex w-72 shrink-0 flex-col border-r bg-background">
          <Tabs
            defaultValue="layers"
            className="flex flex-1 flex-col overflow-hidden"
          >
            <div className="border-b px-3 py-2">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="layers" className="text-xs">
                  <Layers className="size-3.5" />
                  {t("tabs.layers")}
                </TabsTrigger>
                <TabsTrigger value="blocks" className="text-xs">
                  <Plus className="size-3.5" />
                  {t("tabs.blocks")}
                </TabsTrigger>
                <TabsTrigger value="templates" className="text-xs">
                  <Palette className="size-3.5" />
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
                    state.updateBlock(
                      block.id,
                      { visible: !block.visible },
                      true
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
  );
}
