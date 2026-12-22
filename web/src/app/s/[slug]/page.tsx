import { Suspense } from "react";
import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { ScanLine } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { db } from "@/db";
import { campaigns, targets } from "@/db/schema";
import { ARScanner } from "@/features/ar/ar-scanner";
import { Button } from "@/components/ui/button";

async function ScannerLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [{ slug }, t] = await Promise.all([
    params,
    getTranslations("scanner"),
  ]);

  const [campaign] = await db
    .select()
    .from(campaigns)
    .where(eq(campaigns.slug, slug));

  if (!campaign || campaign.status !== "published" || !campaign.mindFileUrl) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-950 px-6 text-center text-white">
        <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-white/10">
          <ScanLine className="size-7 text-zinc-300" />
        </div>
        <h1 className="text-xl font-semibold">{t("notFoundTitle")}</h1>
        <p className="mt-2 max-w-md text-sm text-zinc-400">
          {t("notFoundDescription")}
        </p>
        <Button
          variant="secondary"
          className="mt-6"
          render={<Link href="/" />}
        >
          {t("backHome")}
        </Button>
      </div>
    );
  }

  const campaignTargets = await db
    .select()
    .from(targets)
    .where(eq(targets.campaignId, campaign.id))
    .orderBy(asc(targets.targetIndex));

  return <ARScanner campaign={campaign} targets={campaignTargets} />;
}

export default function PublicScannerPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex h-dvh w-screen items-center justify-center bg-zinc-950 text-white">
          <ScanLine className="size-8 animate-pulse text-zinc-400" />
        </div>
      }
    >
      <ScannerLoader params={params} />
    </Suspense>
  );
}
