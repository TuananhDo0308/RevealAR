"use client";

import { useEffect, useRef, useState } from "react";
import {
  ExternalLink,
  Info,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  ScanLine,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { Campaign, SpatialBlock, Target } from "@/db/schema";
import { renderBlockToDataUrl } from "./spatial-canvas-texture";
import { Button } from "@/components/ui/button";

interface ARScannerProps {
  campaign: Campaign;
  targets: Target[];
}

declare global {
  interface Window {
    AFRAME?: {
      components: Record<string, unknown>;
      registerComponent: (name: string, def: Record<string, unknown>) => void;
      THREE: {
        Vector3: new () => {
          set: (x: number, y: number, z: number) => void;
          copy: (v: unknown) => void;
          distanceTo: (v: unknown) => number;
          lerp: (v: unknown, alpha: number) => void;
        };
        Quaternion: new () => {
          copy: (q: unknown) => void;
          angleTo: (q: unknown) => number;
          slerp: (q: unknown, alpha: number) => void;
        };
      };
    };
  }
}

function loadScriptOnce(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${src}"]`
    );
    if (existing) {
      if (existing.dataset.loaded === "true") {
        resolve();
        return;
      }
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener(
        "error",
        () => reject(new Error(`Failed ${src}`)),
        { once: true }
      );
      return;
    }

    const script = document.createElement("script");
    script.src = src;
    script.async = false;
    script.crossOrigin = "anonymous";
    script.onload = () => {
      script.dataset.loaded = "true";
      resolve();
    };
    script.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(script);
  });
}

function formatCtaHref(block: SpatialBlock): string {
  const raw = (block.content.ctaUrl || "").trim();
  if (!raw) return "#";
  if (block.content.ctaType === "phone" && !raw.startsWith("tel:")) {
    return `tel:${raw.replace(/\s+/g, "")}`;
  }
  if (block.content.ctaType === "zalo" && !raw.startsWith("http")) {
    return `https://zalo.me/${raw.replace(/\D/g, "")}`;
  }
  return raw;
}

function getCtaIcon(type?: string) {
  switch (type) {
    case "maps":
      return <MapPin className="size-4 shrink-0" />;
    case "phone":
      return <Phone className="size-4 shrink-0" />;
    case "zalo":
      return <MessageCircle className="size-4 shrink-0" />;
    default:
      return <ExternalLink className="size-4 shrink-0" />;
  }
}

