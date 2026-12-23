"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import {
  GizmoHelper,
  GizmoViewport,
  Grid,
  OrbitControls,
  TransformControls,
} from "@react-three/drei";
import { Move, RotateCcw, RotateCw, X } from "lucide-react";
import { useTranslations } from "next-intl";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { renderBlockToCanvas } from "@/features/ar/spatial-canvas-texture";
import type { SpatialBlock, ThemePreset } from "@/types";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const TARGET_WORLD_WIDTH = 2.4;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

interface SpatialViewport3DProps {
  imageUrl: string;
  aspectRatio: number;
  blocks: SpatialBlock[];
  selectedBlockId: string | null;
  theme: ThemePreset;
  campaignAccent: string;
  showGrid: boolean;
  previewOnly: boolean;
  onSelectBlock: (id: string | null) => void;
  onChangeBlock: (
    id: string,
    patch: Partial<SpatialBlock>,
    commitHistory?: boolean,
  ) => void;
}

function TargetPlane({
  imageUrl,
  aspectRatio,
  onClearSelection,
}: {
  imageUrl: string;
  aspectRatio: number;
  onClearSelection: () => void;
}) {
  const { gl } = useThree();
  const safeRatio = Math.max(0.4, Math.min(2.5, aspectRatio || 1.5));
  const worldH = TARGET_WORLD_WIDTH / safeRatio;
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    let active = true;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (!active) return;
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = gl.capabilities.getMaxAnisotropy();
      tex.needsUpdate = true;
      setTexture((prev) => {
        prev?.dispose();
        return tex;
      });
    };
    img.src = imageUrl;

    return () => {
      active = false;
    };
  }, [imageUrl, gl]);

  useEffect(() => {
    return () => {
      texture?.dispose();
    };
  }, [texture]);

  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        onClearSelection();
      }}
    >
      {/* Subtle dark backing frame */}
      <mesh position={[0, 0, -0.015]}>
        <boxGeometry args={[TARGET_WORLD_WIDTH + 0.04, worldH + 0.04, 0.02]} />
        <meshStandardMaterial color="#18181b" roughness={0.6} metalness={0.2} />
      </mesh>

      {/* Target image plane */}
      <mesh position={[0, 0, 0]}>
        <planeGeometry args={[TARGET_WORLD_WIDTH, worldH]} />
        {texture ? (
          <meshBasicMaterial map={texture} toneMapped={false} />
        ) : (
          <meshStandardMaterial color="#111113" />
        )}
      </mesh>
    </group>
  );
}

interface SpatialBlockMesh3DProps {
  block: SpatialBlock;
  isSelected: boolean;
  previewOnly: boolean;
  transformMode: "translate" | "rotate";
  theme: ThemePreset;
  campaignAccent: string;
  orbitRef: React.RefObject<OrbitControlsImpl | null>;
  onSelect: () => void;
  onStartInlineEdit: () => void;
  onChangeBlock: (
    id: string,
    patch: Partial<SpatialBlock>,
    commitHistory?: boolean,
  ) => void;
}

