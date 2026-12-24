"use client";

import { useEffect, useMemo, useState } from "react";
import type Konva from "konva";
import {
  Circle,
  Ellipse,
  Group,
  Image as KonvaImage,
  Line,
  Rect,
  RegularPolygon,
  Star,
  Text,
} from "react-konva";
import type {
  CampaignFontFamily,
  CampaignSettings,
  SpatialBlock,
  ThemePreset,
} from "@/types";

export function useKonvaImage(url?: string): HTMLImageElement | null {
  const [loaded, setLoaded] = useState<{
    url: string;
    image: HTMLImageElement;
  } | null>(null);

  useEffect(() => {
    if (!url) return;
    let active = true;
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (active) setLoaded({ url, image: img });
    };
    img.src = url;

    return () => {
      active = false;
    };
  }, [url]);

  return url && loaded?.url === url ? loaded.image : null;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim().replace(/^#/, "");
  if (clean.length !== 6) return `rgba(24,24,27,${alpha})`;
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function resolveKonvaFont(family?: CampaignFontFamily): string {
  switch (family) {
    case "heading":
      return "'Plus Jakarta Sans', 'Be Vietnam Pro', sans-serif";
    case "serif":
      return "Georgia, 'Times New Roman', serif";
    case "mono":
      return "'JetBrains Mono', ui-monospace, monospace";
    default:
      return "'Be Vietnam Pro', ui-sans-serif, system-ui, sans-serif";
  }
}

function resolveFontStyle(
  weight?: "normal" | "medium" | "semibold" | "bold",
): string {
  if (weight === "bold" || weight === "semibold") return "bold";
  return "normal";
}

function resolveRadii(
  block: SpatialBlock,
  defaultRadius = 16,
): number | number[] {
  if (block.style.borderRadii) {
    return [...block.style.borderRadii];
  }
  return block.style.borderRadius ?? defaultRadius;
}

function computeCoverCrop(
  imgW: number,
  imgH: number,
  boxW: number,
  boxH: number,
) {
  const imgRatio = imgW / Math.max(1, imgH);
  const boxRatio = boxW / Math.max(1, boxH);
  if (imgRatio > boxRatio) {
    const cropW = imgH * boxRatio;
    return { x: (imgW - cropW) / 2, y: 0, width: cropW, height: imgH };
  }
  const cropH = imgW / boxRatio;
  return { x: 0, y: (imgH - cropH) / 2, width: imgW, height: cropH };
}

function computeGradientPoints(angleDeg: number, w: number, h: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const cx = w / 2;
  const cy = h / 2;
  const dx = (Math.cos(rad) * w) / 2;
  const dy = (Math.sin(rad) * h) / 2;
  return {
    start: { x: cx - dx, y: cy - dy },
    end: { x: cx + dx, y: cy + dy },
  };
}

interface SurfaceConfig {
  fill?: string;
  gradient?: {
    start: { x: number; y: number };
    end: { x: number; y: number };
    stops: Array<number | string>;
  };
  stroke?: string;
  strokeWidth: number;
  dash?: number[];
  shadowColor?: string;
  shadowBlur: number;
  shadowOffsetY: number;
  textPrimary: string;
  textMuted: string;
}

function resolveSurfaceConfig(
  block: SpatialBlock,
  theme: ThemePreset,
  accent: string,
  settings: CampaignSettings,
  w: number,
  h: number,
): SurfaceConfig {
  const isHeritage = theme === "heritage";
  const isMinimal = theme === "minimal";
  const isProduct = theme === "product";
  const surfaceMode = settings.surfaceStyle ?? "glass";

  const textPrimary = isHeritage
    ? "#2a1a0e"
    : isMinimal
      ? "#09090b"
      : "#fafafa";
  const textMuted = isHeritage
    ? "#5b4129"
    : isMinimal
      ? "#52525b"
      : "#d4d4d8";

  let fill: string | undefined;
  let gradient: SurfaceConfig["gradient"];

  if (block.style.fillType === "none") {
    fill = undefined;
  } else if (block.style.fillType === "solid") {
    fill = hexToRgba(
      block.style.fillColor || "#18181b",
      block.style.fillOpacity ?? 0.9,
    );
  } else if (block.style.fillType === "gradient") {
    const pts = computeGradientPoints(
      block.style.fillGradientAngle ?? 145,
      w,
      h,
    );
    const alpha = block.style.fillOpacity ?? 0.9;
    gradient = {
      start: pts.start,
      end: pts.end,
      stops: [
        0,
        hexToRgba(block.style.fillColor || "#18181b", alpha),
        1,
        hexToRgba(block.style.fillGradientTo || "#09090b", alpha),
      ],
    };
  } else if (surfaceMode === "outline") {
    fill = isMinimal ? "rgba(255,255,255,0.22)" : "rgba(9,9,11,0.3)";
  } else if (isHeritage) {
    if (surfaceMode === "solid") {
      fill = "#f7ebd0";
    } else {
      const pts = computeGradientPoints(155, w, h);
      gradient = {
        ...pts,
        stops: [0, "rgba(253,247,228,0.98)", 1, "rgba(242,226,182,0.96)"],
      };
    }
  } else if (isMinimal) {
    fill = "rgba(255,255,255,0.97)";
  } else if (isProduct) {
    const pts = computeGradientPoints(145, w, h);
    gradient = {
      ...pts,
      stops: [0, "rgba(9,24,18,0.94)", 1, "rgba(6,16,12,0.96)"],
    };
  } else if (surfaceMode === "solid") {
    fill = "#18181b";
  } else {
    const pts = computeGradientPoints(145, w, h);
    gradient = {
      ...pts,
      stops: [0, "rgba(24,24,27,0.86)", 1, "rgba(9,9,11,0.94)"],
    };
  }

  let stroke: string | undefined;
  let strokeWidth = 1;
  let dash: number[] | undefined;

  if (block.style.strokeEnabled === false) {
    stroke = undefined;
    strokeWidth = 0;
  } else if (block.style.strokeEnabled === true) {
    stroke = hexToRgba(block.style.strokeColor || "#ffffff", 0.38);
    strokeWidth = block.style.strokeWidth ?? 1;
    dash = block.style.strokeStyle === "dashed" ? [6, 4] : undefined;
  } else {
    strokeWidth = isHeritage ? 1.5 : 1;
    stroke =
      surfaceMode === "outline"
        ? accent
        : isHeritage
          ? "#c69749"
          : isMinimal
            ? "rgba(24,24,27,0.16)"
            : isProduct
              ? hexToRgba(accent, 0.5)
              : "rgba(255,255,255,0.2)";
  }

  let shadowColor: string | undefined = "rgba(0,0,0,0.4)";
  let shadowBlur = 18;
  let shadowOffsetY = 8;

  if (block.style.shadowEnabled === false) {
    shadowColor = undefined;
    shadowBlur = 0;
    shadowOffsetY = 0;
  } else if (block.style.shadowEnabled === true) {
    shadowColor = hexToRgba(block.style.shadowColor || "#000000", 0.5);
    shadowBlur = block.style.shadowBlur ?? 24;
    shadowOffsetY = block.style.shadowY ?? 10;
  }

  return {
    fill,
    gradient,
    stroke,
    strokeWidth,
    dash,
    shadowColor,
    shadowBlur,
    shadowOffsetY,
    textPrimary,
    textMuted,
  };
}

export interface KonvaBlockNodeProps {
  block: SpatialBlock;
  parentBlock: SpatialBlock | null;
  childrenByParent: Map<string, SpatialBlock[]>;
  selectedSet: Set<string>;
  hoveredId: string | null;
  editingId?: string | null;
  targetWidthPx: number;
  settings: CampaignSettings;
  isPanMode: boolean;
  onRegisterNode: (id: string, node: Konva.Group | null) => void;
  onHoverChange: (id: string | null) => void;
  onSelect: (id: string, additive: boolean) => void;
  onStartInlineEdit?: (block: SpatialBlock) => void;
  onDragStartNode: (block: SpatialBlock, node: Konva.Group) => void;
  onDragMoveNode: (block: SpatialBlock, node: Konva.Group) => void;
  onDragEndNode: (block: SpatialBlock, node: Konva.Group) => void;
}

export function KonvaBlockNode({
  block,
  parentBlock,
  childrenByParent,
  selectedSet,
  hoveredId,
  editingId,
  targetWidthPx,
  settings,
  isPanMode,
  onRegisterNode,
  onHoverChange,
  onSelect,
  onStartInlineEdit,
  onDragStartNode,
  onDragMoveNode,
  onDragEndNode,
}: KonvaBlockNodeProps) {
  const wPx = Math.max(24, block.width * targetWidthPx);
  const hPx = Math.max(16, block.height * targetWidthPx);

  // Position relative to parent center (or Stage world center if root)
  const localCenterX = parentBlock
    ? (block.x - parentBlock.x) * targetWidthPx +
      (parentBlock.width * targetWidthPx) / 2
    : block.x * targetWidthPx;
  const localCenterY = parentBlock
    ? -(block.y - parentBlock.y) * targetWidthPx +
      (parentBlock.height * targetWidthPx) / 2
    : -block.y * targetWidthPx;

  const isSelected = selectedSet.has(block.id);
  const isHovered = hoveredId === block.id && !isSelected;

  const accent = block.style.accentColor || settings.accentColor || "#2f7cf6";
  const fontFamily = resolveKonvaFont(settings.fontFamily);
  const cornerRadius = resolveRadii(block, settings.defaultRadius ?? 16);
  const opacity = block.style.opacity ?? 0.96;

  const surface = useMemo(
    () =>
      resolveSurfaceConfig(
        block,
        settings.theme,
        accent,
        settings,
        wPx,
        hPx,
      ),
    [accent, block, hPx, settings, wPx],
  );

  const imgUrl =
    block.type === "image" || block.type === "video"
      ? block.content.imageUrl
      : undefined;
  const loadedImage = useKonvaImage(imgUrl);

  const children = childrenByParent.get(block.id) ?? [];

  const renderSurfaceRect = (overrideCornerRadius?: number | number[]) => {
    const kind =
      block.type === "shape" || block.type === "card"
        ? (block.style.shapeKind ?? "rect")
        : "rect";

    const centeredGrad = surface.gradient
      ? {
          start: {
            x: surface.gradient.start.x - wPx / 2,
            y: surface.gradient.start.y - hPx / 2,
          },
          end: {
            x: surface.gradient.end.x - wPx / 2,
            y: surface.gradient.end.y - hPx / 2,
          },
        }
      : undefined;

    const baseR = Math.max(4, Math.min(wPx, hPx) / 2);
    const polyScaleX = wPx / Math.max(1, baseR * 2);
    const polyScaleY = hPx / Math.max(1, baseR * 2);

    const commonProps = {
      fill: surface.gradient ? undefined : surface.fill,
      fillLinearGradientColorStops: surface.gradient?.stops,
      stroke: surface.stroke,
      strokeWidth: surface.strokeWidth,
      strokeScaleEnabled: false,
      dash: surface.dash,
      shadowColor: surface.shadowColor,
      shadowBlur: surface.shadowBlur,
      shadowOffsetY: surface.shadowOffsetY,
      shadowEnabled: Boolean(surface.shadowColor),
    };

    if (kind === "ellipse") {
      return (
        <Ellipse
          x={wPx / 2}
          y={hPx / 2}
          radiusX={Math.max(4, wPx / 2)}
          radiusY={Math.max(4, hPx / 2)}
          {...commonProps}
          fillLinearGradientStartPoint={centeredGrad?.start}
          fillLinearGradientEndPoint={centeredGrad?.end}
        />
      );
    }

    if (kind === "polygon") {
      return (
        <RegularPolygon
          x={wPx / 2}
          y={hPx / 2}
          sides={Math.max(3, Math.min(12, block.style.shapeSides ?? 6))}
          radius={baseR}
          scaleX={polyScaleX}
          scaleY={polyScaleY}
          {...commonProps}
          fillLinearGradientStartPoint={centeredGrad?.start}
          fillLinearGradientEndPoint={centeredGrad?.end}
        />
      );
    }

    if (kind === "star") {
      return (
        <Star
          x={wPx / 2}
          y={hPx / 2}
          numPoints={Math.max(3, Math.min(16, block.style.shapeSides ?? 5))}
          outerRadius={baseR}
          innerRadius={
            baseR *
            Math.max(0.2, Math.min(0.85, block.style.shapeInnerRatio ?? 0.45))
          }
          scaleX={polyScaleX}
          scaleY={polyScaleY}
          {...commonProps}
          fillLinearGradientStartPoint={centeredGrad?.start}
          fillLinearGradientEndPoint={centeredGrad?.end}
        />
      );
    }

    return (
      <Rect
        x={0}
        y={0}
        width={wPx}
        height={hPx}
        cornerRadius={
          kind === "pill"
            ? Math.min(wPx, hPx) / 2
            : (overrideCornerRadius ?? cornerRadius)
        }
        {...commonProps}
        fillLinearGradientStartPoint={surface.gradient?.start}
        fillLinearGradientEndPoint={surface.gradient?.end}
      />
    );
  };

  return (
    <Group
      name={`block-${block.id}`}
      id={block.id}
      ref={(node) => onRegisterNode(block.id, node)}
      x={localCenterX}
      y={localCenterY}
      offsetX={wPx / 2}
      offsetY={hPx / 2}
      width={wPx}
      height={hPx}
      opacity={opacity}
      draggable={!isPanMode && !block.locked}
      onMouseEnter={(e) => {
        if (isPanMode) return;
        e.cancelBubble = true;
        onHoverChange(block.id);
        const container = e.target.getStage()?.container();
        if (container && !block.locked) {
          container.style.cursor = "move";
        }
      }}
      onMouseLeave={(e) => {
        e.cancelBubble = true;
        onHoverChange(null);
        const container = e.target.getStage()?.container();
        if (container) {
          container.style.cursor = isPanMode ? "grab" : "default";
        }
      }}
      onMouseDown={(e) => {
        if (isPanMode || e.evt.button !== 0) return;
        e.cancelBubble = true;
        const additive =
          e.evt.shiftKey || e.evt.metaKey || e.evt.ctrlKey;
        if (additive || !isSelected) {
          onSelect(block.id, additive);
        }
      }}
      onTap={(e) => {
        e.cancelBubble = true;
        onSelect(block.id, false);
      }}
      onDblClick={(e) => {
        if (isPanMode || block.locked || block.type !== "text") return;
        e.cancelBubble = true;
        onStartInlineEdit?.(block);
      }}
      onDblTap={(e) => {
        if (isPanMode || block.locked || block.type !== "text") return;
        e.cancelBubble = true;
        onStartInlineEdit?.(block);
      }}
      onDragStart={(e) => {
        e.cancelBubble = true;
        onDragStartNode(block, e.currentTarget as unknown as Konva.Group);
      }}
      onDragMove={(e) => {
        e.cancelBubble = true;
        onDragMoveNode(block, e.currentTarget as unknown as Konva.Group);
      }}
      onDragEnd={(e) => {
        e.cancelBubble = true;
        onDragEndNode(block, e.currentTarget as unknown as Konva.Group);
      }}
    >
      {/* 0. Logical Group Container */}
      {block.type === "group" ? (
        <>
          <Rect
            x={0}
            y={0}
            width={wPx}
            height={hPx}
            cornerRadius={12}
            fill="rgba(255,255,255,0.015)"
            stroke={isSelected ? "#2f7cf6" : "rgba(255,255,255,0.22)"}
            strokeWidth={isSelected ? 1.5 : 1}
            dash={[5, 4]}
          />
          <Group x={6} y={6} listening={false}>
            <Rect
              width={Math.min(wPx - 12, Math.max(48, block.label.length * 6 + 14))}
              height={16}
              cornerRadius={4}
              fill="rgba(0,0,0,0.6)"
            />
            <Text
              x={6}
              y={3}
              text={block.label}
              fontSize={9}
              fontFamily={fontFamily}
              fill="#a1a1aa"
              ellipsis
              width={Math.max(30, wPx - 24)}
            />
          </Group>
        </>
      ) : null}

      {/* 1. Freeform Text Layer */}
      {block.type === "text" ? (
        <>
          {/* Hitbox & optional Fill / Stroke */}
          <Rect
            x={0}
            y={0}
            width={wPx}
            height={hPx}
            cornerRadius={cornerRadius}
            fill={
              block.style.fillType === "solid"
                ? hexToRgba(
                    block.style.fillColor || "#18181b",
                    block.style.fillOpacity ?? 0.9,
                  )
                : block.style.fillType === "gradient"
                  ? undefined
                  : "rgba(0,0,0,0.001)"
            }
            fillLinearGradientStartPoint={
              block.style.fillType === "gradient"
                ? surface.gradient?.start
                : undefined
            }
            fillLinearGradientEndPoint={
              block.style.fillType === "gradient"
                ? surface.gradient?.end
                : undefined
            }
            fillLinearGradientColorStops={
              block.style.fillType === "gradient"
                ? surface.gradient?.stops
                : undefined
            }
            stroke={
              block.style.strokeEnabled
                ? hexToRgba(block.style.strokeColor || "#ffffff", 0.48)
                : undefined
            }
            strokeWidth={
              block.style.strokeEnabled ? (block.style.strokeWidth ?? 1) : 0
            }
            dash={
              block.style.strokeEnabled && block.style.strokeStyle === "dashed"
                ? [6, 4]
                : undefined
            }
          />
          {editingId !== block.id ? (
            <Text
              x={6}
              y={2}
              width={Math.max(12, wPx - 12)}
              height={Math.max(12, hPx - 4)}
              text={block.content.text || block.content.title || block.label}
              fontFamily={resolveKonvaFont(
                block.style.fontFamily ?? settings.fontFamily,
              )}
              fontSize={block.style.fontSize ?? 20}
              fontStyle={resolveFontStyle(block.style.fontWeight ?? "bold")}
              fill={block.style.textColor || "#ffffff"}
              align={block.style.textAlign ?? "center"}
              verticalAlign="middle"
              lineHeight={block.style.lineHeight ?? 1.25}
              letterSpacing={block.style.letterSpacing ?? 0}
              wrap="word"
              ellipsis
              shadowColor={hexToRgba(block.style.shadowColor || "#000000", 0.55)}
              shadowBlur={
                block.style.shadowEnabled ? (block.style.shadowBlur ?? 10) : 6
              }
              shadowOffsetY={
                block.style.shadowEnabled ? (block.style.shadowY ?? 3) : 2
              }
              listening={false}
            />
          ) : null}
        </>
      ) : null}

      {/* 1b. Dynamic Shape Block */}
      {block.type === "shape" ? renderSurfaceRect() : null}

      {/* 2. Divider */}
      {block.type === "divider" ? (
        <>
          <Rect x={0} y={0} width={wPx} height={hPx} fill="rgba(0,0,0,0.001)" />
          <Rect
            x={4}
            y={hPx / 2 - 1.5}
            width={Math.max(8, wPx - 8)}
            height={3}
            cornerRadius={2}
            fillLinearGradientStartPoint={{ x: 0, y: 0 }}
            fillLinearGradientEndPoint={{ x: Math.max(8, wPx - 8), y: 0 }}
            fillLinearGradientColorStops={[
              0,
              "rgba(255,255,255,0)",
              0.5,
              accent,
              1,
              "rgba(255,255,255,0)",
            ]}
            listening={false}
          />
        </>
      ) : null}

      {/* 3. Standalone Button */}
      {block.type === "button" ? (
        <>
          <Rect
            x={0}
            y={0}
            width={wPx}
            height={hPx}
            cornerRadius={cornerRadius}
            fill={accent}
            shadowColor="rgba(0,0,0,0.35)"
            shadowBlur={12}
            shadowOffsetY={4}
          />
          <Text
            x={10}
            y={0}
            width={Math.max(12, wPx - 20)}
            height={hPx}
            text={block.content.ctaLabel || block.label}
            fontFamily={fontFamily}
            fontSize={13}
            fontStyle="bold"
            fill="#ffffff"
            align="center"
            verticalAlign="middle"
            ellipsis
            wrap="none"
            listening={false}
          />
        </>
      ) : null}

      {/* 4. Badge Pill */}
      {block.type === "badge" ? (
        <>
          <Rect
            x={0}
            y={0}
            width={wPx}
            height={hPx}
            cornerRadius={cornerRadius}
            fill={accent}
            shadowColor="rgba(0,0,0,0.32)"
            shadowBlur={10}
            shadowOffsetY={3}
          />
          <Text
            x={8}
            y={0}
            width={Math.max(12, wPx - 16)}
            height={hPx}
            text={block.content.badgeText || "NEW"}
            fontFamily={fontFamily}
            fontSize={12}
            fontStyle="bold"
            fill="#ffffff"
            align="center"
            verticalAlign="middle"
            ellipsis
            wrap="none"
            listening={false}
          />
        </>
      ) : null}

      {/* 5. Freeform Card Container */}
      {block.type === "card" ? (
        <>
          {renderSurfaceRect()}
          {block.content.title?.trim() ? (
            <Text
              x={14}
              y={12}
              width={Math.max(12, wPx - 28)}
              text={block.content.title}
              fontFamily={fontFamily}
              fontSize={13}
              fontStyle="bold"
              fill={surface.textPrimary}
              ellipsis
              wrap="none"
              listening={false}
            />
          ) : null}
          {block.content.body?.trim() ? (
            <Text
              x={14}
              y={block.content.title?.trim() ? 32 : 12}
              width={Math.max(12, wPx - 28)}
              height={Math.max(12, hPx - 36)}
              text={block.content.body}
              fontFamily={fontFamily}
              fontSize={11}
              fill={surface.textMuted}
              lineHeight={1.45}
              ellipsis
              listening={false}
            />
          ) : null}
        </>
      ) : null}

      {/* 6. Image Frame */}
      {block.type === "image" ? (
        <>
          {renderSurfaceRect()}
          {loadedImage ? (
            <Group
              x={6}
              y={6}
              clipFunc={(ctx) => {
                const iw = Math.max(8, wPx - 12);
                const ih = Math.max(8, hPx - 12);
                const r = Math.min(
                  10,
                  typeof cornerRadius === "number" ? cornerRadius : cornerRadius[0],
                );
                ctx.beginPath();
                ctx.roundRect(0, 0, iw, ih, r);
                ctx.closePath();
              }}
              listening={false}
            >
              <KonvaImage
                image={loadedImage}
                width={Math.max(8, wPx - 12)}
                height={Math.max(8, hPx - 12)}
                crop={computeCoverCrop(
                  loadedImage.naturalWidth,
                  loadedImage.naturalHeight,
                  Math.max(8, wPx - 12),
                  Math.max(8, hPx - 12),
                )}
              />
            </Group>
          ) : (
            <Text
              x={8}
              y={0}
              width={Math.max(12, wPx - 16)}
              height={hPx}
              text={block.content.title || "Image"}
              fontFamily={fontFamily}
              fontSize={12}
              fill={surface.textMuted}
              align="center"
              verticalAlign="middle"
              listening={false}
            />
          )}
        </>
      ) : null}

      {/* 7. Video Block */}
      {block.type === "video" ? (
        <>
          <Rect
            x={0}
            y={0}
            width={wPx}
            height={hPx}
            cornerRadius={cornerRadius}
            fillLinearGradientStartPoint={{ x: 0, y: 0 }}
            fillLinearGradientEndPoint={{ x: wPx, y: hPx }}
            fillLinearGradientColorStops={[0, "#1e1b4b", 1, "#09090b"]}
            stroke="rgba(255,255,255,0.18)"
            strokeWidth={1}
          />
          {loadedImage ? (
            <Group
              clipFunc={(ctx) => {
                const r =
                  typeof cornerRadius === "number"
                    ? cornerRadius
                    : cornerRadius[0];
                ctx.beginPath();
                ctx.roundRect(0, 0, wPx, hPx, r);
                ctx.closePath();
              }}
              listening={false}
            >
              <KonvaImage
                image={loadedImage}
                width={wPx}
                height={hPx}
                opacity={0.78}
                crop={computeCoverCrop(
                  loadedImage.naturalWidth,
                  loadedImage.naturalHeight,
                  wPx,
                  hPx,
                )}
              />
            </Group>
          ) : null}
          <Circle
            x={wPx / 2}
            y={hPx / 2}
            radius={18}
            fill={hexToRgba(accent, 0.9)}
            listening={false}
          />
          <Line
            points={[
              wPx / 2 - 5,
              hPx / 2 - 7,
              wPx / 2 + 8,
              hPx / 2,
              wPx / 2 - 5,
              hPx / 2 + 7,
            ]}
            closed
            fill="#ffffff"
            listening={false}
          />
          {block.content.title ? (
            <Text
              x={12}
              y={hPx - 22}
              width={Math.max(12, wPx - 24)}
              text={block.content.title}
              fontFamily={fontFamily}
              fontSize={10}
              fill="#ffffff"
              align="center"
              ellipsis
              wrap="none"
              listening={false}
            />
          ) : null}
        </>
      ) : null}

      {/* 8. Legacy/Preset Composite Types (title, info, cta, audio, price, rating, stats, social) */}
      {block.type === "title" ? (
        <>
          {renderSurfaceRect()}
          <Text
            x={14}
            y={block.content.subtitle ? hPx * 0.2 : 0}
            width={Math.max(12, wPx - 28)}
            height={block.content.subtitle ? hPx * 0.42 : hPx}
            text={block.content.title || block.label}
            fontFamily={fontFamily}
            fontSize={14}
            fontStyle="bold"
            fill={surface.textPrimary}
            align="center"
            verticalAlign="middle"
            ellipsis
            wrap="none"
            listening={false}
          />
          {block.content.subtitle ? (
            <Text
              x={14}
              y={hPx * 0.56}
              width={Math.max(12, wPx - 28)}
              text={block.content.subtitle}
              fontFamily={fontFamily}
              fontSize={11}
              fill={surface.textMuted}
              align="center"
              ellipsis
              wrap="none"
              listening={false}
            />
          ) : null}
        </>
      ) : null}

      {block.type === "info" || block.type === "cta" ? (
        <>
          {renderSurfaceRect()}
          <Circle
            x={18}
            y={20}
            radius={4}
            fill={accent}
            listening={false}
          />
          <Text
            x={28}
            y={13}
            width={Math.max(12, wPx - 40)}
            text={block.content.title || block.label}
            fontFamily={fontFamily}
            fontSize={12}
            fontStyle="bold"
            fill={surface.textPrimary}
            ellipsis
            wrap="none"
            listening={false}
          />
          {block.content.body ? (
            <Text
              x={14}
              y={34}
              width={Math.max(12, wPx - 28)}
              height={Math.max(12, hPx - (block.type === "cta" ? 74 : 44))}
              text={block.content.body}
              fontFamily={fontFamily}
              fontSize={11}
              fill={surface.textMuted}
              lineHeight={1.4}
              ellipsis
              listening={false}
            />
          ) : null}
          {block.type === "cta" && block.content.ctaLabel ? (
            <Group x={12} y={hPx - 36} listening={false}>
              <Rect
                width={Math.max(24, wPx - 24)}
                height={26}
                cornerRadius={8}
                fill={accent}
              />
              <Text
                width={Math.max(24, wPx - 24)}
                height={26}
                text={block.content.ctaLabel}
                fontFamily={fontFamily}
                fontSize={11}
                fontStyle="bold"
                fill="#ffffff"
                align="center"
                verticalAlign="middle"
                ellipsis
              />
            </Group>
          ) : null}
        </>
      ) : null}

      {block.type === "price" ? (
        <>
          {renderSurfaceRect()}
          <Text
            x={12}
            y={10}
            width={Math.max(12, wPx - 64)}
            text={block.content.title || block.label}
            fontFamily={fontFamily}
            fontSize={11}
            fill={surface.textMuted}
            ellipsis
            listening={false}
          />
          <Text
            x={12}
            y={hPx - 32}
            width={Math.max(12, wPx - 24)}
            text={block.content.price || "0đ"}
            fontFamily={fontFamily}
            fontSize={18}
            fontStyle="bold"
            fill={surface.textPrimary}
            ellipsis
            listening={false}
          />
        </>
      ) : null}

      {block.type === "rating" ? (
        <>
          {renderSurfaceRect()}
          <Text
            x={12}
            y={0}
            width={wPx * 0.55}
            height={hPx}
            text="★★★★★"
            fontFamily={fontFamily}
            fontSize={14}
            fill="#fbbf24"
            verticalAlign="middle"
            listening={false}
          />
          <Text
            x={wPx * 0.52}
            y={0}
            width={wPx * 0.42}
            height={hPx}
            text={(block.content.rating ?? 4.9).toFixed(1)}
            fontFamily={fontFamily}
            fontSize={14}
            fontStyle="bold"
            fill={surface.textPrimary}
            align="right"
            verticalAlign="middle"
            listening={false}
          />
        </>
      ) : null}

      {block.type === "stats" ? (
        <>
          {renderSurfaceRect()}
          <Text
            x={10}
            y={hPx * 0.16}
            width={Math.max(12, wPx - 20)}
            text={block.content.statValue || "98%"}
            fontFamily={fontFamily}
            fontSize={24}
            fontStyle="bold"
            fill={accent}
            align="center"
            listening={false}
          />
          {block.content.statLabel ? (
            <Text
              x={10}
              y={hPx * 0.62}
              width={Math.max(12, wPx - 20)}
              text={block.content.statLabel}
              fontFamily={fontFamily}
              fontSize={11}
              fill={surface.textMuted}
              align="center"
              ellipsis
              listening={false}
            />
          ) : null}
        </>
      ) : null}

      {block.type === "audio" || block.type === "social" ? (
        <>
          {renderSurfaceRect()}
          <Circle
            x={24}
            y={hPx / 2}
            radius={12}
            fill={accent}
            listening={false}
          />
          <Text
            x={44}
            y={0}
            width={Math.max(12, wPx - 56)}
            height={hPx}
            text={block.content.title || block.label}
            fontFamily={fontFamily}
            fontSize={12}
            fontStyle="bold"
            fill={surface.textPrimary}
            verticalAlign="middle"
            ellipsis
            listening={false}
          />
        </>
      ) : null}

      {/* Hover Outline (Figma-style crisp hover blue hairline) */}
      {isHovered ? (
        <Rect
          x={0}
          y={0}
          width={wPx}
          height={hPx}
          cornerRadius={block.type === "group" ? 12 : cornerRadius}
          stroke="#2f7cf6"
          strokeWidth={1.25}
          listening={false}
        />
      ) : null}

      {/* True Nested Children rendered recursively inside parent Konva <Group>! */}
      {children.length > 0 ? (
        block.style.clipContent ? (
          <Group
            clipFunc={(ctx) => {
              const r =
                typeof cornerRadius === "number"
                  ? cornerRadius
                  : cornerRadius[0];
              ctx.beginPath();
              ctx.roundRect(0, 0, wPx, hPx, r);
              ctx.closePath();
            }}
          >
            {children.map((child) => (
              <KonvaBlockNode
                key={child.id}
                block={child}
                parentBlock={block}
                childrenByParent={childrenByParent}
                selectedSet={selectedSet}
                hoveredId={hoveredId}
                editingId={editingId}
                targetWidthPx={targetWidthPx}
                settings={settings}
                isPanMode={isPanMode}
                onRegisterNode={onRegisterNode}
                onHoverChange={onHoverChange}
                onSelect={onSelect}
                onStartInlineEdit={onStartInlineEdit}
                onDragStartNode={onDragStartNode}
                onDragMoveNode={onDragMoveNode}
                onDragEndNode={onDragEndNode}
              />
            ))}
          </Group>
        ) : (
          children.map((child) => (
            <KonvaBlockNode
              key={child.id}
              block={child}
              parentBlock={block}
              childrenByParent={childrenByParent}
              selectedSet={selectedSet}
              hoveredId={hoveredId}
              editingId={editingId}
              targetWidthPx={targetWidthPx}
              settings={settings}
              isPanMode={isPanMode}
              onRegisterNode={onRegisterNode}
              onHoverChange={onHoverChange}
              onSelect={onSelect}
              onStartInlineEdit={onStartInlineEdit}
              onDragStartNode={onDragStartNode}
              onDragMoveNode={onDragMoveNode}
              onDragEndNode={onDragEndNode}
            />
          ))
        )
      ) : null}
    </Group>
  );
}
