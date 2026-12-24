import crypto from "crypto";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { campaigns, targets, type ThemePreset } from "@/db/schema";
import { auth } from "@/lib/auth";
import {
  adaptBlocksToTargetAspect,
  getDefaultStarterForTheme,
  getTargetStarterById,
} from "@/constants/target-designer";
import { renderTargetDesignToDataUri } from "@/lib/render-target-svg";
import { getTemplateById } from "@/features/studio/templates";

const createCampaignSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).optional(),
  theme: z
    .enum([
      "visionos",
      "heritage",
      "minimal",
      "product",
      "menu",
      "event",
      "businessCard",
      "realEstate",
    ])
    .default("visionos"),
  targetStarterId: z.string().trim().max(64).optional(),
});

function slugify(input: string): string {
  const base = input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  const suffix = crypto.randomBytes(3).toString("hex");
  return `${base || "campaign"}-${suffix}`;
}

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userCampaigns = await db
    .select()
    .from(campaigns)
    .where(eq(campaigns.userId, session.user.id))
    .orderBy(desc(campaigns.updatedAt));

  if (userCampaigns.length === 0) {
    return NextResponse.json({ campaigns: [] });
  }

  const ids = userCampaigns.map((c) => c.id);
  const allTargets = await db
    .select({
      campaignId: targets.campaignId,
      imageUrl: targets.imageUrl,
      targetIndex: targets.targetIndex,
    })
    .from(targets)
    .where(inArray(targets.campaignId, ids))
    .orderBy(asc(targets.targetIndex));

  const targetMeta = new Map<string, { count: number; coverImageUrl: string | null }>();
  for (const t of allTargets) {
    const existing = targetMeta.get(t.campaignId);
    if (!existing) {
      targetMeta.set(t.campaignId, { count: 1, coverImageUrl: t.imageUrl });
    } else {
      existing.count += 1;
    }
  }

  const enriched = userCampaigns.map((c) => ({
    ...c,
    targetsCount: targetMeta.get(c.id)?.count ?? 0,
    coverImageUrl: targetMeta.get(c.id)?.coverImageUrl ?? null,
  }));

  return NextResponse.json({ campaigns: enriched });
}

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = createCampaignSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { title, description, theme, targetStarterId } = parsed.data;
    const template = getTemplateById(theme as ThemePreset);
    const targetStarter =
      getTargetStarterById(targetStarterId) ??
      getDefaultStarterForTheme(template.id);
    const initialTargetDesign = targetStarter.create(title);
    const initialImageUrl = renderTargetDesignToDataUri(initialTargetDesign);
    const initialAspectRatio =
      initialTargetDesign.width / Math.max(1, initialTargetDesign.height);
    const campaignId = `cmp_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
    const targetId = `tgt_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
    const slug = slugify(title);

    const [createdCampaign] = await db
      .insert(campaigns)
      .values({
        id: campaignId,
        userId: session.user.id,
        slug,
        title,
        description: description || null,
        status: "draft",
        settings: {
          theme: template.id,
          accentColor: template.accentColor,
          enableAntiJitter: true,
          showWatermark: true,
        },
      })
      .returning();

    const [createdTarget] = await db
      .insert(targets)
      .values({
        id: targetId,
        campaignId,
        targetIndex: 0,
        name: "Ảnh mục tiêu #1",
        imageUrl: initialImageUrl,
        aspectRatio: initialAspectRatio,
        blocks: adaptBlocksToTargetAspect(
          template.createStarterBlocks(title),
          initialAspectRatio,
        ),
        targetDesign: initialTargetDesign,
      })
      .returning();

    return NextResponse.json(
      { campaign: createdCampaign, target: createdTarget },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/campaigns] Error:", error);
    return NextResponse.json(
      { error: "Failed to create campaign" },
      { status: 500 }
    );
  }
}
