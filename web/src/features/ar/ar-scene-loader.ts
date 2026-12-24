"use client";

import { AR_ANCHOR_LOCK_CONFIG, EIGHTH_WALL_SCRIPTS } from "@/constants/ar";
import type { Campaign, EighthWallTargetData, Target } from "@/types";

interface AFrameVector3 {
  x: number;
  y: number;
  z: number;
  set: (x: number, y: number, z: number) => void;
  copy: (v: AFrameVector3) => void;
  distanceTo: (v: AFrameVector3) => number;
  lerp: (v: AFrameVector3, alpha: number) => void;
}

interface AFrameQuaternion {
  set: (x: number, y: number, z: number, w: number) => void;
  copy: (q: AFrameQuaternion) => void;
  dot: (q: AFrameQuaternion) => number;
  slerp: (q: AFrameQuaternion, alpha: number) => void;
}

interface AFrameGlobal {
  THREE: {
    Vector3: new (x?: number, y?: number, z?: number) => AFrameVector3;
    Quaternion: new () => AFrameQuaternion;
  };
  components: Record<string, unknown>;
  registerComponent: (name: string, def: Record<string, unknown>) => void;
}

interface XRImageEventDetail {
  name: string;
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number; w: number };
  scale: number;
}

export function loadScriptOnce(
  src: string,
  attrs?: Record<string, string>,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${src}"]`,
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
        { once: true },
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

/**
 * Registers custom A-Frame component `revealar-image-target` with:
 * - Direct 8th Wall xrimagefound / xrimageupdated / xrimagelost tracking
 * - True 60 FPS Dynamic Hysteresis Anchor Lock (eliminates hand-shake jitter)
 * - 500ms Lost Grace Period (prevents flicker on momentary motion blur / glare)
 */
export function registerRevealARImageTargetComponent(): void {
  const AFRAME = (window as unknown as { AFRAME?: AFrameGlobal }).AFRAME;
  if (!AFRAME || AFRAME.components["revealar-image-target"]) return;

  AFRAME.registerComponent("revealar-image-target", {
    schema: {
      name: { type: "string" },
      antiJitter: { type: "boolean", default: true },
    },
    init: function () {
      const THREE = AFRAME.THREE;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const self = this as any;

      self.el.object3D.visible = false;
      self.targetPos = new THREE.Vector3();
      self.targetQuat = new THREE.Quaternion();
      self.targetScale = new THREE.Vector3(1, 1, 1);

      self.currentPos = new THREE.Vector3();
      self.currentQuat = new THREE.Quaternion();
      self.currentScale = new THREE.Vector3(1, 1, 1);

      self.hasPose = false;
      self.isVisible = false;
      self.isLocked = false;
      self.lostTimer = null as number | null;

      const applyIncomingPose = (detail: XRImageEventDetail, isFound: boolean) => {
        if (detail.name !== self.data.name) return;

        if (self.lostTimer !== null) {
          window.clearTimeout(self.lostTimer);
          self.lostTimer = null;
        }

        self.targetPos.set(detail.position.x, detail.position.y, detail.position.z);
        self.targetQuat.set(
          detail.rotation.x,
          detail.rotation.y,
          detail.rotation.z,
          detail.rotation.w,
        );
        self.targetScale.set(detail.scale, detail.scale, detail.scale);

        if (!self.hasPose || isFound) {
          self.currentPos.copy(self.targetPos);
          self.currentQuat.copy(self.targetQuat);
          self.currentScale.copy(self.targetScale);
          self.el.object3D.position.copy(self.currentPos);
          self.el.object3D.quaternion.copy(self.currentQuat);
          self.el.object3D.scale.copy(self.currentScale);
          self.hasPose = true;
          self.isLocked = true;
        }

        if (!self.isVisible) {
          self.isVisible = true;
          self.el.object3D.visible = true;
          self.el.emit("revealarfound", detail, false);
        }
      };

      self.onFound = (e: CustomEvent<XRImageEventDetail>) => {
        applyIncomingPose(e.detail, true);
      };

      self.onUpdated = (e: CustomEvent<XRImageEventDetail>) => {
        applyIncomingPose(e.detail, false);
      };

      self.onLost = (e: CustomEvent<XRImageEventDetail>) => {
        if (e.detail.name !== self.data.name) return;
        if (self.lostTimer !== null) return;

        // 500ms grace period: keeps cards rock-solidly pinned across momentary frame drops
        self.lostTimer = window.setTimeout(() => {
          self.lostTimer = null;
          self.isVisible = false;
          self.hasPose = false;
          self.isLocked = false;
          self.el.object3D.visible = false;
          self.el.emit("revealarlost", e.detail, false);
        }, AR_ANCHOR_LOCK_CONFIG.lostGraceMs);
      };

      self.el.sceneEl.addEventListener("xrimagefound", self.onFound);
      self.el.sceneEl.addEventListener("xrimageupdated", self.onUpdated);
      self.el.sceneEl.addEventListener("xrimagelost", self.onLost);
    },
    tick: function (_time: number, timeDelta: number) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const self = this as any;
      if (!self.isVisible || !self.hasPose) return;

      if (!self.data.antiJitter) {
        self.el.object3D.position.copy(self.targetPos);
        self.el.object3D.quaternion.copy(self.targetQuat);
        self.el.object3D.scale.copy(self.targetScale);
        return;
      }

      const dt = Math.min(Math.max((timeDelta || 16.6) / 1000, 0.001), 0.1);
      const posDist = self.currentPos.distanceTo(self.targetPos);
      const dot = Math.min(1, Math.max(-1, Math.abs(self.currentQuat.dot(self.targetQuat))));
      const angleDiff = 2 * Math.acos(dot);

      if (self.isLocked) {
        if (
          posDist > AR_ANCHOR_LOCK_CONFIG.unlockPosThresh ||
          angleDiff > AR_ANCHOR_LOCK_CONFIG.unlockRotThresh
        ) {
          self.isLocked = false;
        }
      } else if (
        posDist < AR_ANCHOR_LOCK_CONFIG.lockPosThresh &&
        angleDiff < AR_ANCHOR_LOCK_CONFIG.lockRotThresh
      ) {
        self.isLocked = true;
      }

      if (self.isLocked) {
        // Hard-locked: 0 jitter while holding phone steady
        return;
      }

      const speedPos = Math.min(
        AR_ANCHOR_LOCK_CONFIG.catchupPosSpeed + posDist * 40,
        55,
      );
      const speedRot = Math.min(
        AR_ANCHOR_LOCK_CONFIG.catchupRotSpeed + angleDiff * 35,
        50,
      );
      const posAlpha = 1 - Math.exp(-speedPos * dt);
      const rotAlpha = 1 - Math.exp(-speedRot * dt);

      self.currentPos.lerp(self.targetPos, posAlpha);
      self.currentQuat.slerp(self.targetQuat, rotAlpha);
      self.currentScale.lerp(self.targetScale, posAlpha);

      self.el.object3D.position.copy(self.currentPos);
      self.el.object3D.quaternion.copy(self.currentQuat);
      self.el.object3D.scale.copy(self.currentScale);
    },
    remove: function () {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const self = this as any;
      if (self.lostTimer !== null) window.clearTimeout(self.lostTimer);
      self.el.sceneEl?.removeEventListener("xrimagefound", self.onFound);
      self.el.sceneEl?.removeEventListener("xrimageupdated", self.onUpdated);
      self.el.sceneEl?.removeEventListener("xrimagelost", self.onLost);
    },
  });
}

