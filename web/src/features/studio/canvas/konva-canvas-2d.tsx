"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type Konva from "konva";
import {
  Group,
  Image as KonvaImage,
  Layer,
  Line,
  Rect,
  Stage,
  Text,
  Transformer,
} from "react-konva";
import { LocateFixed, Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  BASE_TARGET_WIDTH_PX,
  BLOCK_DRAG_MIME,
  STUDIO_ZOOM,
} from "@/constants/studio";
import type {
  BlockBatchUpdates,
  CampaignSettings,
  CanvasTool2D,
  SnapGuideLine,
  SpatialBlock,
  SpatialBlockType,
} from "@/types";
import { cn } from "@/lib/utils";
import { collectDescendantIds } from "../utils/hierarchy";
import { KonvaBlockNode, useKonvaImage } from "./konva-block-node";
import { computeSmartSnap } from "./konva-snaplines";

function isLightHex(hex: string): boolean {
  const clean = hex.replace(/^#/, "");
  if (clean.length !== 6) return false;
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 155;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

interface MarqueeWorld {
  startX: number;
  startY: number;
  curX: number;
  curY: number;
}

export interface KonvaCanvas2DProps {
  imageUrl: string;
  aspectRatio: number;
  blocks: SpatialBlock[];
  selectedBlockIds: string[];
  settings: CampaignSettings;
  showGrid: boolean;
  tool: CanvasTool2D;
  studioBg: string;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  onSelectBlock: (id: string | null, additive?: boolean) => void;
  onSelectMany: (ids: string[]) => void;
  onMoveBlocksByDelta: (
    ids: string[],
    dx: number,
    dy: number,
    dz?: number,
    commitHistory?: boolean,
  ) => void;
  onBatchUpdateBlocks: (
    updates: BlockBatchUpdates,
    commitHistory?: boolean,
  ) => void;
  onDropBlock: (
    type: SpatialBlockType,
    position?: { x: number; y: number },
  ) => void;
}

export function KonvaCanvas2D({
  imageUrl,
  aspectRatio,
  blocks,
  selectedBlockIds,
  settings,
  showGrid,
  tool,
  studioBg,
  zoom,
  onZoomChange,
  onSelectBlock,
  onSelectMany,
  onMoveBlocksByDelta,
  onBatchUpdateBlocks,
  onDropBlock,
}: KonvaCanvas2DProps) {
  const lightBg = isLightHex(studioBg);
  const t = useTranslations("studio.canvas");
  const tBlocks = useTranslations("studio.blocks");

  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const worldLayerRef = useRef<Konva.Layer | null>(null);
  const transformerRef = useRef<Konva.Transformer | null>(null);
  const nodeMapRef = useRef<Map<string, Konva.Group>>(new Map());
  const hasInitializedRef = useRef(false);
  const lastZoomPropRef = useRef(zoom);
  const marqueeRef = useRef<MarqueeWorld | null>(null);
  const multiDragCommittedRef = useRef(false);

  const [stageSize, setStageSize] = useState({ width: 900, height: 640 });
  const [stageView, setStageView] = useState({ x: 450, y: 320, scale: zoom });
  const [spacePressed, setSpacePressed] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const [snapGuides, setSnapGuides] = useState<SnapGuideLine[]>([]);
  const [marquee, setMarquee] = useState<MarqueeWorld | null>(null);

  const editingBlock = useMemo(
    () =>
      editingBlockId
        ? blocks.find((b) => b.id === editingBlockId) ?? null
        : null,
    [blocks, editingBlockId],
  );

  const handleStartInlineEdit = useCallback((blk: SpatialBlock) => {
    setEditingBlockId(blk.id);
    setEditingText(blk.content.text || blk.content.title || "");
  }, []);

  const commitInlineEdit = useCallback(() => {
    if (!editingBlock) {
      setEditingBlockId(null);
      return;
    }
    onBatchUpdateBlocks(
      {
        [editingBlock.id]: {
          content: { ...editingBlock.content, text: editingText },
        },
      },
      true,
    );
    setEditingBlockId(null);
  }, [editingBlock, editingText, onBatchUpdateBlocks]);

  const targetImage = useKonvaImage(imageUrl);
  const isPanMode = tool === "hand" || spacePressed;

  const targetWidthPx = BASE_TARGET_WIDTH_PX;
  const targetHeightPx = Math.round(
    BASE_TARGET_WIDTH_PX / clamp(aspectRatio || 1.5, 0.4, 2.5),
  );

  // Measure container dynamically via ResizeObserver
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.max(200, Math.round(rect.width));
      const h = Math.max(200, Math.round(rect.height));
      setStageSize({ width: w, height: h });

      if (!hasInitializedRef.current) {
        hasInitializedRef.current = true;
        setStageView({ x: w / 2, y: h / 2, scale: zoom });
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [zoom]);

  const centerView = useCallback(
    (nextScale = 1) => {
      const clamped = clamp(round2(nextScale), STUDIO_ZOOM.min, STUDIO_ZOOM.max);
      lastZoomPropRef.current = clamped;
      setStageView({
        x: stageSize.width / 2,
        y: stageSize.height / 2,
        scale: clamped,
      });
      onZoomChange(clamped);
    },
    [onZoomChange, stageSize.height, stageSize.width],
  );

  // Respond to external zoom changes from toolbar buttons
  useEffect(() => {
    if (Math.abs(zoom - lastZoomPropRef.current) < 0.005) return;
    lastZoomPropRef.current = zoom;
    setStageView((prev) => {
      const cx = stageSize.width / 2;
      const cy = stageSize.height / 2;
      const ratio = zoom / Math.max(0.1, prev.scale);
      return {
        scale: zoom,
        x: cx - (cx - prev.x) * ratio,
        y: cy - (cy - prev.y) * ratio,
      };
    });
  }, [stageSize.height, stageSize.width, zoom]);

  // Native Figma trackpad & wheel UX:
  // - 2-finger swipe / scroll wheel -> smooth Pan
  // - Trackpad pinch (ctrlKey) or Cmd/Ctrl + wheel -> zoom toward cursor
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    function handleWheel(e: WheelEvent) {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        const rect = el!.getBoundingClientRect();
        const cursorX = e.clientX - rect.left;
        const cursorY = e.clientY - rect.top;

        setStageView((prev) => {
          const factor = Math.exp(-e.deltaY * 0.008);
          const nextScale = clamp(
            prev.scale * factor,
            STUDIO_ZOOM.min,
            STUDIO_ZOOM.max,
          );
          const ratio = nextScale / prev.scale;
          const nextX = cursorX - (cursorX - prev.x) * ratio;
          const nextY = cursorY - (cursorY - prev.y) * ratio;
          const rounded = round2(nextScale);
          if (Math.abs(rounded - lastZoomPropRef.current) >= 0.01) {
            lastZoomPropRef.current = rounded;
            queueMicrotask(() => onZoomChange(rounded));
          }
          return { x: nextX, y: nextY, scale: nextScale };
        });
      } else {
        setStageView((prev) => ({
          ...prev,
          x: prev.x - e.deltaX,
          y: prev.y - e.deltaY,
        }));
      }
    }

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [onZoomChange]);

  // Spacebar to pan + Shift+1 to fit/center canvas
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
      if (e.code === "Space" && !e.repeat) {
        setSpacePressed(true);
      } else if (e.shiftKey && (e.key === "!" || e.code === "Digit1")) {
        e.preventDefault();
        centerView(1);
      }
    }
    function onKeyUp(e: KeyboardEvent) {
      if (e.code === "Space") {
        setSpacePressed(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [centerView]);

  // Build visible scene-graph hierarchy
  const { visibleBlocks, rootBlocks, childrenByParent, blockById } =
    useMemo(() => {
      const visible = blocks.filter((b) => b.visible);
      const map = new Map<string, SpatialBlock>();
      for (const b of visible) map.set(b.id, b);

      const roots: SpatialBlock[] = [];
      const children = new Map<string, SpatialBlock[]>();

      for (const b of visible) {
        if (b.parentId && map.has(b.parentId)) {
          const list = children.get(b.parentId) ?? [];
          list.push(b);
          children.set(b.parentId, list);
        } else {
          roots.push(b);
        }
      }

      return {
        visibleBlocks: visible,
        rootBlocks: roots,
        childrenByParent: children,
        blockById: map,
      };
    }, [blocks]);

  const selectedSet = useMemo(
    () => new Set(selectedBlockIds),
    [selectedBlockIds],
  );

  // Only attach Transformer to top-most selected unlocked nodes
  // (prevents double-transform when both a parent and child are selected)
  const topSelectedIds = useMemo(() => {
    return selectedBlockIds.filter((id) => {
      const b = blockById.get(id);
      if (!b || b.locked) return false;
      let cur = b.parentId ?? null;
      while (cur) {
        if (selectedSet.has(cur)) return false;
        cur = blockById.get(cur)?.parentId ?? null;
      }
      return true;
    });
  }, [blockById, selectedBlockIds, selectedSet]);

  const topSelectedSet = useMemo(
    () => new Set(topSelectedIds),
    [topSelectedIds],
  );

  // Sync Konva Transformer attached nodes
  useEffect(() => {
    const tr = transformerRef.current;
    if (!tr) return;
    if (isPanMode) {
      tr.nodes([]);
      tr.getLayer()?.batchDraw();
      return;
    }

    const nodes: Konva.Node[] = [];
    for (const id of topSelectedIds) {
      const n = nodeMapRef.current.get(id);
      if (n) nodes.push(n);
    }
    tr.nodes(nodes);
    tr.getLayer()?.batchDraw();
  }, [isPanMode, topSelectedIds, blocks]);

  const handleRegisterNode = useCallback(
    (id: string, node: Konva.Group | null) => {
      if (node) {
        nodeMapRef.current.set(id, node);
      } else {
        nodeMapRef.current.delete(id);
      }
    },
    [],
  );

  const getWorldCenterFromNode = useCallback((node: Konva.Group) => {
    const layer = worldLayerRef.current;
    if (!layer) return { x: 0, y: 0 };
    const absPos = node.getAbsolutePosition();
    const inv = layer.getAbsoluteTransform().copy().invert();
    return inv.point(absPos);
  }, []);

  const handleDragStartNode = useCallback(
    (block: SpatialBlock) => {
      if (!selectedSet.has(block.id)) {
        onSelectBlock(block.id, false);
      }
    },
    [onSelectBlock, selectedSet],
  );

  const handleDragMoveNode = useCallback(
    (block: SpatialBlock, node: Konva.Group) => {
      // Snap only when dragging a single top node
      if (topSelectedIds.length > 1 && topSelectedSet.has(block.id)) {
        setSnapGuides([]);
        return;
      }

      const layer = worldLayerRef.current;
      if (!layer) return;

      const curWorld = getWorldCenterFromNode(node);
      const { snappedWorldX, snappedWorldY, guides } = computeSmartSnap({
        draggedBlock: block,
        candidateWorldX: curWorld.x,
        candidateWorldY: curWorld.y,
        allBlocks: visibleBlocks,
        targetWidthPx,
        targetHeightPx,
        zoom: stageView.scale,
      });

      const dxWorld = snappedWorldX - curWorld.x;
      const dyWorld = snappedWorldY - curWorld.y;
      if (Math.abs(dxWorld) > 0.01 || Math.abs(dyWorld) > 0.01) {
        node.position({
          x: node.x() + dxWorld,
          y: node.y() + dyWorld,
        });
      }
      setSnapGuides(guides);
    },
    [
      getWorldCenterFromNode,
      stageView.scale,
      targetHeightPx,
      targetWidthPx,
      topSelectedIds.length,
      topSelectedSet,
      visibleBlocks,
    ],
  );

  const handleDragEndNode = useCallback(
    (block: SpatialBlock, node: Konva.Group) => {
      setSnapGuides([]);
      const isMulti = topSelectedIds.length > 1 && topSelectedSet.has(block.id);
      if (isMulti) {
        if (multiDragCommittedRef.current) return;
        multiDragCommittedRef.current = true;
        queueMicrotask(() => {
          multiDragCommittedRef.current = false;
        });
      }

      const nextWorld = getWorldCenterFromNode(node);
      const nextX = round2(nextWorld.x / targetWidthPx);
      const nextY = round2(-nextWorld.y / targetWidthPx);
      const dx = round2(nextX - block.x);
      const dy = round2(nextY - block.y);

      if (dx === 0 && dy === 0) return;

      const movingIds = isMulti ? topSelectedIds : [block.id];
      onMoveBlocksByDelta(movingIds, dx, dy, 0, true);
    },
    [
      getWorldCenterFromNode,
      onMoveBlocksByDelta,
      targetWidthPx,
      topSelectedIds,
      topSelectedSet,
    ],
  );

  // Handle Figma Transformer resize (single or multi-select)
  const handleTransformEnd = useCallback(() => {
    const tr = transformerRef.current;
    const layer = worldLayerRef.current;
    if (!tr || !layer) return;

    const nodes = tr.nodes() as Konva.Group[];
    if (nodes.length === 0) return;

    const updates: BlockBatchUpdates = {};
    const layerInv = layer.getAbsoluteTransform().copy().invert();

    for (const node of nodes) {
      const id = node.id();
      const block = blockById.get(id);
      if (!block) continue;

      const scaleX = node.scaleX();
      const scaleY = node.scaleY();
      const wPx = block.width * targetWidthPx;
      const hPx = block.height * targetWidthPx;

      // Exact visual center in absolute coords (accounts for scale + offset)
      const absCenter = node
        .getAbsoluteTransform()
        .point({ x: wPx / 2, y: hPx / 2 });
      const worldCenter = layerInv.point(absCenter);

      const nextW = clamp(round2(block.width * scaleX), 0.12, 2.4);
      const nextH = clamp(round2(block.height * scaleY), 0.06, 2.0);
      const nextX = round2(worldCenter.x / targetWidthPx);
      const nextY = round2(-worldCenter.y / targetWidthPx);

      // Reset Konva node scale immediately so React re-render owns width/height
      node.scaleX(1);
      node.scaleY(1);
      node.rotation(0);

      updates[id] = {
        x: nextX,
        y: nextY,
        width: nextW,
        height: nextH,
      };

      // If resizing a logical Group, proportionally scale & reposition its descendants
      // If resizing a Card frame (like Figma Frame), keep children crisp and only translate by center delta if needed
      if (block.type === "group") {
        const descendants = collectDescendantIds(blocks, [id]);
        descendants.delete(id);
        for (const childId of descendants) {
          const child = blockById.get(childId);
          if (!child) continue;
          const relX = child.x - block.x;
          const relY = child.y - block.y;
          updates[childId] = {
            x: round2(nextX + relX * scaleX),
            y: round2(nextY + relY * scaleY),
            width: clamp(round2(child.width * scaleX), 0.08, 2.4),
            height: clamp(round2(child.height * scaleY), 0.05, 2.0),
          };
        }
      }
    }

    if (Object.keys(updates).length > 0) {
      onBatchUpdateBlocks(updates, true);
    }
  }, [blockById, blocks, onBatchUpdateBlocks, targetWidthPx]);

  // Empty-stage Marquee Selection
  const handleStageMouseDown = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent>) => {
      if (isPanMode || e.evt.button !== 0) return;
      const stage = e.target.getStage();
      if (!stage) return;
      // Only start marquee when clicking empty stage or AR Target image background
      const clickedTargetName = e.target.name();
      const isEmptyArea =
        e.target === stage || clickedTargetName === "ar-target-bg";
      if (!isEmptyArea) return;

      const layer = worldLayerRef.current;
      if (!layer) return;
      const pt = layer.getRelativePointerPosition();
      if (!pt) return;

      const box: MarqueeWorld = {
        startX: pt.x,
        startY: pt.y,
        curX: pt.x,
        curY: pt.y,
      };
      marqueeRef.current = box;
      setMarquee(box);
    },
    [isPanMode],
  );

  const handleStageMouseMove = useCallback(() => {
    if (!marqueeRef.current) return;
    const layer = worldLayerRef.current;
    if (!layer) return;
    const pt = layer.getRelativePointerPosition();
    if (!pt) return;
    const next: MarqueeWorld = {
      ...marqueeRef.current,
      curX: pt.x,
      curY: pt.y,
    };
    marqueeRef.current = next;
    setMarquee(next);
  }, []);

  const handleStageMouseUp = useCallback(() => {
    const box = marqueeRef.current;
    if (!box) return;
    marqueeRef.current = null;
    setMarquee(null);

    const x1 = Math.min(box.startX, box.curX);
    const x2 = Math.max(box.startX, box.curX);
    const y1 = Math.min(box.startY, box.curY);
    const y2 = Math.max(box.startY, box.curY);

    if (x2 - x1 < 4 && y2 - y1 < 4) {
      onSelectBlock(null);
      return;
    }

    const hitIds: string[] = [];
    for (const b of visibleBlocks) {
      if (b.locked) continue;
      const cx = b.x * targetWidthPx;
      const cy = -b.y * targetWidthPx;
      const halfW = (b.width * targetWidthPx) / 2;
      const halfH = (b.height * targetWidthPx) / 2;
      const intersects =
        cx - halfW <= x2 &&
        cx + halfW >= x1 &&
        cy - halfH <= y2 &&
        cy + halfH >= y1;
      if (intersects) hitIds.push(b.id);
    }

    onSelectMany(hitIds);
  }, [onSelectBlock, onSelectMany, targetWidthPx, visibleBlocks]);

  // Drop new component from left sidebar into exact Konva world coordinates
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const type = e.dataTransfer.getData(BLOCK_DRAG_MIME) as SpatialBlockType;
    if (!type) return;

    const el = containerRef.current;
    if (!el) {
      onDropBlock(type);
      return;
    }

    const rect = el.getBoundingClientRect();
    const pointerX = e.clientX - rect.left;
    const pointerY = e.clientY - rect.top;
    const worldX = (pointerX - stageView.x) / stageView.scale;
    const worldY = (pointerY - stageView.y) / stageView.scale;

    onDropBlock(type, {
      x: round2(clamp(worldX / targetWidthPx, -1.6, 1.6)),
      y: round2(clamp(-worldY / targetWidthPx, -1.2, 1.2)),
    });
  };

  // Single-selected block dimension pill
  const singleSelectedBlock =
    selectedBlockIds.length === 1
      ? blockById.get(selectedBlockIds[0]) ?? null
      : null;

  const gridDotSize = Math.max(12, Math.round(20 * stageView.scale));

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative flex-1 overflow-hidden select-none",
        isPanMode ? "cursor-grab active:cursor-grabbing" : "cursor-default",
      )}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes(BLOCK_DRAG_MIME)) {
          e.preventDefault();
          e.dataTransfer.dropEffect = "copy";
          setDragOver(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) {
          setDragOver(false);
        }
      }}
      onDrop={handleDrop}
      style={{
        backgroundColor: studioBg,
        backgroundImage: showGrid
          ? lightBg
            ? "radial-gradient(circle, rgba(24,24,27,0.16) 1px, transparent 1px)"
            : "radial-gradient(circle, rgba(255,255,255,0.12) 1px, transparent 1px)"
          : undefined,
        backgroundSize: showGrid ? `${gridDotSize}px ${gridDotSize}px` : undefined,
        backgroundPosition: showGrid
          ? `${stageView.x % gridDotSize}px ${stageView.y % gridDotSize}px`
          : undefined,
      }}
    >
      <Stage
        ref={stageRef}
        width={stageSize.width}
        height={stageSize.height}
        x={stageView.x}
        y={stageView.y}
        scaleX={stageView.scale}
        scaleY={stageView.scale}
        draggable={isPanMode}
        onDragEnd={(e) => {
          if (e.target !== stageRef.current) return;
          setStageView((prev) => ({
            ...prev,
            x: e.target.x(),
            y: e.target.y(),
          }));
        }}
        onMouseDown={handleStageMouseDown}
        onMouseMove={handleStageMouseMove}
        onMouseUp={handleStageMouseUp}
      >
        <Layer ref={worldLayerRef}>
          {/* AR Target Image centered at world (0, 0) */}
          <Group
            x={-targetWidthPx / 2}
            y={-targetHeightPx / 2}
            name="ar-target-bg"
          >
            <Rect
              name="ar-target-bg"
              width={targetWidthPx}
              height={targetHeightPx}
              cornerRadius={12}
              fill="#09090b"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth={1.5}
              shadowColor="rgba(0,0,0,0.55)"
              shadowBlur={32}
              shadowOffsetY={12}
            />
            {targetImage ? (
              <Group
                clipFunc={(ctx) => {
                  ctx.beginPath();
                  ctx.roundRect(0, 0, targetWidthPx, targetHeightPx, 12);
                  ctx.closePath();
                }}
                listening={false}
              >
                <KonvaImage
                  image={targetImage}
                  width={targetWidthPx}
                  height={targetHeightPx}
                />
              </Group>
            ) : null}

            {/* AR Corner Brackets */}
            {[
              [10, 26, 10, 10, 26, 10],
              [
                targetWidthPx - 26,
                10,
                targetWidthPx - 10,
                10,
                targetWidthPx - 10,
                26,
              ],
              [
                10,
                targetHeightPx - 26,
                10,
                targetHeightPx - 10,
                26,
                targetHeightPx - 10,
              ],
              [
                targetWidthPx - 26,
                targetHeightPx - 10,
                targetWidthPx - 10,
                targetHeightPx - 10,
                targetWidthPx - 10,
                targetHeightPx - 26,
              ],
            ].map((pts, i) => (
              <Line
                key={i}
                points={pts}
                stroke="rgba(255,255,255,0.82)"
                strokeWidth={2}
                lineCap="round"
                lineJoin="round"
                listening={false}
              />
            ))}

            {/* Target Label Pill */}
            <Group
              x={targetWidthPx / 2 - 76}
              y={targetHeightPx - 26}
              listening={false}
            >
              <Rect
                width={152}
                height={18}
                cornerRadius={9}
                fill="rgba(0,0,0,0.7)"
              />
              <Text
                width={152}
                height={18}
                text={t("targetLabel")}
                fontSize={10}
                fontFamily="'Be Vietnam Pro', sans-serif"
                fill="rgba(255,255,255,0.9)"
                align="center"
                verticalAlign="middle"
              />
            </Group>
          </Group>

          {/* True Nested Scene-Graph Blocks */}
          {rootBlocks.map((block) => (
            <KonvaBlockNode
              key={block.id}
              block={block}
              parentBlock={null}
              childrenByParent={childrenByParent}
              selectedSet={selectedSet}
              hoveredId={hoveredId}
              editingId={editingBlockId}
              targetWidthPx={targetWidthPx}
              settings={settings}
              isPanMode={isPanMode}
              onRegisterNode={handleRegisterNode}
              onHoverChange={setHoveredId}
              onSelect={onSelectBlock}
              onStartInlineEdit={handleStartInlineEdit}
              onDragStartNode={handleDragStartNode}
              onDragMoveNode={handleDragMoveNode}
              onDragEndNode={handleDragEndNode}
            />
          ))}

          {/* Figma Smart Magnetic Snap Guidelines */}
          {snapGuides.map((guide, idx) => (
            <Line
              key={idx}
              points={
                guide.orientation === "vertical"
                  ? [guide.position, guide.start, guide.position, guide.end]
                  : [guide.start, guide.position, guide.end, guide.position]
              }
              stroke="#ff3b9a"
              strokeWidth={1 / Math.max(0.25, stageView.scale)}
              dash={[
                4 / Math.max(0.25, stageView.scale),
                3 / Math.max(0.25, stageView.scale),
              ]}
              listening={false}
            />
          ))}

          {/* Single-Selection Live Size Badge (W × H) */}
          {singleSelectedBlock && !isPanMode ? (
            <Group
              x={singleSelectedBlock.x * targetWidthPx - 36}
              y={
                -singleSelectedBlock.y * targetWidthPx +
                (singleSelectedBlock.height * targetWidthPx) / 2 +
                8 / Math.max(0.4, stageView.scale)
              }
              scaleX={1 / Math.max(0.5, stageView.scale)}
              scaleY={1 / Math.max(0.5, stageView.scale)}
              listening={false}
            >
              <Rect width={72} height={18} cornerRadius={4} fill="#2f7cf6" />
              <Text
                width={72}
                height={18}
                text={`${Math.round(singleSelectedBlock.width * targetWidthPx)} × ${Math.round(singleSelectedBlock.height * targetWidthPx)}`}
                fontSize={10}
                fontFamily="'JetBrains Mono', monospace"
                fill="#ffffff"
                align="center"
                verticalAlign="middle"
              />
            </Group>
          ) : null}

          {/* Figma-grade Multi-Select & Single-Select Transformer */}
          <Transformer
            ref={transformerRef}
            rotateEnabled={false}
            keepRatio={false}
            ignoreStroke
            borderStroke="#2f7cf6"
            borderStrokeWidth={1.5}
            anchorStroke="#2f7cf6"
            anchorFill="#ffffff"
            anchorSize={8}
            anchorCornerRadius={2}
            anchorStrokeWidth={1.5}
            enabledAnchors={[
              "top-left",
              "top-center",
              "top-right",
              "middle-left",
              "middle-right",
              "bottom-left",
              "bottom-center",
              "bottom-right",
            ]}
            boundBoxFunc={(oldBox, newBox) => {
              if (Math.abs(newBox.width) < 28 || Math.abs(newBox.height) < 16) {
                return oldBox;
              }
              return newBox;
            }}
            onTransformEnd={handleTransformEnd}
          />

          {/* Figma Marquee Selection Rectangle */}
          {marquee ? (
            <Rect
              x={Math.min(marquee.startX, marquee.curX)}
              y={Math.min(marquee.startY, marquee.curY)}
              width={Math.abs(marquee.curX - marquee.startX)}
              height={Math.abs(marquee.curY - marquee.startY)}
              fill="rgba(47, 124, 246, 0.14)"
              stroke="#2f7cf6"
              strokeWidth={1 / Math.max(0.25, stageView.scale)}
              listening={false}
            />
          ) : null}
        </Layer>
      </Stage>

      {/* Direct Inline Text Editor Overlay (Double-Click any Text layer like Figma) */}
      {editingBlock ? (
        <textarea
          autoFocus
          value={editingText}
          onChange={(e) => setEditingText(e.target.value)}
          onBlur={commitInlineEdit}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              setEditingBlockId(null);
            } else if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
              e.preventDefault();
              commitInlineEdit();
            }
          }}
          style={{
            position: "absolute",
            left:
              stageView.x +
              (editingBlock.x - editingBlock.width / 2) *
                targetWidthPx *
                stageView.scale,
            top:
              stageView.y +
              (-editingBlock.y - editingBlock.height / 2) *
                targetWidthPx *
                stageView.scale,
            width: Math.max(
              40,
              editingBlock.width * targetWidthPx * stageView.scale,
            ),
            height: Math.max(
              24,
              editingBlock.height * targetWidthPx * stageView.scale,
            ),
            fontSize: `${Math.max(10, (editingBlock.style.fontSize ?? 20) * stageView.scale)}px`,
            fontWeight:
              editingBlock.style.fontWeight === "bold" ||
              editingBlock.style.fontWeight === "semibold"
                ? 700
                : 400,
            lineHeight: editingBlock.style.lineHeight ?? 1.25,
            letterSpacing: `${(editingBlock.style.letterSpacing ?? 0) * stageView.scale}px`,
            textAlign: editingBlock.style.textAlign ?? "center",
            color: editingBlock.style.textColor || "#ffffff",
            fontFamily:
              (editingBlock.style.fontFamily ?? settings.fontFamily) === "serif"
                ? "Georgia, serif"
                : (editingBlock.style.fontFamily ?? settings.fontFamily) ===
                    "mono"
                  ? "'JetBrains Mono', ui-monospace, monospace"
                  : "'Be Vietnam Pro', ui-sans-serif, sans-serif",
          }}
          className="z-40 resize-none overflow-hidden rounded bg-black/25 px-1.5 py-0.5 outline-none ring-2 ring-[#0d99ff] backdrop-blur-[2px]"
        />
      ) : null}

      {/* Drag-over Visual Drop Indicator */}
      {dragOver ? (
        <div className="pointer-events-none absolute inset-3 z-40 flex items-center justify-center rounded-xl border-2 border-dashed border-[#2f7cf6] bg-[#2f7cf6]/10 backdrop-blur-[1px]">
          <span className="rounded-lg bg-[#2f7cf6] px-3 py-1.5 text-xs font-medium text-white shadow-lg">
            {tBlocks("dropHint")}
          </span>
        </div>
      ) : null}

      {/* Floating Figma-style Zoom & Fit-to-Center HUD (Light/Dark adaptive) */}
      <div className="absolute right-4 bottom-4 z-30 flex items-center gap-0.5 rounded-lg border border-border bg-popover/95 p-1 text-muted-foreground shadow-sm backdrop-blur-md">
        <button
          type="button"
          onClick={() =>
            onZoomChange(
              clamp(
                round2(stageView.scale - STUDIO_ZOOM.step),
                STUDIO_ZOOM.min,
                STUDIO_ZOOM.max,
              ),
            )
          }
          className="flex size-7 items-center justify-center rounded-md hover:bg-accent hover:text-foreground"
          title="Zoom out"
        >
          <Minus className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={() => centerView(1)}
          className="h-7 min-w-[46px] rounded-md px-1.5 font-mono text-[11px] text-foreground hover:bg-accent"
          title="Reset 100%"
        >
          {Math.round(stageView.scale * 100)}%
        </button>
        <button
          type="button"
          onClick={() =>
            onZoomChange(
              clamp(
                round2(stageView.scale + STUDIO_ZOOM.step),
                STUDIO_ZOOM.min,
                STUDIO_ZOOM.max,
              ),
            )
          }
          className="flex size-7 items-center justify-center rounded-md hover:bg-accent hover:text-foreground"
          title="Zoom in"
        >
          <Plus className="size-3.5" />
        </button>
        <span className="mx-0.5 h-4 w-px bg-border" />
        <button
          type="button"
          onClick={() => centerView(1)}
          className="flex size-7 items-center justify-center rounded-md hover:bg-accent hover:text-foreground"
          title="Center view (⇧1)"
        >
          <LocateFixed className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
