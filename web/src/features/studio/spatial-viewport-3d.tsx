"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import {
  GizmoHelper,
  GizmoViewport,
  Grid,
  Html,
  OrbitControls,
  TransformControls,
} from "@react-three/drei";
import { Move, RotateCcw, RotateCw } from "lucide-react";
import { useTranslations } from "next-intl";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { BASE_TARGET_WIDTH_PX } from "@/constants/studio";
import type { SpatialBlock, ThemePreset } from "@/types";
import { cn } from "@/lib/utils";
import { SpatialCardView } from "./spatial-card-view";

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
  }, [imageUrl]);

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

interface SpatialBlockNode3DProps {
  block: SpatialBlock;
  isSelected: boolean;
  previewOnly: boolean;
  transformMode: "translate" | "rotate";
  theme: ThemePreset;
  campaignAccent: string;
  orbitRef: React.RefObject<OrbitControlsImpl | null>;
  onSelect: () => void;
  onChangeBlock: (
    id: string,
    patch: Partial<SpatialBlock>,
    commitHistory?: boolean,
  ) => void;
}

function SpatialBlockNode3D({
  block,
  isSelected,
  previewOnly,
  transformMode,
  theme,
  campaignAccent,
  orbitRef,
  onSelect,
  onChangeBlock,
}: SpatialBlockNode3DProps) {
  const [groupObj, setGroupObj] = useState<THREE.Group | null>(null);
  const wPx = Math.round(block.width * BASE_TARGET_WIDTH_PX);
  const hPx = Math.round(block.height * BASE_TARGET_WIDTH_PX);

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

  return (
    <>
      <group ref={setGroupObj} position={position} rotation={rotation}>
        <Html
          transform
          center
          distanceFactor={2.6}
          style={{ pointerEvents: previewOnly ? "none" : "auto" }}
        >
          <div
            onPointerDown={(e) => {
              if (previewOnly) return;
              e.stopPropagation();
              onSelect();
            }}
            className={cn(
              "select-none transition-shadow",
              !previewOnly && "cursor-pointer",
              isSelected && !previewOnly
                ? "ring-2 ring-[#2f7cf6] ring-offset-2 ring-offset-black/80"
                : !previewOnly && "hover:ring-1 hover:ring-white/40",
            )}
            style={{
              width: wPx,
              height: hPx,
              borderRadius: block.style.borderRadius ?? 16,
            }}
          >
            <SpatialCardView
              block={block}
              theme={theme}
              campaignAccent={campaignAccent}
            />
          </div>
        </Html>
      </group>

      {isSelected && !previewOnly && groupObj ? (
        <TransformControls
          object={groupObj}
          mode={transformMode}
          size={0.75}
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
  const orbitRef = useRef<OrbitControlsImpl | null>(null);
  const [transformMode, setTransformMode] = useState<"translate" | "rotate">(
    "translate",
  );
  const [cameraResetKey, setCameraResetKey] = useState(0);

  return (
    <div className="relative flex-1 overflow-hidden bg-[#0c0c0e]">
      <Canvas
        key={cameraResetKey}
        camera={{ position: [0.4, 0.35, 3.6], fov: 42, near: 0.05, far: 100 }}
        onPointerMissed={() => onSelectBlock(null)}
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
          onClearSelection={() => onSelectBlock(null)}
        />

        {blocks
          .filter((b) => b.visible)
          .map((block) => (
            <SpatialBlockNode3D
              key={block.id}
              block={block}
              isSelected={block.id === selectedBlockId}
              previewOnly={previewOnly}
              transformMode={transformMode}
              theme={theme}
              campaignAccent={campaignAccent}
              orbitRef={orbitRef}
              onSelect={() => onSelectBlock(block.id)}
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