export async function loadEighthWallRuntime(): Promise<void> {
  await loadScriptOnce(EIGHTH_WALL_SCRIPTS.aframe);
  await loadScriptOnce(EIGHTH_WALL_SCRIPTS.xrEngine, {
    "data-preload-chunks": "slam",
  });
  await loadScriptOnce(EIGHTH_WALL_SCRIPTS.xrextras);
  registerRevealARImageTargetComponent();
}

export function buildEighthWallSceneElement(params: {
  targets: Target[];
  imageTargetData: EighthWallTargetData[];
  textureMap: Map<string, string>;
  enableAntiJitter: boolean;
  onTargetFound: (idx: number, targetId: string) => void;
  onTargetLost: (idx: number) => void;
  onReady: () => void;
  onError: () => void;
}): HTMLElement {
  const {
    targets,
    imageTargetData,
    textureMap,
    enableAntiJitter,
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

    const trackedTarget = document.createElement("a-entity");
    trackedTarget.setAttribute(
      "revealar-image-target",
      `name: target-${idx}; antiJitter: ${enableAntiJitter ? "true" : "false"}`,
    );

    const group = document.createElement("a-entity");
    group.setAttribute("position", "0 0 0.005");
    group.setAttribute("rotation", isLandscape ? "0 0 -90" : "0 0 0");

    trackedTarget.addEventListener("revealarfound", () => {
      // Smooth scale pop-in matching original WebAR feel
      group.removeAttribute("animation__pop");
      group.setAttribute("scale", "0.9 0.9 0.9");
      group.setAttribute(
        "animation__pop",
        "property: scale; to: 1 1 1; dur: 240; easing: easeOutCubic",
      );
      onTargetFound(idx, target.id);
    });
    trackedTarget.addEventListener("revealarlost", () => onTargetLost(idx));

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
          `shader: flat; transparent: true; opacity: ${
            block.style.opacity ?? 0.96
          }; depthWrite: false;`,
        );

        // Deterministic renderOrder prevents z-fighting between child text and parent cards
        const desiredOrder = block.parentId ? 20 : 10;
        plane.addEventListener("loaded", () => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const mesh = (plane as any).getObject3D?.("mesh");
          if (mesh) mesh.renderOrder = desiredOrder;
        });

        group.appendChild(plane);
      });

    trackedTarget.appendChild(group);
    scene.appendChild(trackedTarget);
  });

  scene.addEventListener("realityready", onReady);
  scene.addEventListener("cameraerror", onError);

  return scene;
}

export function postScanEvent(
  campaign: Campaign,
  eventType: "session_start" | "target_found" | "card_tap" | "cta_click",
  targetId?: string,
  metadata?: Record<string, unknown>,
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
