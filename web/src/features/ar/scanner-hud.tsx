"use client";

import { Info, Loader2, RefreshCw, ScanLine } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Campaign, ScannerStatus, Target } from "@/types";
import { Button } from "@/components/ui/button";

interface ScannerHudProps {
  campaign: Campaign;
  status: ScannerStatus;
  errorDetail: string | null;
  activeTarget: Target | null;
  onOpenDetails: (target: Target) => void;
}

export function ScannerHud({
  campaign,
  status,
  errorDetail,
  activeTarget,
  onOpenDetails,
}: ScannerHudProps) {
  const t = useTranslations("scanner");

  return (
    <>
      {status === "loading" ? (
        <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-zinc-950/92 px-6 text-center backdrop-blur-md">
          <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-white/10">
            <Loader2 className="size-7 animate-spin text-white" />
          </div>
          <h1 className="text-lg font-semibold">{campaign.title}</h1>
          <p className="mt-1 text-sm text-zinc-300">{t("loadingTitle")}</p>
          <p className="mt-1 text-xs text-zinc-500">{t("loadingSubtitle")}</p>
        </div>
      ) : null}

      {status === "error" ? (
        <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-zinc-950/95 px-6 text-center">
          <ScanLine className="mb-3 size-10 text-red-400" />
          <p className="max-w-sm text-sm text-zinc-200">{t("cameraError")}</p>
          {errorDetail ? (
            <p className="mt-2 max-w-sm font-mono text-xs text-zinc-500">
              {errorDetail}
            </p>
          ) : null}
          <Button
            className="mt-4"
            variant="secondary"
            onClick={() => window.location.reload()}
          >
            <RefreshCw className="size-4" />
            {t("retry")}
          </Button>
        </div>
      ) : null}

      {status === "ready" ? (
        <>
          <div className="pointer-events-none fixed top-3 left-3 z-20 flex items-center gap-2 rounded-full border border-white/15 bg-black/45 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md">
            <span className="size-2 animate-pulse rounded-full bg-emerald-400" />
            <span className="max-w-[180px] truncate">{campaign.title}</span>
          </div>

          <div className="pointer-events-none fixed right-0 bottom-6 left-0 z-20 flex justify-center px-4">
            {activeTarget ? (
              <button
                type="button"
                onClick={() => onOpenDetails(activeTarget)}
                className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-white/20 bg-zinc-950/80 px-4 py-2.5 text-sm font-medium text-white shadow-xl backdrop-blur-md transition active:scale-95"
              >
                <span className="size-2 rounded-full bg-emerald-400" />
                <span className="max-w-[200px] truncate">
                  {activeTarget.name}
                </span>
                <span className="flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-xs">
                  <Info className="size-3" />
                  {t("tapDetails")}
                </span>
              </button>
            ) : (
              <div className="flex items-center gap-2 rounded-full border border-white/15 bg-black/50 px-4 py-2 text-xs text-white/90 backdrop-blur-md">
                <ScanLine className="size-3.5 text-emerald-400" />
                <span>{t("readyHint")}</span>
              </div>
            )}
          </div>
        </>
      ) : null}

      {campaign.settings.showWatermark ? (
        <div className="pointer-events-none fixed top-3 right-3 z-20 rounded-full bg-black/50 px-2.5 py-1 text-[10px] font-medium text-white/75 backdrop-blur-sm">
          {t("poweredBy")}
        </div>
      ) : null}
    </>
  );
}
