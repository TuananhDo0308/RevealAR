"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { STUDIO_HISTORY_LIMIT } from "@/constants/studio";
import {
  createTargetElement,
  generateTargetElementId,
  TARGET_ASPECT_PRESETS,
  type TargetDesignStarter,
} from "@/constants/target-designer";
import type {
  AlignAxis,
  DistributeAxis,
  FlipAxis,
  TargetAspectPresetId,
  TargetDesign,
  TargetElement,
  TargetElementType,
} from "@/types";

export function collectTargetDescendantIds(
  elements: TargetElement[],
  rootIds: Iterable<string>,
): Set<string> {
  const result = new Set<string>(rootIds);
  let changed = true;
  while (changed) {
    changed = false;
    for (const el of elements) {
      if (el.parentId && result.has(el.parentId) && !result.has(el.id)) {
        result.add(el.id);
        changed = true;
      }
    }
  }
  return result;
}

function isTargetDescendantOf(
  elements: TargetElement[],
  candidateId: string,
  ancestorId: string,
): boolean {
  return collectTargetDescendantIds(elements, [ancestorId]).has(candidateId);
}

function cloneTargetElementsWithTree(
  allElements: TargetElement[],
  rootIds: string[],
  offset = 18,
): { cloned: TargetElement[]; topNewIds: string[] } {
  const rootSet = new Set(rootIds);
  const topRoots = allElements.filter(
    (e) => rootSet.has(e.id) && (!e.parentId || !rootSet.has(e.parentId)),
  );
  const fullSet = collectTargetDescendantIds(
    allElements,
    topRoots.map((r) => r.id),
  );
  const idMap = new Map<string, string>();
  for (const el of allElements) {
    if (fullSet.has(el.id)) {
      idMap.set(el.id, generateTargetElementId(el.type));
    }
  }

  const cloned: TargetElement[] = [];
  for (const el of allElements) {
    if (!fullSet.has(el.id)) continue;
    const isTop = topRoots.some((r) => r.id === el.id);
    cloned.push({
      ...el,
      id: idMap.get(el.id)!,
      label: isTop ? `${el.label} (Copy)` : el.label,
      parentId:
        el.parentId && idMap.has(el.parentId)
          ? idMap.get(el.parentId)!
          : el.parentId ?? null,
      x: Math.round(el.x + offset),
      y: Math.round(el.y + offset),
      borderRadii: el.borderRadii ? [...el.borderRadii] : undefined,
    });
  }

  return {
    cloned,
    topNewIds: topRoots.map((r) => idMap.get(r.id)!),
  };
}

interface UseTargetDesignerStateOptions {
  enabled: boolean;
  campaignTitle: string;
  design: TargetDesign;
  onCommitDesign: (next: TargetDesign) => void;
}

