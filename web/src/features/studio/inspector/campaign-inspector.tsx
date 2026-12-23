"use client";

import { useRef, useState } from "react";
import { Check, Copy, Loader2, Lock, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Campaign, Target } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  const [copied, setCopied] = useState(false);

  const publicPath = `/scan/${campaign.slug}`;

  async function handleCopyPath() {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}${publicPath}`,
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <aside className="flex h-full min-h-0 w-72 shrink-0 flex-col overflow-hidden border-l border-border bg-sidebar">
      <div className="shrink-0 border-b border-border px-3.5 py-2.5">
        <h2 className="text-xs font-semibold tracking-wide">
          {t("campaignTitle")}
        </h2>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="space-y-5 p-4">
          <div className="space-y-2">
            <Label htmlFor="cmp-name" className="text-xs">
              {t("campaignName")}
            </Label>
            <Input
              id="cmp-name"
              className="h-8 text-xs"
              value={campaign.title}
              onChange={(e) => onUpdateCampaign({ title: e.target.value })}
            />
          </div>

          {/* Read-only auto-generated public link */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <Label className="text-xs text-muted-foreground">
                {t("campaignSlug")}
              </Label>
              <Lock className="size-3 text-muted-foreground/70" />
            </div>
            <div className="flex items-center gap-1.5 rounded-md border border-white/[0.07] bg-white/[0.03] px-2.5 py-1.5">
              <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-muted-foreground select-all">
                {publicPath}
              </span>
              <button
                type="button"
                onClick={handleCopyPath}
                className="flex size-6 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-white/[0.08] hover:text-foreground"
              >
                {copied ? (
                  <Check className="size-3 text-emerald-400" />
                ) : (
                  <Copy className="size-3" />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.07] bg-white/[0.02] p-3">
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
              <Separator className="bg-white/[0.06]" />
              <div className="space-y-3">
                <Label htmlFor="tgt-name" className="text-xs">
                  {tTargets("targetName")}
                </Label>
                <Input
                  id="tgt-name"
                  className="h-8 text-xs"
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
                  size="sm"
                  className="h-8 w-full text-xs"
                  disabled={uploading}
                  onClick={() => targetFileRef.current?.click()}
                >
                  {uploading ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Upload className="size-3.5" />
                  )}
                  {tTargets("replaceImage")}
                </Button>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </aside>
  );
}
