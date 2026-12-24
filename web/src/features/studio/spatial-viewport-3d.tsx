"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import {
  GizmoHelper,
  GizmoViewport,
  Grid,
  OrbitControls,
  TransformControls,
} from "@react-three/drei";
import { Maximize2, Move, RotateCcw, RotateCw } from "lucide-react";
import { useTranslations } from "next-intl";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { BLOCK_DRAG_MIME } from "@/constants/studio";
import { renderBlockToCanvas } from "@/features/ar/spatial-canvas-texture";
import type {
  CampaignSettings,
  SpatialBlock,
  SpatialBlockType,
} from "@/types";
import { cn } from "@/lib/utils";

const TARGET_WORLD_WIDTH = 2.4;

type TransformMode3D = "translate" | "rotate" | "scale";

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function isLightHex(hex: string): boolean {
  const clean = hex.replace(/^#/, "");
  if (clean.length !== 6) return false;
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 155;
}

interface SpatialViewport3DProps {
  imageUrl: string;
  aspectRatio: number;
  blocks: SpatialBlock[];
  selectedBlockIds: string[];
  settings: CampaignSettings;
  showGrid: boolean;
  studioBg: string;
  previewOnly: boolean;
  onSelectBlock: (id: string | null, additive?: boolean) => void;
  onMoveBlocksByDelta: (
    ids: string[],
    dx: number,
    dy: number,
    dz?: number,
    commitHistory?: boolean,
  ) => void;
  onRotateBlocksAroundPivot: (
    ids: string[],
    pivotId: string,
    deltaDeg: number,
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
      <mesh position={[0, 0, -0.015]}>
        <boxGeometry args={[TARGET_WORLD_WIDTH + 0.04, worldH + 0.04, 0.02]} />
        <meshStandardMaterial color="#18181b" roughness={0.6} metalness={0.2} />
      </mesh>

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

interface SpatialBlockNode3DProps {
  block: SpatialBlock;
  parentBlock: SpatialBlock | null;
  childrenByParent: Map<string, SpatialBlock[]>;
  selectedSet: Set<string>;
  previewOnly: boolean;
  settings: CampaignSettings;
  onRegisterGroup: (id: string, group: THREE.Group | null) => void;
  onSelectBlock: (id: string, additive: boolean) => void;
}

function SpatialBlockNode3D({
  block,
  parentBlock,
  childrenByParent,
  selectedSet,
  previewOnly,
  settings,
  onRegisterGroup,
  onSelectBlock,
}: SpatialBlockNode3DProps) {
  const { gl } = useThree();
  const [texture, setTexture] = useState<THREE.CanvasTexture | null>(null);

  const isSelected = selectedSet.has(block.id);
  const children = childrenByParent.get(block.id) ?? [];

  const handleRef = useCallback(
    (node: THREE.Group | null) => {
      onRegisterGroup(block.id, node);
    },
    [block.id, onRegisterGroup],
  );

  const worldW = block.width * TARGET_WORLD_WIDTH;
  const worldH = block.height * TARGET_WORLD_WIDTH;

  // Compute local transform relative to parent <group> (true Three.js scene-graph!)
  const position = useMemo<[number, number, number]>(() => {
    if (!parentBlock) {
      return [
        block.x * TARGET_WORLD_WIDTH,
        block.y * TARGET_WORLD_WIDTH,
        block.z * TARGET_WORLD_WIDTH + 0.06,
      ];
    }

    const dx = block.x - parentBlock.x;
    const dy = block.y - parentBlock.y;
    const dz = block.z - parentBlock.z;

    if (parentBlock.type === "card") {
      // Children of a Card sit flush on the Card's local plane
      return [
        dx * TARGET_WORLD_WIDTH,
        dy * TARGET_WORLD_WIDTH,
        Math.max(0.01, dz * TARGET_WORLD_WIDTH),
      ];
    }

    // Children of a 3D Group: convert world offset to group's local rotated frame
    const rad = (parentBlock.rotationY * Math.PI) / 180;
    const lx = dx * Math.cos(rad) - dz * Math.sin(rad);
    const lz = dx * Math.sin(rad) + dz * Math.cos(rad);
    return [
      lx * TARGET_WORLD_WIDTH,
      dy * TARGET_WORLD_WIDTH,
      lz * TARGET_WORLD_WIDTH,
    ];
  }, [block.x, block.y, block.z, parentBlock]);

  const rotation = useMemo<[number, number, number]>(() => {
    const localDeg = parentBlock
      ? block.rotationY - parentBlock.rotationY
      : block.rotationY;
    return [0, (localDeg * Math.PI) / 180, 0];
  }, [block.rotationY, parentBlock]);

  const renderOrder = parentBlock ? 20 : 10;
  const borderThickness = 0.012;

  useEffect(() => {
    if (block.type === "group") return;

    let active = true;
    renderBlockToCanvas(
      block,
      settings.theme,
      settings.accentColor,
      settings,
    ).then((canvas) => {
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
  }, [block, settings, gl]);

  useEffect(() => {
    return () => {
      texture?.dispose();
    };
  }, [texture]);

  return (
    <group ref={handleRef} position={position} rotation={rotation}>
      {/* Crisp 4-edge selection frame (also visualizes logical Group bounds when selected) */}
      {isSelected && !previewOnly ? (
        <group position={[0, 0, 0.005]} renderOrder={35}>
          <mesh position={[0, worldH / 2 + borderThickness / 2, 0]}>
            <planeGeometry
              args={[worldW + borderThickness * 2, borderThickness]}
            />
            <meshBasicMaterial
              color="#2f7cf6"
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh position={[0, -(worldH / 2 + borderThickness / 2), 0]}>
            <planeGeometry
              args={[worldW + borderThickness * 2, borderThickness]}
            />
            <meshBasicMaterial
              color="#2f7cf6"
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh position={[-(worldW / 2 + borderThickness / 2), 0, 0]}>
            <planeGeometry args={[borderThickness, worldH]} />
            <meshBasicMaterial
              color="#2f7cf6"
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh position={[worldW / 2 + borderThickness / 2, 0, 0]}>
            <planeGeometry args={[borderThickness, worldH]} />
            <meshBasicMaterial
              color="#2f7cf6"
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ) : null}

      {block.type !== "group" ? (
        <mesh
          renderOrder={renderOrder}
          onClick={(e) => {
            if (previewOnly || block.locked) return;
            e.stopPropagation();
            const additive =
              e.nativeEvent.shiftKey ||
              e.nativeEvent.metaKey ||
              e.nativeEvent.ctrlKey;
            onSelectBlock(block.id, additive);
          }}
        >
          <planeGeometry args={[worldW, worldH]} />
          <meshBasicMaterial
            map={texture}
            transparent
            depthWrite={false}
            opacity={block.style.opacity ?? 0.96}
            toneMapped={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      ) : null}

      {/* True Nested Three.js Children — rotate/translate parent moves entire subtree natively! */}
      {children.map((child) => (
        <SpatialBlockNode3D
          key={child.id}
          block={child}
          parentBlock={block}
          childrenByParent={childrenByParent}
          selectedSet={selectedSet}
          previewOnly={previewOnly}
          settings={settings}
          onRegisterGroup={onRegisterGroup}
          onSelectBlock={onSelectBlock}
        />
      ))}
    </group>
  );
}

export function SpatialViewport3D({
  imageUrl,
  aspectRatio,
  blocks,
  selectedBlockIds,
  settings,
  showGrid,
  studioBg,
  previewOnly,
  onSelectBlock,
  onMoveBlocksByDelta,
  onRotateBlocksAroundPivot,
  onDropBlock,
  onChangeBlock,
}: SpatialViewport3DProps) {
  const t = useTranslations("studio.canvas");
  const tBlocks = useTranslations("studio.blocks");
  const orbitRef = useRef<OrbitControlsImpl | null>(null);
  const dragStartRef = useRef<{
    localPos: THREE.Vector3;
    localRotY: number;
  } | null>(null);
  const [transformMode, setTransformMode] =
    useState<TransformMode3D>("translate");
  const [cameraResetKey, setCameraResetKey] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [groupsById, setGroupsById] = useState<Record<string, THREE.Group>>({});

  const selectedSet = useMemo(
    () => new Set(selectedBlockIds),
    [selectedBlockIds],
  );
  const primaryId = selectedBlockIds[selectedBlockIds.length - 1] ?? null;
  const lightBg = isLightHex(studioBg);

  const { rootBlocks, childrenByParent, blockById } = useMemo(() => {
    const visible = blocks.filter((b) => b.visible);
    const byId = new Map(visible.map((b) => [b.id, b]));
    const roots: SpatialBlock[] = [];
    const children = new Map<string, SpatialBlock[]>();

    for (const b of visible) {
      if (b.parentId && byId.has(b.parentId)) {
        const list = children.get(b.parentId) ?? [];
        list.push(b);
        children.set(b.parentId, list);
      } else {
        roots.push(b);
      }
    }

    return { rootBlocks: roots, childrenByParent: children, blockById: byId };
  }, [blocks]);

  const handleRegisterGroup = useCallback(
    (id: string, group: THREE.Group | null) => {
      setGroupsById((prev) => {
        if (group) {
          if (prev[id] === group) return prev;
          return { ...prev, [id]: group };
        }
        if (!(id in prev)) return prev;
        const next = { ...prev };
        delete next[id];
        return next;
      });
    },
    [],
  );

  const primaryBlock = primaryId ? blockById.get(primaryId) ?? null : null;
  const primaryParent =
    primaryBlock?.parentId
      ? blockById.get(primaryBlock.parentId) ?? null
      : null;
  const primaryGroupObj = primaryId ? (groupsById[primaryId] ?? null) : null;

  return (
    <div
      className="relative flex-1 overflow-hidden"
      style={{ backgroundColor: studioBg }}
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
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        const type = e.dataTransfer.getData(
          BLOCK_DRAG_MIME,
        ) as SpatialBlockType;
        if (type) {
          onDropBlock(type);
        }
      }}
    >
      <Canvas
        key={cameraResetKey}
        camera={{ position: [0.4, 0.35, 3.6], fov: 42, near: 0.05, far: 100 }}
        onPointerMissed={() => onSelectBlock(null)}
        dpr={[1, 2]}
      >
        <color attach="background" args={[studioBg]} />
        <ambientLight intensity={0.9} />
        <directionalLight position={[4, 6, 5]} intensity={1.1} />

        {showGrid ? (
          <Grid
            position={[0, -1.25, 0]}
            args={[20, 20]}
            cellSize={0.4}
            cellThickness={0.5}
            cellColor={lightBg ? "#d4d4d8" : "#26262c"}
            sectionSize={2}
            sectionThickness={0.9}
            sectionColor={lightBg ? "#a1a1aa" : "#3a3a44"}
            fadeDistance={16}
            fadeStrength={1.2}
            infiniteGrid
          />
        ) : null}

        <TargetPlane
          imageUrl={imageUrl}
          aspectRatio={aspectRatio}
          onClearSelection={() => onSelectBlock(null)}
        />

        {rootBlocks.map((block) => (
          <SpatialBlockNode3D
            key={block.id}
            block={block}
            parentBlock={null}
            childrenByParent={childrenByParent}
            selectedSet={selectedSet}
            previewOnly={previewOnly}
            settings={settings}
            onRegisterGroup={handleRegisterGroup}
            onSelectBlock={(id, additive) => onSelectBlock(id, additive)}
          />
        ))}

        {/* ALWAYS mount TransformControls at Scene root so nested child gizmos never double-transform! */}
        {primaryBlock &&
        !previewOnly &&
        !primaryBlock.locked &&
        primaryGroupObj ? (
          <TransformControls
            key={primaryBlock.id}
            object={primaryGroupObj}
            mode={transformMode}
            space={primaryParent?.type === "card" ? "local" : "world"}
            size={0.85}
            onMouseDown={() => {
              if (orbitRef.current) orbitRef.current.enabled = false;
              dragStartRef.current = {
                localPos: primaryGroupObj.position.clone(),
                localRotY: primaryGroupObj.rotation.y,
              };
            }}
            onMouseUp={() => {
              if (orbitRef.current) orbitRef.current.enabled = true;
              const start = dragStartRef.current;
              dragStartRef.current = null;
              if (!start) return;

              if (transformMode === "translate") {
                const dlx =
                  (primaryGroupObj.position.x - start.localPos.x) /
                  TARGET_WORLD_WIDTH;
                const dly =
                  (primaryGroupObj.position.y - start.localPos.y) /
                  TARGET_WORLD_WIDTH;
                const dlz =
                  (primaryGroupObj.position.z - start.localPos.z) /
                  TARGET_WORLD_WIDTH;

                let dx = round2(dlx);
                const dy = round2(dly);
                let dz = round2(dlz);

                if (
                  primaryParent &&
                  primaryParent.type === "group" &&
                  primaryParent.rotationY !== 0
                ) {
                  const rad = (primaryParent.rotationY * Math.PI) / 180;
                  dx = round2(dlx * Math.cos(rad) + dlz * Math.sin(rad));
                  dz = round2(-dlx * Math.sin(rad) + dlz * Math.cos(rad));
                }

                if (dx !== 0 || dy !== 0 || dz !== 0) {
                  onMoveBlocksByDelta([primaryBlock.id], dx, dy, dz, true);
                }
              } else if (transformMode === "rotate") {
                const dDeg = Math.round(
                  ((primaryGroupObj.rotation.y - start.localRotY) * 180) /
                    Math.PI,
                );
                if (dDeg !== 0) {
                  onRotateBlocksAroundPivot(
                    [primaryBlock.id],
                    primaryBlock.id,
                    dDeg,
                    true,
                  );
                }
              } else if (transformMode === "scale") {
                const nextW = round2(
                  Math.max(
                    0.12,
                    Math.min(2.4, primaryBlock.width * primaryGroupObj.scale.x),
                  ),
                );
                const nextH = round2(
                  Math.max(
                    0.06,
                    Math.min(
                      2.0,
                      primaryBlock.height * primaryGroupObj.scale.y,
                    ),
                  ),
                );
                primaryGroupObj.scale.set(1, 1, 1);
                onChangeBlock(
                  primaryBlock.id,
                  { width: nextW, height: nextH },
                  true,
                );
              }
            }}
          />
        ) : null}

        <OrbitControls
          ref={orbitRef}
          makeDefault
          enableDamping
          dampingFactor={0.08}
          screenSpacePanning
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

      {dragOver ? (
        <div className="pointer-events-none absolute inset-3 z-40 flex items-center justify-center rounded-xl border-2 border-dashed border-[#2f7cf6] bg-[#2f7cf6]/10 backdrop-blur-[1px]">
          <span className="rounded-lg bg-[#2f7cf6] px-3 py-1.5 text-xs font-medium text-white shadow-lg">
            {tBlocks("dropHint")}
          </span>
        </div>
      ) : null}

      <div className="absolute right-4 bottom-[126px] flex items-center gap-1 rounded-lg border border-border bg-popover/95 p-1 shadow-sm backdrop-blur-md">
        {!previewOnly ? (
          <>
            <button
              type="button"
              onClick={() => setTransformMode("translate")}
              title={t("moveTool")}
              className={cn(
                "flex size-7 items-center justify-center rounded-md transition-colors",
                transformMode === "translate"
                  ? "bg-accent text-foreground shadow-2xs"
                  : "text-muted-foreground hover:bg-accent/70 hover:text-foreground",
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
                  ? "bg-accent text-foreground shadow-2xs"
                  : "text-muted-foreground hover:bg-accent/70 hover:text-foreground",
              )}
            >
              <RotateCw className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setTransformMode("scale")}
              title={t("scaleTool")}
              className={cn(
                "flex size-7 items-center justify-center rounded-md transition-colors",
                transformMode === "scale"
                  ? "bg-accent text-foreground shadow-2xs"
                  : "text-muted-foreground hover:bg-accent/70 hover:text-foreground",
              )}
            >
              <Maximize2 className="size-3.5" />
            </button>
          </>
        ) : null}
        <button
          type="button"
          onClick={() => setCameraResetKey((k) => k + 1)}
          title={t("resetCamera")}
          className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <RotateCcw className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
