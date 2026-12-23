"use client";

import { useEffect, useState } from "react";
import { Loader2, Rocket } from "lucide-react";
import { useTranslations } from "next-intl";
import QRCode from "qrcode";
import { QR_DEFAULT_OPTIONS } from "@/constants/ar";
import type { Campaign, PublishStep, Target } from "@/types";
import { PublishSharePanel } from "./publish-share-panel";
import { buildAndUploadEighthWallManifest } from "./target-builder";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";

interface PublishDialogProps {
  campaign: Campaign;
  targets: Target[];
  onSaveBeforePublish?: () => Promise<boolean>;
  onPublished?: (updatedCampaign: Campaign) => void;
}

export function PublishDialog({
  campaign,
  targets,
  onSaveBeforePublish,
  onPublished,
}: PublishDialogProps) {
  const t = useTranslations("publish");
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<PublishStep>(
    campaign.status === "published" && campaign.mindFileUrl ? "done" : "idle"
  );
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState("");

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  const scannerPath = `/scan/${campaign.slug}`;
  const galleryPath = `/gallery/${campaign.slug}`;
  const scannerUrl = `${origin}${scannerPath}`;
  const galleryUrl = `${origin}${galleryPath}`;

  useEffect(() => {
    if (!open) return;
    QRCode.toDataURL(scannerUrl, QR_DEFAULT_OPTIONS)
      .then(setQrDataUrl)
      .catch(() => undefined);
  }, [open, scannerUrl]);

  async function handlePublish() {
    setError(null);
    setProgress(0);

    try {
      if (onSaveBeforePublish) {
        const savedOk = await onSaveBeforePublish();
        if (!savedOk) {
          setError(t("error"));
          return;
        }
      }

      setStep("compiling");
      const manifestFile = await buildAndUploadEighthWallManifest(
        targets.map((tgt) => tgt.imageUrl),
        setProgress
      );

      setStep("uploading");
      const formData = new FormData();
      formData.append("file", manifestFile);
      formData.append("kind", "mind-file");

      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      if (!uploadRes.ok) throw new Error("Failed to upload manifest");
      const uploaded = (await uploadRes.json()) as { url: string };

      setStep("saving");
      const publishRes = await fetch(`/api/campaigns/${campaign.id}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mindFileUrl: uploaded.url }),
      });
      if (!publishRes.ok) throw new Error("Failed to publish campaign");

      const { campaign: updated } = (await publishRes.json()) as {
        campaign: Campaign;
      };
      onPublished?.(updated);
      setStep("done");
    } catch (err) {
      console.error("[PublishDialog] Error:", err);
      setError(t("error"));
      setStep("idle");
    }
  }

  const isBusy =
    step === "compiling" || step === "uploading" || step === "saving";
  const isPublished =
    step === "done" ||
    (campaign.status === "published" && Boolean(campaign.mindFileUrl));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            size="sm"
            className="h-7 gap-1.5 rounded-md bg-[#2f7cf6] px-3 text-xs font-medium text-white shadow-xs hover:bg-[#256be0]"
          />
        }
      >
        <Rocket className="size-3.5" />
        {isPublished ? t("republishButton") : t("button")}
      </DialogTrigger>

      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {t("dialogTitle")}
            {isPublished ? (
              <Badge variant="default" className="text-[11px]">
                Live
              </Badge>
            ) : null}
          </DialogTitle>
          <DialogDescription>{t("dialogDescription")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          {isBusy ? (
            <div className="space-y-2 rounded-lg border bg-muted/40 p-4">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Loader2 className="size-4 animate-spin text-primary" />
                <span>
                  {step === "compiling"
                    ? t("compiling", { progress })
                    : step === "uploading"
                      ? t("uploadingMind")
                      : t("savingPublish")}
                </span>
              </div>
              <Progress value={step === "compiling" ? progress : 100} />
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/30 p-3">
              <p className="text-xs text-muted-foreground">
                {t("compileReady", { count: targets.length })}
              </p>
              <Button
                size="sm"
                onClick={handlePublish}
                disabled={targets.length === 0}
              >
                <Rocket className="size-3.5" />
                {t("startPublish")}
              </Button>
            </div>
          )}

          {isPublished ? (
            <PublishSharePanel
              slug={campaign.slug}
              qrDataUrl={qrDataUrl}
              scannerPath={scannerPath}
              galleryPath={galleryPath}
              scannerUrl={scannerUrl}
              galleryUrl={galleryUrl}
            />
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
