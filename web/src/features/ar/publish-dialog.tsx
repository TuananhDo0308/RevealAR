"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Camera,
  Check,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Rocket,
} from "lucide-react";
import { useTranslations } from "next-intl";
import QRCode from "qrcode";
import type { Campaign, Target } from "@/db/schema";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";

interface PublishDialogProps {
  campaign: Campaign;
  targets: Target[];
  onSaveBeforePublish?: () => Promise<boolean>;
  onPublished?: (updatedCampaign: Campaign) => void;
}

type PublishStep = "idle" | "compiling" | "uploading" | "saving" | "done";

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
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copiedField, setCopiedField] = useState<"scanner" | "gallery" | null>(
    null
  );

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  const scannerPath = `/s/${campaign.slug}`;
  const galleryPath = `/g/${campaign.slug}`;
  const scannerUrl = `${origin}${scannerPath}`;
  const galleryUrl = `${origin}${galleryPath}`;

  useEffect(() => {
    if (!open) return;
    QRCode.toDataURL(scannerUrl, {
      width: 512,
      margin: 2,
      color: { dark: "#09090b", light: "#ffffff" },
    })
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
      const imageUrls = targets.map((tgt) => tgt.imageUrl);
      const manifestFile = await buildAndUploadEighthWallManifest(
        imageUrls,
        (pct) => {
          setProgress(pct);
        }
      );

      setStep("uploading");
      const formData = new FormData();
      formData.append("file", manifestFile);
      formData.append("kind", "mind-file");

      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!uploadRes.ok) {
        throw new Error("Failed to upload .mind file");
      }

      const uploaded = (await uploadRes.json()) as { url: string };

      setStep("saving");
      const publishRes = await fetch(`/api/campaigns/${campaign.id}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mindFileUrl: uploaded.url }),
      });

      if (!publishRes.ok) {
        throw new Error("Failed to publish campaign");
      }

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

  async function handleCopy(text: string, field: "scanner" | "gallery") {
    await navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1800);
  }

  function handleDownloadQr() {
    if (!qrDataUrl) return;
    const a = document.createElement("a");
    a.href = qrDataUrl;
    a.download = `revealar-qr-${campaign.slug}.png`;
    a.click();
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
            variant={isPublished ? "secondary" : "default"}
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
              <Button size="sm" onClick={handlePublish} disabled={targets.length === 0}>
                <Rocket className="size-3.5" />
                {t("startPublish")}
              </Button>
            </div>
          )}

          {isPublished ? (
            <>
              <Separator />

              <div className="flex flex-col items-center gap-4 sm:flex-row">
                {qrDataUrl ? (
                  <div className="flex shrink-0 flex-col items-center gap-2">
                    <div className="rounded-xl border bg-white p-2 shadow-sm">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={qrDataUrl}
                        alt="RevealAR QR Code"
                        className="size-36"
                      />
                    </div>
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={handleDownloadQr}
                    >
                      <Download className="size-3" />
                      {t("downloadQr")}
                    </Button>
                  </div>
                ) : null}

                <div className="w-full min-w-0 flex-1 space-y-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">{t("scannerLink")}</Label>
                    <div className="flex gap-1.5">
                      <Input
                        readOnly
                        value={scannerUrl}
                        className="h-8 font-mono text-xs"
                      />
                      <Button
                        size="icon-sm"
                        variant="outline"
                        title={t("copyLink")}
                        onClick={() => handleCopy(scannerUrl, "scanner")}
                      >
                        {copiedField === "scanner" ? (
                          <Check className="size-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="size-3.5" />
                        )}
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">{t("galleryLink")}</Label>
                    <div className="flex gap-1.5">
                      <Input
                        readOnly
                        value={galleryUrl}
                        className="h-8 font-mono text-xs"
                      />
                      <Button
                        size="icon-sm"
                        variant="outline"
                        title={t("copyLink")}
                        onClick={() => handleCopy(galleryUrl, "gallery")}
                      >
                        {copiedField === "gallery" ? (
                          <Check className="size-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="size-3.5" />
                        )}
                      </Button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      size="sm"
                      render={<Link href={scannerPath} target="_blank" />}
                    >
                      <Camera className="size-3.5" />
                      {t("openScanner")}
                      <ExternalLink className="size-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      render={<Link href={galleryPath} target="_blank" />}
                    >
                      <ImageIcon className="size-3.5" />
                      {t("openGallery")}
                    </Button>
                  </div>
                </div>
              </div>

              <p className="text-[11px] leading-relaxed text-muted-foreground">
                {t("httpsHint")}
              </p>
            </>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
