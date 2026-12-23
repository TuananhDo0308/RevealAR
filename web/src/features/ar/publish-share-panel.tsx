"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Camera,
  Check,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

interface PublishSharePanelProps {
  slug: string;
  qrDataUrl: string;
  scannerPath: string;
  galleryPath: string;
  scannerUrl: string;
  galleryUrl: string;
}

export function PublishSharePanel({
  slug,
  qrDataUrl,
  scannerPath,
  galleryPath,
  scannerUrl,
  galleryUrl,
}: PublishSharePanelProps) {
  const t = useTranslations("publish");
  const [copiedField, setCopiedField] = useState<"scanner" | "gallery" | null>(
    null
  );

  async function handleCopy(text: string, field: "scanner" | "gallery") {
    await navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1800);
  }

  function handleDownloadQr() {
    if (!qrDataUrl) return;
    const a = document.createElement("a");
    a.href = qrDataUrl;
    a.download = `revealar-qr-${slug}.png`;
    a.click();
  }

  return (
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
            <Button variant="outline" size="xs" onClick={handleDownloadQr}>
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
  );
}
