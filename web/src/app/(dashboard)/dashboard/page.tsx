import { Suspense } from "react";
import { headers } from "next/headers";
import { count, eq } from "drizzle-orm";
import { Layers, Plus, QrCode, ScanLine } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { db, isDatabaseConfigured } from "@/db";
import { campaigns, scanEvents, targets } from "@/db/schema";
import { auth } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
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

  let campaignCount = 0;
  let targetCount = 0;
  let scanCount = 0;

  if (session?.user && isDatabaseConfigured()) {
    try {
      const userCampaigns = await db
        .select({ id: campaigns.id })
        .from(campaigns)
        .where(eq(campaigns.userId, session.user.id));

      campaignCount = userCampaigns.length;

      if (campaignCount > 0) {
        const [{ value: tCount }] = await db
          .select({ value: count() })
          .from(targets)
          .innerJoin(campaigns, eq(targets.campaignId, campaigns.id))
          .where(eq(campaigns.userId, session.user.id));
        targetCount = Number(tCount ?? 0);

        const [{ value: sCount }] = await db
          .select({ value: count() })
          .from(scanEvents)
          .innerJoin(campaigns, eq(scanEvents.campaignId, campaigns.id))
          .where(eq(campaigns.userId, session.user.id));
        scanCount = Number(sCount ?? 0);
      }
    } catch {
      // Tables may not be pushed yet; render 0s gracefully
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
          <Button disabled title={t("createCampaignTooltip")}>
            <Plus className="size-4" />
            {t("createCampaign")}
          </Button>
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
            <div className="text-2xl font-bold">{campaignCount}</div>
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

      <Card className="border-dashed">
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex size-12 items-center justify-center rounded-full bg-muted">
            <ScanLine className="size-6 text-muted-foreground" />
          </div>
          <CardTitle>{t("empty.title")}</CardTitle>
          <CardDescription className="max-w-md">
            {t("empty.description")}
          </CardDescription>
        </CardHeader>
      </Card>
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
