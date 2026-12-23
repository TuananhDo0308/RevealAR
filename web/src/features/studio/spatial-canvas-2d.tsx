"use client";

import { useEffect, useRef, useState } from "react";
import { LocateFixed, Minus, Plus } from "lucide-react";
import { Rnd } from "react-rnd";
import {
  TransformComponent,
  TransformWrapper,
  type ReactZoomPanPinchRef,
} from "react-zoom-pan-pinch";
import { useTranslations } from "next-intl";
import {
  BASE_TARGET_WIDTH_PX,
  BLOCK_DRAG_MIME,
  GRID_SNAP_STEP,
} from "@/constants/studio";
import type {
  CampaignSettings,
  CanvasTool2D,
  SpatialBlock,
  SpatialBlockType,
} from "@/types";
import { cn } from "@/lib/utils";
import {
  resolveBlockBorderRadiusCss,
  SpatialCardView,
} from "./spatial-card-view";
import { collectDescendantIds } from "./utils/hierarchy";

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

const FIGMA_CORNER_HANDLE = (
  <span className="block size-2.5 rounded-[2px] border-[1.5px] border-[#2f7cf6] bg-white shadow-sm" />
);

interface MarqueeRect {
  startX: number;
  startY: number;
  curX: number;
  curY: number;
}

interface SpatialCanvas2DProps {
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
  onDropBlock: (
    type: SpatialBlockType,
    position?: { x: number; y: number },
  ) => void;
  onChangeBlock: (
    id: string,
    patch: Partial<SpatialBlock>,
    commitHistory?: boolean,
  ) => void;
}

