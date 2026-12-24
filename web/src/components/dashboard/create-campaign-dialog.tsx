"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, PenTool, Plus, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { getTargetStarterById } from "@/constants/target-designer";
import type { ThemePreset } from "@/db/schema";
import { STUDIO_TEMPLATES } from "@/features/studio/templates";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface CreateCampaignDialogProps {
  variant?: "default" | "outline";
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  defaultTheme?: ThemePreset;
  defaultTargetStarterId?: string | null;
  hideTrigger?: boolean;
}

export function CreateCampaignDialog({
  variant = "default",
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  defaultTheme = "visionos",
  defaultTargetStarterId = null,
  hideTrigger = false,
}: CreateCampaignDialogProps) {
  const t = useTranslations("dashboard");
  const tDialog = useTranslations("dashboard.createDialog");
  const tCommon = useTranslations("common");
  const tRoot = useTranslations();
  const router = useRouter();

  const [internalOpen, setInternalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [themeOverride, setThemeOverride] = useState<ThemePreset | null>(null);
  const [clearedTargetStarter, setClearedTargetStarter] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const theme = themeOverride ?? defaultTheme;
  const activeTargetStarterId = clearedTargetStarter
    ? null
    : defaultTargetStarterId;
  const activeTargetStarter = getTargetStarterById(activeTargetStarterId);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = (next: boolean) => {
    if (!next) {
      setThemeOverride(null);
      setClearedTargetStarter(false);
    }
    if (isControlled) {
      controlledOnOpenChange?.(next);
    } else {
      setInternalOpen(next);
    }
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || undefined,
          theme,
          targetStarterId: activeTargetStarterId || undefined,
        }),
      });

      if (!res.ok) {
        setError(tDialog("error"));
        return;
      }

      const data = (await res.json()) as { campaign: { id: string } };
      setOpen(false);
      const nextUrl = activeTargetStarterId
        ? `/studio/${data.campaign.id}?mode=target`
        : `/studio/${data.campaign.id}`;
      router.push(nextUrl);
      router.refresh();
    } catch {
      setError(tDialog("error"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!hideTrigger ? (
        <DialogTrigger render={<Button variant={variant} size="sm" />}>
          <Plus className="size-4" />
          {t("createCampaign")}
        </DialogTrigger>
      ) : null}
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{tDialog("title")}</DialogTitle>
          <DialogDescription>{tDialog("description")}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          {activeTargetStarter ? (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-[#0d99ff]/35 bg-[#0d99ff]/8 px-3 py-2 text-xs">
              <div className="flex min-w-0 items-center gap-2">
                <PenTool className="size-3.5 shrink-0 text-[#0d99ff]" />
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">
                    {tRoot(activeTargetStarter.nameKey)}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {tDialog("targetTemplateAttached")}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setClearedTargetStarter(true)}
                className="flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-3" />
              </button>
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="new-cmp-title">{tDialog("nameLabel")}</Label>
            <Input
              id="new-cmp-title"
              placeholder={tDialog("namePlaceholder")}
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={submitting}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="new-cmp-desc">{tDialog("descriptionLabel")}</Label>
            <Textarea
              id="new-cmp-desc"
              rows={2}
              placeholder={tDialog("descriptionPlaceholder")}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={submitting}
            />
          </div>

          <div className="space-y-2">
            <Label>{tDialog("templateLabel")}</Label>
            <div className="grid max-h-60 grid-cols-2 gap-2 overflow-y-auto pr-1">
              {STUDIO_TEMPLATES.map((tpl) => {
                const selected = theme === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setThemeOverride(tpl.id)}
                    className={`rounded-lg border p-2 text-left transition-all ${
                      selected
                        ? "border-[#0d99ff] ring-1 ring-[#0d99ff]/30"
                        : "border-border hover:border-foreground/30"
                    }`}
                  >
                    <div
                      className="mb-1.5 flex h-9 items-center justify-between rounded px-2.5 text-xs font-semibold"
                      style={{
                        background: tpl.previewBg,
                        color: tpl.previewText,
                        border: `1px solid ${tpl.previewBorder}`,
                      }}
                    >
                      <span className="truncate">{tRoot(tpl.nameKey)}</span>
                      <span
                        className="size-2 shrink-0 rounded-full"
                        style={{ backgroundColor: tpl.accentColor }}
                      />
                    </div>
                    <p className="line-clamp-1 text-[11px] leading-snug text-muted-foreground">
                      {tRoot(tpl.descriptionKey)}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={submitting}
            >
              {tCommon("cancel")}
            </Button>
            <Button type="submit" disabled={submitting || !title.trim()}>
              {submitting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : null}
              {submitting ? tDialog("creating") : tDialog("submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
