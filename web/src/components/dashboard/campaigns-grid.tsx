"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { LayoutGrid, List, ScanLine, Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import type { CampaignCardItem } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { CampaignCard } from "./campaign-card";
import { CreateCampaignDialog } from "./create-campaign-dialog";

export type { CampaignCardItem };

type StatusFilter = "all" | "published" | "draft";
type ViewMode = "grid" | "list";

interface CampaignsGridProps {
  initialCampaigns: CampaignCardItem[];
}

export function CampaignsGrid({ initialCampaigns }: CampaignsGridProps) {
  const t = useTranslations("dashboard");
  const router = useRouter();

  const [items, setItems] = useState<CampaignCardItem[]>(initialCampaigns);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");

  const counts = useMemo(
    () => ({
      all: items.length,
      published: items.filter((c) => c.status === "published").length,
      draft: items.filter((c) => c.status === "draft").length,
    }),
    [items],
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q)
      );
    });
  }, [items, searchQuery, statusFilter]);

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/campaigns/${id}`, { method: "DELETE" });
      if (res.ok) {
        setItems((prev) => prev.filter((item) => item.id !== id));
        router.refresh();
      }
    } finally {
      setDeletingId(null);
    }
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-card px-6 py-16 text-center">
        <div className="mb-4 flex size-12 items-center justify-center rounded-xl border bg-muted/50">
          <ScanLine className="size-5 text-muted-foreground" />
        </div>
        <h2 className="text-base font-semibold">{t("empty.title")}</h2>
        <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
          {t("empty.description")}
        </p>
        <div className="mt-6">
          <CreateCampaignDialog />
        </div>
      </div>
    );
  }

  const filterTabs: { id: StatusFilter; label: string; count: number }[] = [
    { id: "all", label: t("filters.all"), count: counts.all },
    {
      id: "published",
      label: t("filters.published"),
      count: counts.published,
    },
    { id: "draft", label: t("filters.draft"), count: counts.draft },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t("searchPlaceholder")}
            className="h-9 bg-background pr-8 pl-9"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
              aria-label={t("clearFilters")}
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border bg-background p-0.5">
            {filterTabs.map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                    active
                      ? "bg-muted text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0 text-[10px] tabular-nums",
                      active
                        ? "bg-background text-foreground"
                        : "bg-muted/70 text-muted-foreground",
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-center rounded-lg border bg-background p-0.5">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setViewMode("grid")}
              aria-label={t("view.grid")}
              title={t("view.grid")}
              className={cn(
                "size-7",
                viewMode === "grid"
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground",
              )}
            >
              <LayoutGrid className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setViewMode("list")}
              aria-label={t("view.list")}
              title={t("view.list")}
              className={cn(
                "size-7",
                viewMode === "list"
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground",
              )}
            >
              <List className="size-3.5" />
            </Button>
          </div>
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-card px-6 py-12 text-center">
          <p className="text-sm font-medium">{t("noResults.title")}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {t("noResults.description")}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => {
              setSearchQuery("");
              setStatusFilter("all");
            }}
          >
            {t("clearFilters")}
          </Button>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((campaign) => (
            <CampaignCard
              key={campaign.id}
              campaign={campaign}
              viewMode="grid"
              deleting={deletingId === campaign.id}
              onDelete={handleDelete}
            />
          ))}
        </div>
      ) : (
        <div className="divide-y overflow-hidden rounded-xl border bg-card">
          {filteredItems.map((campaign) => (
            <CampaignCard
              key={campaign.id}
              campaign={campaign}
              viewMode="list"
              deleting={deletingId === campaign.id}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
