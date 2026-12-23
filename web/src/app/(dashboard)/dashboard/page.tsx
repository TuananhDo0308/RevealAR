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
    <div className="mx-auto w-full max-w-6xl space-y-7 px-4 pt-4 pb-12 md:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight">
            {t("title")}
          </h1>
          <p className="text-sm text-muted-foreground">{t("description")}</p>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="liquid-glass-pill inline-flex h-9 items-center gap-2 px-3.5 text-xs font-medium text-muted-foreground">
            <span className="size-1.5 rounded-full bg-emerald-400" />
            {storageMode}
          </span>
          <CreateCampaignDialog />
        </div>
      </div>

      {/* Unified Monochrome Liquid Glass Metrics Strip */}
      <Card className="grid divide-y divide-border/70 rounded-3xl p-0 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="flex items-center justify-between px-6 py-5"
            >
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  {stat.label}
                </p>
                <p className="tabular-nums text-3xl font-semibold tracking-tight">
                  {stat.value}
                </p>
              </div>
              <span className="flex size-10 items-center justify-center rounded-2xl border border-border bg-muted/60 text-muted-foreground">
                <Icon className="size-4" />
              </span>
            </div>
          );
        })}
      </Card>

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
          <Skeleton className="h-24 w-full rounded-3xl" />
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
