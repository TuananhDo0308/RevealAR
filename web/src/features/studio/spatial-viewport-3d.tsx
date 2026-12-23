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
import { collectDescendantIds } from "./utils/hierarchy";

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

interface SpatialBlockMesh3DProps {
  block: SpatialBlock;
  allBlocks: SpatialBlock[];
  groupMapRef: React.RefObject<Map<string, THREE.Group>>;
  isSelected: boolean;
  isPrimarySelected: boolean;
  selectedBlockIds: string[];
  previewOnly: boolean;
  transformMode: TransformMode3D;
  settings: CampaignSettings;
  orbitRef: React.RefObject<OrbitControlsImpl | null>;
  onSelect: (additive: boolean) => void;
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
  onChangeBlock: (
    id: string,
    patch: Partial<SpatialBlock>,
    commitHistory?: boolean,
  ) => void;
}

function SpatialBlockMesh3D({
  block,
  allBlocks,
  groupMapRef,
  isSelected,
  isPrimarySelected,
  selectedBlockIds,
  previewOnly,
  transformMode,
  settings,
  orbitRef,
  onSelect,
  onMoveBlocksByDelta,
  onRotateBlocksAroundPivot,
  onChangeBlock,
}: SpatialBlockMesh3DProps) {
  const { gl } = useThree();
  const [groupObj, setGroupObj] = useState<THREE.Group | null>(null);
  const [texture, setTexture] = useState<THREE.CanvasTexture | null>(null);
  const dragOriginRef = useRef<{
    activeRoots: string[];
    rootStartPos: THREE.Vector3;
    rootStartRotY: number;
    followerStarts: Map<string, { pos: THREE.Vector3; rotY: number }>;
  } | null>(null);

  useEffect(() => {
    const map = groupMapRef.current;
    if (groupObj) {
      map.set(block.id, groupObj);
    }
    return () => {
      map.delete(block.id);
    };
  }, [block.id, groupMapRef, groupObj]);

  const worldW = block.width * TARGET_WORLD_WIDTH;
  const worldH = block.height * TARGET_WORLD_WIDTH;

  const parentBlock = useMemo(
    () =>
      block.parentId
        ? allBlocks.find((b) => b.id === block.parentId) ?? null
        : null,
    [allBlocks, block.parentId],
  );

  // Align nested child planes flush onto tilted parent Cards in 3D space
  const position = useMemo<[number, number, number]>(() => {
    if (parentBlock && parentBlock.type !== "group" && parentBlock.rotationY !== 0) {
      const rad = (parentBlock.rotationY * Math.PI) / 180;
      const dx = block.x - parentBlock.x;
      const dy = block.y - parentBlock.y;
      const dn = Math.max(0.005, block.z - parentBlock.z);
      const wx = parentBlock.x + dx * Math.cos(rad) + dn * Math.sin(rad);
      const wy = parentBlock.y + dy;
      const wz = parentBlock.z - dx * Math.sin(rad) + dn * Math.cos(rad);
      return [
        wx * TARGET_WORLD_WIDTH,
        wy * TARGET_WORLD_WIDTH,
        wz * TARGET_WORLD_WIDTH + 0.06,
      ];
    }

    return [
      block.x * TARGET_WORLD_WIDTH,
      block.y * TARGET_WORLD_WIDTH,
      block.z * TARGET_WORLD_WIDTH + 0.06,
    ];
  }, [block.x, block.y, block.z, parentBlock]);

  const rotation = useMemo<[number, number, number]>(
    () => [0, (block.rotationY * Math.PI) / 180, 0],
    [block.rotationY],
  );

  const renderOrder = block.parentId ? 20 : 10;
  const borderThickness = 0.012;

  useEffect(() => {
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
    <>
      <group ref={setGroupObj} position={position} rotation={rotation}>
        {/* Crisp thin Figma/Spline 4-edge selection frame (never obscures transparent text) */}
        {isSelected && !previewOnly ? (
          <group position={[0, 0, 0.004]} renderOrder={30}>
            <mesh position={[0, worldH / 2 + borderThickness / 2, 0]}>
              <planeGeometry args={[worldW + borderThickness * 2, borderThickness]} />
              <meshBasicMaterial color="#2f7cf6" depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, -(worldH / 2 + borderThickness / 2), 0]}>
              <planeGeometry args={[worldW + borderThickness * 2, borderThickness]} />
              <meshBasicMaterial color="#2f7cf6" depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[-(worldW / 2 + borderThickness / 2), 0, 0]}>
              <planeGeometry args={[borderThickness, worldH]} />
              <meshBasicMaterial color="#2f7cf6" depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[worldW / 2 + borderThickness / 2, 0, 0]}>
              <planeGeometry args={[borderThickness, worldH]} />
              <meshBasicMaterial color="#2f7cf6" depthWrite={false} side={THREE.DoubleSide} />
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
              onSelect(additive);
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
      </group>

      {isPrimarySelected && !previewOnly && !block.locked && groupObj ? (
        <TransformControls
          object={groupObj}
          mode={transformMode}
          size={0.85}
          onMouseDown={() => {
            if (orbitRef.current) orbitRef.current.enabled = false;
            const activeRoots =
              selectedBlockIds.length > 1 ? selectedBlockIds : [block.id];
            const followers = collectDescendantIds(allBlocks, activeRoots);
            followers.delete(block.id);

            const followerStarts = new Map<
              string,
              { pos: THREE.Vector3; rotY: number }
            >();
            for (const fid of followers) {
              const fObj = groupMapRef.current.get(fid);
              if (fObj) {
                followerStarts.set(fid, {
                  pos: fObj.position.clone(),
                  rotY: fObj.rotation.y,
                });
              }
            }
            dragOriginRef.current = {
              activeRoots,
              rootStartPos: groupObj.position.clone(),
              rootStartRotY: groupObj.rotation.y,
              followerStarts,
            };
          }}
          onObjectChange={() => {
            const origin = dragOriginRef.current;
            if (!origin) return;
            if (transformMode === "translate") {
              const dx = groupObj.position.x - origin.rootStartPos.x;
              const dy = groupObj.position.y - origin.rootStartPos.y;
              const dz = groupObj.position.z - origin.rootStartPos.z;
              for (const [fid, start] of origin.followerStarts) {
                const fObj = groupMapRef.current.get(fid);
                if (fObj) {
                  fObj.position.set(
                    start.pos.x + dx,
                    start.pos.y + dy,
                    start.pos.z + dz,
                  );
                }
              }
            } else if (transformMode === "rotate") {
              const dRad = groupObj.rotation.y - origin.rootStartRotY;
              const cos = Math.cos(dRad);
              const sin = Math.sin(dRad);
              for (const [fid, start] of origin.followerStarts) {
                const fObj = groupMapRef.current.get(fid);
                if (fObj) {
                  const rx = start.pos.x - origin.rootStartPos.x;
                  const rz = start.pos.z - origin.rootStartPos.z;
                  fObj.position.set(
                    origin.rootStartPos.x + rx * cos + rz * sin,
                    start.pos.y,
                    origin.rootStartPos.z - rx * sin + rz * cos,
                  );
                  fObj.rotation.y = start.rotY + dRad;
                }
              }
            }
          }}
          onMouseUp={() => {
            if (orbitRef.current) orbitRef.current.enabled = true;
            const origin = dragOriginRef.current;
            dragOriginRef.current = null;
            if (!origin) return;

            if (transformMode === "translate") {
              const dx = round2(
                (groupObj.position.x - origin.rootStartPos.x) /
                  TARGET_WORLD_WIDTH,
              );
              const dy = round2(
                (groupObj.position.y - origin.rootStartPos.y) /
                  TARGET_WORLD_WIDTH,
              );
              const dz = round2(
                (groupObj.position.z - origin.rootStartPos.z) /
                  TARGET_WORLD_WIDTH,
              );
              if (dx !== 0 || dy !== 0 || dz !== 0) {
                onMoveBlocksByDelta(origin.activeRoots, dx, dy, dz, true);
              }
            } else if (transformMode === "rotate") {
              const dDeg = Math.round(
                ((groupObj.rotation.y - origin.rootStartRotY) * 180) / Math.PI,
              );
              if (dDeg !== 0) {
                onRotateBlocksAroundPivot(
                  origin.activeRoots,
                  block.id,
                  dDeg,
                  true,
                );
              }
            } else if (transformMode === "scale") {
              const nextW = round2(
                Math.max(0.16, Math.min(2.0, block.width * groupObj.scale.x)),
              );
              const nextH = round2(
                Math.max(0.08, Math.min(1.6, block.height * groupObj.scale.y)),
              );
              groupObj.scale.set(1, 1, 1);
              onChangeBlock(block.id, { width: nextW, height: nextH }, true);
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
  const groupMapRef = useRef<Map<string, THREE.Group>>(new Map());
  const [transformMode, setTransformMode] =
    useState<TransformMode3D>("translate");
  const [cameraResetKey, setCameraResetKey] = useState(0);
  const [dragOver, setDragOver] = useState(false);

  const selectedSet = new Set(selectedBlockIds);
  const primaryId = selectedBlockIds[selectedBlockIds.length - 1] ?? null;
  const lightBg = isLightHex(studioBg);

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

        {blocks
          .filter((b) => b.visible)
          .map((block) => (
            <SpatialBlockMesh3D
              key={block.id}
              block={block}
              allBlocks={blocks}
              groupMapRef={groupMapRef}
              isSelected={selectedSet.has(block.id)}
              isPrimarySelected={block.id === primaryId}
              selectedBlockIds={selectedBlockIds}
              previewOnly={previewOnly}
              transformMode={transformMode}
              settings={settings}
              orbitRef={orbitRef}
              onSelect={(additive) => onSelectBlock(block.id, additive)}
              onMoveBlocksByDelta={onMoveBlocksByDelta}
              onRotateBlocksAroundPivot={onRotateBlocksAroundPivot}
              onChangeBlock={onChangeBlock}
            />
          ))}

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
                  ? "bg-[#2f7cf6] text-white shadow-xs"
                  : "text-zinc-400 hover:bg-white/[0.08] hover:text-white",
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
                  ? "bg-[#2f7cf6] text-white shadow-xs"
                  : "text-zinc-400 hover:bg-white/[0.08] hover:text-white",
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
                  ? "bg-[#2f7cf6] text-white shadow-xs"
                  : "text-zinc-400 hover:bg-white/[0.08] hover:text-white",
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
          className="flex size-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white"
        >
          <RotateCcw className="size-3.5" />
        </button>
      </div>

      <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-white/[0.08] bg-[#18181b]/85 px-3 py-1 text-[11px] whitespace-nowrap text-zinc-400 backdrop-blur-md">
        {t("orbitHint")}
      </div>
    </div>
  );
}
