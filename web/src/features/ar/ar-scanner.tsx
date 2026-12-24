"use client";

import { useEffect, useRef, useState } from "react";
import {
  AR_READY_FALLBACK_MS,
  CAMERA_HD_CONSTRAINTS,
} from "@/constants/ar";
import type {
  Campaign,
  EighthWallTargetData,
  ScannerStatus,
  Target,
} from "@/types";
import {
  buildEighthWallSceneElement,
  loadEighthWallRuntime,
  postScanEvent,
} from "./ar-scene-loader";
import { ScannerHud } from "./scanner-hud";
import { renderBlockToDataUrl } from "./spatial-canvas-texture";
import { generateLuminanceTarget } from "./target-builder";
import { TargetDetailModal } from "./target-detail-modal";

interface ARScannerProps {
  campaign: Campaign;
  targets: Target[];
}

export function ARScanner({ campaign, targets }: ARScannerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<ScannerStatus>("loading");
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [activeTargetIndex, setActiveTargetIndex] = useState<number | null>(
    null
  );
  const [modalTarget, setModalTarget] = useState<Target | null>(null);

  useEffect(() => {
    let cancelled = false;
    const container = containerRef.current;
    if (!container || targets.length === 0) return;

    const mediaDevices = navigator?.mediaDevices;
    const origGUM = mediaDevices?.getUserMedia?.bind(mediaDevices);
    if (mediaDevices && origGUM) {
      mediaDevices.getUserMedia = function (constraints) {
        if (
          constraints &&
          typeof constraints.video === "object" &&
          constraints.video
        ) {
          constraints.video.width = CAMERA_HD_CONSTRAINTS.width;
          constraints.video.height = CAMERA_HD_CONSTRAINTS.height;
        }
        return origGUM(constraints);
      };
    }

    const prevHtmlBg = document.documentElement.style.background;
    const prevBodyBg = document.body.style.background;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.background = "transparent";
    document.body.style.background = "transparent";
    document.body.style.overflow = "hidden";

    postScanEvent(campaign, "session_start");

    let xrLoadedListener: (() => void) | null = null;
    let readyFallbackTimer: number | null = null;

    async function initEighthWall() {
      try {
        const textureMap = new Map<string, string>();
        for (const target of targets) {
          for (const block of target.blocks) {
            if (!block.visible || block.type === "group") continue;
            const dataUrl = await renderBlockToDataUrl(
              block,
              campaign.settings.theme,
              campaign.settings.accentColor,
              campaign.settings
            );
            if (dataUrl) {
              textureMap.set(`${target.id}:${block.id}`, dataUrl);
            }
          }
        }

        let imageTargetData: EighthWallTargetData[] = [];
        if (campaign.mindFileUrl?.toLowerCase().endsWith(".json")) {
          const res = await fetch(campaign.mindFileUrl);
          if (res.ok) {
            imageTargetData = (await res.json()) as EighthWallTargetData[];
          }
        }

        if (imageTargetData.length === 0) {
          for (let i = 0; i < targets.length; i++) {
            const lum = await generateLuminanceTarget(targets[i].imageUrl, i);
            imageTargetData.push({
              type: "PLANAR",
              properties: {
                top: 0,
                left: 0,
                width: lum.width,
                height: lum.height,
                isRotated: false,
                originalWidth: lum.width,
                originalHeight: lum.height,
              },
              imagePath: lum.dataUrl,
              metadata: null,
              name: `target-${i}`,
            });
          }
        }

        if (cancelled) return;
        await loadEighthWallRuntime();
        if (cancelled || !container) return;

        const configureTargets = () => {
          window.XR8?.XrController?.configure({ imageTargetData });
        };

        const scene = buildEighthWallSceneElement({
          targets,
          imageTargetData,
          textureMap,
          enableAntiJitter: campaign.settings.enableAntiJitter,
          onTargetFound: (idx, targetId) => {
            if (cancelled) return;
            setStatus("ready");
            setActiveTargetIndex(idx);
            postScanEvent(campaign, "target_found", targetId);
          },
          onTargetLost: (idx) => {
            if (cancelled) return;
            setActiveTargetIndex((prev) => (prev === idx ? null : prev));
          },
          onReady: () => {
            configureTargets();
            if (!cancelled) setStatus("ready");
          },
          onError: () => {
            if (!cancelled) setStatus("error");
          },
        });

        readyFallbackTimer = window.setTimeout(() => {
          if (!cancelled) setStatus("ready");
        }, AR_READY_FALLBACK_MS);

        container.innerHTML = "";
        container.appendChild(scene);

        if (window.XR8?.XrController) {
          configureTargets();
        } else {
          xrLoadedListener = configureTargets;
          window.addEventListener("xrloaded", xrLoadedListener, { once: true });
        }
      } catch (err) {
        console.error("[8thWall ARScanner] Init error:", err);
        if (!cancelled) {
          setErrorDetail(err instanceof Error ? err.message : null);
          setStatus("error");
        }
      }
    }

    initEighthWall();

    return () => {
      cancelled = true;
      if (readyFallbackTimer !== null) window.clearTimeout(readyFallbackTimer);
      if (xrLoadedListener) {
        window.removeEventListener("xrloaded", xrLoadedListener);
      }
      if (mediaDevices && origGUM) mediaDevices.getUserMedia = origGUM;
      document.documentElement.style.background = prevHtmlBg;
      document.body.style.background = prevBodyBg;
      document.body.style.overflow = prevBodyOverflow;

      document.querySelectorAll("video").forEach((video) => {
        const stream = video.srcObject as MediaStream | null;
        stream?.getTracks().forEach((track) => track.stop());
      });
      if (container) container.innerHTML = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaign.id, campaign.mindFileUrl]);

  const activeTarget =
    activeTargetIndex !== null ? targets[activeTargetIndex] ?? null : null;

  const openDetails = (target: Target) => {
    setModalTarget(target);
    postScanEvent(campaign, "card_tap", target.id);
  };

  return (
    <div className="revealar-scanner-root relative h-dvh w-screen overflow-hidden bg-transparent text-white">
      <div
        ref={containerRef}
        className="fixed inset-0 z-1 h-dvh w-screen bg-transparent"
        onClick={() => {
          if (activeTarget) openDetails(activeTarget);
        }}
      />

      <ScannerHud
        campaign={campaign}
        status={status}
        errorDetail={errorDetail}
        activeTarget={activeTarget}
        onOpenDetails={openDetails}
      />

      {modalTarget ? (
        <TargetDetailModal
          campaign={campaign}
          target={modalTarget}
          onClose={() => setModalTarget(null)}
          onCtaClick={(block) =>
            postScanEvent(campaign, "cta_click", modalTarget.id, {
              blockId: block.id,
              ctaType: block.content.ctaType,
            })
          }
        />
      ) : null}
    </div>
  );
}
