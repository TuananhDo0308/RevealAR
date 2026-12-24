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
  | "shape"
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
  /** Dynamic geometric shape kind for shape & card blocks */
  shapeKind?: TargetShapeKind;
  /** Sides (polygon 3-12) or points (star 3-16) */
  shapeSides?: number;
  /** Inner radius ratio (0.2-0.85) for star shapes */
  shapeInnerRatio?: number;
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

export type TargetAspectPresetId =
  | "card-16-9"
  | "poster-3-4"
  | "square-1-1"
  | "menu-a5";

export type TargetTemplateCategory =
  | "brand"
  | "event"
  | "commerce"
  | "exhibition";

export type TargetPatternStyle =
  | "none"
  | "geometric"
  | "editorial-grid"
  | "heritage-waves"
  | "botanical-dots";

export type TargetElementType =
  | "group"
  | "text"
  | "shape"
  | "image"
  | "qrBadge"
  | "divider";

export type TargetShapeKind = "rect" | "ellipse" | "pill" | "polygon" | "star";

export interface TargetElement {
  id: string;
  type: TargetElementType;
  label: string;
  parentId?: string | null;
  visible?: boolean;
  locked?: boolean;
  collapsed?: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  opacity?: number;
  text?: string;
  fontSize?: number;
  fontWeight?: "normal" | "medium" | "semibold" | "bold";
  fontFamily?: CampaignFontFamily;
  lineHeight?: number;
  letterSpacing?: number;
  align?: "left" | "center" | "right";
  color?: string;
  fillType?: "none" | "solid" | "gradient";
  fill?: string;
  fillGradientTo?: string;
  fillGradientAngle?: number;
  stroke?: string;
  strokeWidth?: number;
  strokeStyle?: "solid" | "dashed";
  shadowEnabled?: boolean;
  shadowColor?: string;
  shadowBlur?: number;
  shadowY?: number;
  borderRadius?: number;
  borderRadii?: [number, number, number, number];
  shapeKind?: TargetShapeKind;
  shapeSides?: number;
  shapeInnerRatio?: number;
  imageUrl?: string;
}

export interface TargetDesign {
  presetId: TargetAspectPresetId;
  width: number;
  height: number;
  backgroundType: "solid" | "gradient" | "image";
  bgColor: string;
  bgColorTo: string;
  bgAngle: number;
  bgImageUrl?: string;
  pattern: TargetPatternStyle;
  patternColor: string;
  patternOpacity: number;
  elements: TargetElement[];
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
