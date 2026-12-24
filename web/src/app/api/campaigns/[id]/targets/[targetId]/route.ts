import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { campaigns, targets, type SpatialBlock } from "@/db/schema";
import { auth } from "@/lib/auth";
import type { TargetDesign } from "@/types";

const spatialBlockSchema = z.object({
  id: z.string(),
  type: z.enum([
    "group",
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
  ]),
  label: z.string(),
  visible: z.boolean(),
  parentId: z.string().nullable().optional(),
  locked: z.boolean().optional(),
  collapsed: z.boolean().optional(),
  x: z.number(),
  y: z.number(),
  z: z.number(),
  width: z.number().min(0.04).max(4),
  height: z.number().min(0.02).max(4),
  rotationY: z.number().min(-180).max(180),
  style: z.object({
    accentColor: z.string().optional(),
    borderRadius: z.number().optional(),
    borderRadii: z
      .tuple([z.number(), z.number(), z.number(), z.number()])
      .optional(),
    shapeKind: z
      .enum(["rect", "ellipse", "pill", "polygon", "star"])
      .optional(),
    shapeSides: z.number().min(3).max(24).optional(),
    shapeInnerRatio: z.number().min(0.1).max(0.95).optional(),
    clipContent: z.boolean().optional(),
    opacity: z.number().optional(),
    fillType: z.enum(["none", "solid", "gradient"]).optional(),
    fillColor: z.string().optional(),
    fillGradientTo: z.string().optional(),
    fillGradientAngle: z.number().optional(),
    fillOpacity: z.number().optional(),
    strokeEnabled: z.boolean().optional(),
    strokeColor: z.string().optional(),
    strokeWidth: z.number().optional(),
    strokeStyle: z.enum(["solid", "dashed"]).optional(),
    shadowEnabled: z.boolean().optional(),
    shadowColor: z.string().optional(),
    shadowBlur: z.number().optional(),
    shadowY: z.number().optional(),
    backdropBlur: z.number().optional(),
    fontFamily: z.enum(["sans", "heading", "serif", "mono"]).optional(),
    fontSize: z.number().optional(),
    fontWeight: z.enum(["normal", "medium", "semibold", "bold"]).optional(),
    lineHeight: z.number().optional(),
    letterSpacing: z.number().optional(),
    textAlign: z.enum(["left", "center", "right"]).optional(),
    textColor: z.string().optional(),
  }),
  content: z.object({
    text: z.string().optional(),
    title: z.string().optional(),
    subtitle: z.string().optional(),
    body: z.string().optional(),
    bullets: z.array(z.string()).optional(),
    badgeText: z.string().optional(),
    price: z.string().optional(),
    originalPrice: z.string().optional(),
    rating: z.number().optional(),
    reviewCount: z.string().optional(),
    statValue: z.string().optional(),
    statLabel: z.string().optional(),
    audioDuration: z.string().optional(),
    ctaLabel: z.string().optional(),
    ctaUrl: z.string().optional(),
    ctaType: z.enum(["url", "maps", "phone", "zalo"]).optional(),
    imageUrl: z.string().optional(),
    videoUrl: z.string().optional(),
  }),
});

