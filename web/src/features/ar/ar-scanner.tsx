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
import {
  generateLuminanceTarget,
  type EighthWallTargetData,
} from "./target-builder";
import { Button } from "@/components/ui/button";

interface ARScannerProps {
  campaign: Campaign;
  targets: Target[];
}

declare global {
  interface Window {
    XR8?: {
      XrController?: {
        configure: (config: {
          imageTargetData?: EighthWallTargetData[];
        }) => void;
      };
    };
  }
}

function loadScriptOnce(
  src: string,
  attrs?: Record<string, string>
): Promise<void> {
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
    if (attrs) {
      Object.entries(attrs).forEach(([k, v]) => script.setAttribute(k, v));
    }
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
    if (!container || targets.length === 0) return;

    // Upgrade camera stream to 720p HD for crisp keypoint tracking (from legacy app)
    const mediaDevices = navigator?.mediaDevices;
    const origGUM = mediaDevices?.getUserMedia?.bind(mediaDevices);
    if (mediaDevices && origGUM) {
      mediaDevices.getUserMedia = function (constraints) {
        if (constraints && typeof constraints.video === "object" && constraints.video) {
          constraints.video.width = { ideal: 1280, min: 640 };
          constraints.video.height = { ideal: 720, min: 480 };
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

    logEvent("session_start");

    let xrLoadedListener: (() => void) | null = null;
    let readyFallbackTimer: number | null = null;

    async function initEighthWall() {
      try {
        // 1. Pre-render all SpatialBlock Canvas textures in parallel with target manifest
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

        // 2. Resolve 8th Wall imageTargetData manifest (.json or fallback on-the-fly luminance)
        let imageTargetData: EighthWallTargetData[] = [];
        if (campaign.mindFileUrl && campaign.mindFileUrl.toLowerCase().endsWith(".json")) {
          const res = await fetch(campaign.mindFileUrl);
          if (res.ok) {
            imageTargetData = (await res.json()) as EighthWallTargetData[];
          }
        }

        if (imageTargetData.length === 0) {
          // Fallback for campaigns published before 8th Wall migration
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

        // 3. Load 8frame 1.5.0 + @8thwall/engine-binary + @8thwall/xrextras in exact order
        await loadScriptOnce("/vendor/8frame-1.5.0.min.js");
        await loadScriptOnce(
          "https://cdn.jsdelivr.net/npm/@8thwall/engine-binary@1/dist/xr.js",
          { "data-preload-chunks": "slam" }
        );
        await loadScriptOnce(
          "https://cdn.jsdelivr.net/npm/@8thwall/xrextras@1/dist/xrextras.js"
        );

        if (cancelled || !container) return;

        // 4. Configure XR8 image targets immediately or on xrloaded
        const configureTargets = () => {
          if (window.XR8?.XrController) {
            window.XR8.XrController.configure({ imageTargetData });
          }
        };

        if (window.XR8?.XrController) {
          configureTargets();
        } else {
          xrLoadedListener = configureTargets;
          window.addEventListener("xrloaded", xrLoadedListener, { once: true });
        }

        // 5. Build A-Frame + 8th Wall Scene
        const scene = document.createElement("a-scene");
        scene.setAttribute("xrextras-gesture-detector", "");
        scene.setAttribute("renderer", "colorManagement: true;");
        scene.setAttribute("xrweb", "disableWorldTracking: true");
        scene.setAttribute("vr-mode-ui", "enabled: false");
        scene.setAttribute("device-orientation-permission-ui", "enabled: false");
        scene.setAttribute("embedded", "");
        scene.style.width = "100vw";
        scene.style.height = "100dvh";
        scene.style.position = "fixed";
        scene.style.inset = "0";

        const assets = document.createElement("a-assets");
        assets.setAttribute("timeout", "3000");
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
          const targetMeta = imageTargetData[idx];
          const w = targetMeta?.properties?.width || 720;
          const h = targetMeta?.properties?.height || 480;
          const isLandscape = w > h;

          const namedTarget = document.createElement(
            "xrextras-named-image-target"
          );
          namedTarget.setAttribute("name", `target-${idx}`);

          const group = document.createElement("a-entity");
          group.setAttribute("position", "0 0 0.005");
          // 8th Wall rotates landscape planar targets by 90 deg internally
          group.setAttribute("rotation", isLandscape ? "0 0 -90" : "0 0 0");

          namedTarget.addEventListener("xrextrasfound", () => {
            if (cancelled) return;
            setStatus("ready");
            setActiveTargetIndex(idx);
            logEvent("target_found", target.id);
          });

          namedTarget.addEventListener("xrextraslost", () => {
            if (cancelled) return;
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
              group.appendChild(plane);
            });

          namedTarget.appendChild(group);
          scene.appendChild(namedTarget);
        });

        scene.addEventListener("realityready", () => {
          if (!cancelled) setStatus("ready");
        });

        scene.addEventListener("cameraerror", () => {
          if (!cancelled) setStatus("error");
        });

        // Safety fallback: dismiss loader once canvas is active even if realityready fired early
        readyFallbackTimer = window.setTimeout(() => {
          if (!cancelled) setStatus("ready");
        }, 4500);

        container.innerHTML = "";
        container.appendChild(scene);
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
      if (readyFallbackTimer !== null) {
        window.clearTimeout(readyFallbackTimer);
      }
      if (xrLoadedListener) {
        window.removeEventListener("xrloaded", xrLoadedListener);
      }
      if (mediaDevices && origGUM) {
        mediaDevices.getUserMedia = origGUM;
      }
      document.documentElement.style.background = prevHtmlBg;
      document.body.style.background = prevBodyBg;
      document.body.style.overflow = prevBodyOverflow;

      document.querySelectorAll("video").forEach((video) => {
        const stream = video.srcObject as MediaStream | null;
        stream?.getTracks().forEach((track) => track.stop());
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
      {/* Full-screen 8th Wall WebAR Scene Container */}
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
