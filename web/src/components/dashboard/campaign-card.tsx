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
} from "@/components/ui/alert-dialog";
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
  nowMs: number;
  onDelete: (id: string) => void;
}

export function useRelativeUpdatedLabel(
  dateValue: Date | string,
  nowMs: number,
): string {
  const tRel = useTranslations("dashboard.relativeTime");
  const date = typeof dateValue === "string" ? new Date(dateValue) : dateValue;
  if (Number.isNaN(date.getTime())) return "";

  const diffMs = Math.max(0, nowMs - date.getTime());
  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 1) return tRel("justNow");
  if (diffMin < 60) return tRel("minutesAgo", { count: diffMin });

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return tRel("hoursAgo", { count: diffHours });

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return tRel("daysAgo", { count: diffDays });

  const formatted = new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
  return tRel("onDate", { date: formatted });
}

export function CampaignCard({
  campaign,
  viewMode,
  deleting,
  nowMs,
  onDelete,
}: CampaignCardProps) {
  const t = useTranslations("dashboard");
  const tCommon = useTranslations("common");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const isPublished = campaign.status === "published";
  const studioHref = `/studio/${campaign.id}`;
  const scannerHref = `/scan/${campaign.slug}`;
  const galleryHref = `/gallery/${campaign.slug}`;
  const relativeUpdated = useRelativeUpdatedLabel(campaign.updatedAt, nowMs);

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

  const actionsMenu = (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <button
              type="button"
              aria-label={t("actions.more")}
              disabled={deleting}
              className={cn(
                "flex size-7 items-center justify-center rounded-md transition-all",
                viewMode === "grid"
                  ? "border border-white/15 bg-black/65 text-white opacity-0 backdrop-blur-sm group-hover:opacity-100 data-[popup-open]:opacity-100"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            />
          }
        >
          {deleting ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <MoreHorizontal className="size-3.5" />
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
                  <Check className="size-4 text-emerald-500" />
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
      <div className="group flex items-center gap-3.5 rounded-lg px-2.5 py-2 transition-colors hover:bg-muted/60">
        <Link
          href={studioHref}
          className="relative h-10 w-16 shrink-0 overflow-hidden rounded-md border border-border bg-muted"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={campaign.coverImageUrl || "/samples/default-target.svg"}
            alt={campaign.title}
            className="h-full w-full object-cover"
          />
        </Link>

        <div className="min-w-0 flex-1">
          <Link
            href={studioHref}
            className="block truncate text-[13px] font-medium text-foreground hover:underline"
          >
            {campaign.title}
          </Link>
          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground">
            <span>{relativeUpdated}</span>
            <span>·</span>
            <span>{t("targetsCount", { count: campaign.targetsCount })}</span>
          </div>
        </div>

        <span
          className={cn(
            "hidden items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] sm:inline-flex",
            isPublished
              ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
              : "border-border bg-muted/50 text-muted-foreground",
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

        {actionsMenu}
      </div>
    );
  }

  // Unified Figma Recents Card (thumbnail stage + bottom name & icon bar inside card border)
  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors duration-150 hover:border-foreground/25">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted/70 dark:bg-[#141416]">
        <Link href={studioHref} className="block h-full w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={campaign.coverImageUrl || "/samples/default-target.svg"}
            alt={campaign.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </Link>

        {/* Top-right hover actions menu */}
        <div className="absolute top-2 right-2">{actionsMenu}</div>
      </div>

      {/* Bottom Metadata Strip Inside Card (Exact Figma Recents Footer) */}
      <div className="flex items-center gap-2.5 border-t border-border bg-card px-3 py-2.5">
        <span
          title={t(`status.${campaign.status}`)}
          className={cn(
            "flex size-6 shrink-0 items-center justify-center rounded-md",
            isPublished
              ? "bg-[#0d99ff] text-white"
              : "border border-border bg-muted text-muted-foreground",
          )}
        >
          {isPublished ? (
            <ScanLine className="size-3.5" />
          ) : (
            <Layers className="size-3.5" />
          )}
        </span>

        <div className="min-w-0 flex-1">
          <Link
            href={studioHref}
            className="block truncate text-[13px] font-medium leading-tight text-foreground hover:underline"
          >
            {campaign.title}
          </Link>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
            {relativeUpdated}
          </p>
        </div>
      </div>
    </div>
  );
}
