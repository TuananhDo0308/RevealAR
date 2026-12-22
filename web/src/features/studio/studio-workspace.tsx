"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Box,
  Copy,
  Download,
  Eye,
  EyeOff,
  Grid3X3,
  ImagePlus,
  Layers,
  Loader2,
  MousePointerClick,
  Palette,
  Plus,
  Redo2,
  Save,
  Tag,
  Trash2,
  Type,
  Undo2,
  ZoomIn,
  ZoomOut,
  FileText,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type {
  Campaign,
  SpatialBlock,
  SpatialBlockType,
  Target,
  ThemePreset,
} from "@/db/schema";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InspectorPanel } from "./inspector-panel";
import { SpatialCanvas } from "./spatial-canvas";
import { PublishDialog } from "@/features/ar/publish-dialog";
import {
  createBlockByType,
  generateBlockId,
  getTemplateById,
  STUDIO_TEMPLATES,
} from "./templates";

interface StudioWorkspaceProps {
  initialCampaign: Campaign;
  initialTargets: Target[];
}

const BLOCK_CATALOG: Array<{
  type: SpatialBlockType;
  icon: typeof Type;
}> = [
  { type: "title", icon: Type },
  { type: "info", icon: FileText },
  { type: "cta", icon: MousePointerClick },
  { type: "badge", icon: Tag },
  { type: "image", icon: ImagePlus },
];

function getImageAspectRatio(file: File): Promise<number> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 1.5);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(1.5);
    };
    img.src = url;
  });
}

