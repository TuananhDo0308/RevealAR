import type { SpatialBlockType } from "@/types";

export const BASE_TARGET_WIDTH_PX = 340;
export const GRID_SNAP_STEP = 0.04;
export const KONVA_SNAP_THRESHOLD_PX = 6;
export const STUDIO_ZOOM = {
  min: 0.25,
  max: 3,
  step: 0.15,
  default: 1,
} as const;

export const STUDIO_HISTORY_LIMIT = 30;
export const DEFAULT_TARGET_IMAGE = "/samples/default-target.svg";

export const BLOCK_TYPES_ORDER: readonly SpatialBlockType[] = [
  "text",
  "button",
  "card",
  "shape",
  "divider",
  "image",
  "video",
  "audio",
  "price",
  "badge",
  "rating",
  "stats",
  "social",
  "title",
  "info",
  "cta",
] as const;

export const BLOCK_CATEGORIES: readonly {
  id: "basic" | "media" | "commerce" | "presets";
  items: readonly SpatialBlockType[];
}[] = [
  { id: "basic", items: ["text", "button", "card", "shape", "divider"] },
  { id: "media", items: ["image", "video", "audio"] },
  { id: "commerce", items: ["price", "badge", "rating", "stats", "social"] },
  { id: "presets", items: ["title", "info", "cta"] },
] as const;

export const STUDIO_BG_SWATCHES = [
  { color: "#0c0c0e", label: "Obsidian" },
  { color: "#141417", label: "Graphite" },
  { color: "#1b202b", label: "Deep Slate" },
  { color: "#191613", label: "Warm Dark" },
  { color: "#0b141a", label: "Midnight" },
  { color: "#1f1629", label: "Deep Violet" },
  { color: "#e4e4e7", label: "Soft Gray" },
  { color: "#f8fafc", label: "Studio White" },
];

export const BLOCK_DRAG_MIME = "application/x-revealar-block";
