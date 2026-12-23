import type {
  campaigns,
  scanEvents,
  targets,
  user,
} from "@/db/schema";
import type { SpatialBlock, ThemePreset } from "./ar";

export type User = typeof user.$inferSelect;
export type Campaign = typeof campaigns.$inferSelect;
export type Target = typeof targets.$inferSelect;
export type ScanEvent = typeof scanEvents.$inferSelect;

export interface CampaignCardItem extends Campaign {
  targetsCount: number;
  coverImageUrl: string | null;
}

export interface SidebarUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
}

export interface TemplateDefinition {
  id: ThemePreset;
  nameKey: string;
  descriptionKey: string;
  accentColor: string;
  previewBg: string;
  previewText: string;
  previewBorder: string;
  createStarterBlocks: (title?: string) => SpatialBlock[];
}