export function StudioWorkspace({
  initialCampaign,
  initialTargets,
}: StudioWorkspaceProps) {
  const t = useTranslations("studio");
  const tCommon = useTranslations("common");
  const tRoot = useTranslations();

  const [campaign, setCampaign] = useState<Campaign>(initialCampaign);
  const [targets, setTargets] = useState<Target[]>(initialTargets);
  const [activeTargetId, setActiveTargetId] = useState<string | null>(
    initialTargets[0]?.id ?? null
  );
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);

  const [showGrid, setShowGrid] = useState(true);
  const [preview3d, setPreview3d] = useState(false);
  const [zoom, setZoom] = useState(1);

  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Undo/Redo stack per active target's blocks
  const [history, setHistory] = useState<SpatialBlock[][]>([]);
  const [future, setFuture] = useState<SpatialBlock[][]>([]);

  const addTargetInputRef = useRef<HTMLInputElement>(null);

  const activeTarget =
    targets.find((tgt) => tgt.id === activeTargetId) ?? targets[0] ?? null;

  const blocks = activeTarget?.blocks ?? [];
  const selectedBlock =
    blocks.find((b) => b.id === selectedBlockId) ?? null;

  const setActiveBlocks = useCallback(
    (
      updater: (prev: SpatialBlock[]) => SpatialBlock[],
      recordHistory = true
    ) => {
      if (!activeTarget) return;
      setTargets((prevTargets) =>
        prevTargets.map((tgt) => {
          if (tgt.id !== activeTarget.id) return tgt;
          if (recordHistory) {
            setHistory((h) => [...h.slice(-29), tgt.blocks]);
            setFuture([]);
          }
          return { ...tgt, blocks: updater(tgt.blocks) };
        })
      );
      setDirty(true);
    },
    [activeTarget]
  );

  const handleUndo = useCallback(() => {
    if (!activeTarget || history.length === 0) return;
    const previous = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [activeTarget.blocks, ...f.slice(0, 29)]);
    setTargets((prev) =>
      prev.map((tgt) =>
        tgt.id === activeTarget.id ? { ...tgt, blocks: previous } : tgt
      )
    );
    setDirty(true);
  }, [activeTarget, history]);

  const handleRedo = useCallback(() => {
    if (!activeTarget || future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h.slice(-29), activeTarget.blocks]);
    setTargets((prev) =>
      prev.map((tgt) =>
        tgt.id === activeTarget.id ? { ...tgt, blocks: next } : tgt
      )
    );
    setDirty(true);
  }, [activeTarget, future]);

  // Keyboard shortcuts: Undo / Redo / Delete selected block
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const targetEl = e.target as HTMLElement | null;
      if (
        targetEl &&
        (targetEl.tagName === "INPUT" ||
          targetEl.tagName === "TEXTAREA" ||
          targetEl.isContentEditable)
      ) {
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleRedo, handleUndo]);

  const handleUpdateBlock = useCallback(
    (
      id: string,
      patch: Partial<SpatialBlock>,
      commitHistory = false
    ) => {
      if (Object.keys(patch).length === 0 && commitHistory) {
        if (activeTarget) {
          setHistory((h) => [...h.slice(-29), activeTarget.blocks]);
          setFuture([]);
        }
        return;
      }
      setActiveBlocks(
        (prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)),
        commitHistory
      );
    },
    [activeTarget, setActiveBlocks]
  );

  function handleAddBlock(type: SpatialBlockType) {
    const newBlock = createBlockByType(type, campaign.settings.accentColor);
    setActiveBlocks((prev) => [...prev, newBlock], true);
    setSelectedBlockId(newBlock.id);
  }

  function handleDuplicateBlock(block: SpatialBlock) {
    const copy: SpatialBlock = {
      ...block,
      id: generateBlockId(block.type),
      label: `${block.label} (Copy)`,
      x: Math.round((block.x + 0.08) * 100) / 100,
      y: Math.round((block.y - 0.08) * 100) / 100,
      style: { ...block.style },
      content: {
        ...block.content,
        bullets: block.content.bullets ? [...block.content.bullets] : undefined,
      },
    };
    setActiveBlocks((prev) => [...prev, copy], true);
    setSelectedBlockId(copy.id);
  }

  function handleDeleteBlock(id: string) {
    setActiveBlocks((prev) => prev.filter((b) => b.id !== id), true);
    if (selectedBlockId === id) {
      setSelectedBlockId(null);
    }
  }

  function handleUpdateCampaign(patch: Partial<Campaign>) {
    setCampaign((prev) => ({ ...prev, ...patch }));
    setDirty(true);
  }

  function handleUpdateTarget(patch: Partial<Target>) {
    if (!activeTarget) return;
    setTargets((prev) =>
      prev.map((tgt) => (tgt.id === activeTarget.id ? { ...tgt, ...patch } : tgt))
    );
    setDirty(true);
  }

  function handleSwitchTheme(themeId: ThemePreset, resetLayout = false) {
    const tpl = getTemplateById(themeId);
    handleUpdateCampaign({
      settings: {
        ...campaign.settings,
        theme: tpl.id,
        accentColor: tpl.accentColor,
      },
    });
    if (resetLayout) {
      const nextBlocks = tpl.createStarterBlocks(campaign.title);
      setActiveBlocks(() => nextBlocks, true);
      setSelectedBlockId(null);
    }
  }

  async function uploadFile(file: File, kind: "target-image" | "card-asset") {
    setErrorBanner(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("kind", kind);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        setErrorBanner(t("uploadError"));
        return null;
      }
      const data = (await res.json()) as { url: string };
      return data.url;
    } catch {
      setErrorBanner(t("uploadError"));
      return null;
    } finally {
      setUploading(false);
    }
  }

  async function handleReplaceTargetImage(file: File) {
    if (!activeTarget) return;
    const [url, ratio] = await Promise.all([
      uploadFile(file, "target-image"),
      getImageAspectRatio(file),
    ]);
    if (!url) return;
    handleUpdateTarget({ imageUrl: url, aspectRatio: ratio });
  }

  async function handleAddTarget(file: File) {
    const [url, ratio] = await Promise.all([
      uploadFile(file, "target-image"),
      getImageAspectRatio(file),
    ]);
    if (!url) return;

    try {
      const res = await fetch(`/api/campaigns/${campaign.id}/targets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: file.name.replace(/\.[^.]+$/, "").slice(0, 60) || `Target #${targets.length + 1}`,
          imageUrl: url,
          aspectRatio: ratio,
        }),
      });
      if (!res.ok) {
        setErrorBanner(t("saveError"));
        return;
      }
      const { target } = (await res.json()) as { target: Target };
      setTargets((prev) => [...prev, target]);
      setActiveTargetId(target.id);
      setSelectedBlockId(null);
      setHistory([]);
      setFuture([]);
    } catch {
      setErrorBanner(t("saveError"));
    }
  }

  async function handleDeleteTarget(targetId: string) {
    if (targets.length <= 1) return;
    try {
      const res = await fetch(
        `/api/campaigns/${campaign.id}/targets/${targetId}`,
        { method: "DELETE" }
      );
      if (!res.ok) return;
      const remaining = targets.filter((tgt) => tgt.id !== targetId);
      setTargets(remaining);
      if (activeTargetId === targetId) {
        setActiveTargetId(remaining[0]?.id ?? null);
        setSelectedBlockId(null);
      }
    } catch {
      setErrorBanner(t("saveError"));
    }
  }

  async function handleUploadBlockImage(blockId: string, file: File) {
    const url = await uploadFile(file, "card-asset");
    if (!url) return;
    const targetBlock = blocks.find((b) => b.id === blockId);
    if (!targetBlock) return;
    handleUpdateBlock(
      blockId,
      { content: { ...targetBlock.content, imageUrl: url } },
      true
    );
  }

  async function handleSaveAll(): Promise<boolean> {
    setErrorBanner(null);
    setSaving(true);
    try {
      const campaignRes = await fetch(`/api/campaigns/${campaign.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: campaign.title,
          slug: campaign.slug,
          settings: campaign.settings,
        }),
      });

      if (!campaignRes.ok) {
        setErrorBanner(t("saveError"));
        return false;
      }

      if (activeTarget) {
        const targetRes = await fetch(
          `/api/campaigns/${campaign.id}/targets/${activeTarget.id}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: activeTarget.name,
              imageUrl: activeTarget.imageUrl,
              aspectRatio: activeTarget.aspectRatio,
              blocks: activeTarget.blocks,
            }),
          }
        );

        if (!targetRes.ok) {
          setErrorBanner(t("saveError"));
          return false;
        }
      }

      setDirty(false);
      return true;
    } catch {
      setErrorBanner(t("saveError"));
      return false;
    } finally {
      setSaving(false);
    }
  }

  function handleExportJson() {
    const payload = {
      campaign: {
        id: campaign.id,
        slug: campaign.slug,
        title: campaign.title,
        settings: campaign.settings,
      },
      targets,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${campaign.slug || "revealar"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-background text-foreground">
      {/* Top Studio Toolbar */}
      <header className="flex h-13 shrink-0 items-center justify-between gap-2 border-b px-3">
        <div className="flex min-w-0 items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            render={<Link href="/dashboard" />}
          >
            <ArrowLeft className="size-4" />
            <span className="hidden sm:inline">{t("backToDashboard")}</span>
          </Button>
          <Separator orientation="vertical" className="h-5" />
          <Input
            value={campaign.title}
            onChange={(e) => handleUpdateCampaign({ title: e.target.value })}
            className="h-8 w-44 border-transparent bg-transparent px-2 text-sm font-semibold hover:border-border focus-visible:border-ring sm:w-60"
          />
          <Badge variant={dirty ? "secondary" : "outline"} className="text-[11px]">
            {saving
              ? tCommon("saving")
              : dirty
                ? tCommon("unsaved")
                : tCommon("saved")}
          </Badge>
        </div>

        {/* Center Canvas Controls */}
        <div className="hidden items-center gap-1 md:flex">
          <Button
            variant="ghost"
            size="icon-sm"
            title={t("undo")}
            disabled={history.length === 0}
            onClick={handleUndo}
          >
            <Undo2 className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            title={t("redo")}
            disabled={future.length === 0}
            onClick={handleRedo}
          >
            <Redo2 className="size-4" />
          </Button>
          <Separator orientation="vertical" className="mx-1 h-5" />
          <Button
            variant={showGrid ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setShowGrid((g) => !g)}
          >
            <Grid3X3 className="size-3.5" />
            {t("toggleGrid")}
          </Button>
          <Button
            variant={preview3d ? "default" : "outline"}
            size="sm"
            onClick={() => setPreview3d((p) => !p)}
          >
            <Box className="size-3.5" />
            {preview3d ? t("preview2d") : t("preview3d")}
          </Button>
          <Separator orientation="vertical" className="mx-1 h-5" />
          <Button
            variant="ghost"
            size="icon-sm"
            title={t("zoomOut")}
            onClick={() => setZoom((z) => Math.max(0.5, Math.round((z - 0.1) * 10) / 10))}
          >
            <ZoomOut className="size-4" />
          </Button>
          <button
            type="button"
            title={t("resetZoom")}
            onClick={() => setZoom(1)}
            className="w-11 text-center font-mono text-xs text-muted-foreground hover:text-foreground"
          >
            {Math.round(zoom * 100)}%
          </button>
          <Button
            variant="ghost"
            size="icon-sm"
            title={t("zoomIn")}
            onClick={() => setZoom((z) => Math.min(1.5, Math.round((z + 0.1) * 10) / 10))}
          >
            <ZoomIn className="size-4" />
          </Button>
        </div>

        {/* Right Save, Export & Publish */}
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExportJson}>
            <Download className="size-3.5" />
            <span className="hidden lg:inline">{t("exportJson")}</span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={saving || !dirty}
            onClick={handleSaveAll}
          >
            {saving ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Save className="size-3.5" />
            )}
            {tCommon("save")}
          </Button>
          <PublishDialog
            campaign={campaign}
            targets={targets}
            onSaveBeforePublish={handleSaveAll}
            onPublished={(updated) => setCampaign(updated)}
          />
        </div>
      </header>

      {errorBanner ? (
        <div className="border-b bg-destructive/5 px-4 py-2">
          <Alert variant="destructive" className="py-2">
            <AlertDescription className="text-xs">
              {errorBanner}
            </AlertDescription>
          </Alert>
        </div>
      ) : null}

      {/* Main 3-Column Studio Body */}
      <div className="flex min-h-0 flex-1">
        {/* Left Sidebar: Layers, Add Blocks, Templates */}
        <aside className="flex w-72 shrink-0 flex-col border-r bg-background">
          <Tabs
            defaultValue="layers"
            className="flex flex-1 flex-col overflow-hidden"
          >
            <div className="border-b px-3 py-2">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="layers" className="text-xs">
                  <Layers className="size-3.5" />
                  {t("tabs.layers")}
                </TabsTrigger>
                <TabsTrigger value="blocks" className="text-xs">
                  <Plus className="size-3.5" />
                  {t("tabs.blocks")}
                </TabsTrigger>
                <TabsTrigger value="templates" className="text-xs">
                  <Palette className="size-3.5" />
                  {t("tabs.templates")}
                </TabsTrigger>
              </TabsList>
            </div>

            <ScrollArea className="flex-1">
              {/* Tab 1: Targets & Layers */}
              <TabsContent value="layers" className="mt-0 space-y-4 p-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-muted-foreground">
                      {t("targets.heading", { count: targets.length })}
                    </span>
                    <input
                      ref={addTargetInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleAddTarget(file);
                        e.target.value = "";
                      }}
                    />
                    <Button
                      variant="outline"
                      size="xs"
                      disabled={uploading}
                      onClick={() => addTargetInputRef.current?.click()}
                    >
                      {uploading ? (
                        <Loader2 className="size-3 animate-spin" />
                      ) : (
                        <Plus className="size-3" />
                      )}
                      {t("targets.addTarget")}
                    </Button>
                  </div>

                  <div className="space-y-1.5">
                    {targets.map((tgt, idx) => {
                      const isCurrent = tgt.id === activeTarget?.id;
                      return (
                        <div
                          key={tgt.id}
                          onClick={() => {
                            setActiveTargetId(tgt.id);
                            setSelectedBlockId(null);
                            setHistory([]);
                            setFuture([]);
                          }}
                          className={`group flex cursor-pointer items-center gap-2 rounded-lg border p-1.5 transition-colors ${
                            isCurrent
                              ? "border-primary bg-primary/5"
                              : "border-transparent hover:bg-muted/60"
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={tgt.imageUrl}
                            alt={tgt.name}
                            className="h-9 w-12 shrink-0 rounded object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-medium">
                              #{idx} {tgt.name}
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                              {tgt.blocks.length} thẻ AR
                            </p>
                          </div>
                          {targets.length > 1 ? (
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              title={t("targets.deleteTarget")}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteTarget(tgt.id);
                              }}
                              className="opacity-0 group-hover:opacity-100"
                            >
                              <Trash2 className="size-3 text-destructive" />
                            </Button>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <Separator />

                <div className="space-y-2">
                  <span className="text-xs font-semibold text-muted-foreground">
                    {t("layers.heading", { count: blocks.length })}
                  </span>

                  {blocks.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-3 text-center text-xs text-muted-foreground">
                      {t("layers.empty")}
                    </p>
                  ) : (
                    <div className="space-y-1">
                      {blocks.map((block) => {
                        const isSelected = block.id === selectedBlockId;
                        return (
                          <div
                            key={block.id}
                            onClick={() => setSelectedBlockId(block.id)}
                            className={`group flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1.5 text-xs transition-colors ${
                              isSelected
                                ? "bg-primary/10 font-medium text-primary"
                                : "hover:bg-muted"
                            }`}
                          >
                            <span className="flex-1 truncate">
                              {block.label}
                            </span>
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleUpdateBlock(
                                  block.id,
                                  { visible: !block.visible },
                                  true
                                );
                              }}
                            >
                              {block.visible ? (
                                <Eye className="size-3 text-muted-foreground" />
                              ) : (
                                <EyeOff className="size-3 text-muted-foreground/60" />
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              title={tCommon("duplicate")}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDuplicateBlock(block);
                              }}
                              className="opacity-0 group-hover:opacity-100"
                            >
                              <Copy className="size-3 text-muted-foreground" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              title={tCommon("delete")}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteBlock(block.id);
                              }}
                              className="opacity-0 group-hover:opacity-100"
                            >
                              <Trash2 className="size-3 text-destructive" />
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </TabsContent>

              {/* Tab 2: Add Blocks */}
              <TabsContent value="blocks" className="mt-0 space-y-3 p-3">
                <div>
                  <h3 className="text-xs font-semibold">
                    {t("blocks.heading")}
                  </h3>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {t("blocks.hint")}
                  </p>
                </div>

                <div className="space-y-2">
                  {BLOCK_CATALOG.map(({ type, icon: Icon }) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => handleAddBlock(type)}
                      className="flex w-full items-start gap-2.5 rounded-lg border p-2.5 text-left transition-colors hover:border-primary/60 hover:bg-muted/50"
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                        <Icon className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium">
                          {t(`blocks.types.${type}.name`)}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                          {t(`blocks.types.${type}.description`)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </TabsContent>

              {/* Tab 3: Templates & Theme */}
              <TabsContent value="templates" className="mt-0 space-y-4 p-3">
                <div className="space-y-2">
                  <Label className="text-xs">
                    {t("templatesPanel.accentColor")}
                  </Label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      className="h-8 w-10 cursor-pointer rounded border bg-transparent p-0.5"
                      value={campaign.settings.accentColor}
                      onChange={(e) =>
                        handleUpdateCampaign({
                          settings: {
                            ...campaign.settings,
                            accentColor: e.target.value,
                          },
                        })
                      }
                    />
                    <Input
                      value={campaign.settings.accentColor}
                      onChange={(e) =>
                        handleUpdateCampaign({
                          settings: {
                            ...campaign.settings,
                            accentColor: e.target.value,
                          },
                        })
                      }
                    />
                  </div>
                </div>

                <Separator />

                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold">
                    {t("templatesPanel.heading")}
                  </h3>
                  {STUDIO_TEMPLATES.map((tpl) => {
                    const isCurrent = campaign.settings.theme === tpl.id;
                    return (
                      <div
                        key={tpl.id}
                        className={`rounded-lg border p-2.5 transition-colors ${
                          isCurrent ? "border-primary bg-primary/5" : ""
                        }`}
                      >
                        <div
                          className="mb-2 flex h-12 items-center justify-between rounded-md px-3 text-xs font-semibold"
                          style={{
                            background: tpl.previewBg,
                            color: tpl.previewText,
                            border: `1px solid ${tpl.previewBorder}`,
                          }}
                        >
                          <span>{tRoot(tpl.nameKey)}</span>
                          <span
                            className="size-3 rounded-full"
                            style={{ backgroundColor: tpl.accentColor }}
                          />
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          {tRoot(tpl.descriptionKey)}
                        </p>
                        <div className="mt-2 flex gap-1.5">
                          <Button
                            size="xs"
                            variant={isCurrent ? "secondary" : "outline"}
                            className="flex-1"
                            onClick={() => handleSwitchTheme(tpl.id, false)}
                          >
                            {t("templatesPanel.switchTheme")}
                          </Button>
                          <Button
                            size="xs"
                            variant="ghost"
                            title={t("templatesPanel.applyLayoutHint")}
                            onClick={() => handleSwitchTheme(tpl.id, true)}
                          >
                            {t("templatesPanel.applyLayout")}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </TabsContent>
            </ScrollArea>
          </Tabs>
        </aside>

        {/* Center Interactive Spatial Canvas */}
        {activeTarget ? (
          <SpatialCanvas
            imageUrl={activeTarget.imageUrl}
            aspectRatio={activeTarget.aspectRatio}
            blocks={activeTarget.blocks}
            selectedBlockId={selectedBlockId}
            theme={campaign.settings.theme}
            campaignAccent={campaign.settings.accentColor}
            showGrid={showGrid}
            preview3d={preview3d}
            zoom={zoom}
            onSelectBlock={setSelectedBlockId}
            onChangeBlock={handleUpdateBlock}
          />
        ) : null}

        {/* Right Inspector Panel */}
        <InspectorPanel
          campaign={campaign}
          activeTarget={activeTarget}
          selectedBlock={selectedBlock}
          uploading={uploading}
          onUpdateCampaign={handleUpdateCampaign}
          onUpdateTarget={handleUpdateTarget}
          onUploadTargetImage={handleReplaceTargetImage}
          onUploadBlockImage={handleUploadBlockImage}
          onUpdateBlock={handleUpdateBlock}
          onDeleteBlock={handleDeleteBlock}
        />
      </div>
    </div>
  );
}
