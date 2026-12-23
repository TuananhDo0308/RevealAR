"use client";

import { useEffect, useRef, useState } from "react";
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
import type { SpatialBlock, SpatialBlockType, ThemePreset } from "@/types";
import { cn } from "@/lib/utils";
import { SpatialCardView } from "./spatial-card-view";

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

const FIGMA_CORNER_HANDLE = (
  <span className="block size-2.5 rounded-[2px] border-[1.5px] border-[#2f7cf6] bg-white shadow-sm" />
);

interface SpatialCanvas2DProps {
  imageUrl: string;
  aspectRatio: number;
  blocks: SpatialBlock[];
  selectedBlockId: string | null;
  theme: ThemePreset;
  campaignAccent: string;
  showGrid: boolean;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  onSelectBlock: (id: string | null) => void;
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
  selectedBlockId,
  theme,
  campaignAccent,
  showGrid,
  zoom,
  onZoomChange,
  onSelectBlock,
  onDropBlock,
  onChangeBlock,
}: SpatialCanvas2DProps) {
  const t = useTranslations("studio.canvas");
  const tBlocks = useTranslations("studio.blocks");
  const transformRef = useRef<ReactZoomPanPinchRef | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const lastExternalZoomRef = useRef(zoom);
  const [dragOver, setDragOver] = useState(false);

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
      className="relative flex-1 overflow-hidden bg-[#111113] select-none"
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
        backgroundImage: showGrid
          ? "radial-gradient(circle, rgba(255,255,255,0.11) 1px, transparent 1px)"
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
        panning={{ excluded: ["spatial-rnd-block"] }}
        wheel={{ step: 0.08 }}
        doubleClick={{ disabled: true }}
        onTransform={(_ref, state) => {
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
            onPointerDown={(e) => {
              if (e.target === e.currentTarget) {
                onSelectBlock(null);
              }
            }}
          >
            {/* Stage centered on AR Target (0, 0) */}
            <div
              ref={stageRef}
              className="relative"
              style={{ width: targetWidthPx, height: targetHeightPx }}
            >
              {/* Target Image Plane */}
              <div
                className="relative h-full w-full overflow-hidden rounded-xl border border-white/[0.1] bg-black shadow-2xl"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onSelectBlock(null);
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl}
                  alt="AR Target"
                  className="h-full w-full object-cover"
                  draggable={false}
                />

                {/* Optical L-Bracket Corners */}
                <span className="pointer-events-none absolute top-2.5 left-2.5 h-5 w-5 border-t-2 border-l-2 border-white/80" />
                <span className="pointer-events-none absolute top-2.5 right-2.5 h-5 w-5 border-t-2 border-r-2 border-white/80" />
                <span className="pointer-events-none absolute bottom-2.5 left-2.5 h-5 w-5 border-b-2 border-l-2 border-white/80" />
                <span className="pointer-events-none absolute right-2.5 bottom-2.5 h-5 w-5 border-r-2 border-b-2 border-white/80" />

                <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/70 px-2.5 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-sm">
                  {t("targetLabel")}
                </div>
              </div>

              {/* Figma-style Draggable + 8-Handle Resizable Blocks */}
              {blocks
                .filter((b) => b.visible)
                .map((block) => {
                  const wPx = Math.round(block.width * targetWidthPx);
                  const hPx = Math.round(block.height * targetWidthPx);
                  const leftPx = Math.round(
                    targetWidthPx / 2 + block.x * targetWidthPx - wPx / 2,
                  );
                  const topPx = Math.round(
                    targetHeightPx / 2 - block.y * targetWidthPx - hPx / 2,
                  );
                  const isSelected = block.id === selectedBlockId;

                  return (
                    <Rnd
                      key={block.id}
                      scale={zoom}
                      size={{ width: wPx, height: hPx }}
                      position={{ x: leftPx, y: topPx }}
                      dragGrid={showGrid ? [gridPx, gridPx] : [1, 1]}
                      resizeGrid={showGrid ? [gridPx, gridPx] : [1, 1]}
                      minWidth={Math.round(0.16 * targetWidthPx)}
                      minHeight={Math.round(0.08 * targetWidthPx)}
                      maxWidth={Math.round(2.0 * targetWidthPx)}
                      maxHeight={Math.round(1.6 * targetWidthPx)}
                      resizeHandleComponent={
                        isSelected
                          ? {
                              topLeft: FIGMA_CORNER_HANDLE,
                              topRight: FIGMA_CORNER_HANDLE,
                              bottomLeft: FIGMA_CORNER_HANDLE,
                              bottomRight: FIGMA_CORNER_HANDLE,
                            }
                          : undefined
                      }
                      resizeHandleStyles={
                        isSelected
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
                      onDragStart={() => onSelectBlock(block.id)}
                      onDragStop={(_e, d) => {
                        const centerX = d.x + wPx / 2;
                        const centerY = d.y + hPx / 2;
                        const nextX = round2(
                          (centerX - targetWidthPx / 2) / targetWidthPx,
                        );
                        const nextY = round2(
                          (targetHeightPx / 2 - centerY) / targetWidthPx,
                        );
                        onChangeBlock(block.id, { x: nextX, y: nextY }, true);
                      }}
                      onResizeStart={() => onSelectBlock(block.id)}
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
                        isSelected
                          ? "z-30 ring-[1.5px] ring-[#2f7cf6]"
                          : "z-20 hover:ring-1 hover:ring-[#2f7cf6]/60",
                      )}
                      style={{
                        borderRadius: block.style.borderRadius ?? 16,
                      }}
                    >
                      <div
                        className="spatial-rnd-block relative h-full w-full cursor-grab active:cursor-grabbing"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          onSelectBlock(block.id);
                        }}
                      >
                        <SpatialCardView
                          block={block}
                          theme={theme}
                          campaignAccent={campaignAccent}
                        />

                        {/* Figma-style Blue Dimension Pill */}
                        {isSelected ? (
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

      {/* Drag-over Visual Drop Indicator */}
      {dragOver ? (
        <div className="pointer-events-none absolute inset-3 z-40 flex items-center justify-center rounded-xl border-2 border-dashed border-[#2f7cf6] bg-[#2f7cf6]/10 backdrop-blur-[1px]">
          <span className="rounded-lg bg-[#2f7cf6] px-3 py-1.5 text-xs font-medium text-white shadow-lg">
            {tBlocks("dropHint")}
          </span>
        </div>
      ) : null}

      {/* Bottom Canvas Hint Bar */}
      <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-white/[0.08] bg-[#18181b]/85 px-3 py-1 text-[11px] text-zinc-400 backdrop-blur-md">
        {t("dragHint")}
      </div>
    </div>
  );
}
