import crypto from "crypto";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { campaigns, targets } from "@/db/schema";
import { auth } from "@/lib/auth";
import { getTemplateById } from "@/features/studio/templates";

const createTargetSchema = z.object({
  name: z.string().trim().min(1).max(120),
  imageUrl: z.string().min(1),
  aspectRatio: z.number().min(0.25).max(4).default(1.5),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: campaignId } = await context.params;

  const [campaign] = await db
    .select()
    .from(campaigns)
    .where(
      and(eq(campaigns.id, campaignId), eq(campaigns.userId, session.user.id))
    );

  if (!campaign) {
    return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
  }

  const body = await request.json();
  const parsed = createTargetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const existingTargets = await db
    .select({ id: targets.id })
    .from(targets)
    .where(eq(targets.campaignId, campaignId));

  const template = getTemplateById(campaign.settings.theme);
  const targetId = `tgt_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;

  const [created] = await db
    .insert(targets)
    .values({
      id: targetId,
      campaignId,
      targetIndex: existingTargets.length,
      name: parsed.data.name,
      imageUrl: parsed.data.imageUrl,
      aspectRatio: parsed.data.aspectRatio,
      blocks: template.createStarterBlocks(parsed.data.name),
    })
    .returning();

  await db
    .update(campaigns)
    .set({ updatedAt: new Date() })
    .where(eq(campaigns.id, campaignId));

  return NextResponse.json({ target: created }, { status: 201 });
}
