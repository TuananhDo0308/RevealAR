"use client";

import { EIGHTH_WALL_SCRIPTS } from "@/constants/ar";
import type { Campaign, EighthWallTargetData, Target } from "@/types";

export function loadScriptOnce(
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

export async function loadEighthWallRuntime(): Promise<void> {
  await loadScriptOnce(EIGHTH_WALL_SCRIPTS.aframe);
  await loadScriptOnce(EIGHTH_WALL_SCRIPTS.xrEngine, {
    "data-preload-chunks": "slam",
  });
  await loadScriptOnce(EIGHTH_WALL_SCRIPTS.xrextras);
}

export function buildEighthWallSceneElement(params: {
  targets: Target[];
  imageTargetData: EighthWallTargetData[];
  textureMap: Map<string, string>;
  onTargetFound: (idx: number, targetId: string) => void;
  onTargetLost: (idx: number) => void;
  onReady: () => void;
  onError: () => void;
}): HTMLElement {
  const {
    targets,
    imageTargetData,
    textureMap,
    onTargetFound,
    onTargetLost,
    onReady,
    onError,
  } = params;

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
    const meta = imageTargetData[idx];
    const w = meta?.properties?.width || 720;
    const h = meta?.properties?.height || 480;
    const isLandscape = w > h;

    const namedTarget = document.createElement("xrextras-named-image-target");
    namedTarget.setAttribute("name", `target-${idx}`);

    const group = document.createElement("a-entity");
    group.setAttribute("position", "0 0 0.005");
    group.setAttribute("rotation", isLandscape ? "0 0 -90" : "0 0 0");

    namedTarget.addEventListener("xrextrasfound", () =>
      onTargetFound(idx, target.id)
    );
    namedTarget.addEventListener("xrextraslost", () => onTargetLost(idx));

    const visibleBlocks = target.blocks.filter((b) => b.visible);
    const blockById = new Map(visibleBlocks.map((b) => [b.id, b]));

    visibleBlocks
      .filter((b) => b.type !== "group")
      .forEach((block) => {
        const key = `${target.id}:${block.id}`;
        if (!textureMap.has(key)) return;

        let wx = block.x;
        const wy = block.y;
        let wz = block.z;

        const parent = block.parentId ? blockById.get(block.parentId) : undefined;
        if (parent && parent.type === "card" && parent.rotationY !== 0) {
          const rad = (parent.rotationY * Math.PI) / 180;
          const dx = block.x - parent.x;
          const dn = Math.max(0.005, block.z - parent.z);
          wx = parent.x + dx * Math.cos(rad) + dn * Math.sin(rad);
          wz = parent.z - dx * Math.sin(rad) + dn * Math.cos(rad);
        }

        const plane = document.createElement("a-plane");
        const texId = `tex-${key.replace(/[^a-zA-Z0-9_-]/g, "_")}`;
        plane.setAttribute("src", `#${texId}`);
        plane.setAttribute("position", `${wx} ${wy} ${wz}`);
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

  scene.addEventListener("realityready", onReady);
  scene.addEventListener("cameraerror", onError);

  return scene;
}

export function postScanEvent(
  campaign: Campaign,
  eventType: "session_start" | "target_found" | "card_tap" | "cta_click",
  targetId?: string,
  metadata?: Record<string, unknown>
): void {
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
}
