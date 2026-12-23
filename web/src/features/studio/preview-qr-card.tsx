"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Smartphone,
} from "lucide-react";
import { useTranslations } from "next-intl";
import QRCode from "qrcode";
import { QR_DEFAULT_OPTIONS } from "@/constants/ar";
import type { Campaign } from "@/types";
import { Button } from "@/components/ui/button";

interface PreviewQrCardProps {
  campaign: Campaign;
  dirty: boolean;
}

export function PreviewQrCard({ campaign, dirty }: PreviewQrCardProps) {
  const t = useTranslations("studio.previewQr");
  const [collapsed, setCollapsed] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState("");

  const isPublished =
    campaign.status === "published" && Boolean(campaign.mindFileUrl);
  const scanPath = `/scan/${campaign.slug}`;
  const galleryPath = `/gallery/${campaign.slug}`;

  useEffect(() => {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    QRCode.toDataURL(`${origin}${scanPath}`, {
      ...QR_DEFAULT_OPTIONS,
      width: 240,
    })
      .then(setQrDataUrl)
      .catch(() => undefined);
  }, [scanPath]);

  return (
    <div className="absolute top-4 right-4 z-30 w-56 overflow-hidden rounded-xl border border-white/[0.12] bg-[#18181b]/92 shadow-2xl backdrop-blur-xl">
      <button
        type="button"
        onClick={() => setCollapsed((v) => !v)}
        className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left transition-colors hover:bg-white/[0.04]"
      >
        <div className="flex min-w-0 items-center gap-2">
          <Smartphone className="size-3.5 shrink-0 text-[#2f7cf6]" />
          <span className="truncate text-xs font-semibold text-foreground">
            {t("title")}
          </span>
        </div>
        {collapsed ? (
          <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
        ) : (
          <ChevronUp className="size-3.5 shrink-0 text-muted-foreground" />
        )}
      </button>

      {!collapsed ? (
        <div className="space-y-2.5 border-t border-white/[0.06] p-3">
          {isPublished ? (
            <>
              <div className="flex justify-center rounded-lg bg-white p-2">
                {qrDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qrDataUrl}
                    alt="Scan AR QR"
                    className="size-36 rounded"
                  />
                ) : (
                  <div className="size-36 animate-pulse rounded bg-zinc-200" />
                )}
              </div>

              <p className="text-center text-[11px] leading-snug text-muted-foreground">
                {dirty ? t("unsavedHint") : t("scanHint")}
              </p>

              <div className="grid grid-cols-2 gap-1.5">
                <Button
                  size="xs"
                  nativeButton={false}
                  className="h-7 bg-[#2f7cf6] text-[11px] text-white hover:bg-[#256be0]"
                  render={<Link href={scanPath} target="_blank" />}
                >
                  <Camera className="size-3" />
                  {t("openCamera")}
                </Button>
                <Button
                  size="xs"
                  variant="secondary"
                  nativeButton={false}
                  className="h-7 bg-white/[0.08] text-[11px] hover:bg-white/[0.14]"
                  render={<Link href={galleryPath} target="_blank" />}
                >
                  <ImageIcon className="size-3" />
                  {t("openGallery")}
                </Button>
              </div>
            </>
          ) : (
            <p className="rounded-lg border border-dashed border-white/[0.12] p-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              {t("draftHint")}
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
