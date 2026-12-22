import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

// ============================================================================
// Better Auth Core Tables
// ============================================================================

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_user_id_idx").on(table.userId)]
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("account_user_id_idx").on(table.userId)]
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)]
);

// ============================================================================
// RevealAR Domain Types & Tables
// ============================================================================

export type ThemePreset = "visionos" | "heritage" | "minimal" | "product";

export type CampaignStatus = "draft" | "published" | "archived";

export type SpatialBlockType = "title" | "info" | "cta" | "badge" | "image";

export interface SpatialBlock {
  id: string;
  type: SpatialBlockType;
  label: string;
  visible: boolean;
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
  style: {
    accentColor?: string;
    borderRadius?: number;
    opacity?: number;
  };
  content: {
    title?: string;
    subtitle?: string;
    body?: string;
    bullets?: string[];
    badgeText?: string;
    ctaLabel?: string;
    ctaUrl?: string;
    ctaType?: "url" | "maps" | "phone" | "zalo";
    imageUrl?: string;
  };
}

export interface CampaignSettings {
  theme: ThemePreset;
  accentColor: string;
  enableAntiJitter: boolean;
  showWatermark: boolean;
}

export const campaigns = pgTable(
  "campaigns",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    description: text("description"),
    status: text("status").$type<CampaignStatus>().notNull().default("draft"),
    mindFileUrl: text("mind_file_url"),
    settings: jsonb("settings")
      .$type<CampaignSettings>()
      .notNull()
      .default({
        theme: "visionos",
        accentColor: "#18181b",
        enableAntiJitter: true,
        showWatermark: true,
      }),
    publishedAt: timestamp("published_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("campaigns_user_id_idx").on(table.userId),
    index("campaigns_slug_idx").on(table.slug),
  ]
);

export const targets = pgTable(
  "targets",
  {
    id: text("id").primaryKey(),
    campaignId: text("campaign_id")
      .notNull()
      .references(() => campaigns.id, { onDelete: "cascade" }),
    targetIndex: integer("target_index").notNull().default(0),
    name: text("name").notNull(),
    imageUrl: text("image_url").notNull(),
    aspectRatio: doublePrecision("aspect_ratio").notNull().default(1.5),
    blocks: jsonb("blocks").$type<SpatialBlock[]>().notNull().default([]),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("targets_campaign_id_idx").on(table.campaignId)]
);

export const scanEvents = pgTable(
  "scan_events",
  {
    id: text("id").primaryKey(),
    campaignId: text("campaign_id")
      .notNull()
      .references(() => campaigns.id, { onDelete: "cascade" }),
    targetId: text("target_id").references(() => targets.id, {
      onDelete: "set null",
    }),
    eventType: text("event_type").notNull(), // session_start | target_found | card_tap | cta_click
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("scan_events_campaign_id_idx").on(table.campaignId),
    index("scan_events_created_at_idx").on(table.createdAt),
  ]
);

export type User = typeof user.$inferSelect;
export type Campaign = typeof campaigns.$inferSelect;
export type Target = typeof targets.$inferSelect;
export type ScanEvent = typeof scanEvents.$inferSelect;
