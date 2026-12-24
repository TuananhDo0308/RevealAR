import type {
  SpatialBlock,
  TargetAspectPresetId,
  TargetDesign,
  TargetElement,
} from "./ar";
import type { Campaign, Target } from "./campaign";
import type { TargetDesignStarter } from "@/constants/target-designer";

export type AlignAxis =
  | "left"
  | "centerX"
  | "right"
  | "top"
  | "centerY"
  | "bottom";

export type DistributeAxis = "horizontal" | "vertical";
export type FlipAxis = "horizontal" | "vertical";
export type StudioViewMode = "target" | "2d" | "3d" | "preview";
export type LeftSidebarTab = "layers" | "blocks" | "templates";
export type RightInspectorTab = "design" | "project";

export type CanvasTool2D = "select" | "hand";

export interface SnapGuideLine {
  orientation: "vertical" | "horizontal";
  position: number;
  start: number;
  end: number;
}

export interface CanvasBoundsPx {
  left: number;
  centerX: number;
  right: number;
  top: number;
  centerY: number;
  bottom: number;
}

export type BlockBatchUpdates = Record<string, Partial<SpatialBlock>>;

export interface StudioWorkspaceProps {
  initialCampaign: Campaign;
  initialTargets: Target[];
  initialViewMode?: StudioViewMode;
}

export interface InspectorPanelProps {
  campaign: Campaign;
  targets: Target[];
  activeTarget: Target | null;
  selectedBlocks: SpatialBlock[];
  dirty: boolean;
  saving: boolean;
  uploading: boolean;
  viewMode: StudioViewMode;
  zoom: number;
  onChangeViewMode: (mode: StudioViewMode) => void;
  onChangeZoom: (zoom: number) => void;
  onSave: () => Promise<boolean>;
  onPublished: (campaign: Campaign) => void;
  onExportJson: () => void;
  onUpdateCampaign: (patch: Partial<Campaign>) => void;
  onUpdateTarget: (patch: Partial<Target>) => void;
  onUploadTargetImage: (file: File) => void;
  onUploadBlockImage: (blockId: string, file: File) => void;
  onUpdateBlock: (
    id: string,
    patch: Partial<SpatialBlock>,
    commitHistory?: boolean,
  ) => void;
  onUpdateSelectedBlocks: (
    patch: Partial<SpatialBlock>,
    commitHistory?: boolean,
  ) => void;
  onAlignSelected: (axis: AlignAxis) => void;
  onDistributeSelected: (axis: DistributeAxis) => void;
  onFlipSelected: (axis: FlipAxis) => void;
  onDetachBlock: (id: string) => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  targetDesign?: TargetDesign;
  selectedTargetElements?: TargetElement[];
  targetArScore?: { score: number; rating: "excellent" | "good" | "weak" };
  applyingTarget?: boolean;
  justAppliedTarget?: boolean;
  onChangeTargetDesign?: (next: TargetDesign) => void;
  onChangeTargetAspect?: (presetId: TargetAspectPresetId) => void;
  onSelectTargetStarter?: (starter: TargetDesignStarter) => void;
  onBoostTargetAr?: () => void;
  onApplyTarget?: () => void;
  onDownloadTargetPrint?: () => void;
  onUpdateTargetElement?: (
    id: string,
    patch: Partial<TargetElement>,
    recordHistory?: boolean,
  ) => void;
  onUpdateSelectedTargetElements?: (
    patch: Partial<TargetElement>,
    recordHistory?: boolean,
  ) => void;
  onAlignTargetElements?: (axis: AlignAxis) => void;
  onDistributeTargetElements?: (axis: DistributeAxis) => void;
  onFlipTargetElements?: (axis: FlipAxis) => void;
  onDuplicateSelectedTargetElements?: () => void;
  onDeleteSelectedTargetElements?: () => void;
  onUploadTargetAsset?: (file: File) => Promise<string | null>;
  onOpenTargetDesigner?: () => void;
}