const targetElementSchema = z.object({
  id: z.string(),
  type: z.enum(["group", "text", "shape", "image", "qrBadge", "divider"]),
  label: z.string(),
  parentId: z.string().nullable().optional(),
  visible: z.boolean().optional(),
  locked: z.boolean().optional(),
  collapsed: z.boolean().optional(),
  x: z.number(),
  y: z.number(),
  width: z.number().min(4).max(2400),
  height: z.number().min(2).max(2400),
  rotation: z.number().optional(),
  opacity: z.number().min(0).max(1).optional(),
  text: z.string().optional(),
  fontSize: z.number().optional(),
  fontWeight: z.enum(["normal", "medium", "semibold", "bold"]).optional(),
  fontFamily: z.enum(["sans", "heading", "serif", "mono"]).optional(),
  lineHeight: z.number().optional(),
  letterSpacing: z.number().optional(),
  align: z.enum(["left", "center", "right"]).optional(),
  color: z.string().optional(),
  fillType: z.enum(["none", "solid", "gradient"]).optional(),
  fill: z.string().optional(),
  fillGradientTo: z.string().optional(),
  fillGradientAngle: z.number().optional(),
  stroke: z.string().optional(),
  strokeWidth: z.number().optional(),
  strokeStyle: z.enum(["solid", "dashed"]).optional(),
  shadowEnabled: z.boolean().optional(),
  shadowColor: z.string().optional(),
  shadowBlur: z.number().optional(),
  shadowY: z.number().optional(),
  borderRadius: z.number().optional(),
  borderRadii: z
    .tuple([z.number(), z.number(), z.number(), z.number()])
    .optional(),
  shapeKind: z.enum(["rect", "ellipse", "pill", "polygon", "star"]).optional(),
  shapeSides: z.number().min(3).max(24).optional(),
  shapeInnerRatio: z.number().min(0.1).max(0.95).optional(),
  imageUrl: z.string().optional(),
});

const targetDesignSchema = z.object({
  presetId: z.enum(["card-16-9", "poster-3-4", "square-1-1", "menu-a5"]),
  width: z.number().min(200).max(2400),
  height: z.number().min(200).max(2400),
  backgroundType: z.enum(["solid", "gradient", "image"]),
  bgColor: z.string(),
  bgColorTo: z.string(),
  bgAngle: z.number(),
  bgImageUrl: z.string().optional(),
  pattern: z.enum([
    "none",
    "geometric",
    "editorial-grid",
    "heritage-waves",
    "botanical-dots",
  ]),
  patternColor: z.string(),
  patternOpacity: z.number().min(0).max(1),
  elements: z.array(targetElementSchema),
});

const updateTargetSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  imageUrl: z.string().min(1).optional(),
  aspectRatio: z.number().min(0.25).max(4).optional(),
  blocks: z.array(spatialBlockSchema).optional(),
  targetDesign: targetDesignSchema.nullable().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; targetId: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: campaignId, targetId } = await context.params;

  const [campaign] = await db
    .select({ id: campaigns.id })
    .from(campaigns)
    .where(
      and(eq(campaigns.id, campaignId), eq(campaigns.userId, session.user.id))
    );

  if (!campaign) {
    return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
  }

  const body = await request.json();
  const parsed = updateTargetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const [updated] = await db
    .update(targets)
    .set({
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.imageUrl !== undefined
        ? { imageUrl: parsed.data.imageUrl }
        : {}),
      ...(parsed.data.aspectRatio !== undefined
        ? { aspectRatio: parsed.data.aspectRatio }
        : {}),
      ...(parsed.data.blocks !== undefined
        ? { blocks: parsed.data.blocks as SpatialBlock[] }
        : {}),
      ...(parsed.data.targetDesign !== undefined
        ? { targetDesign: parsed.data.targetDesign as TargetDesign | null }
        : {}),
      updatedAt: new Date(),
    })
    .where(and(eq(targets.id, targetId), eq(targets.campaignId, campaignId)))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Target not found" }, { status: 404 });
  }

  await db
    .update(campaigns)
    .set({ updatedAt: new Date() })
    .where(eq(campaigns.id, campaignId));

  return NextResponse.json({ target: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; targetId: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: campaignId, targetId } = await context.params;

  const [campaign] = await db
    .select({ id: campaigns.id })
    .from(campaigns)
    .where(
      and(eq(campaigns.id, campaignId), eq(campaigns.userId, session.user.id))
    );

  if (!campaign) {
    return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
  }

  const [deleted] = await db
    .delete(targets)
    .where(and(eq(targets.id, targetId), eq(targets.campaignId, campaignId)))
    .returning({ id: targets.id });

  if (!deleted) {
    return NextResponse.json({ error: "Target not found" }, { status: 404 });
  }

  return NextResponse.json({ deletedId: deleted.id });
}
