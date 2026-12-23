"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { STUDIO_HISTORY_LIMIT } from "@/constants/studio";
import type {
  AlignAxis,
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

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function cloneBlock(block: SpatialBlock, offset = 0): SpatialBlock {
  return {
    ...block,
    id: generateBlockId(block.type),
    x: round2(block.x + offset),
    y: round2(block.y - offset),
    style: { ...block.style },
    content: {
      ...block.content,
      bullets: block.content.bullets ? [...block.content.bullets] : undefined,
    },
  };
}

function getImageAspectRatio(file: File): Promise<number> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(
        img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 1.5,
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
  messages: { saveError: string; uploadError: string },
) {
  const [campaign, setCampaign] = useState<Campaign>(initialCampaign);
  const [targets, setTargets] = useState<Target[]>(initialTargets);
  const [activeTargetId, setActiveTargetId] = useState<string | null>(
    initialTargets[0]?.id ?? null,
  );
  const [selectedBlockIds, setSelectedBlockIds] = useState<string[]>([]);
  const [clipboard, setClipboard] = useState<SpatialBlock[]>([]);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [history, setHistory] = useState<SpatialBlock[][]>([]);
  const [future, setFuture] = useState<SpatialBlock[][]>([]);

  const activeTarget =
    targets.find((tgt) => tgt.id === activeTargetId) ?? targets[0] ?? null;
  const blocks = useMemo(() => activeTarget?.blocks ?? [], [activeTarget]);

  const selectedBlocks = useMemo(
    () => blocks.filter((b) => selectedBlockIds.includes(b.id)),
    [blocks, selectedBlockIds],
  );
  const primarySelectedBlock = selectedBlocks[selectedBlocks.length - 1] ?? null;

  const setActiveBlocks = useCallback(
    (
      updater: (prev: SpatialBlock[]) => SpatialBlock[],
      recordHistory = true,
    ) => {
      if (!activeTarget) return;
      setTargets((prevTargets) =>
        prevTargets.map((tgt) => {
          if (tgt.id !== activeTarget.id) return tgt;
          if (recordHistory) {
            setHistory((h) => [
              ...h.slice(-(STUDIO_HISTORY_LIMIT - 1)),
              tgt.blocks,
            ]);
            setFuture([]);
          }
          return { ...tgt, blocks: updater(tgt.blocks) };
        }),
      );
      setDirty(true);
    },
    [activeTarget],
  );

  const undo = useCallback(() => {
    if (!activeTarget || history.length === 0) return;
    const previous = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [
      activeTarget.blocks,
      ...f.slice(0, STUDIO_HISTORY_LIMIT - 1),
    ]);
    setTargets((prev) =>
      prev.map((tgt) =>
        tgt.id === activeTarget.id ? { ...tgt, blocks: previous } : tgt,
      ),
    );
    setDirty(true);
  }, [activeTarget, history]);

  const redo = useCallback(() => {
    if (!activeTarget || future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [
      ...h.slice(-(STUDIO_HISTORY_LIMIT - 1)),
      activeTarget.blocks,
    ]);
    setTargets((prev) =>
      prev.map((tgt) =>
        tgt.id === activeTarget.id ? { ...tgt, blocks: next } : tgt,
      ),
    );
    setDirty(true);
  }, [activeTarget, future]);

  const selectBlock = useCallback(
    (id: string | null, additive = false) => {
      if (!id) {
        setSelectedBlockIds([]);
        return;
      }
      if (!additive) {
        setSelectedBlockIds([id]);
        return;
      }
      setSelectedBlockIds((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
      );
    },
    [],
  );

  const selectAllBlocks = useCallback(() => {
    setSelectedBlockIds(blocks.filter((b) => b.visible).map((b) => b.id));
  }, [blocks]);

  const copySelectedBlocks = useCallback(() => {
    if (selectedBlocks.length === 0) return;
    setClipboard(selectedBlocks.map((b) => cloneBlock(b, 0)));
  }, [selectedBlocks]);

  const pasteBlocks = useCallback(() => {
    if (clipboard.length === 0) return;
    const pasted = clipboard.map((b) => cloneBlock(b, 0.06));
    setActiveBlocks((prev) => [...prev, ...pasted], true);
    setSelectedBlockIds(pasted.map((b) => b.id));
    setClipboard(pasted.map((b) => cloneBlock(b, 0)));
  }, [clipboard, setActiveBlocks]);

  const duplicateSelectedBlocks = useCallback(() => {
    if (selectedBlocks.length === 0) return;
    const copies = selectedBlocks.map((b) => ({
      ...cloneBlock(b, 0.07),
      label: `${b.label} (Copy)`,
    }));
    setActiveBlocks((prev) => [...prev, ...copies], true);
    setSelectedBlockIds(copies.map((b) => b.id));
  }, [selectedBlocks, setActiveBlocks]);

  const deleteSelectedBlocks = useCallback(() => {
    if (selectedBlockIds.length === 0) return;
    const toDelete = new Set(selectedBlockIds);
    setActiveBlocks((prev) => prev.filter((b) => !toDelete.has(b.id)), true);
    setSelectedBlockIds([]);
  }, [selectedBlockIds, setActiveBlocks]);

  const moveBlocksByDelta = useCallback(
    (ids: string[], dx: number, dy: number, dz = 0, commitHistory = true) => {
      if (ids.length === 0) return;
      const targetSet = new Set(ids);
      setActiveBlocks(
        (prev) =>
          prev.map((b) =>
            targetSet.has(b.id)
              ? {
                  ...b,
                  x: round2(b.x + dx),
                  y: round2(b.y + dy),
                  z: round2(Math.max(0, b.z + dz)),
                }
              : b,
          ),
        commitHistory,
      );
    },
    [setActiveBlocks],
  );

  const alignSelectedBlocks = useCallback(
    (axis: AlignAxis) => {
      if (selectedBlocks.length < 2) return;
      const targetSet = new Set(selectedBlockIds);
      const minX = Math.min(...selectedBlocks.map((b) => b.x - b.width / 2));
      const maxX = Math.max(...selectedBlocks.map((b) => b.x + b.width / 2));
      const minY = Math.min(...selectedBlocks.map((b) => b.y - b.height / 2));
      const maxY = Math.max(...selectedBlocks.map((b) => b.y + b.height / 2));
      const centerX = (minX + maxX) / 2;
      const centerY = (minY + maxY) / 2;

      setActiveBlocks(
        (prev) =>
          prev.map((b) => {
            if (!targetSet.has(b.id)) return b;
            switch (axis) {
              case "left":
                return { ...b, x: round2(minX + b.width / 2) };
              case "centerX":
                return { ...b, x: round2(centerX) };
              case "right":
                return { ...b, x: round2(maxX - b.width / 2) };
              case "top":
                return { ...b, y: round2(maxY - b.height / 2) };
              case "centerY":
                return { ...b, y: round2(centerY) };
              case "bottom":
                return { ...b, y: round2(minY + b.height / 2) };
              default:
                return b;
            }
          }),
        true,
      );
    },
    [selectedBlockIds, selectedBlocks, setActiveBlocks],
  );

  // Global Figma / Photoshop keyboard shortcuts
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

      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();

      if (mod && key === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && key === "c") {
        if (selectedBlocks.length > 0) {
          e.preventDefault();
          copySelectedBlocks();
        }
        return;
      }
      if (mod && key === "v") {
        if (clipboard.length > 0) {
          e.preventDefault();
          pasteBlocks();
        }
        return;
      }
      if (mod && key === "d") {
        if (selectedBlocks.length > 0) {
          e.preventDefault();
          duplicateSelectedBlocks();
        }
        return;
      }
      if (mod && key === "a") {
        e.preventDefault();
        selectAllBlocks();
        return;
      }
      if (
        (e.key === "Delete" || e.key === "Backspace") &&
        selectedBlockIds.length > 0
      ) {
        e.preventDefault();
        deleteSelectedBlocks();
        return;
      }
      if (e.key === "Escape") {
        setSelectedBlockIds([]);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    clipboard.length,
    copySelectedBlocks,
    deleteSelectedBlocks,
    duplicateSelectedBlocks,
    pasteBlocks,
    redo,
    selectAllBlocks,
    selectedBlockIds.length,
    selectedBlocks.length,
    undo,
  ]);

  const selectTarget = (id: string) => {
    setActiveTargetId(id);
    setSelectedBlockIds([]);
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
        commitHistory,
      );
    },
    [activeTarget, setActiveBlocks],
  );

  const updateSelectedBlocks = useCallback(
    (patch: Partial<SpatialBlock>, commitHistory = false) => {
      if (selectedBlockIds.length === 0) return;
      const targetSet = new Set(selectedBlockIds);
      setActiveBlocks(
        (prev) =>
          prev.map((b) => {
            if (!targetSet.has(b.id)) return b;
            return {
              ...b,
              ...patch,
              style: patch.style ? { ...b.style, ...patch.style } : b.style,
              content: patch.content
                ? { ...b.content, ...patch.content }
                : b.content,
            };
          }),
        commitHistory,
      );
    },
    [selectedBlockIds, setActiveBlocks],
  );

  const addBlock = (
    type: SpatialBlockType,
    position?: { x: number; y: number },
  ) => {
    const base = createBlockByType(
      type,
      campaign.settings.accentColor,
      position,
    );
    // Slight stagger if an identical position already exists so users always see newly added items
    const sameSpot = blocks.some(
      (b) => Math.abs(b.x - base.x) < 0.03 && Math.abs(b.y - base.y) < 0.03,
    );
    const newBlock = sameSpot
      ? {
          ...base,
          x: round2(base.x + 0.06),
          y: round2(base.y - 0.06),
        }
      : base;

    setActiveBlocks((prev) => [...prev, newBlock], true);
    setSelectedBlockIds([newBlock.id]);
  };

  const duplicateBlock = (block: SpatialBlock) => {
    const copy: SpatialBlock = {
      ...cloneBlock(block, 0.08),
      label: `${block.label} (Copy)`,
    };
    setActiveBlocks((prev) => [...prev, copy], true);
    setSelectedBlockIds([copy.id]);
  };

  const deleteBlock = (id: string) => {
    setActiveBlocks((prev) => prev.filter((b) => b.id !== id), true);
    setSelectedBlockIds((prev) => prev.filter((item) => item !== id));
  };

  const updateCampaign = (patch: Partial<Campaign>) => {
    setCampaign((prev) => ({ ...prev, ...patch }));
    setDirty(true);
  };

  const updateTarget = (patch: Partial<Target>) => {
    if (!activeTarget) return;
    setTargets((prev) =>
      prev.map((tgt) =>
        tgt.id === activeTarget.id ? { ...tgt, ...patch } : tgt,
      ),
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
      setSelectedBlockIds([]);
    }
  };

  const uploadFile = async (
    file: File,
    kind: "target-image" | "card-asset",
  ) => {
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
        { method: "DELETE" },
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
    updateBlock(
      blockId,
      { content: { ...blk.content, imageUrl: url } },
      true,
    );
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
          },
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
    selectedBlockIds,
    selectedBlocks,
    primarySelectedBlock,
    setSelectedBlockIds,
    selectBlock,
    selectAllBlocks,
    dirty,
    saving,
    uploading,
    errorBanner,
    canUndo: history.length > 0,
    canRedo: future.length > 0,
    canPaste: clipboard.length > 0,
    undo,
    redo,
    copySelectedBlocks,
    pasteBlocks,
    duplicateSelectedBlocks,
    deleteSelectedBlocks,
    moveBlocksByDelta,
    alignSelectedBlocks,
    selectTarget,
    updateBlock,
    updateSelectedBlocks,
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
