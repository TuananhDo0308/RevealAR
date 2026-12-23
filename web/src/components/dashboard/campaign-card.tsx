"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Camera,
  Check,
  Copy,
  Image as ImageIcon,
  Layers,
  Loader2,
  MoreHorizontal,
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
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface CampaignCardProps {
  campaign: CampaignCardItem;
  viewMode: "grid" | "list";
  deleting: boolean;
  onDelete: (id: string) => void;
}

function formatUpdatedDate(dateValue: Date | string): string {
  const date = typeof dateValue === "string" ? new Date(dateValue) : dateValue;
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

export function CampaignCard({
  campaign,
  viewMode,
  deleting,
  onDelete,
}: CampaignCardProps) {
  const t = useTranslations("dashboard");
  const tCommon = useTranslations("common");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const isPublished = campaign.status === "published";
  const studioHref = `/studio/${campaign.id}`;
  const scannerHref = `/s/${campaign.slug}`;
  const galleryHref = `/g/${campaign.slug}`;
  const updatedLabel = formatUpdatedDate(campaign.updatedAt);

  async function handleCopyLink() {
    const url = `${window.location.origin}${scannerHref}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  }

  const statusPill = (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium",
        isPublished
          ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          : "border-border bg-muted text-muted-foreground",
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          isPublished ? "bg-emerald-500" : "bg-muted-foreground/60",
        )}
      />
      {t(`status.${campaign.status}`)}
    </span>
  );

  const actionsMenu = (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              className="size-8 shrink-0 text-muted-foreground hover:text-foreground"
              aria-label={t("actions.more")}
              disabled={deleting}
            />
          }
        >
          {deleting ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <MoreHorizontal className="size-4" />
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem render={<Link href={studioHref} />}>
            <ArrowUpRight className="size-4" />
            {t("actions.openStudio")}
          </DropdownMenuItem>
          {isPublished ? (
            <>
              <DropdownMenuItem
                render={<Link href={scannerHref} target="_blank" />}
              >
                <Camera className="size-4" />
                {t("actions.openCamera")}
              </DropdownMenuItem>
              <DropdownMenuItem
                render={<Link href={galleryHref} target="_blank" />}
              >
                <ImageIcon className="size-4" />
                {t("actions.openGallery")}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleCopyLink}>
                {copied ? (
                  <Check className="size-4 text-emerald-600" />
                ) : (
                  <Copy className="size-4" />
                )}
                {copied ? t("actions.copied") : t("actions.copyLink")}
              </DropdownMenuItem>
            </>
          ) : null}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onClick={() => setConfirmOpen(true)}
          >
            <Trash2 className="size-4" />
            {tCommon("delete")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteConfirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("deleteConfirmDescription")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tCommon("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => onDelete(campaign.id)}
            >
              {tCommon("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );

  if (viewMode === "list") {
    return (
      <div className="group flex items-center gap-4 px-4 py-3 transition-colors hover:bg-muted/40">
        <Link
          href={studioHref}
          className="relative h-12 w-20 shrink-0 overflow-hidden rounded-md border bg-zinc-950"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={campaign.coverImageUrl || "/samples/default-target.svg"}
            alt={campaign.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5">
            <Link
              href={studioHref}
              className="truncate text-sm font-semibold hover:underline"
            >
              {campaign.title}
            </Link>
            {statusPill}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
            <span className="truncate font-mono">{scannerHref}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <Layers className="size-3" />
              {t("targetsCount", { count: campaign.targetsCount })}
            </span>
            {updatedLabel ? (
              <>
                <span className="hidden sm:inline">·</span>
                <span className="hidden sm:inline">
                  {t("updatedAt", { date: updatedLabel })}
                </span>
              </>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant="outline"
            className="hidden sm:inline-flex"
            render={<Link href={studioHref} />}
          >
            {t("openStudio")}
          </Button>
          {actionsMenu}
        </div>
      </div>
    );
  }

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border bg-card transition-all duration-200 hover:border-foreground/20 hover:shadow-sm">
      <Link
        href={studioHref}
        className="relative block aspect-[16/10] w-full overflow-hidden border-b bg-zinc-950"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={campaign.coverImageUrl || "/samples/default-target.svg"}
          alt={campaign.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
        <div className="pointer-events-none absolute right-2.5 bottom-2.5 inline-flex translate-y-1 items-center gap-1 rounded-md bg-background/95 px-2.5 py-1 text-xs font-medium text-foreground opacity-0 shadow-sm transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
          {t("openStudio")}
          <ArrowUpRight className="size-3.5" />
        </div>
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 space-y-0.5">
            <Link
              href={studioHref}
              className="block truncate text-sm font-semibold tracking-tight hover:underline"
            >
              {campaign.title}
            </Link>
            <p className="truncate font-mono text-xs text-muted-foreground">
              {scannerHref}
            </p>
          </div>
          {actionsMenu}
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 border-t pt-3">
          {statusPill}
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Layers className="size-3.5" />
              {t("targetsCount", { count: campaign.targetsCount })}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
