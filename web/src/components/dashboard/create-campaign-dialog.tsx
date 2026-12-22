"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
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
}

export function CreateCampaignDialog({
  variant = "default",
}: CreateCampaignDialogProps) {
  const t = useTranslations("dashboard");
  const tDialog = useTranslations("dashboard.createDialog");
  const tCommon = useTranslations("common");
  const tRoot = useTranslations();
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [theme, setTheme] = useState<ThemePreset>("visionos");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
        }),
      });

      if (!res.ok) {
        setError(tDialog("error"));
        return;
      }

      const data = (await res.json()) as { campaign: { id: string } };
      setOpen(false);
      router.push(`/studio/${data.campaign.id}`);
      router.refresh();
    } catch {
      setError(tDialog("error"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant={variant} />}>
        <Plus className="size-4" />
        {t("createCampaign")}
      </DialogTrigger>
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
            <div className="grid grid-cols-2 gap-2.5">
              {STUDIO_TEMPLATES.map((tpl) => {
                const selected = theme === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setTheme(tpl.id)}
                    className={`rounded-lg border p-2 text-left transition-all ${
                      selected
                        ? "border-primary ring-2 ring-primary/20"
                        : "hover:border-muted-foreground/40"
                    }`}
                  >
                    <div
                      className="mb-1.5 flex h-10 items-center justify-between rounded px-2.5 text-xs font-semibold"
                      style={{
                        background: tpl.previewBg,
                        color: tpl.previewText,
                        border: `1px solid ${tpl.previewBorder}`,
                      }}
                    >
                      <span className="truncate">{tRoot(tpl.nameKey)}</span>
                      <span
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: tpl.accentColor }}
                      />
                    </div>
                    <p className="line-clamp-2 text-[11px] leading-snug text-muted-foreground">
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
