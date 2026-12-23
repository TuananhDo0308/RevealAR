"use client";

import { useRef } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Loader2,
  Upload,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { CampaignFontFamily, CtaActionType, SpatialBlock } from "@/types";
import { Button } from "@/components/ui/button";
import { ColorPicker } from "@/components/ui/color-picker";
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
import { cn } from "@/lib/utils";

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

  const isCtaLike =
    block.type === "cta" || block.type === "button" || block.type === "social";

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

      {/* Freeform Text Block — Full Figma Typography */}
      {block.type === "text" ? (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs">{t("freeText")}</Label>
            <Textarea
              rows={3}
              className="text-xs"
              value={block.content.text ?? ""}
              onChange={(e) => updateContent({ text: e.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">{t("fontFamily")}</Label>
            <Select
              value={block.style.fontFamily ?? "sans"}
              onValueChange={(val) =>
                updateStyle({ fontFamily: val as CampaignFontFamily }, true)
              }
            >
              <SelectTrigger className="h-8 w-full text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sans">Be Vietnam Pro</SelectItem>
                <SelectItem value="heading">Plus Jakarta Sans</SelectItem>
                <SelectItem value="serif">Classic Serif</SelectItem>
                <SelectItem value="mono">JetBrains Mono</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label className="text-xs">{t("fontWeight")}</Label>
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
                <SelectTrigger className="h-8 w-full text-xs">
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
              <Label className="text-xs">{t("textAlign")}</Label>
              <div className="grid h-8 grid-cols-3 gap-0.5 rounded-md border border-white/[0.08] bg-white/[0.03] p-0.5">
                {(
                  [
                    { id: "left", icon: AlignLeft },
                    { id: "center", icon: AlignCenter },
                    { id: "right", icon: AlignRight },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = (block.style.textAlign ?? "center") === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => updateStyle({ textAlign: item.id }, true)}
                      className={cn(
                        "flex items-center justify-center rounded transition-colors",
                        active
                          ? "bg-[#2f7cf6] text-white"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <Icon className="size-3.5" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <Label className="text-xs">{t("fontSize")}</Label>
              <span className="font-mono text-muted-foreground">
                {block.style.fontSize ?? 20}px
              </span>
            </div>
            <Slider
              min={10}
              max={56}
              step={1}
              value={[block.style.fontSize ?? 20]}
              onValueChange={(val) => {
                const v = typeof val === "number" ? val : (val[0] ?? 20);
                updateStyle({ fontSize: v });
              }}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <Label className="text-[11px] text-muted-foreground">
                  {t("lineHeight")}
                </Label>
                <span className="font-mono text-muted-foreground">
                  {(block.style.lineHeight ?? 1.3).toFixed(2)}
                </span>
              </div>
              <Slider
                min={0.9}
                max={2.2}
                step={0.05}
                value={[block.style.lineHeight ?? 1.3]}
                onValueChange={(val) => {
                  const v = typeof val === "number" ? val : (val[0] ?? 1.3);
                  updateStyle({ lineHeight: v });
                }}
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <Label className="text-[11px] text-muted-foreground">
                  {t("letterSpacing")}
                </Label>
                <span className="font-mono text-muted-foreground">
                  {block.style.letterSpacing ?? 0}px
                </span>
              </div>
              <Slider
                min={-2}
                max={8}
                step={0.5}
                value={[block.style.letterSpacing ?? 0]}
                onValueChange={(val) => {
                  const v = typeof val === "number" ? val : (val[0] ?? 0);
                  updateStyle({ letterSpacing: v });
                }}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">{t("textColor")}</Label>
            <ColorPicker
              value={block.style.textColor || "#ffffff"}
              onChange={(hex) => updateStyle({ textColor: hex })}
            />
          </div>
        </div>
      ) : null}

      {/* Price Card Block */}
      {block.type === "price" ? (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label className="text-xs">{t("price")}</Label>
              <Input
                className="h-8 text-xs"
                value={block.content.price ?? ""}
                onChange={(e) => updateContent({ price: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t("originalPrice")}</Label>
              <Input
                className="h-8 text-xs"
                value={block.content.originalPrice ?? ""}
                onChange={(e) =>
                  updateContent({ originalPrice: e.target.value })
                }
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">{t("badgeText")}</Label>
            <Input
              className="h-8 text-xs"
              value={block.content.badgeText ?? ""}
              onChange={(e) => updateContent({ badgeText: e.target.value })}
            />
          </div>
        </div>
      ) : null}

      {/* Rating Block */}
      {block.type === "rating" ? (
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1.5">
            <Label className="text-xs">{t("rating")}</Label>
            <Input
              type="number"
              min={1}
              max={5}
              step={0.1}
              className="h-8 text-xs"
              value={block.content.rating ?? 4.9}
              onChange={(e) => {
                const parsed = Number.parseFloat(e.target.value);
                if (!Number.isNaN(parsed)) {
                  updateContent({ rating: Math.max(1, Math.min(5, parsed)) });
                }
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">{t("reviewCount")}</Label>
            <Input
              className="h-8 text-xs"
              value={block.content.reviewCount ?? ""}
              onChange={(e) => updateContent({ reviewCount: e.target.value })}
            />
          </div>
        </div>
      ) : null}

      {/* Stats / KPI Block */}
      {block.type === "stats" ? (
        <div className="space-y-2.5">
          <div className="space-y-1.5">
            <Label className="text-xs">{t("statValue")}</Label>
            <Input
              className="h-8 text-xs"
              value={block.content.statValue ?? ""}
              onChange={(e) => updateContent({ statValue: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">{t("statLabel")}</Label>
            <Input
              className="h-8 text-xs"
              value={block.content.statLabel ?? ""}
              onChange={(e) => updateContent({ statLabel: e.target.value })}
            />
          </div>
        </div>
      ) : null}

      {/* Audio Duration */}
      {block.type === "audio" ? (
        <div className="space-y-1.5">
          <Label className="text-xs">{t("audioDuration")}</Label>
          <Input
            className="h-8 text-xs"
            value={block.content.audioDuration ?? ""}
            onChange={(e) => updateContent({ audioDuration: e.target.value })}
          />
        </div>
      ) : null}

      {/* Badge Block */}
      {block.type === "badge" ? (
        <div className="space-y-1.5">
          <Label className="text-xs">{t("badgeText")}</Label>
          <Input
            className="h-8 text-xs"
            value={block.content.badgeText ?? ""}
            onChange={(e) => updateContent({ badgeText: e.target.value })}
          />
        </div>
      ) : null}

      {/* Image / Video Poster Upload */}
      {block.type === "image" || block.type === "video" ? (
        <div className="space-y-2.5">
          {block.type === "video" ? (
            <div className="space-y-1.5">
              <Label className="text-xs">{t("videoUrl")}</Label>
              <Input
                className="h-8 text-xs"
                placeholder="https://.../demo.mp4"
                value={block.content.videoUrl ?? ""}
                onChange={(e) => updateContent({ videoUrl: e.target.value })}
              />
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label className="text-xs">
              {block.type === "video" ? t("videoPoster") : t("imageUrl")}
            </Label>
            <Input
              className="h-8 text-xs"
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
            size="sm"
            className="h-8 w-full text-xs"
            disabled={uploading}
            onClick={() => blockFileRef.current?.click()}
          >
            {uploading ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Upload className="size-3.5" />
            )}
            {t("uploadBlockImage")}
          </Button>
        </div>
      ) : null}

      {block.type === "title" ||
      block.type === "info" ||
      block.type === "cta" ||
      block.type === "video" ||
      block.type === "audio" ||
      block.type === "price" ||
      block.type === "social" ? (
        <div className="space-y-1.5">
          <Label className="text-xs">{t("title")}</Label>
          <Input
            className="h-8 text-xs"
            value={block.content.title ?? ""}
            onChange={(e) => updateContent({ title: e.target.value })}
          />
        </div>
      ) : null}

      {block.type === "title" || block.type === "audio" ? (
        <div className="space-y-1.5">
          <Label className="text-xs">{t("subtitle")}</Label>
          <Input
            className="h-8 text-xs"
            value={block.content.subtitle ?? ""}
            onChange={(e) => updateContent({ subtitle: e.target.value })}
          />
        </div>
      ) : null}

      {block.type === "info" || block.type === "cta" ? (
        <div className="space-y-1.5">
          <Label className="text-xs">{t("body")}</Label>
          <Textarea
            rows={3}
            className="text-xs"
            value={block.content.body ?? ""}
            onChange={(e) => updateContent({ body: e.target.value })}
          />
        </div>
      ) : null}

      {block.type === "info" ? (
        <div className="space-y-1.5">
          <Label className="text-xs">{t("bullets")}</Label>
          <Textarea
            rows={4}
            className="text-xs"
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
          <div className="space-y-1.5">
            <Label className="text-xs">{t("ctaLabel")}</Label>
            <Input
              className="h-8 text-xs"
              value={block.content.ctaLabel ?? ""}
              onChange={(e) => updateContent({ ctaLabel: e.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">{t("ctaType")}</Label>
            <Select
              value={block.content.ctaType ?? "url"}
              onValueChange={(value) =>
                updateContent({ ctaType: value as CtaActionType }, true)
              }
            >
              <SelectTrigger className="h-8 w-full text-xs">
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

          <div className="space-y-1.5">
            <Label className="text-xs">{t("ctaUrl")}</Label>
            <Input
              className="h-8 text-xs"
              value={block.content.ctaUrl ?? ""}
              onChange={(e) => updateContent({ ctaUrl: e.target.value })}
            />
          </div>
        </>
      ) : null}
    </div>
  );
}
