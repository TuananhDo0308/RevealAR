"use client";

import { useRef } from "react";
import { Loader2, Trash2, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Campaign, SpatialBlock, Target } from "@/db/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

interface InspectorPanelProps {
  campaign: Campaign;
  activeTarget: Target | null;
  selectedBlock: SpatialBlock | null;
  uploading: boolean;
  onUpdateCampaign: (patch: Partial<Campaign>) => void;
  onUpdateTarget: (patch: Partial<Target>) => void;
  onUploadTargetImage: (file: File) => void;
  onUploadBlockImage: (blockId: string, file: File) => void;
  onUpdateBlock: (
    id: string,
    patch: Partial<SpatialBlock>,
    commitHistory?: boolean
  ) => void;
  onDeleteBlock: (id: string) => void;
}

function sliderNum(val: number | readonly number[]): number {
  return typeof val === "number" ? val : (val[0] ?? 0);
}

export function InspectorPanel({
  campaign,
  activeTarget,
  selectedBlock,
  uploading,
  onUpdateCampaign,
  onUpdateTarget,
  onUploadTargetImage,
  onUploadBlockImage,
  onUpdateBlock,
  onDeleteBlock,
}: InspectorPanelProps) {
  const t = useTranslations("studio.inspector");
  const tCommon = useTranslations("common");
  const tTargets = useTranslations("studio.targets");

  const targetFileRef = useRef<HTMLInputElement>(null);
  const blockFileRef = useRef<HTMLInputElement>(null);

  if (!selectedBlock) {
    return (
      <aside className="flex w-80 shrink-0 flex-col border-l bg-background">
        <div className="border-b px-4 py-3">
          <h2 className="text-sm font-semibold">{t("campaignTitle")}</h2>
        </div>
        <ScrollArea className="flex-1">
          <div className="space-y-5 p-4">
            <div className="space-y-2">
              <Label htmlFor="cmp-name">{t("campaignName")}</Label>
              <Input
                id="cmp-name"
                value={campaign.title}
                onChange={(e) => onUpdateCampaign({ title: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="cmp-slug">{t("campaignSlug")}</Label>
              <Input
                id="cmp-slug"
                value={campaign.slug}
                onChange={(e) =>
                  onUpdateCampaign({
                    slug: e.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9-]/g, ""),
                  })
                }
              />
              <p className="text-[11px] text-muted-foreground">
                /s/{campaign.slug}
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
              <div className="space-y-0.5">
                <Label className="text-xs font-medium">{t("antiJitter")}</Label>
                <p className="text-[11px] text-muted-foreground">
                  {t("antiJitterHint")}
                </p>
              </div>
              <Switch
                checked={campaign.settings.enableAntiJitter}
                onCheckedChange={(checked) =>
                  onUpdateCampaign({
                    settings: {
                      ...campaign.settings,
                      enableAntiJitter: checked,
                    },
                  })
                }
              />
            </div>

            {activeTarget ? (
              <>
                <Separator />
                <div className="space-y-3">
                  <Label htmlFor="tgt-name">{tTargets("targetName")}</Label>
                  <Input
                    id="tgt-name"
                    value={activeTarget.name}
                    onChange={(e) => onUpdateTarget({ name: e.target.value })}
                  />

                  <input
                    ref={targetFileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) onUploadTargetImage(file);
                      e.target.value = "";
                    }}
                  />
                  <Button
                    variant="outline"
                    className="w-full"
                    disabled={uploading}
                    onClick={() => targetFileRef.current?.click()}
                  >
                    {uploading ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Upload className="size-4" />
                    )}
                    {tTargets("replaceImage")}
                  </Button>
                </div>
              </>
            ) : null}
          </div>
        </ScrollArea>
      </aside>
    );
  }

  return (
    <aside className="flex w-80 shrink-0 flex-col border-l bg-background">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <h2 className="truncate text-sm font-semibold">{t("blockSettings")}</h2>
        <Button
          variant="ghost"
          size="icon-xs"
          title={tCommon("delete")}
          onClick={() => onDeleteBlock(selectedBlock.id)}
        >
          <Trash2 className="size-3.5 text-destructive" />
        </Button>
      </div>

      <Tabs defaultValue="content" className="flex flex-1 flex-col overflow-hidden">
        <div className="border-b px-4 py-2">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="content">{t("contentTab")}</TabsTrigger>
            <TabsTrigger value="spatial">{t("spatialTab")}</TabsTrigger>
          </TabsList>
        </div>

        <ScrollArea className="flex-1">
          <TabsContent value="content" className="mt-0 space-y-4 p-4">
            <div className="space-y-2">
              <Label htmlFor="blk-label">{t("blockLabel")}</Label>
              <Input
                id="blk-label"
                value={selectedBlock.label}
                onChange={(e) =>
                  onUpdateBlock(selectedBlock.id, { label: e.target.value })
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <Label>{t("visible")}</Label>
              <Switch
                checked={selectedBlock.visible}
                onCheckedChange={(checked) =>
                  onUpdateBlock(selectedBlock.id, { visible: checked }, true)
                }
              />
            </div>

            <Separator />

            {selectedBlock.type === "badge" ? (
              <div className="space-y-2">
                <Label>{t("badgeText")}</Label>
                <Input
                  value={selectedBlock.content.badgeText ?? ""}
                  onChange={(e) =>
                    onUpdateBlock(selectedBlock.id, {
                      content: {
                        ...selectedBlock.content,
                        badgeText: e.target.value,
                      },
                    })
                  }
                />
              </div>
            ) : null}

            {selectedBlock.type === "image" ? (
              <div className="space-y-3">
                <Label>{t("imageUrl")}</Label>
                <Input
                  value={selectedBlock.content.imageUrl ?? ""}
                  onChange={(e) =>
                    onUpdateBlock(selectedBlock.id, {
                      content: {
                        ...selectedBlock.content,
                        imageUrl: e.target.value,
                      },
                    })
                  }
                />
                <input
                  ref={blockFileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onUploadBlockImage(selectedBlock.id, file);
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

            {selectedBlock.type === "title" ||
            selectedBlock.type === "info" ||
            selectedBlock.type === "cta" ? (
              <div className="space-y-2">
                <Label>{t("title")}</Label>
                <Input
                  value={selectedBlock.content.title ?? ""}
                  onChange={(e) =>
                    onUpdateBlock(selectedBlock.id, {
                      content: {
                        ...selectedBlock.content,
                        title: e.target.value,
                      },
                    })
                  }
                />
              </div>
            ) : null}

            {selectedBlock.type === "title" ? (
              <div className="space-y-2">
                <Label>{t("subtitle")}</Label>
                <Input
                  value={selectedBlock.content.subtitle ?? ""}
                  onChange={(e) =>
                    onUpdateBlock(selectedBlock.id, {
                      content: {
                        ...selectedBlock.content,
                        subtitle: e.target.value,
                      },
                    })
                  }
                />
              </div>
            ) : null}

            {selectedBlock.type === "info" || selectedBlock.type === "cta" ? (
              <div className="space-y-2">
                <Label>{t("body")}</Label>
                <Textarea
                  rows={3}
                  value={selectedBlock.content.body ?? ""}
                  onChange={(e) =>
                    onUpdateBlock(selectedBlock.id, {
                      content: {
                        ...selectedBlock.content,
                        body: e.target.value,
                      },
                    })
                  }
                />
              </div>
            ) : null}

            {selectedBlock.type === "info" ? (
              <div className="space-y-2">
                <Label>{t("bullets")}</Label>
                <Textarea
                  rows={4}
                  value={(selectedBlock.content.bullets ?? []).join("\n")}
                  onChange={(e) =>
                    onUpdateBlock(selectedBlock.id, {
                      content: {
                        ...selectedBlock.content,
                        bullets: e.target.value
                          .split("\n")
                          .map((line) => line.trim())
                          .filter(Boolean),
                      },
                    })
                  }
                />
              </div>
            ) : null}

            {selectedBlock.type === "cta" ? (
              <>
                <div className="space-y-2">
                  <Label>{t("ctaLabel")}</Label>
                  <Input
                    value={selectedBlock.content.ctaLabel ?? ""}
                    onChange={(e) =>
                      onUpdateBlock(selectedBlock.id, {
                        content: {
                          ...selectedBlock.content,
                          ctaLabel: e.target.value,
                        },
                      })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label>{t("ctaType")}</Label>
                  <Select
                    value={selectedBlock.content.ctaType ?? "url"}
                    onValueChange={(value) =>
                      onUpdateBlock(
                        selectedBlock.id,
                        {
                          content: {
                            ...selectedBlock.content,
                            ctaType: value as "url" | "maps" | "phone" | "zalo",
                          },
                        },
                        true
                      )
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="url">{t("ctaTypes.url")}</SelectItem>
                      <SelectItem value="maps">{t("ctaTypes.maps")}</SelectItem>
                      <SelectItem value="phone">
                        {t("ctaTypes.phone")}
                      </SelectItem>
                      <SelectItem value="zalo">{t("ctaTypes.zalo")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>{t("ctaUrl")}</Label>
                  <Input
                    value={selectedBlock.content.ctaUrl ?? ""}
                    onChange={(e) =>
                      onUpdateBlock(selectedBlock.id, {
                        content: {
                          ...selectedBlock.content,
                          ctaUrl: e.target.value,
                        },
                      })
                    }
                  />
                </div>
              </>
            ) : null}
          </TabsContent>

          <TabsContent value="spatial" className="mt-0 space-y-4 p-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <Label className="text-xs">{t("posX")}</Label>
                  <span className="font-mono text-muted-foreground">
                    {selectedBlock.x.toFixed(2)}
                  </span>
                </div>
                <Slider
                  min={-1.5}
                  max={1.5}
                  step={0.02}
                  value={[selectedBlock.x]}
                  onValueChange={(v) =>
                    onUpdateBlock(selectedBlock.id, { x: sliderNum(v) })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <Label className="text-xs">{t("posY")}</Label>
                  <span className="font-mono text-muted-foreground">
                    {selectedBlock.y.toFixed(2)}
                  </span>
                </div>
                <Slider
                  min={-1.2}
                  max={1.2}
                  step={0.02}
                  value={[selectedBlock.y]}
                  onValueChange={(v) =>
                    onUpdateBlock(selectedBlock.id, { y: sliderNum(v) })
                  }
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <Label className="text-xs">{t("posZ")}</Label>
                <span className="font-mono text-muted-foreground">
                  {selectedBlock.z.toFixed(2)}m
                </span>
              </div>
              <Slider
                min={0}
                max={0.25}
                step={0.01}
                value={[selectedBlock.z]}
                onValueChange={(v) =>
                  onUpdateBlock(selectedBlock.id, { z: sliderNum(v) })
                }
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <Label className="text-xs">{t("width")}</Label>
                  <span className="font-mono text-muted-foreground">
                    {selectedBlock.width.toFixed(2)}
                  </span>
                </div>
                <Slider
                  min={0.2}
                  max={1.6}
                  step={0.02}
                  value={[selectedBlock.width]}
                  onValueChange={(v) =>
                    onUpdateBlock(selectedBlock.id, { width: sliderNum(v) })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <Label className="text-xs">{t("height")}</Label>
                  <span className="font-mono text-muted-foreground">
                    {selectedBlock.height.toFixed(2)}
                  </span>
                </div>
                <Slider
                  min={0.1}
                  max={1.2}
                  step={0.02}
                  value={[selectedBlock.height]}
                  onValueChange={(v) =>
                    onUpdateBlock(selectedBlock.id, { height: sliderNum(v) })
                  }
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <Label className="text-xs">{t("rotationY")}</Label>
                <span className="font-mono text-muted-foreground">
                  {selectedBlock.rotationY}°
                </span>
              </div>
              <Slider
                min={-45}
                max={45}
                step={1}
                value={[selectedBlock.rotationY]}
                onValueChange={(v) =>
                  onUpdateBlock(selectedBlock.id, { rotationY: sliderNum(v) })
                }
              />
            </div>

            <Separator />

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <Label className="text-xs">{t("borderRadius")}</Label>
                <span className="font-mono text-muted-foreground">
                  {selectedBlock.style.borderRadius ?? 16}px
                </span>
              </div>
              <Slider
                min={0}
                max={32}
                step={2}
                value={[selectedBlock.style.borderRadius ?? 16]}
                onValueChange={(v) =>
                  onUpdateBlock(selectedBlock.id, {
                    style: {
                      ...selectedBlock.style,
                      borderRadius: sliderNum(v),
                    },
                  })
                }
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <Label className="text-xs">{t("opacity")}</Label>
                <span className="font-mono text-muted-foreground">
                  {Math.round((selectedBlock.style.opacity ?? 0.94) * 100)}%
                </span>
              </div>
              <Slider
                min={0.4}
                max={1}
                step={0.02}
                value={[selectedBlock.style.opacity ?? 0.94]}
                onValueChange={(v) =>
                  onUpdateBlock(selectedBlock.id, {
                    style: {
                      ...selectedBlock.style,
                      opacity: sliderNum(v),
                    },
                  })
                }
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs">{t("blockAccent")}</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  className="h-8 w-10 cursor-pointer rounded border bg-transparent p-0.5"
                  value={
                    selectedBlock.style.accentColor ||
                    campaign.settings.accentColor
                  }
                  onChange={(e) =>
                    onUpdateBlock(selectedBlock.id, {
                      style: {
                        ...selectedBlock.style,
                        accentColor: e.target.value,
                      },
                    })
                  }
                />
                <Input
                  value={
                    selectedBlock.style.accentColor ||
                    campaign.settings.accentColor
                  }
                  onChange={(e) =>
                    onUpdateBlock(selectedBlock.id, {
                      style: {
                        ...selectedBlock.style,
                        accentColor: e.target.value,
                      },
                    })
                  }
                />
              </div>
            </div>
          </TabsContent>
        </ScrollArea>
      </Tabs>
    </aside>
  );
}
