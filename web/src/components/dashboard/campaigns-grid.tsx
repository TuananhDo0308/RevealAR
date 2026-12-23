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
import { Button } from "@/components/ui/button";
import {
  Card,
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
      <Card className="rounded-3xl border-dashed py-8">
        <CardHeader className="items-center text-center">
          <div className="mb-3 flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <ScanLine className="size-7" />
          </div>
          <CardTitle className="text-lg">{t("empty.title")}</CardTitle>
          <CardDescription className="max-w-md">
            {t("empty.description")}
          </CardDescription>
        </CardHeader>
        <CardFooter className="justify-center pt-2">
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
          itemWidth={112}
          height={38}
          options={[
            { value: "all", label: t("filters.all") },
            { value: "published", label: t("filters.published") },
            { value: "draft", label: t("filters.draft") },
          ]}
        />
      </div>

      {filtered.length === 0 ? (
        <Card className="rounded-3xl border-dashed py-12 text-center">
          <p className="text-sm text-muted-foreground">
            {t("filters.noMatch")}
          </p>
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((campaign) => {
            const isPublished = campaign.status === "published";
            return (
              <Card
                key={campaign.id}
                className="group flex flex-col gap-0 overflow-hidden rounded-3xl p-3 transition-all duration-200 hover:-translate-y-1"
              >
                {/* Concentric inner rounded-2xl preview */}
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-zinc-950 shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={campaign.coverImageUrl || "/samples/default-target.svg"}
                    alt={campaign.title}
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/15" />

                  <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-black/45 px-2.5 py-1 text-[11px] font-medium text-white shadow-sm backdrop-blur-xl">
                    <span
                      className={`size-1.5 rounded-full ${
                        isPublished
                          ? "bg-emerald-400 shadow-[0_0_8px_#34d399]"
                          : "bg-amber-300"
                      }`}
                    />
                    {t(`status.${campaign.status}`)}
                  </span>

                  <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/45 px-2.5 py-1 text-[11px] font-medium text-white/90 backdrop-blur-xl">
                    <Layers className="size-3" />
                    {t("targetsCount", { count: campaign.targetsCount })}
                  </span>
                </div>

                {/* Tight, refined typography block */}
                <div className="space-y-0.5 px-1.5 pt-3.5 pb-4">
                  <h3 className="truncate text-base font-semibold tracking-tight text-foreground">
                    {campaign.title}
                  </h3>
                  <p className="truncate font-mono text-xs text-muted-foreground">
                    /s/{campaign.slug}
                  </p>
                </div>

                {/* Spacious Apple Pill Action Bar */}
                <div className="mt-auto flex items-center gap-2 px-1">
                  <Button
                    className="flex-1"
                    render={<Link href={`/studio/${campaign.id}`} />}
                  >
                    {t("openStudio")}
                  </Button>

                  {isPublished ? (
                    <>
                      <Button
                        size="icon"
                        variant="outline"
                        title={`/s/${campaign.slug}`}
                        render={
                          <Link href={`/s/${campaign.slug}`} target="_blank" />
                        }
                      >
                        <Camera className="size-4" />
                      </Button>
                      <Button
                        size="icon"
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
                          variant="outline"
                          size="icon"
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
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
