"use client";

import { useRef } from "react";
import { Loader2, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import type { CtaActionType, SpatialBlock } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

interface BlockContentFormProps {
  block: SpatialBlock;
  uploading: boolean;
  onUpdateBlock: (
    id: string,
    patch: Partial<SpatialBlock>,
    commitHistory?: boolean
  ) => void;
  onUploadBlockImage: (blockId: string, file: File) => void;
}

export function BlockContentForm({
  block,
  uploading,
  onUpdateBlock,
  onUploadBlockImage,
}: BlockContentFormProps) {
  const t = useTranslations("studio.inspector");
  const blockFileRef = useRef<HTMLInputElement>(null);

  const updateContent = (
    patch: Partial<SpatialBlock["content"]>,
    commitHistory = false
  ) => {
    onUpdateBlock(
      block.id,
      { content: { ...block.content, ...patch } },
      commitHistory
    );
  };

  return (
    <div className="space-y-4 p-4">
      <div className="space-y-2">
        <Label htmlFor="blk-label">{t("blockLabel")}</Label>
        <Input
          id="blk-label"
          value={block.label}
          onChange={(e) => onUpdateBlock(block.id, { label: e.target.value })}
        />
      </div>

      <div className="flex items-center justify-between">
        <Label>{t("visible")}</Label>
        <Switch
          checked={block.visible}
          onCheckedChange={(checked) =>
            onUpdateBlock(block.id, { visible: checked }, true)
          }
        />
      </div>

      <Separator />

      {block.type === "badge" ? (
        <div className="space-y-2">
          <Label>{t("badgeText")}</Label>
          <Input
            value={block.content.badgeText ?? ""}
            onChange={(e) => updateContent({ badgeText: e.target.value })}
          />
        </div>
      ) : null}

      {block.type === "image" ? (
        <div className="space-y-3">
          <Label>{t("imageUrl")}</Label>
          <Input
            value={block.content.imageUrl ?? ""}
            onChange={(e) => updateContent({ imageUrl: e.target.value })}
          />
          <input
            ref={blockFileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUploadBlockImage(block.id, file);
              e.target.value = "";
            }}
          />
          <Button
            variant="outline"
            className="w-full"
            disabled={uploading}
            onClick={() => blockFileRef.current?.click()}
          >
            {uploading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Upload className="size-4" />
            )}
            {t("uploadBlockImage")}
          </Button>
        </div>
      ) : null}

      {block.type === "title" ||
      block.type === "info" ||
      block.type === "cta" ? (
        <div className="space-y-2">
          <Label>{t("title")}</Label>
          <Input
            value={block.content.title ?? ""}
            onChange={(e) => updateContent({ title: e.target.value })}
          />
        </div>
      ) : null}

      {block.type === "title" ? (
        <div className="space-y-2">
          <Label>{t("subtitle")}</Label>
          <Input
            value={block.content.subtitle ?? ""}
            onChange={(e) => updateContent({ subtitle: e.target.value })}
          />
        </div>
      ) : null}

      {block.type === "info" || block.type === "cta" ? (
        <div className="space-y-2">
          <Label>{t("body")}</Label>
          <Textarea
            rows={3}
            value={block.content.body ?? ""}
            onChange={(e) => updateContent({ body: e.target.value })}
          />
        </div>
      ) : null}

      {block.type === "info" ? (
        <div className="space-y-2">
          <Label>{t("bullets")}</Label>
          <Textarea
            rows={4}
            value={(block.content.bullets ?? []).join("\n")}
            onChange={(e) =>
              updateContent({
                bullets: e.target.value
                  .split("\n")
                  .map((line) => line.trim())
                  .filter(Boolean),
              })
            }
          />
        </div>
      ) : null}

      {block.type === "cta" ? (
        <>
          <div className="space-y-2">
            <Label>{t("ctaLabel")}</Label>
            <Input
              value={block.content.ctaLabel ?? ""}
              onChange={(e) => updateContent({ ctaLabel: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label>{t("ctaType")}</Label>
            <Select
              value={block.content.ctaType ?? "url"}
              onValueChange={(value) =>
                updateContent({ ctaType: value as CtaActionType }, true)
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="url">{t("ctaTypes.url")}</SelectItem>
                <SelectItem value="maps">{t("ctaTypes.maps")}</SelectItem>
                <SelectItem value="phone">{t("ctaTypes.phone")}</SelectItem>
                <SelectItem value="zalo">{t("ctaTypes.zalo")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>{t("ctaUrl")}</Label>
            <Input
              value={block.content.ctaUrl ?? ""}
              onChange={(e) => updateContent({ ctaUrl: e.target.value })}
            />
          </div>
        </>
      ) : null}
    </div>
  );
}
