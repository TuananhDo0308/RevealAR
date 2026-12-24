"use client";

import Link from "next/link";
import { ArrowRight, Plus, ScanLine } from "lucide-react";
import { useTranslations } from "next-intl";
import type { CampaignCardItem, SidebarUser, ThemePreset } from "@/types";
import { STUDIO_TEMPLATES } from "@/features/studio/templates";
import { Button } from "@/components/ui/button";
import { useRelativeUpdatedLabel } from "./campaign-card";

interface DashboardHomeViewProps {
  user: SidebarUser;
  campaigns: CampaignCardItem[];
  nowMs: number;
  onCreateWithTheme: (theme: ThemePreset) => void;
  onViewAllFiles: () => void;
  onViewTemplates: () => void;
}

function RecentHomeRow({
  campaign,
  nowMs,
}: {
  campaign: CampaignCardItem;
  nowMs: number;
}) {
  const relativeUpdated = useRelativeUpdatedLabel(campaign.updatedAt, nowMs);

  return (
    <Link
      href={`/studio/${campaign.id}`}
      className="group flex items-center justify-between gap-4 rounded-lg px-2.5 py-2 transition-colors hover:bg-muted/70"
    >
      <div className="flex min-w-0 items-center gap-3">
        <div className="relative h-7 w-10 shrink-0 overflow-hidden rounded border border-border bg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={campaign.coverImageUrl || "/samples/default-target.svg"}
            alt={campaign.title}
            className="h-full w-full object-cover"
          />
        </div>
        <span className="truncate text-[13px] font-medium text-foreground">
          {campaign.title}
        </span>
      </div>

      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
        {relativeUpdated}
      </span>
    </Link>
  );
}

export function DashboardHomeView({
  user,
  campaigns,
  nowMs,
  onCreateWithTheme,
  onViewAllFiles,
  onViewTemplates,
}: DashboardHomeViewProps) {
  const t = useTranslations("dashboard");
  const tRoot = useTranslations();

  const recentCampaigns = [...campaigns]
    .sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    )
    .slice(0, 6);

  const quickTemplates = STUDIO_TEMPLATES.slice(0, 5);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col pt-10 pb-16 sm:pt-20">
      {/* Spline-style Welcome Heading */}
      <h1 className="text-2xl font-medium tracking-tight text-foreground sm:text-[26px]">
        {t("home.welcomeBack", { name: user.name })}
      </h1>

      {/* RECENTS Section (Matching Spline Home Screenshot) */}
      <section className="mt-9">
        <div className="mb-2 flex items-center justify-between px-2.5">
          <span className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
            {t("home.recents")}
          </span>
          {campaigns.length > 0 ? (
            <button
              type="button"
              onClick={onViewAllFiles}
              className="inline-flex items-center gap-1 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
            >
              <span>{t("home.viewAll")}</span>
              <ArrowRight className="size-3" />
            </button>
          ) : null}
        </div>

        {recentCampaigns.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border px-6 py-12 text-center">
            <ScanLine className="mb-2.5 size-5 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">
              {t("empty.title")}
            </p>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              {t("empty.description")}
            </p>
            <Button
              size="sm"
              onClick={() => onCreateWithTheme("visionos")}
              className="mt-4 bg-[#0d99ff] text-white hover:bg-[#0b87e3]"
            >
              <Plus className="size-3.5" />
              {t("createCampaign")}
            </Button>
          </div>
        ) : (
          <div className="space-y-0.5">
            {recentCampaigns.map((cmp) => (
              <RecentHomeRow key={cmp.id} campaign={cmp} nowMs={nowMs} />
            ))}
          </div>
        )}
      </section>

      {/* Subtle Quick-Start Template Chips */}
      <section className="mt-10 border-t border-border pt-6">
        <div className="mb-3 flex items-center justify-between px-1">
          <span className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
            {t("home.startFromTemplate")}
          </span>
          <button
            type="button"
            onClick={onViewTemplates}
            className="text-[11px] text-muted-foreground transition-colors hover:text-foreground"
          >
            {t("seeMoreTemplates")}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {quickTemplates.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => onCreateWithTheme(tpl.id)}
              className="inline-flex h-8 items-center gap-2 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:border-foreground/25 hover:bg-muted/60"
            >
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: tpl.accentColor }}
              />
              <span>{tRoot(tpl.nameKey)}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
