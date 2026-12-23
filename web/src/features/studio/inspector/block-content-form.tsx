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
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

interface BlockContentFormProps {
  block: SpatialBlock;
  uploading: boolean;
  hideHeaderFields?: boolean;
  onUpdateBlock: (
    id: string,
    patch: Partial<SpatialBlock>,
    commitHistory?: boolean,
  ) => void;
  onUploadBlockImage: (blockId: string, file: File) => void;
}

export function BlockContentForm({
  block,
  uploading,
  hideHeaderFields = false,
  onUpdateBlock,
  onUploadBlockImage,
}: BlockContentFormProps) {
  const t = useTranslations("studio.inspector");
  const blockFileRef = useRef<HTMLInputElement>(null);

  const updateContent = (
    patch: Partial<SpatialBlock["content"]>,
    commitHistory = false,
  ) => {
    onUpdateBlock(
      block.id,
      { content: { ...block.content, ...patch } },
      commitHistory,
    );
  };

  const updateStyle = (
    patch: Partial<SpatialBlock["style"]>,
    commitHistory = false,
  ) => {
    onUpdateBlock(
      block.id,
      { style: { ...block.style, ...patch } },
      commitHistory,
    );
  };

  const isCtaLike = block.type === "cta" || block.type === "button";

  return (
    <div className="space-y-3 px-3.5 pb-4">
      {!hideHeaderFields ? (
        <>
          <div className="space-y-2">
            <Label htmlFor="blk-label">{t("blockLabel")}</Label>
            <Input
              id="blk-label"
              value={block.label}
              onChange={(e) =>
                onUpdateBlock(block.id, { label: e.target.value })
              }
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
        </>
      ) : null}

      {/* Freeform Text Block Controls */}
      {block.type === "text" ? (
        <div className="space-y-3.5">
          <div className="space-y-2">
            <Label>{t("freeText")}</Label>
            <Textarea
              rows={3}
              value={block.content.text ?? ""}
              onChange={(e) => updateContent({ text: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <Label>{t("fontSize")}</Label>
              <span className="font-mono text-muted-foreground">
                {block.style.fontSize ?? 20}px
              </span>
            </div>
            <Slider
              min={12}
              max={48}
              step={1}
              value={[block.style.fontSize ?? 20]}
              onValueChange={(val) => {
                const v = typeof val === "number" ? val : (val[0] ?? 20);
                updateStyle({ fontSize: v });
              }}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label>{t("fontWeight")}</Label>
              <Select
                value={block.style.fontWeight ?? "bold"}
                onValueChange={(val) =>
                  updateStyle(
                    {
                      fontWeight: val as NonNullable<
                        SpatialBlock["style"]["fontWeight"]
                      >,
                    },
                    true,
                  )
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="normal">Regular</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="semibold">Semibold</SelectItem>
                  <SelectItem value="bold">Bold</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>{t("textAlign")}</Label>
              <Select
                value={block.style.textAlign ?? "center"}
                onValueChange={(val) =>
                  updateStyle(
                    {
                      textAlign: val as NonNullable<
                        SpatialBlock["style"]["textAlign"]
                      >,
                    },
                    true,
                  )
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="left">Trái</SelectItem>
                  <SelectItem value="center">Giữa</SelectItem>
                  <SelectItem value="right">Phải</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>{t("textColor")}</Label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={block.style.textColor || "#ffffff"}
                onChange={(e) => updateStyle({ textColor: e.target.value })}
                className="h-8 w-10 cursor-pointer rounded border bg-transparent p-0.5"
              />
              <Input
                value={block.style.textColor || "#ffffff"}
                onChange={(e) => updateStyle({ textColor: e.target.value })}
                className="font-mono text-xs"
              />
            </div>
          </div>
        </div>
      ) : null}

      {/* Badge Block */}
      {block.type === "badge" ? (
        <div className="space-y-2">
          <Label>{t("badgeText")}</Label>
          <Input
            value={block.content.badgeText ?? ""}
            onChange={(e) => updateContent({ badgeText: e.target.value })}
          />
        </div>
      ) : null}

      {/* Image / Video Poster Upload */}
      {block.type === "image" || block.type === "video" ? (
        <div className="space-y-3">
          {block.type === "video" ? (
            <div className="space-y-2">
              <Label>{t("videoUrl")}</Label>
              <Input
                placeholder="https://.../demo.mp4"
                value={block.content.videoUrl ?? ""}
                onChange={(e) => updateContent({ videoUrl: e.target.value })}
              />
            </div>
          ) : null}

          <div className="space-y-2">
            <Label>
              {block.type === "video" ? t("videoPoster") : t("imageUrl")}
            </Label>
            <Input
              value={block.content.imageUrl ?? ""}
              onChange={(e) => updateContent({ imageUrl: e.target.value })}
            />
          </div>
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
      block.type === "cta" ||
      block.type === "card" ||
      block.type === "video" ? (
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

      {block.type === "info" ||
      block.type === "cta" ||
      block.type === "card" ? (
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

      {isCtaLike ? (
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