export function useTargetDesignerState({
  enabled,
  campaignTitle,
  design,
  onCommitDesign,
}: UseTargetDesignerStateOptions) {
  const [selectedElementIds, setSelectedElementIds] = useState<string[]>([]);
  const [clipboard, setClipboard] = useState<TargetElement[]>([]);
  const [history, setHistory] = useState<TargetDesign[]>([]);
  const [future, setFuture] = useState<TargetDesign[]>([]);

  const selectedElements = useMemo(
    () => design.elements.filter((el) => selectedElementIds.includes(el.id)),
    [design.elements, selectedElementIds],
  );
  const primarySelectedElement =
    selectedElements[selectedElements.length - 1] ?? null;

  const applyDesign = useCallback(
    (next: TargetDesign, recordHistory = true) => {
      if (recordHistory) {
        setHistory((h) => [...h.slice(-(STUDIO_HISTORY_LIMIT - 1)), design]);
        setFuture([]);
      }
      onCommitDesign(next);
    },
    [design, onCommitDesign],
  );

  const undo = useCallback(() => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [design, ...f.slice(0, STUDIO_HISTORY_LIMIT - 1)]);
    onCommitDesign(prev);
  }, [design, history, onCommitDesign]);

  const redo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h.slice(-(STUDIO_HISTORY_LIMIT - 1)), design]);
    onCommitDesign(next);
  }, [design, future, onCommitDesign]);

  const selectElement = useCallback(
    (id: string | null, additive = false) => {
      if (!id) {
        setSelectedElementIds([]);
        return;
      }
      if (!additive) {
        setSelectedElementIds([id]);
        return;
      }
      setSelectedElementIds((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
      );
    },
    [],
  );

  const selectAllElements = useCallback(() => {
    setSelectedElementIds(
      design.elements
        .filter((el) => el.visible !== false && !el.locked)
        .map((el) => el.id),
    );
  }, [design.elements]);

  const addElement = useCallback(
    (type: TargetElementType, position?: { x: number; y: number }) => {
      const created = createTargetElement(
        type,
        design.width,
        design.height,
        position,
      );
      applyDesign({
        ...design,
        elements: [...design.elements, created],
      });
      setSelectedElementIds([created.id]);
    },
    [applyDesign, design],
  );

  const updateElement = useCallback(
    (id: string, patch: Partial<TargetElement>, recordHistory = false) => {
      const target = design.elements.find((e) => e.id === id);
      if (!target) return;

      const dx = patch.x !== undefined ? Math.round(patch.x - target.x) : 0;
      const dy = patch.y !== undefined ? Math.round(patch.y - target.y) : 0;
      const hasMove = dx !== 0 || dy !== 0;

      const descendants =
        hasMove || patch.visible !== undefined
          ? collectTargetDescendantIds(design.elements, [id])
          : new Set([id]);

      const nextElements = design.elements.map((el) => {
        if (el.id === id) return { ...el, ...patch };
        if (!descendants.has(el.id)) return el;
        return {
          ...el,
          x: hasMove ? Math.round(el.x + dx) : el.x,
          y: hasMove ? Math.round(el.y + dy) : el.y,
          ...(patch.visible !== undefined ? { visible: patch.visible } : {}),
        };
      });

      applyDesign({ ...design, elements: nextElements }, recordHistory);
    },
    [applyDesign, design],
  );

  const updateSelectedElements = useCallback(
    (patch: Partial<TargetElement>, recordHistory = false) => {
      if (selectedElementIds.length === 0) return;
      const idSet = new Set(selectedElementIds);
      applyDesign(
        {
          ...design,
          elements: design.elements.map((el) =>
            idSet.has(el.id) ? { ...el, ...patch } : el,
          ),
        },
        recordHistory,
      );
    },
    [applyDesign, design, selectedElementIds],
  );

  const moveElementsByDelta = useCallback(
    (ids: string[], dx: number, dy: number, recordHistory = true) => {
      if (ids.length === 0 || (dx === 0 && dy === 0)) return;
      const affected = collectTargetDescendantIds(design.elements, ids);
      applyDesign(
        {
          ...design,
          elements: design.elements.map((el) =>
            affected.has(el.id)
              ? { ...el, x: Math.round(el.x + dx), y: Math.round(el.y + dy) }
              : el,
          ),
        },
        recordHistory,
      );
    },
    [applyDesign, design],
  );

  const batchUpdateElements = useCallback(
    (
      updates: Record<string, Partial<TargetElement>>,
      recordHistory = true,
    ) => {
      if (Object.keys(updates).length === 0) return;
      applyDesign(
        {
          ...design,
          elements: design.elements.map((el) =>
            updates[el.id] ? { ...el, ...updates[el.id] } : el,
          ),
        },
        recordHistory,
      );
    },
    [applyDesign, design],
  );

  const copySelected = useCallback(() => {
    if (selectedElementIds.length === 0) return;
    const { cloned } = cloneTargetElementsWithTree(
      design.elements,
      selectedElementIds,
      0,
    );
    setClipboard(cloned);
  }, [design.elements, selectedElementIds]);

  const pasteElements = useCallback(() => {
    if (clipboard.length === 0) return;
    const { cloned, topNewIds } = cloneTargetElementsWithTree(
      clipboard,
      clipboard.map((c) => c.id),
      18,
    );
    applyDesign({
      ...design,
      elements: [...design.elements, ...cloned],
    });
    setSelectedElementIds(topNewIds);
    setClipboard(cloned);
  }, [applyDesign, clipboard, design]);

  const duplicateElements = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      const { cloned, topNewIds } = cloneTargetElementsWithTree(
        design.elements,
        ids,
        18,
      );
      applyDesign({
        ...design,
        elements: [...design.elements, ...cloned],
      });
      setSelectedElementIds(topNewIds);
    },
    [applyDesign, design],
  );

  const duplicateSelected = useCallback(() => {
    duplicateElements(selectedElementIds);
  }, [duplicateElements, selectedElementIds]);

  const deleteElements = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      const toRemove = collectTargetDescendantIds(design.elements, ids);
      applyDesign({
        ...design,
        elements: design.elements.filter((el) => !toRemove.has(el.id)),
      });
      setSelectedElementIds((prev) => prev.filter((id) => !toRemove.has(id)));
    },
    [applyDesign, design],
  );

  const deleteSelected = useCallback(() => {
    deleteElements(selectedElementIds);
  }, [deleteElements, selectedElementIds]);

  const groupSelected = useCallback(() => {
    if (selectedElements.length === 0) {
      addElement("group");
      return;
    }

    const selSet = new Set(selectedElementIds);
    const topSelected = selectedElements.filter(
      (e) => !e.parentId || !selSet.has(e.parentId),
    );
    const minX = Math.min(...topSelected.map((e) => e.x));
    const minY = Math.min(...topSelected.map((e) => e.y));
    const maxX = Math.max(...topSelected.map((e) => e.x + e.width));
    const maxY = Math.max(...topSelected.map((e) => e.y + e.height));
    const commonParent = topSelected[0]?.parentId ?? null;
    const sameParent = topSelected.every(
      (e) => (e.parentId ?? null) === commonParent,
    );

    const groupEl: TargetElement = {
      id: generateTargetElementId("group"),
      type: "group",
      label: "Group",
      visible: true,
      parentId: sameParent ? commonParent : null,
      x: Math.round(minX),
      y: Math.round(minY),
      width: Math.max(24, Math.round(maxX - minX)),
      height: Math.max(24, Math.round(maxY - minY)),
      opacity: 1,
    };

    const topIds = new Set(topSelected.map((e) => e.id));
    const firstIdx = design.elements.findIndex((e) => topIds.has(e.id));
    const nextElements = design.elements.map((el) =>
      topIds.has(el.id) ? { ...el, parentId: groupEl.id } : el,
    );
    nextElements.splice(Math.max(0, firstIdx), 0, groupEl);

    applyDesign({ ...design, elements: nextElements });
    setSelectedElementIds([groupEl.id]);
  }, [
    addElement,
    applyDesign,
    design,
    selectedElementIds,
    selectedElements,
  ]);

  const ungroupSelected = useCallback(() => {
    const groups = selectedElements.filter((e) => e.type === "group");
    if (groups.length === 0) return;

    const groupMap = new Map(groups.map((g) => [g.id, g]));
    const freedIds: string[] = [];
    const nextElements = design.elements
      .filter((el) => !groupMap.has(el.id))
      .map((el) => {
        if (el.parentId && groupMap.has(el.parentId)) {
          freedIds.push(el.id);
          return { ...el, parentId: groupMap.get(el.parentId)!.parentId ?? null };
        }
        return el;
      });

    applyDesign({ ...design, elements: nextElements });
    setSelectedElementIds(freedIds);
  }, [applyDesign, design, selectedElements]);

  const reparentElement = useCallback(
    (childId: string, newParentId: string | null) => {
      if (childId === newParentId) return;
      if (
        newParentId &&
        isTargetDescendantOf(design.elements, newParentId, childId)
      ) {
        return;
      }
      applyDesign({
        ...design,
        elements: design.elements.map((el) => {
          if (el.id === childId) return { ...el, parentId: newParentId };
          if (newParentId && el.id === newParentId) {
            return { ...el, collapsed: false };
          }
          return el;
        }),
      });
    },
    [applyDesign, design],
  );

  const reorderElement = useCallback(
    (
      dragId: string,
      targetId: string,
      position: "above" | "below" | "inside",
    ) => {
      if (dragId === targetId) return;
      if (isTargetDescendantOf(design.elements, targetId, dragId)) return;

      if (position === "inside") {
        reparentElement(dragId, targetId);
        return;
      }

      const target = design.elements.find((e) => e.id === targetId);
      const dragged = design.elements.find((e) => e.id === dragId);
      if (!target || !dragged) return;

      // In layers list, higher index = visually on top ("above" in layer panel)
      const withoutDragged = design.elements.filter((e) => e.id !== dragId);
      const updatedDragged: TargetElement = {
        ...dragged,
        parentId: target.parentId ?? null,
      };
      const targetIdx = withoutDragged.findIndex((e) => e.id === targetId);
      if (targetIdx < 0) return;

      const insertIdx = position === "above" ? targetIdx + 1 : targetIdx;
      withoutDragged.splice(insertIdx, 0, updatedDragged);
      applyDesign({ ...design, elements: withoutDragged });
    },
    [applyDesign, design, reparentElement],
  );

  const alignSelected = useCallback(
    (axis: AlignAxis) => {
      if (selectedElements.length === 0) return;

      // Single selection -> align inside parent container or Artboard
      if (selectedElements.length === 1) {
        const el = selectedElements[0];
        const parent = el.parentId
          ? design.elements.find((p) => p.id === el.parentId) ?? null
          : null;
        const minX = parent ? parent.x : 0;
        const maxX = parent ? parent.x + parent.width : design.width;
        const minY = parent ? parent.y : 0;
        const maxY = parent ? parent.y + parent.height : design.height;

        let nx = el.x;
        let ny = el.y;
        switch (axis) {
          case "left":
            nx = minX;
            break;
          case "centerX":
            nx = Math.round((minX + maxX - el.width) / 2);
            break;
          case "right":
            nx = Math.round(maxX - el.width);
            break;
          case "top":
            ny = minY;
            break;
          case "centerY":
            ny = Math.round((minY + maxY - el.height) / 2);
            break;
          case "bottom":
            ny = Math.round(maxY - el.height);
            break;
        }
        moveElementsByDelta([el.id], nx - el.x, ny - el.y, true);
        return;
      }

      // Multi-selection -> align top-selected items to selection bounds
      const selSet = new Set(selectedElementIds);
      const topSel = selectedElements.filter(
        (e) => !e.parentId || !selSet.has(e.parentId),
      );
      if (topSel.length < 2) return;

      const minX = Math.min(...topSel.map((e) => e.x));
      const maxX = Math.max(...topSel.map((e) => e.x + e.width));
      const minY = Math.min(...topSel.map((e) => e.y));
      const maxY = Math.max(...topSel.map((e) => e.y + e.height));
      const midX = (minX + maxX) / 2;
      const midY = (minY + maxY) / 2;

      const deltaById = new Map<string, { dx: number; dy: number }>();
      for (const root of topSel) {
        let nx = root.x;
        let ny = root.y;
        switch (axis) {
          case "left":
            nx = minX;
            break;
          case "centerX":
            nx = Math.round(midX - root.width / 2);
            break;
          case "right":
            nx = Math.round(maxX - root.width);
            break;
          case "top":
            ny = minY;
            break;
          case "centerY":
            ny = Math.round(midY - root.height / 2);
            break;
          case "bottom":
            ny = Math.round(maxY - root.height);
            break;
        }
        const dx = nx - root.x;
        const dy = ny - root.y;
        if (dx === 0 && dy === 0) continue;
        for (const did of collectTargetDescendantIds(design.elements, [
          root.id,
        ])) {
          deltaById.set(did, { dx, dy });
        }
      }

      applyDesign({
        ...design,
        elements: design.elements.map((el) => {
          const d = deltaById.get(el.id);
          return d ? { ...el, x: el.x + d.dx, y: el.y + d.dy } : el;
        }),
      });
    },
    [
      applyDesign,
      design,
      moveElementsByDelta,
      selectedElementIds,
      selectedElements,
    ],
  );

  const distributeSelected = useCallback(
    (axis: DistributeAxis) => {
      const selSet = new Set(selectedElementIds);
      const topSel = selectedElements.filter(
        (e) => !e.parentId || !selSet.has(e.parentId),
      );
      if (topSel.length < 3) return;

      const sorted = [...topSel].sort((a, b) =>
        axis === "horizontal"
          ? a.x + a.width / 2 - (b.x + b.width / 2)
          : a.y + a.height / 2 - (b.y + b.height / 2),
      );

      const deltaById = new Map<string, { dx: number; dy: number }>();
      if (axis === "horizontal") {
        const firstCx = sorted[0].x + sorted[0].width / 2;
        const lastCx =
          sorted[sorted.length - 1].x + sorted[sorted.length - 1].width / 2;
        const step = (lastCx - firstCx) / (sorted.length - 1);
        sorted.forEach((item, idx) => {
          const targetX = Math.round(firstCx + step * idx - item.width / 2);
          const dx = targetX - item.x;
          if (dx === 0) return;
          for (const did of collectTargetDescendantIds(design.elements, [
            item.id,
          ])) {
            deltaById.set(did, { dx, dy: 0 });
          }
        });
      } else {
        const firstCy = sorted[0].y + sorted[0].height / 2;
        const lastCy =
          sorted[sorted.length - 1].y + sorted[sorted.length - 1].height / 2;
        const step = (lastCy - firstCy) / (sorted.length - 1);
        sorted.forEach((item, idx) => {
          const targetY = Math.round(firstCy + step * idx - item.height / 2);
          const dy = targetY - item.y;
          if (dy === 0) return;
          for (const did of collectTargetDescendantIds(design.elements, [
            item.id,
          ])) {
            deltaById.set(did, { dx: 0, dy });
          }
        });
      }

      applyDesign({
        ...design,
        elements: design.elements.map((el) => {
          const d = deltaById.get(el.id);
          return d ? { ...el, x: el.x + d.dx, y: el.y + d.dy } : el;
        }),
      });
    },
    [applyDesign, design, selectedElementIds, selectedElements],
  );

  const flipSelected = useCallback(
    (axis: FlipAxis) => {
      if (selectedElements.length === 0) return;
      const targetSet = collectTargetDescendantIds(
        design.elements,
        selectedElementIds,
      );
      const affected = design.elements.filter((e) => targetSet.has(e.id));
      if (affected.length === 0) return;

      let pivotX = design.width / 2;
      let pivotY = design.height / 2;
      if (selectedElements.length > 1) {
        const minX = Math.min(...affected.map((e) => e.x));
        const maxX = Math.max(...affected.map((e) => e.x + e.width));
        const minY = Math.min(...affected.map((e) => e.y));
        const maxY = Math.max(...affected.map((e) => e.y + e.height));
        pivotX = (minX + maxX) / 2;
        pivotY = (minY + maxY) / 2;
      } else {
        const s = selectedElements[0];
        const parent = s.parentId
          ? design.elements.find((p) => p.id === s.parentId) ?? null
          : null;
        if (parent) {
          pivotX = parent.x + parent.width / 2;
          pivotY = parent.y + parent.height / 2;
        }
      }

      applyDesign({
        ...design,
        elements: design.elements.map((el) => {
          if (!targetSet.has(el.id)) return el;
          if (axis === "horizontal") {
            const cx = el.x + el.width / 2;
            const nextCx = pivotX - (cx - pivotX);
            return {
              ...el,
              x: Math.round(nextCx - el.width / 2),
              rotation: -(el.rotation ?? 0),
            };
          }
          const cy = el.y + el.height / 2;
          const nextCy = pivotY - (cy - pivotY);
          return {
            ...el,
            y: Math.round(nextCy - el.height / 2),
          };
        }),
      });
    },
    [applyDesign, design, selectedElementIds, selectedElements],
  );

  const changeAspect = useCallback(
    (presetId: TargetAspectPresetId) => {
      const preset = TARGET_ASPECT_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      const sx = preset.width / design.width;
      const sy = preset.height / design.height;
      applyDesign({
        ...design,
        presetId: preset.id,
        width: preset.width,
        height: preset.height,
        elements: design.elements.map((el) => ({
          ...el,
          x: Math.round(el.x * sx),
          y: Math.round(el.y * sy),
          width: Math.max(24, Math.round(el.width * sx)),
          height: Math.max(4, Math.round(el.height * sy)),
        })),
      });
    },
    [applyDesign, design],
  );

  const selectStarter = useCallback(
    (starter: TargetDesignStarter) => {
      applyDesign(starter.create(campaignTitle));
      setSelectedElementIds([]);
    },
    [applyDesign, campaignTitle],
  );

  const boostAr = useCallback(() => {
    applyDesign({
      ...design,
      pattern: design.pattern === "none" ? "geometric" : design.pattern,
      patternOpacity: Math.max(0.32, design.patternOpacity),
    });
  }, [applyDesign, design]);

  // Global Figma keyboard shortcuts while in Target mode
  useEffect(() => {
    if (!enabled) return;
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
      if (mod && key === "c" && selectedElementIds.length > 0) {
        e.preventDefault();
        copySelected();
        return;
      }
      if (mod && key === "v" && clipboard.length > 0) {
        e.preventDefault();
        pasteElements();
        return;
      }
      if (mod && key === "d" && selectedElementIds.length > 0) {
        e.preventDefault();
        duplicateSelected();
        return;
      }
      if (mod && key === "g") {
        e.preventDefault();
        if (e.shiftKey) ungroupSelected();
        else groupSelected();
        return;
      }
      if (mod && key === "a") {
        e.preventDefault();
        selectAllElements();
        return;
      }
      if (
        (e.key === "Delete" || e.key === "Backspace") &&
        selectedElementIds.length > 0
      ) {
        e.preventDefault();
        deleteSelected();
        return;
      }
      if (e.key === "Escape") {
        setSelectedElementIds([]);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    clipboard.length,
    copySelected,
    deleteSelected,
    duplicateSelected,
    enabled,
    groupSelected,
    pasteElements,
    redo,
    selectAllElements,
    selectedElementIds.length,
    undo,
    ungroupSelected,
  ]);

  return {
    selectedElementIds,
    selectedElements,
    primarySelectedElement,
    setSelectedElementIds,
    selectElement,
    selectAllElements,
    canUndo: history.length > 0,
    canRedo: future.length > 0,
    canPaste: clipboard.length > 0,
    canUngroup: selectedElements.some((e) => e.type === "group"),
    undo,
    redo,
    applyDesign,
    addElement,
    updateElement,
    updateSelectedElements,
    moveElementsByDelta,
    batchUpdateElements,
    copySelected,
    pasteElements,
    duplicateElements,
    duplicateSelected,
    deleteElements,
    deleteSelected,
    groupSelected,
    ungroupSelected,
    reparentElement,
    reorderElement,
    alignSelected,
    distributeSelected,
    flipSelected,
    changeAspect,
    selectStarter,
    boostAr,
  };
}
