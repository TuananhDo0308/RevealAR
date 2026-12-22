import { Suspense } from "react";
import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { ScanLine } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { db } from "@/db";
import { campaigns, targets } from "@/db/schema";
import { DesktopGallery } from "@/features/ar/desktop-gallery";
import { Button } from "@/components/ui/button";

async function GalleryLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [{ slug }, tScanner] = await Promise.all([
    params,
    getTranslations("scanner"),
  ]);

  const [campaign] = await db
    .select()
    .from(campaigns)
    .where(eq(campaigns.slug, slug));

  if (!campaign) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-950 px-6 text-center text-white">
        <ScanLine className="mb-3 size-10 text-zinc-400" />
        <h1 className="text-xl font-semibold">{tScanner("notFoundTitle")}</h1>
        <p className="mt-2 max-w-md text-sm text-zinc-400">
          {tScanner("notFoundDescription")}
        </p>
        <Button
          variant="secondary"
          className="mt-6"
          render={<Link href="/" />}
        >
          {tScanner("backHome")}
        </Button>
      </div>
    );
  }

  const campaignTargets = await db
    .select()
    .from(targets)
    .where(eq(targets.campaignId, campaign.id))
    .orderBy(asc(targets.targetIndex));

  return <DesktopGallery campaign={campaign} targets={campaignTargets} />;
}

export default function PublicGalleryPage({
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
      <GalleryLoader params={params} />
    </Suspense>
  );
}
