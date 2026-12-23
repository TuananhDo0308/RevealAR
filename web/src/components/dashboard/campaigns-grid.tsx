"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Camera,
  Image as ImageIcon,
  Layers,
  Loader2,
  ScanLine,
  Trash2,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { CampaignCardItem } from "@/types";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LiquidGlassSegmented } from "@/components/ui/liquid-glass-segmented";
import { CreateCampaignDialog } from "./create-campaign-dialog";

export type { CampaignCardItem };

type StatusFilter = "all" | "published" | "draft";

interface CampaignsGridProps {
  initialCampaigns: CampaignCardItem[];
}

export function CampaignsGrid({ initialCampaigns }: CampaignsGridProps) {
  const t = useTranslations("dashboard");
  const tCommon = useTranslations("common");
  const router = useRouter();

  const [items, setItems] = useState<CampaignCardItem[]>(initialCampaigns);
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [deletingId, setDeletingId] = useState<string | null>(null);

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
      <Card className="rounded-3xl border-dashed">
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex size-12 items-center justify-center rounded-2xl bg-muted">
            <ScanLine className="size-6 text-muted-foreground" />
          </div>
          <CardTitle>{t("empty.title")}</CardTitle>
          <CardDescription className="max-w-md">
            {t("empty.description")}
          </CardDescription>
        </CardHeader>
        <CardFooter className="justify-center">
          <CreateCampaignDialog />
        </CardFooter>
      </Card>
    );
  }

  const filtered =
    filter === "all"
      ? items
      : items.filter((item) => item.status === filter);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <LiquidGlassSegmented
          value={filter}
          onChange={setFilter}
          itemWidth={108}
          height={34}
          options={[
            { value: "all", label: t("filters.all") },
            { value: "published", label: t("filters.published") },
            { value: "draft", label: t("filters.draft") },
          ]}
        />
      </div>

      {filtered.length === 0 ? (
        <Card className="rounded-3xl border-dashed py-10 text-center">
          <p className="text-sm text-muted-foreground">
            {t("filters.noMatch")}
          </p>
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((campaign) => (
            <Card
              key={campaign.id}
              className="flex flex-col overflow-hidden rounded-3xl p-2.5 transition-transform duration-200 hover:-translate-y-0.5"
            >
              {/* Concentric inner rounded-2xl thumbnail */}
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-zinc-950 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={campaign.coverImageUrl || "/samples/default-target.svg"}
                  alt={campaign.title}
                  className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                />
                <Badge
                  variant={
                    campaign.status === "published" ? "default" : "secondary"
                  }
                  className="liquid-glass-pill absolute top-2.5 right-2.5 px-2.5 py-0.5 text-[11px]"
                >
                  {t(`status.${campaign.status}`)}
                </Badge>
              </div>

              <CardHeader className="px-2.5 pt-3 pb-1.5">
                <CardTitle className="truncate text-base">
                  {campaign.title}
                </CardTitle>
                <CardDescription className="truncate font-mono text-xs">
                  /s/{campaign.slug}
                </CardDescription>
              </CardHeader>

              <CardContent className="flex-1 px-2.5 pb-3">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Layers className="size-3.5" />
                  <span>
                    {t("targetsCount", { count: campaign.targetsCount })}
                  </span>
                </div>
              </CardContent>

              <CardFooter className="flex items-center justify-between gap-1.5 border-t border-border/60 px-2.5 pt-3 pb-1">
                <Button
                  size="sm"
                  className="flex-1"
                  render={<Link href={`/studio/${campaign.id}`} />}
                >
                  {t("openStudio")}
                </Button>

                {campaign.status === "published" ? (
                  <>
                    <Button
                      size="icon-sm"
                      variant="outline"
                      title={`/s/${campaign.slug}`}
                      render={
                        <Link href={`/s/${campaign.slug}`} target="_blank" />
                      }
                    >
                      <Camera className="size-4" />
                    </Button>
                    <Button
                      size="icon-sm"
                      variant="outline"
                      title={`/g/${campaign.slug}`}
                      render={
                        <Link href={`/g/${campaign.slug}`} target="_blank" />
                      }
                    >
                      <ImageIcon className="size-4" />
                    </Button>
                  </>
                ) : null}

                <AlertDialog>
                  <AlertDialogTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        disabled={deletingId === campaign.id}
                        title={tCommon("delete")}
                      />
                    }
                  >
                    {deletingId === campaign.id ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Trash2 className="size-4 text-destructive" />
                    )}
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        {t("deleteConfirmTitle")}
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        {t("deleteConfirmDescription")}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>
                        {tCommon("cancel")}
                      </AlertDialogCancel>
                      <AlertDialogAction
                        variant="destructive"
                        onClick={() => handleDelete(campaign.id)}
                      >
                        {tCommon("delete")}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
