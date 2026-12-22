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
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {t("title")}
          </h1>
          <p className="text-sm text-muted-foreground">{t("description")}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline">{storageMode}</Badge>
          <CreateCampaignDialog />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t("stats.totalCampaigns")}
            </CardTitle>
            <Layers className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{campaignItems.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t("stats.totalTargets")}
            </CardTitle>
            <QrCode className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{targetCount}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t("stats.totalScans")}
            </CardTitle>
            <ScanLine className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{scanCount}</div>
          </CardContent>
        </Card>
      </div>

      <CampaignsGrid initialCampaigns={campaignItems} />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl space-y-4">
          <Skeleton className="h-8 w-48" />
          <div className="grid gap-4 sm:grid-cols-3">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
