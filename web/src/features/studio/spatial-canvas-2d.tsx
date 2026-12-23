"use client";

import { useEffect, useRef, useState } from "react";
import { Rnd } from "react-rnd";
import {
  TransformComponent,
  TransformWrapper,
  type ReactZoomPanPinchRef,
} from "react-zoom-pan-pinch";
import { useTranslations } from "next-intl";
import { BASE_TARGET_WIDTH_PX, GRID_SNAP_STEP } from "@/constants/studio";
import type { SpatialBlock, ThemePreset } from "@/types";
import { cn } from "@/lib/utils";
import { SpatialCardView } from "./spatial-card-view";

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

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
  onChangeBlock,
}: SpatialCanvas2DProps) {
  const t = useTranslations("studio.canvas");
  const transformRef = useRef<ReactZoomPanPinchRef | null>(null);
  const lastExternalZoomRef = useRef(zoom);
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);

  const targetWidthPx = BASE_TARGET_WIDTH_PX;
  const targetHeightPx = Math.round(
    BASE_TARGET_WIDTH_PX / Math.max(0.4, Math.min(2.5, aspectRatio || 1.5)),
  );
  const gridPx = Math.max(1, Math.round(GRID_SNAP_STEP * targetWidthPx));

  // Sync toolbar zoom button changes into TransformWrapper
  useEffect(() => {
    const api = transformRef.current;
    if (!api) return;
    if (Math.abs(zoom - lastExternalZoomRef.current) < 0.005) return;
    lastExternalZoomRef.current = zoom;
    api.centerView(zoom, 140);
  }, [zoom]);

  return (
    <div
      className="relative flex-1 overflow-hidden bg-[#111113] select-none"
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
                setEditingBlockId(null);
                onSelectBlock(null);
              }
            }}
          >
            {/* Stage centered on AR Target (0, 0) */}
            <div
              className="relative"
              style={{ width: targetWidthPx, height: targetHeightPx }}
            >
              {/* Target Image Plane */}
              <div
                className="relative h-full w-full overflow-hidden rounded-xl border border-white/[0.1] bg-black shadow-2xl"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setEditingBlockId(null);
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

              {/* Draggable + 8-Handle Resizable Spatial Blocks powered by react-rnd */}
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
                  const isEditing = block.id === editingBlockId;

                  return (
                    <Rnd
                      key={block.id}
                      scale={zoom}
                      disableDragging={isEditing}
                      size={{ width: wPx, height: hPx }}
                      position={{ x: leftPx, y: topPx }}
                      dragGrid={showGrid ? [gridPx, gridPx] : [1, 1]}
                      resizeGrid={showGrid ? [gridPx, gridPx] : [1, 1]}
                      minWidth={Math.round(0.2 * targetWidthPx)}
                      minHeight={Math.round(0.1 * targetWidthPx)}
                      maxWidth={Math.round(1.8 * targetWidthPx)}
                      maxHeight={Math.round(1.4 * targetWidthPx)}
                      onDragStart={() => {
                        setEditingBlockId(null);
                        onSelectBlock(block.id);
                      }}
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
                          ? "z-30 ring-2 ring-[#2f7cf6] ring-offset-2 ring-offset-[#111113]"
                          : "z-20 hover:ring-1 hover:ring-white/40",
                      )}
                      style={{
                        borderRadius: block.style.borderRadius ?? 16,
                      }}
                    >
                      <div
                        className={cn(
                          "spatial-rnd-block h-full w-full",
                          isEditing
                            ? "cursor-text"
                            : "cursor-grab active:cursor-grabbing",
                        )}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          if (block.id !== editingBlockId) {
                            setEditingBlockId(null);
                          }
                          onSelectBlock(block.id);
                        }}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          if (block.type !== "image") {
                            onSelectBlock(block.id);
                            setEditingBlockId(block.id);
                          }
                        }}
                      >
                        <SpatialCardView
                          block={block}
                          theme={theme}
                          campaignAccent={campaignAccent}
                          editing={isEditing}
                          onUpdateContent={(patch, commitHistory) =>
                            onChangeBlock(
                              block.id,
                              { content: { ...block.content, ...patch } },
                              commitHistory,
                            )
                          }
                          onExitEdit={() => {
                            onChangeBlock(block.id, {}, true);
                            setEditingBlockId(null);
                          }}
                        />
                      </div>
                    </Rnd>
                  );
                })}
            </div>
          </div>
        </TransformComponent>
      </TransformWrapper>

      {/* Bottom Canvas Hint Bar */}
      <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-white/[0.08] bg-[#18181b]/85 px-3 py-1 text-[11px] text-zinc-400 backdrop-blur-md">
        {t("dragHint")}
      </div>
    </div>
  );
}