export function ARScanner({ campaign, targets }: ARScannerProps) {
  const t = useTranslations("scanner");
  const containerRef = useRef<HTMLDivElement>(null);

  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [activeTargetIndex, setActiveTargetIndex] = useState<number | null>(null);
  const [modalTarget, setModalTarget] = useState<Target | null>(null);

  const logEvent = (
    eventType: "session_start" | "target_found" | "card_tap" | "cta_click",
    targetId?: string,
    metadata?: Record<string, unknown>
  ) => {
    fetch("/api/public/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        campaignId: campaign.id,
        targetId,
        eventType,
        metadata,
      }),
    }).catch(() => undefined);
  };

  useEffect(() => {
    let cancelled = false;
    const container = containerRef.current;
    if (!container || !campaign.mindFileUrl) return;

    // Ensure document background never occludes MindAR's camera <video>
    const prevHtmlBg = document.documentElement.style.background;
    const prevBodyBg = document.body.style.background;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.background = "transparent";
    document.body.style.background = "transparent";
    document.body.style.overflow = "hidden";

    // Keep MindAR's injected <video> visible above body & below WebGL canvas
    const styleVideo = (video: HTMLVideoElement) => {
      video.setAttribute("playsinline", "");
      video.setAttribute("webkit-playsinline", "");
      video.muted = true;
      video.autoplay = true;
      video.style.position = "fixed";
      video.style.inset = "0";
      video.style.width = "100vw";
      video.style.height = "100dvh";
      video.style.objectFit = "cover";
      video.style.zIndex = "0";
      video.style.display = "block";
      video.style.opacity = "1";
    };

    const observer = new MutationObserver(() => {
      document.querySelectorAll("video").forEach((v) => styleVideo(v));
    });
    observer.observe(document.body, { childList: true, subtree: true });

    logEvent("session_start");

    async function initAR() {
      try {
        // 1. Load A-Frame & MindAR-AFrame sequentially
        await loadScriptOnce("https://aframe.io/releases/1.5.0/aframe.min.js");
        await loadScriptOnce(
          "https://cdn.jsdelivr.net/npm/mind-ar@1.2.5/dist/mindar-image-aframe.prod.js"
        );

        if (cancelled) return;

        // 2. Register Dual-Stage 60 FPS Anti-Jitter Stabilizer Component
        const AFRAME = window.AFRAME;
        if (AFRAME && !AFRAME.components["revealar-stabilizer"]) {
          AFRAME.registerComponent("revealar-stabilizer", {
            schema: {
              enabled: { type: "boolean", default: true },
            },
            init: function (this: Record<string, unknown>) {
              this.initialized = false;
              this.smoothPos = new AFRAME.THREE.Vector3();
              this.smoothQuat = new AFRAME.THREE.Quaternion();
              this.smoothScale = new AFRAME.THREE.Vector3();
            },
            tick: function (this: Record<string, unknown>) {
              const data = this.data as { enabled: boolean };
              if (!data.enabled) return;
              const el = this.el as {
                object3D: {
                  visible: boolean;
                  position: {
                    copy: (v: unknown) => void;
                    distanceTo: (v: unknown) => number;
                    lerp: (v: unknown, a: number) => void;
                  };
                  quaternion: {
                    copy: (q: unknown) => void;
                    angleTo: (q: unknown) => number;
                    slerp: (q: unknown, a: number) => void;
                  };
                  scale: {
                    copy: (v: unknown) => void;
                    lerp: (v: unknown, a: number) => void;
                  };
                };
              };
              const obj = el.object3D;
              if (!obj.visible) {
                this.initialized = false;
                return;
              }
              const smoothPos = this.smoothPos as typeof obj.position;
              const smoothQuat = this.smoothQuat as typeof obj.quaternion;
              const smoothScale = this.smoothScale as typeof obj.scale;

              if (!this.initialized) {
                smoothPos.copy(obj.position);
                smoothQuat.copy(obj.quaternion);
                smoothScale.copy(obj.scale);
                this.initialized = true;
                return;
              }

              const posDelta = obj.position.distanceTo(smoothPos);
              const rotDelta = obj.quaternion.angleTo(smoothQuat);

              // Hand-jitter deadzone (< 1.5mm and < 0.35 deg)
              if (posDelta < 0.0015 && rotDelta < 0.006) {
                obj.position.copy(smoothPos);
                obj.quaternion.copy(smoothQuat);
                obj.scale.copy(smoothScale);
                return;
              }

              // Adaptive damped LERP/SLERP catch-up
              const alpha = posDelta > 0.05 ? 0.32 : 0.16;
              smoothPos.lerp(obj.position, alpha);
              smoothQuat.slerp(obj.quaternion, alpha);
              smoothScale.lerp(obj.scale, 0.25);

              obj.position.copy(smoothPos);
              obj.quaternion.copy(smoothQuat);
              obj.scale.copy(smoothScale);
            },
          });
        }

        // 3. Pre-render all SpatialBlock Canvas Textures
        const textureMap = new Map<string, string>();
        for (const target of targets) {
          for (const block of target.blocks) {
            if (!block.visible) continue;
            const dataUrl = await renderBlockToDataUrl(
              block,
              campaign.settings.theme,
              campaign.settings.accentColor
            );
            textureMap.set(`${target.id}:${block.id}`, dataUrl);
          }
        }

        if (cancelled || !container) return;

        // 4. Build A-Frame Scene dynamically
        const antiJitter = campaign.settings.enableAntiJitter;
        const mindarAttr = antiJitter
          ? `imageTargetSrc: ${campaign.mindFileUrl}; filterMinCF: 0.0001; filterBeta: 0.001; missTolerance: 10; warmupTolerance: 4; uiScanning: no; uiLoading: no; uiError: no;`
          : `imageTargetSrc: ${campaign.mindFileUrl}; uiScanning: no; uiLoading: no; uiError: no;`;

        const scene = document.createElement("a-scene");
        scene.setAttribute("embedded", "");
        scene.setAttribute("mindar-image", mindarAttr);
        scene.setAttribute("color-space", "sRGB");
        scene.setAttribute(
          "renderer",
          "alpha: true; colorManagement: true; physicallyCorrectLights: true; antialias: true"
        );
        scene.setAttribute("vr-mode-ui", "enabled: false");
        scene.setAttribute(
          "device-orientation-permission-ui",
          "enabled: false"
        );
        scene.style.width = "100vw";
        scene.style.height = "100dvh";
        scene.style.position = "fixed";
        scene.style.inset = "0";
        scene.style.zIndex = "1";
        scene.style.background = "transparent";

        const assets = document.createElement("a-assets");
        textureMap.forEach((dataUrl, key) => {
          const img = document.createElement("img");
          img.id = `tex-${key.replace(/[^a-zA-Z0-9_-]/g, "_")}`;
          img.crossOrigin = "anonymous";
          img.src = dataUrl;
          assets.appendChild(img);
        });
        scene.appendChild(assets);

        const camera = document.createElement("a-camera");
        camera.setAttribute("position", "0 0 0");
        camera.setAttribute("look-controls", "enabled: false");
        scene.appendChild(camera);

        targets.forEach((target, idx) => {
          const anchor = document.createElement("a-entity");
          anchor.setAttribute("mindar-image-target", `targetIndex: ${idx}`);
          anchor.setAttribute(
            "revealar-stabilizer",
            `enabled: ${antiJitter ? "true" : "false"}`
          );

          anchor.addEventListener("targetFound", () => {
            setActiveTargetIndex(idx);
            logEvent("target_found", target.id);
          });

          anchor.addEventListener("targetLost", () => {
            setActiveTargetIndex((prev) => (prev === idx ? null : prev));
          });

          target.blocks
            .filter((b) => b.visible)
            .forEach((block) => {
              const plane = document.createElement("a-plane");
              const texId = `tex-${`${target.id}:${block.id}`.replace(
                /[^a-zA-Z0-9_-]/g,
                "_"
              )}`;
              plane.setAttribute("src", `#${texId}`);
              plane.setAttribute(
                "position",
                `${block.x} ${block.y} ${block.z}`
              );
              plane.setAttribute("rotation", `0 ${block.rotationY} 0`);
              plane.setAttribute("width", String(block.width));
              plane.setAttribute("height", String(block.height));
              plane.setAttribute(
                "material",
                `transparent: true; alphaTest: 0.01; opacity: ${
                  block.style.opacity ?? 0.96
                }; shader: flat;`
              );
              anchor.appendChild(plane);
            });

          scene.appendChild(anchor);
        });

        scene.addEventListener("arReady", () => {
          if (cancelled) return;
          document.querySelectorAll("video").forEach((v) => styleVideo(v));
          setStatus("ready");
        });

        scene.addEventListener("arError", (ev: Event) => {
          if (cancelled) return;
          const detail = (ev as CustomEvent)?.detail;
          setErrorDetail(
            typeof detail?.error === "string" ? detail.error : null
          );
          setStatus("error");
        });

        container.innerHTML = "";
        container.appendChild(scene);
      } catch (err) {
        console.error("[ARScanner] Init error:", err);
        if (!cancelled) {
          setErrorDetail(err instanceof Error ? err.message : null);
          setStatus("error");
        }
      }
    }

    initAR();

    return () => {
      cancelled = true;
      observer.disconnect();
      document.documentElement.style.background = prevHtmlBg;
      document.body.style.background = prevBodyBg;
      document.body.style.overflow = prevBodyOverflow;

      // Clean up active camera streams when leaving /s/[slug]
      document.querySelectorAll("video").forEach((video) => {
        const stream = video.srcObject as MediaStream | null;
        stream?.getTracks().forEach((track) => track.stop());
        video.remove();
      });
      if (container) {
        container.innerHTML = "";
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaign.id, campaign.mindFileUrl]);

  const activeTarget =
    activeTargetIndex !== null ? targets[activeTargetIndex] ?? null : null;

  return (
    <div className="revealar-scanner-root relative h-dvh w-screen overflow-hidden bg-transparent text-white">
      <style jsx global>{`
        .revealar-scanner-root canvas.a-canvas {
          position: fixed !important;
          inset: 0 !important;
          width: 100vw !important;
          height: 100dvh !important;
          z-index: 1 !important;
          background: transparent !important;
        }
      `}</style>

      {/* Full-screen WebAR Scene Container */}
      <div
        ref={containerRef}
        className="fixed inset-0 z-1 h-dvh w-screen bg-transparent"
        onClick={() => {
          if (activeTarget) {
            setModalTarget(activeTarget);
            logEvent("card_tap", activeTarget.id);
          }
        }}
      />

      {/* Loading Overlay */}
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

      {/* Camera Error Overlay */}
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

      {/* Top-Left Live Campaign Pill when Ready */}
      {status === "ready" ? (
        <div className="pointer-events-none fixed top-3 left-3 z-20 flex items-center gap-2 rounded-full border border-white/15 bg-black/45 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md">
          <span className="size-2 animate-pulse rounded-full bg-emerald-400" />
          <span className="max-w-[180px] truncate">{campaign.title}</span>
        </div>
      ) : null}

      {/* Bottom Floating Bar: Target Detected OR Scanning Hint */}
      {status === "ready" ? (
        <div className="pointer-events-none fixed right-0 bottom-6 left-0 z-20 flex justify-center px-4">
          {activeTarget ? (
            <button
              type="button"
              onClick={() => {
                setModalTarget(activeTarget);
                logEvent("card_tap", activeTarget.id);
              }}
              className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-white/20 bg-zinc-950/80 px-4 py-2.5 text-sm font-medium text-white shadow-xl backdrop-blur-md transition active:scale-95"
            >
              <span className="size-2 rounded-full bg-emerald-400" />
              <span className="max-w-[200px] truncate">{activeTarget.name}</span>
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
      ) : null}

      {/* Subtle Watermark (Free Plan) */}
      {campaign.settings.showWatermark ? (
        <div className="pointer-events-none fixed top-3 right-3 z-20 rounded-full bg-black/50 px-2.5 py-1 text-[10px] font-medium text-white/75 backdrop-blur-sm">
          {t("poweredBy")}
        </div>
      ) : null}

      {/* Interactive Detail Modal (when user taps detected AR cards) */}
      {modalTarget ? (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/65 p-3 backdrop-blur-sm sm:items-center"
          onClick={() => setModalTarget(null)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-2xl border border-white/15 bg-zinc-900 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-44 w-full bg-zinc-950">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={modalTarget.imageUrl}
                alt={modalTarget.name}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                aria-label={t("closeModal")}
                onClick={() => setModalTarget(null)}
                className="absolute top-3 right-3 flex size-8 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="max-h-[55dvh] space-y-4 overflow-y-auto p-5">
              <div>
                <h2 className="text-lg font-bold">{modalTarget.name}</h2>
                <p className="text-xs text-zinc-400">{campaign.title}</p>
              </div>

              {modalTarget.blocks
                .filter((b) => b.visible)
                .map((block) => (
                  <div
                    key={block.id}
                    className="space-y-1.5 rounded-xl border border-white/10 bg-white/5 p-3.5"
                  >
                    {block.content.title ? (
                      <h3 className="text-sm font-semibold">
                        {block.content.title}
                      </h3>
                    ) : null}
                    {block.content.subtitle ? (
                      <p className="text-xs text-zinc-400">
                        {block.content.subtitle}
                      </p>
                    ) : null}
                    {block.content.body ? (
                      <p className="whitespace-pre-line text-xs leading-relaxed text-zinc-200">
                        {block.content.body}
                      </p>
                    ) : null}
                    {block.content.bullets?.length ? (
                      <ul className="space-y-1 pt-1 text-xs text-zinc-300">
                        {block.content.bullets.map((item, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span
                              className="mt-1.5 size-1.5 shrink-0 rounded-full"
                              style={{
                                backgroundColor:
                                  block.style.accentColor ||
                                  campaign.settings.accentColor,
                              }}
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {block.type === "cta" && block.content.ctaLabel ? (
                      <a
                        href={formatCtaHref(block)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          logEvent("cta_click", modalTarget.id, {
                            blockId: block.id,
                            ctaType: block.content.ctaType,
                          })
                        }
                        className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-white"
                        style={{
                          backgroundColor:
                            block.style.accentColor ||
                            campaign.settings.accentColor,
                        }}
                      >
                        {getCtaIcon(block.content.ctaType)}
                        {block.content.ctaLabel}
                      </a>
                    ) : null}
                  </div>
                ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
