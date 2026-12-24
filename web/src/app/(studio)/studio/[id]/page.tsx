import { Suspense } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { campaigns, targets } from "@/db/schema";
import { auth } from "@/lib/auth";
import { StudioWorkspace } from "@/features/studio/studio-workspace";
import { Skeleton } from "@/components/ui/skeleton";
import type { StudioViewMode } from "@/types";

async function StudioLoader({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mode?: string }>;
}) {
  const [{ id: campaignId }, query, session] = await Promise.all([
    params,
    searchParams,
    auth.api.getSession({
      headers: await headers(),
    }),
  ]);

  if (!session?.user) {
    redirect("/login");
  }

  const [campaign] = await db
    .select()
    .from(campaigns)
    .where(
      and(eq(campaigns.id, campaignId), eq(campaigns.userId, session.user.id))
    );

  if (!campaign) {
    notFound();
  }

  const campaignTargets = await db
    .select()
    .from(targets)
    .where(eq(targets.campaignId, campaign.id))
    .orderBy(asc(targets.targetIndex));

  const initialViewMode: StudioViewMode =
    query.mode === "target" ||
    query.mode === "2d" ||
    query.mode === "3d" ||
    query.mode === "preview"
      ? query.mode
      : "2d";

  return (
    <StudioWorkspace
      initialCampaign={campaign}
      initialTargets={campaignTargets}
      initialViewMode={initialViewMode}
    />
  );
}

export default function StudioPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mode?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen w-screen items-center justify-center p-8">
          <div className="w-full max-w-lg space-y-3">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-64 w-full" />
          </div>
        </div>
      }
    >
      <StudioLoader params={params} searchParams={searchParams} />
    </Suspense>
  );
}
