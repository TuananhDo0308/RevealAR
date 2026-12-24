export type ThemePreset =
  | "visionos"
  | "heritage"
  | "minimal"
  | "product"
  | "menu"
  | "event"
  | "businessCard"
  | "realEstate";

export type CampaignFontFamily = "sans" | "heading" | "serif" | "mono";
export type CardSurfaceStyle = "glass" | "solid" | "outline";

export type CampaignStatus = "draft" | "published" | "archived";

export type SpatialBlockType =
  | "group"
  | "text"
  | "button"
  | "card"
  | "divider"
  | "image"
  | "video"
  | "audio"
  | "price"
  | "badge"
  | "rating"
  | "stats"
  | "social"
  | "title"
  | "info"
  | "cta";

export type CtaActionType = "url" | "maps" | "phone" | "zalo";

export type ScanEventType =
  | "session_start"
  | "target_found"
  | "card_tap"
  | "cta_click";

export type ScannerStatus = "loading" | "ready" | "error";

export type PublishStep = "idle" | "compiling" | "uploading" | "saving" | "done";

export type AssetKind = "target-image" | "mind-file" | "card-asset";

export interface UploadResult {
  url: string;
  pathname: string;
  size: number;
  contentType: string;
  provider: "vercel-blob" | "local";
}

export interface SpatialBlockStyle {
  accentColor?: string;
  borderRadius?: number;
  /** Optional individual 4-corner radii: [topLeft, topRight, bottomRight, bottomLeft] */
  borderRadii?: [number, number, number, number];
  /** Figma Clip content: clip child layers inside container bounds */
  clipContent?: boolean;
  opacity?: number;

  // Figma Fill
  fillType?: "none" | "solid" | "gradient";
  fillColor?: string;
  fillGradientTo?: string;
  fillGradientAngle?: number;
  fillOpacity?: number;

  // Figma Stroke / Border
  strokeEnabled?: boolean;
  strokeColor?: string;
  strokeWidth?: number;
  strokeStyle?: "solid" | "dashed";

  // Figma Effects (Shadow & Glass Blur)
  shadowEnabled?: boolean;
  shadowColor?: string;
  shadowBlur?: number;
  shadowY?: number;
  backdropBlur?: number;

  // Figma Typography
  fontFamily?: CampaignFontFamily;
  fontSize?: number;
  fontWeight?: "normal" | "medium" | "semibold" | "bold";
  lineHeight?: number;
  letterSpacing?: number;
  textAlign?: "left" | "center" | "right";
  textColor?: string;
}

export interface SpatialBlockContent {
  text?: string;
  title?: string;
  subtitle?: string;
  body?: string;
  bullets?: string[];
  badgeText?: string;
  price?: string;
  originalPrice?: string;
  rating?: number;
  reviewCount?: string;
  statValue?: string;
  statLabel?: string;
  audioDuration?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  ctaType?: CtaActionType;
  imageUrl?: string;
  videoUrl?: string;
}

export interface SpatialBlock {
  id: string;
  type: SpatialBlockType;
  label: string;
  visible: boolean;
  /** Optional parent group or card ID for nested hierarchy */
  parentId?: string | null;
  /** Prevent accidental dragging/editing on canvas */
  locked?: boolean;
  /** UI state for collapsing children in the Objects tree */
  collapsed?: boolean;
  /** Relative X position from target image center (in target-width units) */
  x: number;
  /** Relative Y position from target image center (in target-width units) */
  y: number;
  /** Floating depth toward viewer in meters/units */
  z: number;
  width: number;
  height: number;
  /** Y-axis tilt in degrees (VisionOS curved feel) */
  rotationY: number;
  style: SpatialBlockStyle;
  content: SpatialBlockContent;
}

export interface CampaignSettings {
  theme: ThemePreset;
  accentColor: string;
  fontFamily?: CampaignFontFamily;
  headingWeight?: "semibold" | "bold" | "extrabold";
  surfaceStyle?: CardSurfaceStyle;
  defaultRadius?: number;
  studioBg?: string;
  enableAntiJitter: boolean;
  showWatermark: boolean;
}

export interface EighthWallTargetData {
  type: "PLANAR";
  properties: {
    top: number;
    left: number;
    width: number;
    height: number;
    isRotated: boolean;
    originalWidth: number;
    originalHeight: number;
  };
  imagePath: string;
  metadata: null;
  name: string;
}

export interface XR8Global {
  XrController?: {
    configure: (config: {
      imageTargetData?: EighthWallTargetData[];
    }) => void;
  };
}

declare global {
  interface Window {
    XR8?: XR8Global;
  }
}
