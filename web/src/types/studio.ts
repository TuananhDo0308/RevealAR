import type { SpatialBlock, ThemePreset } from "./ar";
import type { Campaign, Target } from "./campaign";

export type DragState =
  | {
      mode: "move";
      blockId: string;
      startClientX: number;
      startClientY: number;
      origX: number;
      origY: number;
    }
  | {
      mode: "resize";
      blockId: string;
      startClientX: number;
      startClientY: number;
      origW: number;
      origH: number;
    };

export interface StudioWorkspaceProps {
  initialCampaign: Campaign;
  initialTargets: Target[];
}

export interface SpatialCanvasProps {
  imageUrl: string;
  aspectRatio: number;
  blocks: SpatialBlock[];
  selectedBlockId: string | null;
  theme: ThemePreset;
  campaignAccent: string;
  showGrid: boolean;
  preview3d: boolean;
  zoom: number;
  onSelectBlock: (id: string | null) => void;
  onChangeBlock: (
    id: string,
    patch: Partial<SpatialBlock>,
    commitHistory?: boolean
  ) => void;
}

export interface InspectorPanelProps {
  campaign: Campaign;
  activeTarget: Target | null;
  selectedBlock: SpatialBlock | null;
  uploading: boolean;
  onUpdateCampaign: (patch: Partial<Campaign>) => void;
  onUpdateTarget: (patch: Partial<Target>) => void;
  onUploadTargetImage: (file: File) => void;
  onUploadBlockImage: (blockId: string, file: File) => void;
  onUpdateBlock: (
    id: string,
    patch: Partial<SpatialBlock>,
    commitHistory?: boolean
  ) => void;
  onDeleteBlock: (id: string) => void;
}