function SpatialBlockMesh3D({
  block,
  isSelected,
  previewOnly,
  transformMode,
  theme,
  campaignAccent,
  orbitRef,
  onSelect,
  onStartInlineEdit,
  onChangeBlock,
}: SpatialBlockMesh3DProps) {
  const { gl } = useThree();
  const [groupObj, setGroupObj] = useState<THREE.Group | null>(null);
  const [texture, setTexture] = useState<THREE.CanvasTexture | null>(null);

  const worldW = block.width * TARGET_WORLD_WIDTH;
  const worldH = block.height * TARGET_WORLD_WIDTH;

  const position = useMemo<[number, number, number]>(
    () => [
      block.x * TARGET_WORLD_WIDTH,
      block.y * TARGET_WORLD_WIDTH,
      block.z * TARGET_WORLD_WIDTH + 0.06,
    ],
    [block.x, block.y, block.z],
  );

  const rotation = useMemo<[number, number, number]>(
    () => [0, (block.rotationY * Math.PI) / 180, 0],
    [block.rotationY],
  );

  // Render crisp 1024px WebGL CanvasTexture (same renderer as 8th Wall AR)
  useEffect(() => {
    let active = true;
    renderBlockToCanvas(block, theme, campaignAccent).then((canvas) => {
      if (!active || !canvas) return;
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = gl.capabilities.getMaxAnisotropy();
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      tex.needsUpdate = true;
      setTexture((prev) => {
        prev?.dispose();
        return tex;
      });
    });

    return () => {
      active = false;
    };
  }, [block, theme, campaignAccent, gl]);

  useEffect(() => {
    return () => {
      texture?.dispose();
    };
  }, [texture]);

  return (
    <>
      <group ref={setGroupObj} position={position} rotation={rotation}>
        {/* Crisp selection outline plane behind card */}
        {isSelected && !previewOnly ? (
          <mesh position={[0, 0, -0.005]}>
            <planeGeometry args={[worldW + 0.04, worldH + 0.04]} />
            <meshBasicMaterial
              color="#2f7cf6"
              transparent
              opacity={0.9}
              side={THREE.DoubleSide}
            />
          </mesh>
        ) : null}

        {/* Native WebGL crisp texture card — zero DOM blur, zero gizmo blocking */}
        <mesh
          onClick={(e) => {
            if (previewOnly) return;
            e.stopPropagation();
            onSelect();
          }}
          onDoubleClick={(e) => {
            if (previewOnly || block.type === "image") return;
            e.stopPropagation();
            onSelect();
            onStartInlineEdit();
          }}
        >
          <planeGeometry args={[worldW, worldH]} />
          <meshBasicMaterial
            map={texture}
            transparent
            opacity={block.style.opacity ?? 0.96}
            toneMapped={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {isSelected && !previewOnly && groupObj ? (
        <TransformControls
          object={groupObj}
          mode={transformMode}
          size={0.85}
          onMouseDown={() => {
            if (orbitRef.current) orbitRef.current.enabled = false;
          }}
          onMouseUp={() => {
            if (orbitRef.current) orbitRef.current.enabled = true;
            if (transformMode === "translate") {
              onChangeBlock(
                block.id,
                {
                  x: round2(groupObj.position.x / TARGET_WORLD_WIDTH),
                  y: round2(groupObj.position.y / TARGET_WORLD_WIDTH),
                  z: round2(
                    Math.max(
                      0,
                      (groupObj.position.z - 0.06) / TARGET_WORLD_WIDTH,
                    ),
                  ),
                },
                true,
              );
            } else {
              const deg = Math.round((groupObj.rotation.y * 180) / Math.PI);
              onChangeBlock(block.id, { rotationY: deg }, true);
            }
          }}
        />
      ) : null}
    </>
  );
}

export function SpatialViewport3D({
  imageUrl,
  aspectRatio,
  blocks,
  selectedBlockId,
  theme,
  campaignAccent,
  showGrid,
  previewOnly,
  onSelectBlock,
  onChangeBlock,
}: SpatialViewport3DProps) {
  const t = useTranslations("studio.canvas");
  const tInsp = useTranslations("studio.inspector");
  const orbitRef = useRef<OrbitControlsImpl | null>(null);
  const [transformMode, setTransformMode] = useState<"translate" | "rotate">(
    "translate",
  );
  const [cameraResetKey, setCameraResetKey] = useState(0);
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);

  const editingBlock = useMemo(
    () => blocks.find((b) => b.id === editingBlockId) ?? null,
    [blocks, editingBlockId],
  );

  return (
    <div className="relative flex-1 overflow-hidden bg-[#0c0c0e]">
      <Canvas
        key={cameraResetKey}
        camera={{ position: [0.4, 0.35, 3.6], fov: 42, near: 0.05, far: 100 }}
        onPointerMissed={() => {
          setEditingBlockId(null);
          onSelectBlock(null);
        }}
        dpr={[1, 2]}
      >
        <color attach="background" args={["#0c0c0e"]} />
        <ambientLight intensity={0.9} />
        <directionalLight position={[4, 6, 5]} intensity={1.1} />

        {showGrid ? (
          <Grid
            position={[0, -1.25, 0]}
            args={[20, 20]}
            cellSize={0.4}
            cellThickness={0.5}
            cellColor="#26262c"
            sectionSize={2}
            sectionThickness={0.9}
            sectionColor="#3a3a44"
            fadeDistance={16}
            fadeStrength={1.2}
            infiniteGrid
          />
        ) : null}

        <TargetPlane
          imageUrl={imageUrl}
          aspectRatio={aspectRatio}
          onClearSelection={() => {
            setEditingBlockId(null);
            onSelectBlock(null);
          }}
        />

        {blocks
          .filter((b) => b.visible)
          .map((block) => (
            <SpatialBlockMesh3D
              key={block.id}
              block={block}
              isSelected={block.id === selectedBlockId}
              previewOnly={previewOnly}
              transformMode={transformMode}
              theme={theme}
              campaignAccent={campaignAccent}
              orbitRef={orbitRef}
              onSelect={() => onSelectBlock(block.id)}
              onStartInlineEdit={() => setEditingBlockId(block.id)}
              onChangeBlock={onChangeBlock}
            />
          ))}

        <OrbitControls
          ref={orbitRef}
          makeDefault
          enableDamping
          dampingFactor={0.08}
          minDistance={1.2}
          maxDistance={12}
        />

        <GizmoHelper alignment="bottom-right" margin={[64, 64]}>
          <GizmoViewport
            axisColors={["#ef4444", "#22c55e", "#3b82f6"]}
            labelColor="#ffffff"
          />
        </GizmoHelper>
      </Canvas>

      {/* Quick Inline Text Editor Overlay on Double-Click in 3D Mode */}
      {editingBlock && !previewOnly ? (
        <div className="absolute top-4 left-1/2 z-30 w-80 -translate-x-1/2 rounded-xl border border-white/[0.12] bg-[#18181b]/95 p-3.5 shadow-2xl backdrop-blur-xl">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="truncate text-xs font-semibold text-foreground">
              {editingBlock.label}
            </span>
            <button
              type="button"
              onClick={() => {
                onChangeBlock(editingBlock.id, {}, true);
                setEditingBlockId(null);
              }}
              className="flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-white/[0.08] hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          </div>

          <div className="space-y-2">
            {editingBlock.type === "badge" ? (
              <Input
                autoFocus
                value={editingBlock.content.badgeText || ""}
                placeholder={tInsp("badgeText")}
                onChange={(e) =>
                  onChangeBlock(
                    editingBlock.id,
                    {
                      content: {
                        ...editingBlock.content,
                        badgeText: e.target.value,
                      },
                    },
                    false,
                  )
                }
                className="h-8 text-xs"
              />
            ) : (
              <>
                <Input
                  autoFocus
                  value={editingBlock.content.title || ""}
                  placeholder={tInsp("title")}
                  onChange={(e) =>
                    onChangeBlock(
                      editingBlock.id,
                      {
                        content: {
                          ...editingBlock.content,
                          title: e.target.value,
                        },
                      },
                      false,
                    )
                  }
                  className="h-8 text-xs"
                />
                {editingBlock.type === "title" ? (
                  <Input
                    value={editingBlock.content.subtitle || ""}
                    placeholder={tInsp("subtitle")}
                    onChange={(e) =>
                      onChangeBlock(
                        editingBlock.id,
                        {
                          content: {
                            ...editingBlock.content,
                            subtitle: e.target.value,
                          },
                        },
                        false,
                      )
                    }
                    className="h-8 text-xs"
                  />
                ) : (
                  <Textarea
                    rows={3}
                    value={editingBlock.content.body || ""}
                    placeholder={tInsp("body")}
                    onChange={(e) =>
                      onChangeBlock(
                        editingBlock.id,
                        {
                          content: {
                            ...editingBlock.content,
                            body: e.target.value,
                          },
                        },
                        false,
                      )
                    }
                    className="text-xs"
                  />
                )}
                {editingBlock.type === "cta" ? (
                  <Input
                    value={editingBlock.content.ctaLabel || ""}
                    placeholder={tInsp("ctaLabel")}
                    onChange={(e) =>
                      onChangeBlock(
                        editingBlock.id,
                        {
                          content: {
                            ...editingBlock.content,
                            ctaLabel: e.target.value,
                          },
                        },
                        false,
                      )
                    }
                    className="h-8 text-xs"
                  />
                ) : null}
              </>
            )}
          </div>
        </div>
      ) : null}

      {/* Spline-style floating controls above the 3D Axis Gizmo */}
      <div className="absolute right-4 bottom-[126px] flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#18181b]/90 p-1 backdrop-blur-md">
        {!previewOnly ? (
          <>
            <button
              type="button"
              onClick={() => setTransformMode("translate")}
              title={t("moveTool")}
              className={cn(
                "flex size-7 items-center justify-center rounded-md transition-colors",
                transformMode === "translate"
                  ? "bg-white/[0.14] text-white"
                  : "text-zinc-400 hover:text-white",
              )}
            >
              <Move className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setTransformMode("rotate")}
              title={t("rotateTool")}
              className={cn(
                "flex size-7 items-center justify-center rounded-md transition-colors",
                transformMode === "rotate"
                  ? "bg-white/[0.14] text-white"
                  : "text-zinc-400 hover:text-white",
              )}
            >
              <RotateCw className="size-3.5" />
            </button>
          </>
        ) : null}
        <button
          type="button"
          onClick={() => setCameraResetKey((k) => k + 1)}
          title={t("resetCamera")}
          className="flex size-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white"
        >
          <RotateCcw className="size-3.5" />
        </button>
      </div>

      {/* Subtle bottom-center hint */}
      <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-white/[0.08] bg-[#18181b]/85 px-3 py-1 text-[11px] text-zinc-400 backdrop-blur-md">
        {t("orbitHint")}
      </div>
    </div>
  );
}
