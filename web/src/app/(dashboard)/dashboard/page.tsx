import { Suspense } from "react";
import { headers } from "next/headers";
import { asc, count, desc, eq, inArray } from "drizzle-orm";
import { FolderKanban, QrCode, ScanLine } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { db, isDatabaseConfigured } from "@/db";
import { campaigns, scanEvents, targets } from "@/db/schema";
import { auth } from "@/lib/auth";
import {
  CampaignsGrid,
  type CampaignCardItem,
} from "@/components/dashboard/campaigns-grid";
import { CreateCampaignDialog } from "@/components/dashboard/create-campaign-dialog";
import { Skeleton } from "@/components/ui/skeleton";

async function DashboardContent() {
  const [session, t] = await Promise.all([
    auth.api.getSession({
      headers: await headers(),
    }),
    getTranslations("dashboard"),
  ]);

  let campaignItems: CampaignCardItem[] = [];
  let targetCount = 0;
  let scanCount = 0;

  if (session?.user && isDatabaseConfigured()) {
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

  const stats = [
    {
      label: t("stats.totalCampaigns"),
      value: campaignItems.length,
      icon: FolderKanban,
    },
    {
      label: t("stats.totalTargets"),
      value: targetCount,
      icon: QrCode,
    },
    {
      label: t("stats.totalScans"),
      value: scanCount,
      icon: ScanLine,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            {t("title")}
          </h1>
          <p className="text-sm text-muted-foreground">{t("description")}</p>
        </div>
        <CreateCampaignDialog />
      </div>

      <div className="grid grid-cols-1 divide-y overflow-hidden rounded-xl border bg-card sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="flex items-center justify-between px-5 py-4"
            >
              <div className="space-y-0.5">
                <p className="text-xs font-medium text-muted-foreground">
                  {stat.label}
                </p>
                <p className="text-2xl font-semibold tracking-tight tabular-nums">
                  {stat.value}
                </p>
              </div>
              <div className="flex size-9 items-center justify-center rounded-lg border bg-muted/40 text-muted-foreground">
                <Icon className="size-4" />
              </div>
            </div>
          );
        })}
      </div>

      <CampaignsGrid initialCampaigns={campaignItems} />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <Skeleton className="h-7 w-40" />
              <Skeleton className="h-4 w-72" />
            </div>
            <Skeleton className="h-9 w-32" />
          </div>
          <Skeleton className="h-20 w-full rounded-xl" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-64 rounded-xl" />
            <Skeleton className="h-64 rounded-xl" />
            <Skeleton className="h-64 rounded-xl" />
          </div>
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
