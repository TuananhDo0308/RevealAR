"use client";

import { AlertTriangle, Loader2, Save } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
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
      <AlertDialogContent className="sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-amber-500/15 text-amber-400">
            <AlertTriangle className="size-5" />
          </AlertDialogMedia>
          <AlertDialogTitle>{t("title")}</AlertDialogTitle>
          <AlertDialogDescription>{t("description")}</AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter className="gap-2 sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={saving}
            onClick={onDiscardAndExit}
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            {t("discard")}
          </Button>
          <div className="flex items-center gap-2">
            <AlertDialogCancel size="sm" disabled={saving}>
              {t("stay")}
            </AlertDialogCancel>
            <Button
              type="button"
              size="sm"
              disabled={saving}
              onClick={onSaveAndExit}
              className="bg-[#2f7cf6] text-white hover:bg-[#2563eb]"
            >
              {saving ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Save className="size-3.5" />
              )}
              {t("saveAndExit")}
            </Button>
          </div>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
