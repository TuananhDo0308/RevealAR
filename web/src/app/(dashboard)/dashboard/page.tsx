import { Suspense } from "react";
import { headers } from "next/headers";
import { asc, count, desc, eq, inArray } from "drizzle-orm";
import { Layers, QrCode, ScanLine } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { db, isDatabaseConfigured } from "@/db";
import { campaigns, scanEvents, targets } from "@/db/schema";
import { auth } from "@/lib/auth";
import {
  CampaignsGrid,
  type CampaignCardItem,
} from "@/components/dashboard/campaigns-grid";
import { CreateCampaignDialog } from "@/components/dashboard/create-campaign-dialog";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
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

  const storageMode = process.env.BLOB_READ_WRITE_TOKEN
    ? t("storage.vercelBlob")
    : t("storage.local");

  const stats = [
    {
      label: t("stats.totalCampaigns"),
      value: campaignItems.length,
      icon: Layers,
      iconClass: "bg-blue-500/12 text-blue-600 dark:bg-blue-400/15 dark:text-blue-400",
    },
    {
      label: t("stats.totalTargets"),
      value: targetCount,
      icon: QrCode,
      iconClass: "bg-violet-500/12 text-violet-600 dark:bg-violet-400/15 dark:text-violet-400",
    },
    {
      label: t("stats.totalScans"),
      value: scanCount,
      icon: ScanLine,
      iconClass: "bg-emerald-500/12 text-emerald-600 dark:bg-emerald-400/15 dark:text-emerald-400",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">{t("description")}</p>
        </div>
        <div className="flex items-center gap-2.5">
          <Badge
            variant="outline"
            className="liquid-glass-pill h-8 px-3 text-xs font-medium"
          >
            {storageMode}
          </Badge>
          <CreateCampaignDialog />
        </div>
      </div>

      {/* Compact Jewel-Like Apple Spatial KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card
              key={stat.label}
              className="flex flex-row items-center justify-between rounded-3xl p-5"
            >
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  {stat.label}
                </p>
                <p className="tabular-nums text-3xl font-semibold tracking-tight">
                  {stat.value}
                </p>
              </div>
              <div
                className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ${stat.iconClass}`}
              >
                <Icon className="size-5" />
              </div>
            </Card>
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
        <div className="mx-auto max-w-6xl space-y-5">
          <Skeleton className="h-10 w-52 rounded-full" />
          <div className="grid gap-4 sm:grid-cols-3">
            <Skeleton className="h-24 rounded-3xl" />
            <Skeleton className="h-24 rounded-3xl" />
            <Skeleton className="h-24 rounded-3xl" />
          </div>
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
