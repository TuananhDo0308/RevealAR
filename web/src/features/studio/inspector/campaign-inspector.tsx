"use client";

import { useRef } from "react";
import { Loader2, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Campaign, Target } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";

interface CampaignInspectorProps {
  campaign: Campaign;
  activeTarget: Target | null;
  uploading: boolean;
  onUpdateCampaign: (patch: Partial<Campaign>) => void;
  onUpdateTarget: (patch: Partial<Target>) => void;
  onUploadTargetImage: (file: File) => void;
}

export function CampaignInspector({
  campaign,
  activeTarget,
  uploading,
  onUpdateCampaign,
  onUpdateTarget,
  onUploadTargetImage,
}: CampaignInspectorProps) {
  const t = useTranslations("studio.inspector");
  const tTargets = useTranslations("studio.targets");
  const targetFileRef = useRef<HTMLInputElement>(null);

  return (
    <aside className="flex w-72 shrink-0 flex-col border-l border-border bg-sidebar">
      <div className="border-b border-border px-3.5 py-2.5">
        <h2 className="text-xs font-semibold tracking-wide">
          {t("campaignTitle")}
        </h2>
      </div>
      <ScrollArea className="flex-1">
        <div className="space-y-5 p-4">
          <div className="space-y-2">
            <Label htmlFor="cmp-name">{t("campaignName")}</Label>
            <Input
              id="cmp-name"
              value={campaign.title}
              onChange={(e) => onUpdateCampaign({ title: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cmp-slug">{t("campaignSlug")}</Label>
            <Input
              id="cmp-slug"
              value={campaign.slug}
              onChange={(e) =>
                onUpdateCampaign({
                  slug: e.target.value
                    .toLowerCase()
                    .replace(/[^a-z0-9-]/g, ""),
                })
              }
            />
            <p className="text-[11px] text-muted-foreground">
              /s/{campaign.slug}
            </p>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
            <div className="space-y-0.5">
              <Label className="text-xs font-medium">{t("antiJitter")}</Label>
              <p className="text-[11px] text-muted-foreground">
                {t("antiJitterHint")}
              </p>
            </div>
            <Switch
              checked={campaign.settings.enableAntiJitter}
              onCheckedChange={(checked) =>
                onUpdateCampaign({
                  settings: {
                    ...campaign.settings,
                    enableAntiJitter: checked,
                  },
                })
              }
            />
          </div>

          {activeTarget ? (
            <>
              <Separator />
              <div className="space-y-3">
                <Label htmlFor="tgt-name">{tTargets("targetName")}</Label>
                <Input
                  id="tgt-name"
                  value={activeTarget.name}
                  onChange={(e) => onUpdateTarget({ name: e.target.value })}
                />

                <input
                  ref={targetFileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onUploadTargetImage(file);
                    e.target.value = "";
                  }}
                />
                <Button
                  variant="outline"
                  className="w-full"
                  disabled={uploading}
                  onClick={() => targetFileRef.current?.click()}
                >
                  {uploading ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Upload className="size-4" />
                  )}
                  {tTargets("replaceImage")}
                </Button>
              </div>
            </>
          ) : null}
        </div>
      </ScrollArea>
    </aside>
  );
}
