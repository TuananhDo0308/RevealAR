export const EIGHTH_WALL_SCRIPTS = {
  aframe: "/vendor/8frame-1.5.0.min.js",
  xrEngine: "https://cdn.jsdelivr.net/npm/@8thwall/engine-binary@1/dist/xr.js",
  xrextras: "https://cdn.jsdelivr.net/npm/@8thwall/xrextras@1/dist/xrextras.js",
} as const;

export const CAMERA_HD_CONSTRAINTS = {
  width: { ideal: 1280, min: 640 },
  height: { ideal: 720, min: 480 },
} as const;

export const LUMINANCE_TARGET_CONFIG = {
  maxDimension: 960,
  minDimension: 320,
  jpegQuality: 0.92,
} as const;

export const AR_ANCHOR_LOCK_CONFIG = {
  lostGraceMs: 500,
  lockPosThresh: 0.0035,
  lockRotThresh: 0.0105,
  unlockPosThresh: 0.006,
  unlockRotThresh: 0.0175,
  catchupPosSpeed: 36,
  catchupRotSpeed: 34,
} as const;

export const CANVAS_SANS_FONT =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

export const QR_DEFAULT_OPTIONS = {
  width: 512,
  margin: 2,
  color: { dark: "#09090b", light: "#ffffff" },
} as const;

export const AR_READY_FALLBACK_MS = 4500;
