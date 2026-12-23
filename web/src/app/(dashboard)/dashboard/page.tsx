import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { asc, count, desc, eq, inArray } from "drizzle-orm";
import { db, isDatabaseConfigured } from "@/db";
import { campaigns, scanEvents, targets } from "@/db/schema";
import { auth } from "@/lib/auth";
import type { CampaignCardItem } from "@/types";
import { DashboardWorkspace } from "@/components/dashboard/dashboard-workspace";
import { Skeleton } from "@/components/ui/skeleton";

async function DashboardContent() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/login");
  }

  let campaignItems: CampaignCardItem[] = [];
  let targetCount = 0;
  let scanCount = 0;

  if (isDatabaseConfigured()) {
    try {
      const userCampaigns = await db
        .select()
        .from(campaigns)
        .where(eq(campaigns.userId, session.user.id))
        .orderBy(desc(campaigns.updatedAt));

      if (userCampaigns.length > 0) {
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

        targetCount = allTargets.length;

        const targetMeta = new Map<
          string,
          { count: number; coverImageUrl: string | null }
        >();
        for (const tgt of allTargets) {
          const existing = targetMeta.get(tgt.campaignId);
          if (!existing) {
            targetMeta.set(tgt.campaignId, {
              count: 1,
              coverImageUrl: tgt.imageUrl,
            });
          } else {
            existing.count += 1;
          }
        }

        campaignItems = userCampaigns.map((c) => ({
          ...c,
          targetsCount: targetMeta.get(c.id)?.count ?? 0,
          coverImageUrl: targetMeta.get(c.id)?.coverImageUrl ?? null,
        }));

        const [{ value: sCount }] = await db
          .select({ value: count() })
          .from(scanEvents)
          .innerJoin(campaigns, eq(scanEvents.campaignId, campaigns.id))
          .where(eq(campaigns.userId, session.user.id));
        scanCount = Number(sCount ?? 0);
      }
    } catch {
      // Tables may not be pushed yet; render empty state gracefully
    }
  }

  return (
    <DashboardWorkspace
      user={session.user}
      initialCampaigns={campaignItems}
      totalTargets={targetCount}
      totalScans={scanCount}
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen w-full bg-background p-6">
          <Skeleton className="h-full w-full rounded-xl" />
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