export function SpatialCanvas2D({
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
  onDropBlock,
  onChangeBlock,
}: SpatialCanvas2DProps) {
  const lightBg = isLightHex(studioBg);
  const t = useTranslations("studio.canvas");
  const tBlocks = useTranslations("studio.blocks");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const transformRef = useRef<ReactZoomPanPinchRef | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const transformStateRef = useRef({ positionX: 0, positionY: 0, scale: zoom });
  const lastExternalZoomRef = useRef(zoom);
  const [dragOver, setDragOver] = useState(false);
  const [spacePressed, setSpacePressed] = useState(false);
  const [marquee, setMarquee] = useState<MarqueeRect | null>(null);
  const [liveDrag, setLiveDrag] = useState<{
    draggedId: string;
    followerIds: Set<string>;
    dxPx: number;
    dyPx: number;
  } | null>(null);

  const isPanMode = tool === "hand" || spacePressed;
  const selectedSet = new Set(selectedBlockIds);

  const targetWidthPx = BASE_TARGET_WIDTH_PX;
  const targetHeightPx = Math.round(
    BASE_TARGET_WIDTH_PX / Math.max(0.4, Math.min(2.5, aspectRatio || 1.5)),
  );
  const gridPx = Math.max(1, Math.round(GRID_SNAP_STEP * targetWidthPx));

  useEffect(() => {
    const api = transformRef.current;
    if (!api) return;
    if (Math.abs(zoom - lastExternalZoomRef.current) < 0.005) return;
    lastExternalZoomRef.current = zoom;
    api.centerView(zoom, 140);
  }, [zoom]);

  // Native Figma trackpad & mouse wheel UX:
  // - 2-finger swipe / scroll wheel -> smooth Pan (up/down/left/right)
  // - Trackpad pinch (ctrlKey) or Cmd/Ctrl + wheel -> zoom toward cursor
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    function handleWheel(e: WheelEvent) {
      const api = transformRef.current;
      if (!api) return;
      e.preventDefault();

      const { positionX, positionY, scale } = transformStateRef.current;

      if (e.ctrlKey || e.metaKey) {
        const rect = el!.getBoundingClientRect();
        const cursorX = e.clientX - rect.left;
        const cursorY = e.clientY - rect.top;

        const factor = Math.exp(-e.deltaY * 0.008);
        const nextScale = Math.max(0.4, Math.min(2.2, scale * factor));
        const ratio = nextScale / scale;
        const nextX = cursorX - (cursorX - positionX) * ratio;
        const nextY = cursorY - (cursorY - positionY) * ratio;

        transformStateRef.current = {
          positionX: nextX,
          positionY: nextY,
          scale: nextScale,
        };
        api.setTransform(nextX, nextY, nextScale, 0);
        const rounded = Math.round(nextScale * 100) / 100;
        lastExternalZoomRef.current = rounded;
        onZoomChange(rounded);
      } else {
        const nextX = positionX - e.deltaX;
        const nextY = positionY - e.deltaY;
        transformStateRef.current = {
          positionX: nextX,
          positionY: nextY,
          scale,
        };
        api.setTransform(nextX, nextY, scale, 0);
      }
    }

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [onZoomChange]);

  // Hold Spacebar to pan + Shift+1 to fit/center canvas like Figma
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
        lastExternalZoomRef.current = 1;
        onZoomChange(1);
        transformRef.current?.centerView(1, 160);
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
  }, [onZoomChange]);

  // Marquee pointermove / pointerup tracking
  useEffect(() => {
    if (!marquee) return;
    const activeMarquee = marquee;

    function onPointerMove(e: PointerEvent) {
      const container = containerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      setMarquee((prev) =>
        prev
          ? {
              ...prev,
              curX: e.clientX - rect.left,
              curY: e.clientY - rect.top,
            }
          : null,
      );
    }

    function onPointerUp(e: PointerEvent) {
      const container = containerRef.current;
      const stage = stageRef.current;
      if (container && stage) {
        const cRect = container.getBoundingClientRect();
        const sRect = stage.getBoundingClientRect();

        const x1 =
          Math.min(activeMarquee.startX, e.clientX - cRect.left) + cRect.left;
        const x2 =
          Math.max(activeMarquee.startX, e.clientX - cRect.left) + cRect.left;
        const y1 =
          Math.min(activeMarquee.startY, e.clientY - cRect.top) + cRect.top;
        const y2 =
          Math.max(activeMarquee.startY, e.clientY - cRect.top) + cRect.top;

        if (x2 - x1 > 4 || y2 - y1 > 4) {
          const scaleX = sRect.width / targetWidthPx;
          const hitIds: string[] = [];

          for (const b of blocks) {
            if (!b.visible) continue;
            const bW = b.width * targetWidthPx * scaleX;
            const bH = b.height * targetWidthPx * scaleX;
            const cx = sRect.left + sRect.width / 2 + b.x * sRect.width;
            const cy = sRect.top + sRect.height / 2 - b.y * sRect.width;
            const bx1 = cx - bW / 2;
            const bx2 = cx + bW / 2;
            const by1 = cy - bH / 2;
            const by2 = cy + bH / 2;

            const intersects = bx1 <= x2 && bx2 >= x1 && by1 <= y2 && by2 >= y1;
            if (intersects) hitIds.push(b.id);
          }
          onSelectMany(hitIds);
        } else {
          onSelectBlock(null);
        }
      }
      setMarquee(null);
    }

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, [blocks, marquee, onSelectBlock, onSelectMany, targetWidthPx]);

  function handleStartMarquee(e: React.PointerEvent<HTMLDivElement>) {
    if (isPanMode || e.button !== 0) return;
    const targetEl = e.target as HTMLElement;
    if (targetEl.closest(".spatial-rnd-block")) return;

    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setMarquee({ startX: x, startY: y, curX: x, curY: y });
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragOver(false);
    const type = e.dataTransfer.getData(BLOCK_DRAG_MIME) as SpatialBlockType;
    if (!type) return;

    const stageEl = stageRef.current;
    if (!stageEl) {
      onDropBlock(type);
      return;
    }

    const rect = stageEl.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const dx = (e.clientX - centerX) / rect.width;
    const dy = (centerY - e.clientY) / rect.width;

    onDropBlock(type, {
      x: round2(Math.max(-1.4, Math.min(1.4, dx))),
      y: round2(Math.max(-1.1, Math.min(1.1, dy))),
    });
  }

  return (
    <div
      ref={containerRef}
      onPointerDown={handleStartMarquee}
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
        backgroundSize: showGrid ? "20px 20px" : undefined,
      }}
    >
      <TransformWrapper
        ref={transformRef}
        initialScale={zoom}
        minScale={0.4}
        maxScale={2.2}
        centerOnInit
        limitToBounds={false}
        panning={{
          disabled: !isPanMode,
          excluded: ["spatial-rnd-block"],
        }}
        wheel={{ disabled: true }}
        pinch={{ disabled: true }}
        doubleClick={{ disabled: true }}
        onInit={(ref) => {
          transformStateRef.current = { ...ref.state };
        }}
        onTransform={(_ref, state) => {
          transformStateRef.current = { ...state };
          const rounded = Math.round(state.scale * 100) / 100;
          lastExternalZoomRef.current = rounded;
          onZoomChange(rounded);
        }}
      >
        <TransformComponent
          wrapperStyle={{ width: "100%", height: "100%" }}
          contentStyle={{
            width: targetWidthPx + 900,
            height: targetHeightPx + 700,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            className="relative flex items-center justify-center"
            style={{ width: targetWidthPx + 900, height: targetHeightPx + 700 }}
          >
            {/* Stage centered on AR Target (0, 0) */}
            <div
              ref={stageRef}
              className="relative"
              style={{ width: targetWidthPx, height: targetHeightPx }}
            >
              {/* Target Image Plane */}
              <div className="relative h-full w-full overflow-hidden rounded-xl border border-white/[0.1] bg-black shadow-2xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl}
                  alt="AR Target"
                  className="h-full w-full object-cover"
                  draggable={false}
                />

                <span className="pointer-events-none absolute top-2.5 left-2.5 h-5 w-5 border-t-2 border-l-2 border-white/80" />
                <span className="pointer-events-none absolute top-2.5 right-2.5 h-5 w-5 border-t-2 border-r-2 border-white/80" />
                <span className="pointer-events-none absolute bottom-2.5 left-2.5 h-5 w-5 border-b-2 border-l-2 border-white/80" />
                <span className="pointer-events-none absolute right-2.5 bottom-2.5 h-5 w-5 border-r-2 border-b-2 border-white/80" />

                <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/70 px-2.5 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-sm">
                  {t("targetLabel")}
                </div>
              </div>

              {/* Figma-style Draggable + Multi-Select + 8-Handle Resizable Blocks */}
              {blocks
                .filter((b) => b.visible)
                .map((block) => {
                  const wPx = Math.round(block.width * targetWidthPx);
                  const hPx = Math.round(block.height * targetWidthPx);
                  const baseLeftPx = Math.round(
                    targetWidthPx / 2 + block.x * targetWidthPx - wPx / 2,
                  );
                  const baseTopPx = Math.round(
                    targetHeightPx / 2 - block.y * targetWidthPx - hPx / 2,
                  );
                  const isFollower =
                    liveDrag !== null &&
                    liveDrag.draggedId !== block.id &&
                    liveDrag.followerIds.has(block.id);
                  const leftPx = isFollower
                    ? baseLeftPx + liveDrag.dxPx
                    : baseLeftPx;
                  const topPx = isFollower
                    ? baseTopPx + liveDrag.dyPx
                    : baseTopPx;
                  const isSelected = selectedSet.has(block.id);

                  return (
                    <Rnd
                      key={block.id}
                      scale={zoom}
                      disableDragging={isPanMode || Boolean(block.locked)}
                      enableResizing={
                        !isPanMode &&
                        !block.locked &&
                        selectedBlockIds.length <= 1
                      }
                      size={{ width: wPx, height: hPx }}
                      position={{ x: leftPx, y: topPx }}
                      dragGrid={showGrid ? [gridPx, gridPx] : [1, 1]}
                      resizeGrid={showGrid ? [gridPx, gridPx] : [1, 1]}
                      minWidth={Math.round(0.16 * targetWidthPx)}
                      minHeight={Math.round(0.08 * targetWidthPx)}
                      maxWidth={Math.round(2.0 * targetWidthPx)}
                      maxHeight={Math.round(1.6 * targetWidthPx)}
                      resizeHandleComponent={
                        isSelected && selectedBlockIds.length === 1
                          ? {
                              topLeft: FIGMA_CORNER_HANDLE,
                              topRight: FIGMA_CORNER_HANDLE,
                              bottomLeft: FIGMA_CORNER_HANDLE,
                              bottomRight: FIGMA_CORNER_HANDLE,
                            }
                          : undefined
                      }
                      resizeHandleStyles={
                        isSelected && selectedBlockIds.length === 1
                          ? {
                              topLeft: {
                                width: 10,
                                height: 10,
                                left: -5,
                                top: -5,
                              },
                              topRight: {
                                width: 10,
                                height: 10,
                                right: -5,
                                top: -5,
                              },
                              bottomLeft: {
                                width: 10,
                                height: 10,
                                left: -5,
                                bottom: -5,
                              },
                              bottomRight: {
                                width: 10,
                                height: 10,
                                right: -5,
                                bottom: -5,
                              },
                            }
                          : undefined
                      }
                      onDragStart={() => {
                        const activeRoots =
                          selectedBlockIds.length > 1 &&
                          selectedSet.has(block.id)
                            ? selectedBlockIds
                            : [block.id];
                        if (!selectedSet.has(block.id)) {
                          onSelectBlock(block.id, false);
                        }
                        const followers = collectDescendantIds(
                          blocks,
                          activeRoots,
                        );
                        setLiveDrag({
                          draggedId: block.id,
                          followerIds: followers,
                          dxPx: 0,
                          dyPx: 0,
                        });
                      }}
                      onDrag={(_e, d) => {
                        const dxPx = d.x - baseLeftPx;
                        const dyPx = d.y - baseTopPx;
                        setLiveDrag((prev) =>
                          prev ? { ...prev, dxPx, dyPx } : null,
                        );
                      }}
                      onDragStop={(_e, d) => {
                        setLiveDrag(null);
                        const centerX = d.x + wPx / 2;
                        const centerY = d.y + hPx / 2;
                        const nextX = round2(
                          (centerX - targetWidthPx / 2) / targetWidthPx,
                        );
                        const nextY = round2(
                          (targetHeightPx / 2 - centerY) / targetWidthPx,
                        );
                        const dx = round2(nextX - block.x);
                        const dy = round2(nextY - block.y);
                        if (dx === 0 && dy === 0) return;

                        if (
                          selectedBlockIds.length > 1 &&
                          selectedSet.has(block.id)
                        ) {
                          onMoveBlocksByDelta(
                            selectedBlockIds,
                            dx,
                            dy,
                            0,
                            true,
                          );
                        } else {
                          onMoveBlocksByDelta([block.id], dx, dy, 0, true);
                        }
                      }}
                      onResizeStart={() => onSelectBlock(block.id, false)}
                      onResizeStop={(_e, _dir, ref, _delta, position) => {
                        const nextWPx = ref.offsetWidth;
                        const nextHPx = ref.offsetHeight;
                        const centerX = position.x + nextWPx / 2;
                        const centerY = position.y + nextHPx / 2;
                        onChangeBlock(
                          block.id,
                          {
                            width: round2(nextWPx / targetWidthPx),
                            height: round2(nextHPx / targetWidthPx),
                            x: round2(
                              (centerX - targetWidthPx / 2) / targetWidthPx,
                            ),
                            y: round2(
                              (targetHeightPx / 2 - centerY) / targetWidthPx,
                            ),
                          },
                          true,
                        );
                      }}
                      className={cn(
                        "spatial-rnd-block",
                        block.type === "group"
                          ? isSelected
                            ? "z-10 ring-[1.5px] ring-[#2f7cf6]"
                            : "z-10 hover:ring-1 hover:ring-white/25"
                          : block.parentId
                            ? isSelected
                              ? "z-40 ring-[1.5px] ring-[#2f7cf6]"
                              : "z-30 hover:ring-1 hover:ring-[#2f7cf6]/60"
                            : isSelected
                              ? "z-25 ring-[1.5px] ring-[#2f7cf6]"
                              : "z-20 hover:ring-1 hover:ring-[#2f7cf6]/60",
                      )}
                      style={{
                        borderRadius: resolveBlockBorderRadiusCss(
                          block,
                          settings.defaultRadius ?? 16,
                        ),
                      }}
                    >
                      <div
                        className="spatial-rnd-block relative h-full w-full cursor-grab active:cursor-grabbing"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          const additive = e.shiftKey || e.metaKey || e.ctrlKey;
                          if (additive || !selectedSet.has(block.id)) {
                            onSelectBlock(block.id, additive);
                          }
                        }}
                      >
                        <SpatialCardView
                          block={block}
                          theme={settings.theme}
                          campaignAccent={settings.accentColor}
                          settings={settings}
                        />

                        {isSelected && selectedBlockIds.length === 1 ? (
                          <div className="pointer-events-none absolute -bottom-6 left-1/2 -translate-x-1/2 rounded bg-[#2f7cf6] px-1.5 py-0.5 font-mono text-[10px] font-medium whitespace-nowrap text-white shadow">
                            {wPx} × {hPx}
                          </div>
                        ) : null}
                      </div>
                    </Rnd>
                  );
                })}
            </div>
          </div>
        </TransformComponent>
      </TransformWrapper>

      {/* Figma Marquee Selection Box */}
      {marquee ? (
        <div
          className="pointer-events-none absolute z-40 rounded-[2px] border border-[#2f7cf6] bg-[#2f7cf6]/15"
          style={{
            left: Math.min(marquee.startX, marquee.curX),
            top: Math.min(marquee.startY, marquee.curY),
            width: Math.abs(marquee.curX - marquee.startX),
            height: Math.abs(marquee.curY - marquee.startY),
          }}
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

      {/* Floating Figma-style Zoom & Fit-to-Center HUD */}
      <div className="absolute right-4 bottom-4 z-30 flex items-center gap-0.5 rounded-lg border border-white/[0.08] bg-[#18181b]/90 p-1 text-zinc-300 shadow-lg backdrop-blur-md">
        <button
          type="button"
          onClick={() => {
            const next = Math.max(0.4, round2(zoom - 0.15));
            onZoomChange(next);
          }}
          className="flex size-7 items-center justify-center rounded-md hover:bg-white/[0.08] hover:text-white"
          title="Zoom out"
        >
          <Minus className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            lastExternalZoomRef.current = 1;
            onZoomChange(1);
            transformRef.current?.centerView(1, 160);
          }}
          className="h-7 min-w-[46px] rounded-md px-1.5 font-mono text-[11px] hover:bg-white/[0.08] hover:text-white"
          title="Reset 100%"
        >
          {Math.round(zoom * 100)}%
        </button>
        <button
          type="button"
          onClick={() => {
            const next = Math.min(2.2, round2(zoom + 0.15));
            onZoomChange(next);
          }}
          className="flex size-7 items-center justify-center rounded-md hover:bg-white/[0.08] hover:text-white"
          title="Zoom in"
        >
          <Plus className="size-3.5" />
        </button>
        <span className="mx-0.5 h-4 w-px bg-white/[0.08]" />
        <button
          type="button"
          onClick={() => {
            lastExternalZoomRef.current = 1;
            onZoomChange(1);
            transformRef.current?.centerView(1, 160);
          }}
          className="flex size-7 items-center justify-center rounded-md hover:bg-white/[0.08] hover:text-white"
          title="Center view (⇧1)"
        >
          <LocateFixed className="size-3.5" />
        </button>
      </div>

      {/* Bottom Canvas Hint Bar */}
      <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-white/[0.08] bg-[#18181b]/85 px-3 py-1 text-[11px] whitespace-nowrap text-zinc-400 backdrop-blur-md">
        {t("dragHint")}
      </div>
    </div>
  );
}
