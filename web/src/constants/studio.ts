import type { SpatialBlockType } from "@/types";

export const BASE_TARGET_WIDTH_PX = 340;
export const GRID_SNAP_STEP = 0.04;
export const STUDIO_ZOOM = {
  min: 0.5,
  max: 1.5,
  step: 0.1,
  default: 1,
} as const;

export const STUDIO_HISTORY_LIMIT = 30;
export const DEFAULT_TARGET_IMAGE = "/samples/default-target.svg";

export const BLOCK_TYPES_ORDER: readonly SpatialBlockType[] = [
  "text",
  "button",
  "card",
  "image",
  "video",
  "badge",
  "title",
  "info",
  "cta",
] as const;

export const BLOCK_DRAG_MIME = "application/x-revealar-block";
