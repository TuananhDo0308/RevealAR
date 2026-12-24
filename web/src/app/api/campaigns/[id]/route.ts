import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { campaigns, targets } from "@/db/schema";
import { auth } from "@/lib/auth";

const updateCampaignSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(500).nullable().optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
  settings: z
    .object({
      theme: z.enum([
        "visionos",
        "heritage",
        "minimal",
        "product",
        "menu",
        "event",
        "businessCard",
        "realEstate",
      ]),
      accentColor: z.string().min(4).max(32),
      fontFamily: z.enum(["sans", "heading", "serif", "mono"]).optional(),
      headingWeight: z.enum(["semibold", "bold", "extrabold"]).optional(),
      surfaceStyle: z.enum(["glass", "solid", "outline"]).optional(),
      defaultRadius: z.number().min(0).max(999).optional(),
      studioBg: z.string().min(4).max(32).optional(),
      enableAntiJitter: z.boolean(),
      showWatermark: z.boolean(),
    })
    .optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  const [campaign] = await db
    .select()
    .from(campaigns)
    .where(and(eq(campaigns.id, id), eq(campaigns.userId, session.user.id)));

  if (!campaign) {
    return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
  }

  const campaignTargets = await db
    .select()
    .from(targets)
    .where(eq(targets.campaignId, campaign.id))
    .orderBy(asc(targets.targetIndex));

  return NextResponse.json({ campaign, targets: campaignTargets });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await request.json();
  const parsed = updateCampaignSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const [updated] = await db
      .update(campaigns)
      .set({
        ...parsed.data,
        updatedAt: new Date(),
      })
      .where(and(eq(campaigns.id, id), eq(campaigns.userId, session.user.id)))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
    }

    return NextResponse.json({ campaign: updated });
  } catch (error) {
    console.error("[PATCH /api/campaigns/[id]] Error:", error);
    return NextResponse.json(
      { error: "Failed to update campaign" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  const [deleted] = await db
    .delete(campaigns)
    .where(and(eq(campaigns.id, id), eq(campaigns.userId, session.user.id)))
    .returning({ id: campaigns.id });

  if (!deleted) {
    return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
  }

  return NextResponse.json({ deletedId: deleted.id });
}
