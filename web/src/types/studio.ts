import type { SpatialBlock } from "./ar";
import type { Campaign, Target } from "./campaign";

export type AlignAxis =
  | "left"
  | "centerX"
  | "right"
  | "top"
  | "centerY"
  | "bottom";

export type CanvasTool2D = "select" | "hand";

export interface StudioWorkspaceProps {
  initialCampaign: Campaign;
  initialTargets: Target[];
}

export interface InspectorPanelProps {
  campaign: Campaign;
  activeTarget: Target | null;
  selectedBlocks: SpatialBlock[];
  uploading: boolean;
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
  onDetachBlock: (id: string) => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
}
