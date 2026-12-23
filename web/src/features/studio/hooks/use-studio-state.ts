"use client";

import { useCallback, useEffect, useState } from "react";
import { STUDIO_HISTORY_LIMIT } from "@/constants/studio";
import type {
  Campaign,
  SpatialBlock,
  SpatialBlockType,
  Target,
  ThemePreset,
} from "@/types";
import {
  createBlockByType,
  generateBlockId,
  getTemplateById,
} from "../templates";

function getImageAspectRatio(file: File): Promise<number> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(
        img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 1.5
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(1.5);
    };
    img.src = url;
  });
}

export function useStudioState(
  initialCampaign: Campaign,
  initialTargets: Target[],
  messages: { saveError: string; uploadError: string }
) {
  const [campaign, setCampaign] = useState<Campaign>(initialCampaign);
  const [targets, setTargets] = useState<Target[]>(initialTargets);
  const [activeTargetId, setActiveTargetId] = useState<string | null>(
    initialTargets[0]?.id ?? null
  );
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [history, setHistory] = useState<SpatialBlock[][]>([]);
  const [future, setFuture] = useState<SpatialBlock[][]>([]);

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
            setHistory((h) => [...h.slice(-(STUDIO_HISTORY_LIMIT - 1)), tgt.blocks]);
            setFuture([]);
          }
          return { ...tgt, blocks: updater(tgt.blocks) };
        })
      );
      setDirty(true);
    },
    [activeTarget]
  );

  const undo = useCallback(() => {
    if (!activeTarget || history.length === 0) return;
    const previous = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [activeTarget.blocks, ...f.slice(0, STUDIO_HISTORY_LIMIT - 1)]);
    setTargets((prev) =>
      prev.map((tgt) =>
        tgt.id === activeTarget.id ? { ...tgt, blocks: previous } : tgt
      )
    );
    setDirty(true);
  }, [activeTarget, history]);

  const redo = useCallback(() => {
    if (!activeTarget || future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h.slice(-(STUDIO_HISTORY_LIMIT - 1)), activeTarget.blocks]);
    setTargets((prev) =>
      prev.map((tgt) =>
        tgt.id === activeTarget.id ? { ...tgt, blocks: next } : tgt
      )
    );
    setDirty(true);
  }, [activeTarget, future]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const el = e.target as HTMLElement | null;
      if (
        el &&
        (el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.isContentEditable)
      ) {
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [redo, undo]);

  const selectTarget = (id: string) => {
    setActiveTargetId(id);
    setSelectedBlockId(null);
    setHistory([]);
    setFuture([]);
  };

  const updateBlock = useCallback(
    (id: string, patch: Partial<SpatialBlock>, commitHistory = false) => {
      if (Object.keys(patch).length === 0 && commitHistory) {
        if (activeTarget) {
          setHistory((h) => [
            ...h.slice(-(STUDIO_HISTORY_LIMIT - 1)),
            activeTarget.blocks,
          ]);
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

  const addBlock = (
    type: SpatialBlockType,
    position?: { x: number; y: number }
  ) => {
    const newBlock = createBlockByType(
      type,
      campaign.settings.accentColor,
      position
    );
    setActiveBlocks((prev) => [...prev, newBlock], true);
    setSelectedBlockId(newBlock.id);
  };

  const duplicateBlock = (block: SpatialBlock) => {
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
  };

  const deleteBlock = (id: string) => {
    setActiveBlocks((prev) => prev.filter((b) => b.id !== id), true);
    if (selectedBlockId === id) setSelectedBlockId(null);
  };

  const updateCampaign = (patch: Partial<Campaign>) => {
    setCampaign((prev) => ({ ...prev, ...patch }));
    setDirty(true);
  };

  const updateTarget = (patch: Partial<Target>) => {
    if (!activeTarget) return;
    setTargets((prev) =>
      prev.map((tgt) =>
        tgt.id === activeTarget.id ? { ...tgt, ...patch } : tgt
      )
    );
    setDirty(true);
  };

  const switchTheme = (themeId: ThemePreset, resetLayout = false) => {
    const tpl = getTemplateById(themeId);
    updateCampaign({
      settings: {
        ...campaign.settings,
        theme: tpl.id,
        accentColor: tpl.accentColor,
      },
    });
    if (resetLayout) {
      setActiveBlocks(() => tpl.createStarterBlocks(campaign.title), true);
      setSelectedBlockId(null);
    }
  };

  const uploadFile = async (
    file: File,
    kind: "target-image" | "card-asset"
  ) => {
    setErrorBanner(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("kind", kind);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (!res.ok) {
        setErrorBanner(messages.uploadError);
        return null;
      }
      const data = (await res.json()) as { url: string };
      return data.url;
    } catch {
      setErrorBanner(messages.uploadError);
      return null;
    } finally {
      setUploading(false);
    }
  };

  const replaceTargetImage = async (file: File) => {
    if (!activeTarget) return;
    const [url, ratio] = await Promise.all([
      uploadFile(file, "target-image"),
      getImageAspectRatio(file),
    ]);
    if (url) updateTarget({ imageUrl: url, aspectRatio: ratio });
  };

  const addTarget = async (file: File) => {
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
          name:
            file.name.replace(/\.[^.]+$/, "").slice(0, 60) ||
            `Target #${targets.length + 1}`,
          imageUrl: url,
          aspectRatio: ratio,
        }),
      });
      if (!res.ok) {
        setErrorBanner(messages.saveError);
        return;
      }
      const { target } = (await res.json()) as { target: Target };
      setTargets((prev) => [...prev, target]);
      selectTarget(target.id);
    } catch {
      setErrorBanner(messages.saveError);
    }
  };

  const deleteTarget = async (targetId: string) => {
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
        selectTarget(remaining[0]?.id ?? "");
      }
    } catch {
      setErrorBanner(messages.saveError);
    }
  };

  const uploadBlockImage = async (blockId: string, file: File) => {
    const url = await uploadFile(file, "card-asset");
    if (!url) return;
    const blk = blocks.find((b) => b.id === blockId);
    if (!blk) return;
    updateBlock(blockId, { content: { ...blk.content, imageUrl: url } }, true);
  };

  const saveAll = async (): Promise<boolean> => {
    setErrorBanner(null);
    setSaving(true);
    try {
      const cmpRes = await fetch(`/api/campaigns/${campaign.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: campaign.title,
          slug: campaign.slug,
          settings: campaign.settings,
        }),
      });
      if (!cmpRes.ok) {
        setErrorBanner(messages.saveError);
        return false;
      }

      if (activeTarget) {
        const tgtRes = await fetch(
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
        if (!tgtRes.ok) {
          setErrorBanner(messages.saveError);
          return false;
        }
      }

      setDirty(false);
      return true;
    } catch {
      setErrorBanner(messages.saveError);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const exportJson = () => {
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
  };

  return {
    campaign,
    setCampaign,
    targets,
    activeTarget,
    blocks,
    selectedBlock,
    selectedBlockId,
    setSelectedBlockId,
    dirty,
    saving,
    uploading,
    errorBanner,
    canUndo: history.length > 0,
    canRedo: future.length > 0,
    undo,
    redo,
    selectTarget,
    updateBlock,
    addBlock,
    duplicateBlock,
    deleteBlock,
    updateCampaign,
    updateTarget,
    switchTheme,
    replaceTargetImage,
    addTarget,
    deleteTarget,
    uploadBlockImage,
    saveAll,
    exportJson,
  };
}
