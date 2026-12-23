"use client";

import { Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import type { InspectorPanelProps } from "@/types";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BlockContentForm } from "./inspector/block-content-form";
import { BlockSpatialForm } from "./inspector/block-spatial-form";
import { CampaignInspector } from "./inspector/campaign-inspector";

export function InspectorPanel({
  campaign,
  activeTarget,
  selectedBlock,
  uploading,
  onUpdateCampaign,
  onUpdateTarget,
  onUploadTargetImage,
  onUploadBlockImage,
  onUpdateBlock,
  onDeleteBlock,
}: InspectorPanelProps) {
  const t = useTranslations("studio.inspector");
  const tCommon = useTranslations("common");

  if (!selectedBlock) {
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

  return (
    <aside className="flex w-72 shrink-0 flex-col border-l border-border bg-sidebar">
      <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
        <h2 className="truncate text-xs font-semibold tracking-wide">
          {t("blockSettings")}
        </h2>
        <Button
          variant="ghost"
          size="icon-xs"
          title={tCommon("delete")}
          onClick={() => onDeleteBlock(selectedBlock.id)}
        >
          <Trash2 className="size-3.5 text-destructive" />
        </Button>
      </div>

      <Tabs
        defaultValue="content"
        className="flex flex-1 flex-col overflow-hidden"
      >
        <div className="border-b px-4 py-2">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="content">{t("contentTab")}</TabsTrigger>
            <TabsTrigger value="spatial">{t("spatialTab")}</TabsTrigger>
          </TabsList>
        </div>

        <ScrollArea className="flex-1">
          <TabsContent value="content" className="mt-0">
            <BlockContentForm
              block={selectedBlock}
              uploading={uploading}
              onUpdateBlock={onUpdateBlock}
              onUploadBlockImage={onUploadBlockImage}
            />
          </TabsContent>

          <TabsContent value="spatial" className="mt-0">
            <BlockSpatialForm
              block={selectedBlock}
              campaignAccent={campaign.settings.accentColor}
              onUpdateBlock={onUpdateBlock}
            />
          </TabsContent>
        </ScrollArea>
      </Tabs>
    </aside>
  );
}
