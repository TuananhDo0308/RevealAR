"use client";

import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

interface UnsavedChangesDialogProps {
  open: boolean;
  saving: boolean;
  onOpenChange: (open: boolean) => void;
  onSaveAndExit: () => Promise<void>;
  onDiscardAndExit: () => void;
}

export function UnsavedChangesDialog({
  open,
  saving,
  onOpenChange,
  onSaveAndExit,
  onDiscardAndExit,
}: UnsavedChangesDialogProps) {
  const t = useTranslations("studio.unsavedDialog");

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-[420px] gap-4 p-5 sm:!max-w-[420px]">
        <AlertDialogHeader className="place-items-start gap-1.5 text-left">
          <AlertDialogTitle className="text-[15px] font-semibold tracking-tight">
            {t("title")}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-[13px] leading-relaxed text-muted-foreground">
            {t("description")}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter className="-mx-5 -mb-5 flex-row items-center justify-between gap-2 border-t border-border bg-muted/40 px-5 py-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={saving}
            onClick={onDiscardAndExit}
            className="h-8 px-2.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            {t("discard")}
          </Button>
          <div className="flex items-center gap-2">
            <AlertDialogCancel size="sm" disabled={saving} className="h-8 text-xs">
              {t("stay")}
            </AlertDialogCancel>
            <Button
              type="button"
              size="sm"
              disabled={saving}
              onClick={onSaveAndExit}
              className="h-8 bg-[#0d99ff] px-3 text-xs font-medium text-white hover:bg-[#0b87e3]"
            >
              {saving ? <Loader2 className="size-3.5 animate-spin" /> : null}
              {t("saveAndExit")}
            </Button>
          </div>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
