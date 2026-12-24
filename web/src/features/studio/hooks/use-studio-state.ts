"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { STUDIO_HISTORY_LIMIT } from "@/constants/studio";
import type {
  AlignAxis,
  BlockBatchUpdates,
  Campaign,
  DistributeAxis,
  FlipAxis,
  SpatialBlock,
  SpatialBlockType,
  Target,
  TargetDesign,
  ThemePreset,
} from "@/types";
import {
  createBlockByType,
  createComposableBlocksByType,
  detachBlockIntoChildLayers,
  generateBlockId,
  getTemplateById,
} from "../templates";
import { buildAutoSlug } from "../utils/slug";

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function collectDescendantIds(
  blocks: SpatialBlock[],
  rootIds: Iterable<string>,
): Set<string> {
  const result = new Set<string>(rootIds);
  let changed = true;
  while (changed) {
    changed = false;
    for (const b of blocks) {
      if (b.parentId && result.has(b.parentId) && !result.has(b.id)) {
        result.add(b.id);
        changed = true;
      }
    }
  }
  return result;
}

function isDescendantOf(
  blocks: SpatialBlock[],
  candidateId: string,
  ancestorId: string,
): boolean {
  const descendants = collectDescendantIds(blocks, [ancestorId]);
  return descendants.has(candidateId);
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
  shortcutsEnabled = true,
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
    setActiveBlocks((prev) => {
      const toDelete = collectDescendantIds(prev, selectedBlockIds);
      return prev.filter((b) => !toDelete.has(b.id));
    }, true);
    setSelectedBlockIds([]);
  }, [selectedBlockIds, setActiveBlocks]);

  const groupSelectedBlocks = useCallback(() => {
    if (selectedBlocks.length === 0) {
      const emptyGroup = createBlockByType(
        "group",
        campaign.settings.accentColor,
      );
      setActiveBlocks((prev) => [...prev, emptyGroup], true);
      setSelectedBlockIds([emptyGroup.id]);
      return;
    }

    const selectedSet = new Set(selectedBlockIds);
    // Only reparent top-most selected blocks (keep existing nested children attached)
    const topSelected = selectedBlocks.filter(
      (b) => !b.parentId || !selectedSet.has(b.parentId),
    );
    const minX = Math.min(...topSelected.map((b) => b.x - b.width / 2));
    const maxX = Math.max(...topSelected.map((b) => b.x + b.width / 2));
    const minY = Math.min(...topSelected.map((b) => b.y - b.height / 2));
    const maxY = Math.max(...topSelected.map((b) => b.y + b.height / 2));
    const minZ = Math.min(...topSelected.map((b) => b.z));
    const commonParent = topSelected[0]?.parentId ?? null;
    const sameParent = topSelected.every(
      (b) => (b.parentId ?? null) === commonParent,
    );

    const groupBlock: SpatialBlock = {
      ...createBlockByType("group", campaign.settings.accentColor),
      parentId: sameParent ? commonParent : null,
      x: round2((minX + maxX) / 2),
      y: round2((minY + maxY) / 2),
      z: round2(minZ),
      width: round2(Math.max(0.24, maxX - minX + 0.04)),
      height: round2(Math.max(0.16, maxY - minY + 0.04)),
    };

    const topIds = new Set(topSelected.map((b) => b.id));
    setActiveBlocks((prev) => {
      const updated = prev.map((b) =>
        topIds.has(b.id) ? { ...b, parentId: groupBlock.id } : b,
      );
      return [groupBlock, ...updated];
    }, true);
    setSelectedBlockIds([groupBlock.id]);
  }, [
    campaign.settings.accentColor,
    selectedBlockIds,
    selectedBlocks,
    setActiveBlocks,
  ]);

  const ungroupSelectedBlocks = useCallback(() => {
    const selectedGroups = selectedBlocks.filter((b) => b.type === "group");
    if (selectedGroups.length === 0) return;

    const groupMap = new Map(selectedGroups.map((g) => [g.id, g]));
    const freedChildIds: string[] = [];

    setActiveBlocks((prev) => {
      const next = prev
        .filter((b) => !groupMap.has(b.id))
        .map((b) => {
          if (b.parentId && groupMap.has(b.parentId)) {
            freedChildIds.push(b.id);
            const grp = groupMap.get(b.parentId)!;
            return { ...b, parentId: grp.parentId ?? null };
          }
          return b;
        });
      return next;
    }, true);

    setSelectedBlockIds(freedChildIds);
  }, [selectedBlocks, setActiveBlocks]);

  const reparentBlock = useCallback(
    (childId: string, newParentId: string | null) => {
      if (childId === newParentId) return;
      setActiveBlocks((prev) => {
        if (newParentId && isDescendantOf(prev, newParentId, childId)) {
          return prev;
        }
        return prev.map((b) => {
          if (b.id === childId) return { ...b, parentId: newParentId };
          if (newParentId && b.id === newParentId) {
            return { ...b, collapsed: false };
          }
          return b;
        });
      }, true);
    },
    [setActiveBlocks],
  );

  const moveBlocksByDelta = useCallback(
    (ids: string[], dx: number, dy: number, dz = 0, commitHistory = true) => {
      if (ids.length === 0) return;
      setActiveBlocks((prev) => {
        const targetSet = collectDescendantIds(prev, ids);
        return prev.map((b) =>
          targetSet.has(b.id)
            ? {
                ...b,
                x: round2(b.x + dx),
                y: round2(b.y + dy),
                z: round2(Math.max(0, b.z + dz)),
              }
            : b,
        );
      }, commitHistory);
    },
    [setActiveBlocks],
  );

  const batchUpdateBlocks = useCallback(
    (updates: BlockBatchUpdates, commitHistory = true) => {
      if (Object.keys(updates).length === 0) return;
      setActiveBlocks(
        (prev) =>
          prev.map((b) => {
            const patch = updates[b.id];
            return patch ? { ...b, ...patch } : b;
          }),
        commitHistory,
      );
    },
    [setActiveBlocks],
  );

  const rotateBlocksAroundPivot = useCallback(
    (
      ids: string[],
      pivotId: string,
      deltaDeg: number,
      commitHistory = true,
    ) => {
      if (ids.length === 0 || deltaDeg === 0) return;
      setActiveBlocks((prev) => {
        const pivot = prev.find((b) => b.id === pivotId);
        if (!pivot) return prev;
        const byId = new Map(prev.map((b) => [b.id, b]));
        const targetSet = collectDescendantIds(prev, ids);
        const rad = (deltaDeg * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);

        // Pass 1: Orbit all blocks that are NOT direct children of a rotating Card frame
        const movedPos = new Map<string, { x: number; z: number }>();
        for (const b of prev) {
          if (!targetSet.has(b.id)) continue;
          const parent = b.parentId ? byId.get(b.parentId) : undefined;
          const isChildOfRotatingCard =
            parent?.type === "card" && targetSet.has(parent.id);
          if (b.id === pivotId) {
            movedPos.set(b.id, { x: b.x, z: b.z });
          } else if (!isChildOfRotatingCard) {
            const dx = b.x - pivot.x;
            const dz = b.z - pivot.z;
            movedPos.set(b.id, {
              x: round2(pivot.x + dx * cos + dz * sin),
              z: round2(Math.max(0, pivot.z - dx * sin + dz * cos)),
            });
          }
        }

        // Pass 2: Apply updates, keeping Card children aligned with their parent Card's new world position
        return prev.map((b) => {
          if (!targetSet.has(b.id)) return b;
          const nextRot = Math.max(
            -180,
            Math.min(180, Math.round(b.rotationY + deltaDeg)),
          );
          const parent = b.parentId ? byId.get(b.parentId) : undefined;
          if (parent?.type === "card" && targetSet.has(parent.id)) {
            const parentNew = movedPos.get(parent.id);
            const dxCard = parentNew ? round2(parentNew.x - parent.x) : 0;
            const dzCard = parentNew ? round2(parentNew.z - parent.z) : 0;
            return {
              ...b,
              x: round2(b.x + dxCard),
              z: round2(Math.max(0, b.z + dzCard)),
              rotationY: nextRot,
            };
          }
          const pos = movedPos.get(b.id);
          return {
            ...b,
            x: pos ? pos.x : b.x,
            z: pos ? pos.z : b.z,
            rotationY: nextRot,
          };
        });
      }, commitHistory);
    },
    [setActiveBlocks],
  );

  const alignSelectedBlocks = useCallback(
    (axis: AlignAxis) => {
      if (selectedBlocks.length === 0) return;

      // Single object -> align inside its Parent Card/Group or AR Target bounds
      if (selectedBlocks.length === 1) {
        const blk = selectedBlocks[0];
        const parent = blk.parentId
          ? blocks.find((b) => b.id === blk.parentId) ?? null
          : null;
        const targetH = 1 / Math.max(0.4, Math.min(2.5, activeTarget?.aspectRatio ?? 1.5));

        const pad = parent ? 0.04 : 0;
        const refMinX = parent ? parent.x - parent.width / 2 + pad : -0.5;
        const refMaxX = parent ? parent.x + parent.width / 2 - pad : 0.5;
        const refMinY = parent ? parent.y - parent.height / 2 + pad : -targetH / 2;
        const refMaxY = parent ? parent.y + parent.height / 2 - pad : targetH / 2;
        const refCenterX = (refMinX + refMaxX) / 2;
        const refCenterY = (refMinY + refMaxY) / 2;

        let targetX = blk.x;
        let targetY = blk.y;
        switch (axis) {
          case "left":
            targetX = round2(refMinX + blk.width / 2);
            break;
          case "centerX":
            targetX = round2(refCenterX);
            break;
          case "right":
            targetX = round2(refMaxX - blk.width / 2);
            break;
          case "top":
            targetY = round2(refMaxY - blk.height / 2);
            break;
          case "centerY":
            targetY = round2(refCenterY);
            break;
          case "bottom":
            targetY = round2(refMinY + blk.height / 2);
            break;
        }
        const dx = round2(targetX - blk.x);
        const dy = round2(targetY - blk.y);
        if (dx !== 0 || dy !== 0) {
          moveBlocksByDelta([blk.id], dx, dy, 0, true);
        }
        return;
      }

      // Multi-select -> align top-selected items to selection bounds (moving descendants together)
      const selectedSet = new Set(selectedBlockIds);
      const topSelected = selectedBlocks.filter(
        (b) => !b.parentId || !selectedSet.has(b.parentId),
      );
      if (topSelected.length < 2) return;

      const minX = Math.min(...topSelected.map((b) => b.x - b.width / 2));
      const maxX = Math.max(...topSelected.map((b) => b.x + b.width / 2));
      const minY = Math.min(...topSelected.map((b) => b.y - b.height / 2));
      const maxY = Math.max(...topSelected.map((b) => b.y + b.height / 2));
      const centerX = (minX + maxX) / 2;
      const centerY = (minY + maxY) / 2;

      setActiveBlocks((prev) => {
        const deltaById = new Map<string, { dx: number; dy: number }>();
        for (const root of topSelected) {
          let nextX = root.x;
          let nextY = root.y;
          switch (axis) {
            case "left":
              nextX = round2(minX + root.width / 2);
              break;
            case "centerX":
              nextX = round2(centerX);
              break;
            case "right":
              nextX = round2(maxX - root.width / 2);
              break;
            case "top":
              nextY = round2(maxY - root.height / 2);
              break;
            case "centerY":
              nextY = round2(centerY);
              break;
            case "bottom":
              nextY = round2(minY + root.height / 2);
              break;
          }
          const dx = round2(nextX - root.x);
          const dy = round2(nextY - root.y);
          if (dx === 0 && dy === 0) continue;
          const desc = collectDescendantIds(prev, [root.id]);
          for (const did of desc) deltaById.set(did, { dx, dy });
        }
        return prev.map((b) => {
          const d = deltaById.get(b.id);
          return d ? { ...b, x: round2(b.x + d.dx), y: round2(b.y + d.dy) } : b;
        });
      }, true);
    },
    [
      activeTarget?.aspectRatio,
      blocks,
      moveBlocksByDelta,
      selectedBlockIds,
      selectedBlocks,
      setActiveBlocks,
    ],
  );

  const distributeSelectedBlocks = useCallback(
    (axis: DistributeAxis) => {
      const selectedSet = new Set(selectedBlockIds);
      const topSelected = selectedBlocks.filter(
        (b) => !b.parentId || !selectedSet.has(b.parentId),
      );
      if (topSelected.length < 3) return;

      const sorted = [...topSelected].sort((a, b) =>
        axis === "horizontal" ? a.x - b.x : b.y - a.y,
      );

      setActiveBlocks((prev) => {
        const deltaById = new Map<string, { dx: number; dy: number }>();

        if (axis === "horizontal") {
          const first = sorted[0];
          const last = sorted[sorted.length - 1];
          const totalSpan = last.x - first.x;
          const step = totalSpan / (sorted.length - 1);
          sorted.forEach((item, idx) => {
            const targetX = round2(first.x + step * idx);
            const dx = round2(targetX - item.x);
            if (dx === 0) return;
            for (const did of collectDescendantIds(prev, [item.id])) {
              deltaById.set(did, { dx, dy: 0 });
            }
          });
        } else {
          const first = sorted[0];
          const last = sorted[sorted.length - 1];
          const totalSpan = last.y - first.y;
          const step = totalSpan / (sorted.length - 1);
          sorted.forEach((item, idx) => {
            const targetY = round2(first.y + step * idx);
            const dy = round2(targetY - item.y);
            if (dy === 0) return;
            for (const did of collectDescendantIds(prev, [item.id])) {
              deltaById.set(did, { dx: 0, dy });
            }
          });
        }

        return prev.map((b) => {
          const d = deltaById.get(b.id);
          return d ? { ...b, x: round2(b.x + d.dx), y: round2(b.y + d.dy) } : b;
        });
      }, true);
    },
    [selectedBlockIds, selectedBlocks, setActiveBlocks],
  );

  const flipSelectedBlocks = useCallback(
    (axis: FlipAxis) => {
      if (selectedBlocks.length === 0) return;

      setActiveBlocks((prev) => {
        const targetSet = collectDescendantIds(prev, selectedBlockIds);
        const affected = prev.filter((b) => targetSet.has(b.id));
        if (affected.length === 0) return prev;

        // Flip around selection center (if multi) or parent/target center (if single)
        let pivotX = 0;
        let pivotY = 0;
        if (selectedBlocks.length > 1) {
          const xs = affected.map((b) => b.x);
          const ys = affected.map((b) => b.y);
          pivotX = (Math.min(...xs) + Math.max(...xs)) / 2;
          pivotY = (Math.min(...ys) + Math.max(...ys)) / 2;
        } else {
          const single = selectedBlocks[0];
          const parent = single.parentId
            ? prev.find((b) => b.id === single.parentId) ?? null
            : null;
          pivotX = parent ? parent.x : 0;
          pivotY = parent ? parent.y : 0;
        }

        return prev.map((b) => {
          if (!targetSet.has(b.id)) return b;
          if (axis === "horizontal") {
            return {
              ...b,
              x: round2(pivotX - (b.x - pivotX)),
              rotationY: -b.rotationY,
            };
          }
          return {
            ...b,
            y: round2(pivotY - (b.y - pivotY)),
          };
        });
      }, true);
    },
    [selectedBlockIds, selectedBlocks, setActiveBlocks],
  );

  // Global Figma / Photoshop keyboard shortcuts
  useEffect(() => {
    if (!shortcutsEnabled) return;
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
      if (mod && key === "g") {
        e.preventDefault();
        if (e.shiftKey) ungroupSelectedBlocks();
        else groupSelectedBlocks();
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
    groupSelectedBlocks,
    pasteBlocks,
    redo,
    selectAllBlocks,
    selectedBlockIds.length,
    selectedBlocks.length,
    shortcutsEnabled,
    undo,
    ungroupSelectedBlocks,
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
      setActiveBlocks((prev) => {
        const target = prev.find((b) => b.id === id);
        if (!target) return prev;

        const dx = patch.x !== undefined ? round2(patch.x - target.x) : 0;
        const dy = patch.y !== undefined ? round2(patch.y - target.y) : 0;
        const dz = patch.z !== undefined ? round2(patch.z - target.z) : 0;
        const dRot =
          patch.rotationY !== undefined
            ? Math.round(patch.rotationY - target.rotationY)
            : 0;
        const hasPosDelta = dx !== 0 || dy !== 0 || dz !== 0;

        const descendants =
          hasPosDelta || dRot !== 0 || patch.visible !== undefined
            ? collectDescendantIds(prev, [id])
            : new Set([id]);

        const rad = (dRot * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);

        return prev.map((b) => {
          if (b.id === id) return { ...b, ...patch };
          if (!descendants.has(b.id)) return b;

          let nextX = hasPosDelta ? round2(b.x + dx) : b.x;
          const nextY = hasPosDelta ? round2(b.y + dy) : b.y;
          let nextZ = hasPosDelta ? round2(Math.max(0, b.z + dz)) : b.z;
          let nextRot = b.rotationY;

          if (dRot !== 0) {
            nextRot = Math.max(-180, Math.min(180, Math.round(b.rotationY + dRot)));
            const isDirectCardChild =
              target.type === "card" && b.parentId === target.id;
            if (!isDirectCardChild) {
              const rx = nextX - target.x;
              const rz = nextZ - target.z;
              nextX = round2(target.x + rx * cos + rz * sin);
              nextZ = round2(Math.max(0, target.z - rx * sin + rz * cos));
            }
          }

          return {
            ...b,
            x: nextX,
            y: nextY,
            z: nextZ,
            rotationY: nextRot,
            ...(patch.visible !== undefined ? { visible: patch.visible } : {}),
          };
        });
      }, commitHistory);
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
    const created = createComposableBlocksByType(
      type,
      campaign.settings.accentColor,
      position,
    );
    const root = created[0];
    if (!root) return;

    // Slight stagger if an identical root position already exists
    const sameSpot = blocks.some(
      (b) => Math.abs(b.x - root.x) < 0.03 && Math.abs(b.y - root.y) < 0.03,
    );
    const finalBlocks = sameSpot
      ? created.map((b) => ({
          ...b,
          x: round2(b.x + 0.06),
          y: round2(b.y - 0.06),
        }))
      : created;

    setActiveBlocks((prev) => [...prev, ...finalBlocks], true);
    setSelectedBlockIds([finalBlocks[0].id]);
  };

  const detachBlock = useCallback(
    (id: string) => {
      setActiveBlocks((prev) => {
        const target = prev.find((b) => b.id === id);
        if (!target) return prev;
        const { frame, children } = detachBlockIntoChildLayers(
          target,
          campaign.settings.accentColor,
          campaign.settings.theme,
        );
        const result: SpatialBlock[] = [];
        for (const item of prev) {
          if (item.id === id) {
            result.push(frame, ...children);
          } else {
            result.push(item);
          }
        }
        return result;
      }, true);
    },
    [
      campaign.settings.accentColor,
      campaign.settings.theme,
      setActiveBlocks,
    ],
  );

  const duplicateBlock = (block: SpatialBlock) => {
    const copy: SpatialBlock = {
      ...cloneBlock(block, 0.08),
      label: `${block.label} (Copy)`,
    };
    setActiveBlocks((prev) => [...prev, copy], true);
    setSelectedBlockIds([copy.id]);
  };

  const deleteBlock = (id: string) => {
    setActiveBlocks((prev) => {
      const toDelete = collectDescendantIds(prev, [id]);
      return prev.filter((b) => !toDelete.has(b.id));
    }, true);
    setSelectedBlockIds((prev) => prev.filter((item) => item !== id));
  };

  const updateCampaign = (patch: Partial<Campaign>) => {
    setCampaign((prev) => {
      const nextSlug =
        patch.title !== undefined
          ? buildAutoSlug(patch.title, prev.slug)
          : prev.slug;
      return {
        ...prev,
        ...patch,
        slug: nextSlug,
      };
    });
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

  const uploadCardAsset = async (file: File) => {
    return uploadFile(file, "card-asset");
  };

  const applyTargetDesign = async (
    blob: Blob,
    aspectRatio: number,
    design: TargetDesign,
  ) => {
    if (!activeTarget) return;
    const file = new File([blob], "target-design.jpg", { type: "image/jpeg" });
    const url = await uploadFile(file, "target-image");
    if (!url) return;

    setTargets((prev) =>
      prev.map((tgt) =>
        tgt.id === activeTarget.id
          ? { ...tgt, imageUrl: url, aspectRatio, targetDesign: design }
          : tgt,
      ),
    );

    try {
      const tgtRes = await fetch(
        `/api/campaigns/${campaign.id}/targets/${activeTarget.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: activeTarget.name,
            imageUrl: url,
            aspectRatio,
            blocks: activeTarget.blocks,
            targetDesign: design,
          }),
        },
      );
      if (!tgtRes.ok) {
        setErrorBanner(messages.saveError);
        setDirty(true);
      }
    } catch {
      setErrorBanner(messages.saveError);
      setDirty(true);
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
              targetDesign: activeTarget.targetDesign ?? null,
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
    canUngroup: selectedBlocks.some((b) => b.type === "group"),
    undo,
    redo,
    copySelectedBlocks,
    pasteBlocks,
    duplicateSelectedBlocks,
    groupSelectedBlocks,
    ungroupSelectedBlocks,
    reparentBlock,
    deleteSelectedBlocks,
    moveBlocksByDelta,
    batchUpdateBlocks,
    rotateBlocksAroundPivot,
    alignSelectedBlocks,
    distributeSelectedBlocks,
    flipSelectedBlocks,
    selectTarget,
    updateBlock,
    updateSelectedBlocks,
    addBlock,
    detachBlock,
    duplicateBlock,
    deleteBlock,
    updateCampaign,
    updateTarget,
    switchTheme,
    replaceTargetImage,
    uploadCardAsset,
    applyTargetDesign,
    addTarget,
    deleteTarget,
    uploadBlockImage,
    saveAll,
    exportJson,
  };
}
