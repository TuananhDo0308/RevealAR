import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { campaigns, targets, type SpatialBlock } from "@/db/schema";
import { auth } from "@/lib/auth";

const spatialBlockSchema = z.object({
  id: z.string(),
  type: z.enum(["title", "info", "cta", "badge", "image"]),
  label: z.string(),
  visible: z.boolean(),
  x: z.number(),
  y: z.number(),
  z: z.number(),
  width: z.number().min(0.1).max(3),
  height: z.number().min(0.06).max(3),
  rotationY: z.number().min(-60).max(60),
  style: z.object({
    accentColor: z.string().optional(),
    borderRadius: z.number().optional(),
    opacity: z.number().optional(),
  }),
  content: z.object({
    title: z.string().optional(),
    subtitle: z.string().optional(),
    body: z.string().optional(),
    bullets: z.array(z.string()).optional(),
    badgeText: z.string().optional(),
    ctaLabel: z.string().optional(),
    ctaUrl: z.string().optional(),
    ctaType: z.enum(["url", "maps", "phone", "zalo"]).optional(),
    imageUrl: z.string().optional(),
  }),
});

const updateTargetSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  imageUrl: z.string().min(1).optional(),
  aspectRatio: z.number().min(0.25).max(4).optional(),
  blocks: z.array(spatialBlockSchema).optional(),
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
