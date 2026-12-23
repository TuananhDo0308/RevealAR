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

const CAMERA_GLASS_PILL =
  "border border-white/30 bg-white/15 text-white backdrop-blur-2xl backdrop-saturate-200 shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.55),inset_0_-1px_1px_rgba(255,255,255,0.12),0_16px_40px_-10px_rgba(0,0,0,0.45)]";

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
        <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-zinc-950/88 px-6 text-center backdrop-blur-2xl">
          <div
            className={`w-full max-w-xs rounded-3xl p-6 ${CAMERA_GLASS_PILL}`}
          >
            <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-white/15">
              <Loader2 className="size-7 animate-spin text-white" />
            </div>
            <h1 className="text-lg font-semibold tracking-tight">
              {campaign.title}
            </h1>
            <p className="mt-1 text-sm text-white/80">{t("loadingTitle")}</p>
            <p className="mt-1 text-xs text-white/55">{t("loadingSubtitle")}</p>
          </div>
        </div>
      ) : null}

      {status === "error" ? (
        <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-zinc-950/92 px-6 text-center backdrop-blur-2xl">
          <div
            className={`w-full max-w-sm rounded-3xl p-6 ${CAMERA_GLASS_PILL}`}
          >
            <ScanLine className="mx-auto mb-3 size-10 text-red-400" />
            <p className="text-sm text-white/90">{t("cameraError")}</p>
            {errorDetail ? (
              <p className="mt-2 font-mono text-xs text-white/50">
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
        </div>
      ) : null}

      {status === "ready" ? (
        <>
          <div
            className={`pointer-events-none fixed top-4 left-4 z-20 flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium ${CAMERA_GLASS_PILL}`}
          >
            <span className="size-2 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
            <span className="max-w-[180px] truncate">{campaign.title}</span>
          </div>

          <div className="pointer-events-none fixed right-0 bottom-7 left-0 z-20 flex justify-center px-4">
            {activeTarget ? (
              <button
                type="button"
                onClick={() => onOpenDetails(activeTarget)}
                className={`pointer-events-auto flex items-center gap-2.5 rounded-full px-4 py-2.5 text-sm font-medium transition active:scale-95 ${CAMERA_GLASS_PILL}`}
              >
                <span className="size-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                <span className="max-w-[200px] truncate">
                  {activeTarget.name}
                </span>
                <span className="flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-xs">
                  <Info className="size-3" />
                  {t("tapDetails")}
                </span>
              </button>
            ) : (
              <div
                className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs ${CAMERA_GLASS_PILL}`}
              >
                <ScanLine className="size-3.5 text-emerald-300" />
                <span>{t("readyHint")}</span>
              </div>
            )}
          </div>
        </>
      ) : null}

      {campaign.settings.showWatermark ? (
        <div
          className={`pointer-events-none fixed top-4 right-4 z-20 rounded-full px-3 py-1 text-[10px] font-medium text-white/85 ${CAMERA_GLASS_PILL}`}
        >
          {t("poweredBy")}
        </div>
      ) : null}
    </>
  );
}
