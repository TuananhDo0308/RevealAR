"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type Konva from "konva";
import {
  Circle,
  Ellipse,
  Group,
  Image as KonvaImage,
  Layer,
  Line,
  Rect,
  RegularPolygon,
  Stage,
  Star,
  Text,
  Transformer,
} from "react-konva";
import { LocateFixed, Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import QRCode from "qrcode";
import { STUDIO_ZOOM } from "@/constants/studio";
import { TARGET_ASPECT_PRESETS } from "@/constants/target-designer";
import type {
  CampaignFontFamily,
  CanvasTool2D,
  TargetDesign,
  TargetElement,
  TargetElementType,
  TargetPatternStyle,
} from "@/types";
import { useKonvaImage } from "../canvas/konva-block-node";
import {
  analyzeCanvasTrackability,
  type ARTrackabilityScore,
} from "./ar-score";
import { TARGET_ELEMENT_DRAG_MIME } from "./target-templates-sidebar";
import { collectTargetDescendantIds } from "./use-target-designer-state";

function resolveFont(family?: CampaignFontFamily): string {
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

function PatternOverlay({
  pattern,
  color,
  opacity,
  width,
  height,
}: {
  pattern: TargetPatternStyle;
  color: string;
  opacity: number;
  width: number;
  height: number;
}) {
  if (pattern === "none" || opacity <= 0) return null;

  if (pattern === "editorial-grid") {
    const step = 40;
    const lines: number[][] = [];
    for (let x = step; x < width; x += step) lines.push([x, 0, x, height]);
    for (let y = step; y < height; y += step) lines.push([0, y, width, y]);
    return (
      <Group opacity={opacity} listening={false}>
        {lines.map((pts, i) => (
          <Line key={i} points={pts} stroke={color} strokeWidth={1} />
        ))}
      </Group>
    );
  }

  if (pattern === "geometric") {
    const step = 64;
    const shapes: { x: number; y: number; alt: boolean }[] = [];
    for (let y = 24; y < height; y += step) {
      for (let x = 24; x < width; x += step) {
        shapes.push({ x, y, alt: ((x + y) / step) % 2 === 0 });
      }
    }
    return (
      <Group opacity={opacity} listening={false}>
        {shapes.map((s, i) =>
          s.alt ? (
            <Line
              key={i}
              points={[
                s.x,
                s.y - 10,
                s.x + 10,
                s.y,
                s.x,
                s.y + 10,
                s.x - 10,
                s.y,
              ]}
              closed
              stroke={color}
              strokeWidth={1.4}
            />
          ) : (
            <Line
              key={i}
              points={[
                s.x - 7,
                s.y,
                s.x + 7,
                s.y,
                s.x,
                s.y,
                s.x,
                s.y - 7,
                s.x,
                s.y + 7,
              ]}
              stroke={color}
              strokeWidth={1.2}
            />
          ),
        )}
      </Group>
    );
  }

  if (pattern === "heritage-waves") {
    const rows = Math.ceil(height / 54);
    const cols = Math.ceil(width / 54);
    const items: { cx: number; cy: number }[] = [];
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        items.push({
          cx: c * 54 + (r % 2 === 0 ? 0 : 27),
          cy: r * 54,
        });
      }
    }
    return (
      <Group opacity={opacity} listening={false}>
        {items.map((it, i) => (
          <Circle
            key={i}
            x={it.cx}
            y={it.cy}
            radius={22}
            stroke={color}
            strokeWidth={1.1}
          />
        ))}
      </Group>
    );
  }

  const step = 36;
  const dots: { x: number; y: number; r: number }[] = [];
  for (let y = 18; y < height; y += step) {
    for (let x = 18; x < width; x += step) {
      dots.push({ x, y, r: ((x * 3 + y * 5) % 3) + 1.5 });
    }
  }
  return (
    <Group opacity={opacity} listening={false}>
      {dots.map((d, i) => (
        <Circle key={i} x={d.x} y={d.y} radius={d.r} fill={color} />
      ))}
    </Group>
  );
}

function TargetElementNode({
  el,
  qrImage,
  selected,
  editing,
  draggable,
  onRegister,
  onSelect,
  onStartEdit,
  onDragStart,
  onDragMove,
  onDragEnd,
  onTransformEnd,
}: {
  el: TargetElement;
  qrImage: HTMLImageElement | null;
  selected: boolean;
  editing: boolean;
  draggable: boolean;
  onRegister: (id: string, node: Konva.Group | null) => void;
  onSelect: (id: string, additive: boolean) => void;
  onStartEdit: (el: TargetElement) => void;
  onDragStart: (id: string, node: Konva.Group) => void;
  onDragMove: (id: string, node: Konva.Group) => void;
  onDragEnd: (id: string, node: Konva.Group) => void;
  onTransformEnd: (id: string, node: Konva.Group) => void;
}) {
  const img = useKonvaImage(el.type === "image" ? el.imageUrl : undefined);
  const cornerRadius: number | number[] = el.borderRadii
    ? [...el.borderRadii]
    : (el.borderRadius ?? 0);
  const clipR = el.borderRadii ? el.borderRadii[0] : (el.borderRadius ?? 0);

  const gradPts = useMemo(
    () => computeGradientPoints(el.fillGradientAngle ?? 135, el.width, el.height),
    [el.fillGradientAngle, el.height, el.width],
  );

  const isGradient = el.fillType === "gradient";
  const isNoFill = el.fillType === "none" || el.fill === "transparent";
  const strokeDash = el.strokeStyle === "dashed" ? [8, 5] : undefined;
  const shapeKind = el.shapeKind ?? "rect";
  const shapeGradCentered = useMemo(() => {
    const rad = (((el.fillGradientAngle ?? 135) - 90) * Math.PI) / 180;
    const rx = el.width / 2;
    const ry = el.height / 2;
    return {
      start: { x: -Math.cos(rad) * rx, y: -Math.sin(rad) * ry },
      end: { x: Math.cos(rad) * rx, y: Math.sin(rad) * ry },
    };
  }, [el.fillGradientAngle, el.height, el.width]);
  const baseR = Math.max(4, Math.min(el.width, el.height) / 2);
  const polyScaleX = el.width / Math.max(1, baseR * 2);
  const polyScaleY = el.height / Math.max(1, baseR * 2);
  const commonShapeProps = {
    fill: isNoFill || isGradient ? undefined : (el.fill || "#0d99ff"),
    fillLinearGradientColorStops: isGradient
      ? [0, el.fill || "#0d99ff", 1, el.fillGradientTo || "#6366f1"]
      : undefined,
    stroke: (el.strokeWidth ?? 0) > 0 ? el.stroke : undefined,
    strokeWidth: el.strokeWidth ?? 0,
    strokeScaleEnabled: false,
    dash: strokeDash,
    shadowColor: el.shadowEnabled
      ? (el.shadowColor || "rgba(0,0,0,0.4)")
      : undefined,
    shadowBlur: el.shadowEnabled ? (el.shadowBlur ?? 18) : 0,
    shadowOffsetY: el.shadowEnabled ? (el.shadowY ?? 6) : 0,
  };

  return (
    <Group
      id={el.id}
      ref={(node) => onRegister(el.id, node)}
      x={el.x}
      y={el.y}
      width={el.width}
      height={el.height}
      rotation={el.rotation ?? 0}
      opacity={el.opacity ?? 1}
      draggable={draggable && !el.locked}
      onMouseDown={(e) => {
        if (!draggable || el.locked) return;
        e.cancelBubble = true;
        onSelect(el.id, e.evt.shiftKey || e.evt.metaKey || e.evt.ctrlKey);
      }}
      onTap={(e) => {
        if (!draggable || el.locked) return;
        e.cancelBubble = true;
        onSelect(el.id, false);
      }}
      onDblClick={(e) => {
        if (!draggable || el.locked || el.type !== "text") return;
        e.cancelBubble = true;
        onStartEdit(el);
      }}
      onDblTap={(e) => {
        if (!draggable || el.locked || el.type !== "text") return;
        e.cancelBubble = true;
        onStartEdit(el);
      }}
      onDragStart={(e) => onDragStart(el.id, e.target as unknown as Konva.Group)}
      onDragMove={(e) => onDragMove(el.id, e.target as unknown as Konva.Group)}
      onDragEnd={(e) => onDragEnd(el.id, e.target as unknown as Konva.Group)}
      onTransformEnd={(e) =>
        onTransformEnd(el.id, e.target as unknown as Konva.Group)
      }
    >
      {el.type === "group" ? (
        <Rect
          width={el.width}
          height={el.height}
          cornerRadius={6}
          fill="rgba(13,153,255,0.01)"
          stroke={selected ? "#0d99ff" : "rgba(13,153,255,0.22)"}
          strokeWidth={selected ? 1.5 : 1}
          dash={[5, 4]}
        />
      ) : null}

      {el.type === "shape" ? (
        shapeKind === "ellipse" ? (
          <Ellipse
            x={el.width / 2}
            y={el.height / 2}
            radiusX={Math.max(4, el.width / 2)}
            radiusY={Math.max(4, el.height / 2)}
            {...commonShapeProps}
            fillLinearGradientStartPoint={
              isGradient ? shapeGradCentered.start : undefined
            }
            fillLinearGradientEndPoint={
              isGradient ? shapeGradCentered.end : undefined
            }
          />
        ) : shapeKind === "polygon" ? (
          <RegularPolygon
            x={el.width / 2}
            y={el.height / 2}
            sides={Math.max(3, Math.min(12, el.shapeSides ?? 6))}
            radius={baseR}
            scaleX={polyScaleX}
            scaleY={polyScaleY}
            {...commonShapeProps}
            fillLinearGradientStartPoint={
              isGradient ? shapeGradCentered.start : undefined
            }
            fillLinearGradientEndPoint={
              isGradient ? shapeGradCentered.end : undefined
            }
          />
        ) : shapeKind === "star" ? (
          <Star
            x={el.width / 2}
            y={el.height / 2}
            numPoints={Math.max(3, Math.min(16, el.shapeSides ?? 5))}
            outerRadius={baseR}
            innerRadius={
              baseR * Math.max(0.2, Math.min(0.85, el.shapeInnerRatio ?? 0.45))
            }
            scaleX={polyScaleX}
            scaleY={polyScaleY}
            {...commonShapeProps}
            fillLinearGradientStartPoint={
              isGradient ? shapeGradCentered.start : undefined
            }
            fillLinearGradientEndPoint={
              isGradient ? shapeGradCentered.end : undefined
            }
          />
        ) : (
          <Rect
            width={el.width}
            height={el.height}
            cornerRadius={
              shapeKind === "pill"
                ? Math.min(el.width, el.height) / 2
                : cornerRadius
            }
            {...commonShapeProps}
            fillLinearGradientStartPoint={
              isGradient ? gradPts.start : undefined
            }
            fillLinearGradientEndPoint={isGradient ? gradPts.end : undefined}
          />
        )
      ) : null}

      {el.type === "divider" ? (
        <Rect
          width={el.width}
          height={Math.max(2, el.height)}
          cornerRadius={cornerRadius || 99}
          fill={el.fill || "#38bdf8"}
        />
      ) : null}

      {el.type === "text" ? (
        <>
          <Rect width={el.width} height={el.height} fill="rgba(0,0,0,0.001)" />
          {!editing ? (
            <Text
              width={el.width}
              height={el.height}
              text={el.text || "Text"}
              fontSize={el.fontSize ?? 28}
              fontStyle={
                el.fontWeight === "bold" || el.fontWeight === "semibold"
                  ? "bold"
                  : "normal"
              }
              fontFamily={resolveFont(el.fontFamily)}
              align={el.align ?? "left"}
              verticalAlign="middle"
              fill={el.color || "#ffffff"}
              lineHeight={el.lineHeight ?? 1.25}
              letterSpacing={el.letterSpacing ?? 0}
              shadowColor={
                el.shadowEnabled
                  ? (el.shadowColor || "rgba(0,0,0,0.5)")
                  : undefined
              }
              shadowBlur={el.shadowEnabled ? (el.shadowBlur ?? 10) : 0}
              shadowOffsetY={el.shadowEnabled ? (el.shadowY ?? 3) : 0}
              wrap="word"
            />
          ) : null}
        </>
      ) : null}

      {el.type === "image" ? (
        <>
          <Rect
            width={el.width}
            height={el.height}
            cornerRadius={cornerRadius}
            fill="rgba(255,255,255,0.08)"
            stroke={el.stroke || "rgba(255,255,255,0.35)"}
            strokeWidth={el.strokeWidth ?? 1.5}
            dash={img ? strokeDash : [6, 4]}
            shadowColor={
              el.shadowEnabled
                ? (el.shadowColor || "rgba(0,0,0,0.35)")
                : undefined
            }
            shadowBlur={el.shadowEnabled ? (el.shadowBlur ?? 16) : 0}
            shadowOffsetY={el.shadowEnabled ? (el.shadowY ?? 5) : 0}
          />
          {img ? (
            <Group
              clipFunc={(ctx) => {
                ctx.beginPath();
                ctx.roundRect(0, 0, el.width, el.height, clipR);
                ctx.closePath();
              }}
              listening={false}
            >
              <KonvaImage
                image={img}
                width={el.width}
                height={el.height}
                crop={computeCoverCrop(
                  img.naturalWidth,
                  img.naturalHeight,
                  el.width,
                  el.height,
                )}
              />
            </Group>
          ) : (
            <Text
              width={el.width}
              height={el.height}
              text="Logo / Image"
              fontSize={12}
              fontFamily={resolveFont("sans")}
              fill="#a1a1aa"
              align="center"
              verticalAlign="middle"
              listening={false}
            />
          )}
        </>
      ) : null}

      {el.type === "qrBadge" ? (
        <>
          <Rect
            width={el.width}
            height={el.height}
            cornerRadius={cornerRadius || 12}
            fill={el.fill || "#ffffff"}
            shadowColor="rgba(0,0,0,0.3)"
            shadowBlur={12}
            shadowOffsetY={4}
          />
          {qrImage ? (
            <KonvaImage
              image={qrImage}
              x={Math.round(el.width * 0.1)}
              y={Math.round(el.height * 0.08)}
              width={Math.round(el.width * 0.8)}
              height={Math.round(el.height * 0.68)}
              listening={false}
            />
          ) : null}
          <Text
            x={4}
            y={Math.round(el.height * 0.78)}
            width={el.width - 8}
            height={Math.round(el.height * 0.2)}
            text={el.text || "SCAN AR"}
            fontSize={Math.max(9, Math.round(el.width * 0.095))}
            fontStyle="bold"
            fontFamily={resolveFont("mono")}
            fill={el.color || "#09090b"}
            align="center"
            verticalAlign="middle"
            listening={false}
          />
        </>
      ) : null}
    </Group>
  );
}

export interface TargetCanvasExporter {
  renderJpegBlob: () => Promise<Blob | null>;
  downloadPrintPng: () => Promise<void>;
}

export interface TargetDesignerCanvasProps {
  campaignSlug: string;
  targetName: string;
  design: TargetDesign;
  selectedElementIds: string[];
  studioBg: string;
  showGrid: boolean;
  tool: CanvasTool2D;
  zoom: number;
  exporterRef: React.MutableRefObject<TargetCanvasExporter | null>;
  onZoomChange: (zoom: number) => void;
  onScoreChange: (score: ARTrackabilityScore) => void;
  onSelectElement: (id: string | null, additive?: boolean) => void;
  onSelectMany: (ids: string[]) => void;
  onMoveElementsByDelta: (
    ids: string[],
    dx: number,
    dy: number,
    recordHistory?: boolean,
  ) => void;
  onBatchUpdateElements: (
    updates: Record<string, Partial<TargetElement>>,
    recordHistory?: boolean,
  ) => void;
  onDropElement: (
    type: TargetElementType,
    pos?: { x: number; y: number },
  ) => void;
}

interface SnapLine {
  points: number[];
}

export function TargetDesignerCanvas({
  campaignSlug,
  targetName,
  design,
  selectedElementIds,
  studioBg,
  showGrid,
  tool,
  zoom,
  exporterRef,
  onZoomChange,
  onScoreChange,
  onSelectElement,
  onSelectMany,
  onMoveElementsByDelta,
  onBatchUpdateElements,
  onDropElement,
}: TargetDesignerCanvasProps) {
  const tCanvas = useTranslations("studio.canvas");
  const tStudio = useTranslations("studio");

  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const artboardGroupRef = useRef<Konva.Group | null>(null);
  const transformerRef = useRef<Konva.Transformer | null>(null);
  const nodeMapRef = useRef<Map<string, Konva.Group>>(new Map());
  const dragOriginRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    followerOrigins: Map<string, { x: number; y: number }>;
  } | null>(null);

  const [viewport, setViewport] = useState({ width: 960, height: 680 });
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [spaceDown, setSpaceDown] = useState(false);
  const [panning, setPanning] = useState(false);
  const [marquee, setMarquee] = useState<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  } | null>(null);
  const [snapLines, setSnapLines] = useState<SnapLine[]>([]);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [dropActive, setDropActive] = useState(false);
  const [editingElId, setEditingElId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");

  const editingEl = useMemo(
    () =>
      editingElId
        ? design.elements.find((e) => e.id === editingElId) ?? null
        : null,
    [design.elements, editingElId],
  );

  const handleStartEdit = useCallback((el: TargetElement) => {
    setEditingElId(el.id);
    setEditingText(el.text || "");
  }, []);

  const commitInlineEdit = useCallback(() => {
    if (!editingEl) {
      setEditingElId(null);
      return;
    }
    onBatchUpdateElements({ [editingEl.id]: { text: editingText } }, true);
    setEditingElId(null);
  }, [editingEl, editingText, onBatchUpdateElements]);

  const panDragRef = useRef<{
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  } | null>(null);

  const bgImage = useKonvaImage(
    design.backgroundType === "image" ? design.bgImageUrl : undefined,
  );
  const qrImage = useKonvaImage(qrDataUrl || undefined);

  const isHandMode = tool === "hand" || spaceDown;

  // Measure full canvas container
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const sync = () => {
      const rect = el.getBoundingClientRect();
      setViewport({
        width: Math.max(320, Math.round(rect.width)),
        height: Math.max(300, Math.round(rect.height)),
      });
    };
    sync();
    const obs = new ResizeObserver(sync);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Space to pan & Shift+1 to fit/center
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
        e.preventDefault();
        setSpaceDown(true);
      } else if (e.shiftKey && (e.key === "!" || e.code === "Digit1")) {
        e.preventDefault();
        setPan({ x: 0, y: 0 });
        onZoomChange(1);
      }
    }
    function onKeyUp(e: KeyboardEvent) {
      if (e.code === "Space") setSpaceDown(false);
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [onZoomChange]);

  // Generate real QR code for /scan/[slug]
  useEffect(() => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/scan/${campaignSlug}`;
    QRCode.toDataURL(url, {
      width: 256,
      margin: 1,
      color: { dark: "#09090b", light: "#ffffff" },
    })
      .then(setQrDataUrl)
      .catch(() => undefined);
  }, [campaignSlug]);

  // Compute Artboard screen geometry inside Stage
  const baseScale = useMemo(() => {
    const availW = Math.max(240, viewport.width - 100);
    const availH = Math.max(240, viewport.height - 160);
    return Math.max(
      0.35,
      Math.min(1, availW / design.width, availH / design.height),
    );
  }, [design.height, design.width, viewport.height, viewport.width]);

  const effectiveScale = baseScale * zoom;
  const artboardX = Math.round(
    (viewport.width - design.width * effectiveScale) / 2 + pan.x,
  );
  const artboardY = Math.round(
    (viewport.height - 44 - design.height * effectiveScale) / 2 + pan.y,
  );

  // Attach Konva Transformer to all selected visible unlocked nodes
  useEffect(() => {
    const tr = transformerRef.current;
    if (!tr) return;
    const nodes: Konva.Group[] = [];
    for (const id of selectedElementIds) {
      const el = design.elements.find((e) => e.id === id);
      if (!el || el.visible === false || el.locked) continue;
      const n = nodeMapRef.current.get(id);
      if (n) nodes.push(n);
    }
    tr.nodes(nodes);
    tr.getLayer()?.batchDraw();
  }, [selectedElementIds, design.elements]);

  // Cleanly render ONLY the exact Artboard group at desired pixelRatio
  // Note: Konva node.toCanvas({ x, y, width, height }) uses Stage coordinates!
  const renderArtboardCanvas = useCallback(
    (pixelRatio: number): HTMLCanvasElement | null => {
      const group = artboardGroupRef.current;
      if (!group) return null;
      const tr = transformerRef.current;
      const prevNodes = tr ? tr.nodes() : [];
      if (tr) {
        tr.nodes([]);
        tr.getLayer()?.draw();
      }
      const canvas = group.toCanvas({
        x: artboardX,
        y: artboardY,
        width: design.width * effectiveScale,
        height: design.height * effectiveScale,
        pixelRatio: pixelRatio / Math.max(0.1, effectiveScale),
      });
      if (tr) {
        tr.nodes(prevNodes);
        tr.getLayer()?.batchDraw();
      }
      return canvas;
    },
    [artboardX, artboardY, design.height, design.width, effectiveScale],
  );

  // Recompute real-time AR Trackability Score whenever design changes
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const canvas = renderArtboardCanvas(0.5);
      if (canvas) onScoreChange(analyzeCanvasTrackability(canvas));
    }, 240);
    return () => window.clearTimeout(timer);
  }, [design, bgImage, qrImage, onScoreChange, renderArtboardCanvas]);

  // Expose exporter to Right Inspector & Save button
  useEffect(() => {
    exporterRef.current = {
      renderJpegBlob: async () => {
        const canvas = renderArtboardCanvas(2.5);
        if (!canvas) return null;
        return new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), "image/jpeg", 0.94),
        );
      },
      downloadPrintPng: async () => {
        const canvas = renderArtboardCanvas(3);
        if (!canvas) return;
        const url = canvas.toDataURL("image/png");
        const a = document.createElement("a");
        a.href = url;
        a.download = `${campaignSlug || "revealar-target"}-print-300dpi.png`;
        a.click();
      },
    };
    return () => {
      exporterRef.current = null;
    };
  }, [campaignSlug, exporterRef, renderArtboardCanvas]);

  const handleRegister = useCallback((id: string, node: Konva.Group | null) => {
    if (node) nodeMapRef.current.set(id, node);
    else nodeMapRef.current.delete(id);
  }, []);

  // Multi-select + Group descendant dragging with Magnetic Snaplines
  const handleNodeDragStart = useCallback(
    (id: string, node: Konva.Group) => {
      const activeIds = selectedElementIds.includes(id)
        ? selectedElementIds
        : [id];
      const followers = collectTargetDescendantIds(design.elements, activeIds);
      followers.delete(id);
      const followerOrigins = new Map<string, { x: number; y: number }>();
      for (const fid of followers) {
        const fn = nodeMapRef.current.get(fid);
        if (fn) followerOrigins.set(fid, { x: fn.x(), y: fn.y() });
      }
      dragOriginRef.current = {
        id,
        startX: node.x(),
        startY: node.y(),
        followerOrigins,
      };
    },
    [design.elements, selectedElementIds],
  );

  const handleNodeDragMove = useCallback(
    (id: string, node: Konva.Group) => {
      const origin = dragOriginRef.current;
      if (!origin || origin.id !== id) return;

      let nx = node.x();
      let ny = node.y();
      const guides: SnapLine[] = [];

      if (showGrid) {
        const el = design.elements.find((e) => e.id === id);
        if (el) {
          const threshold = 6;
          const xTargets = [0, design.width / 2, design.width];
          const yTargets = [0, design.height / 2, design.height];
          const movingSet = new Set([id, ...origin.followerOrigins.keys()]);

          for (const other of design.elements) {
            if (movingSet.has(other.id) || other.visible === false) continue;
            xTargets.push(other.x, other.x + other.width / 2, other.x + other.width);
            yTargets.push(other.y, other.y + other.height / 2, other.y + other.height);
          }

          const edgesX = [
            { val: nx, offset: 0 },
            { val: nx + el.width / 2, offset: el.width / 2 },
            { val: nx + el.width, offset: el.width },
          ];
          for (const edge of edgesX) {
            const match = xTargets.find((t) => Math.abs(t - edge.val) < threshold);
            if (match !== undefined) {
              nx = match - edge.offset;
              guides.push({ points: [match, 0, match, design.height] });
              break;
            }
          }

          const edgesY = [
            { val: ny, offset: 0 },
            { val: ny + el.height / 2, offset: el.height / 2 },
            { val: ny + el.height, offset: el.height },
          ];
          for (const edge of edgesY) {
            const match = yTargets.find((t) => Math.abs(t - edge.val) < threshold);
            if (match !== undefined) {
              ny = match - edge.offset;
              guides.push({ points: [0, match, design.width, match] });
              break;
            }
          }

          node.x(nx);
          node.y(ny);
        }
      }

      setSnapLines(guides);

      const dx = nx - origin.startX;
      const dy = ny - origin.startY;
      for (const [fid, fOrigin] of origin.followerOrigins.entries()) {
        const fn = nodeMapRef.current.get(fid);
        if (fn) {
          fn.x(fOrigin.x + dx);
          fn.y(fOrigin.y + dy);
        }
      }
    },
    [design.elements, design.height, design.width, showGrid],
  );

  const handleNodeDragEnd = useCallback(
    (id: string, node: Konva.Group) => {
      setSnapLines([]);
      const origin = dragOriginRef.current;
      dragOriginRef.current = null;
      if (!origin || origin.id !== id) return;
      const dx = Math.round(node.x() - origin.startX);
      const dy = Math.round(node.y() - origin.startY);
      const activeIds = selectedElementIds.includes(id)
        ? selectedElementIds
        : [id];
      if (dx !== 0 || dy !== 0) {
        onMoveElementsByDelta(activeIds, dx, dy, true);
      }
    },
    [onMoveElementsByDelta, selectedElementIds],
  );

  const handleNodeTransformEnd = useCallback(
    (id: string, node: Konva.Group) => {
      const el = design.elements.find((e) => e.id === id);
      if (!el) return;
      const sx = node.scaleX();
      const sy = node.scaleY();
      node.scaleX(1);
      node.scaleY(1);
      onBatchUpdateElements(
        {
          [id]: {
            x: Math.round(node.x()),
            y: Math.round(node.y()),
            width: Math.max(18, Math.round(el.width * sx)),
            height: Math.max(4, Math.round(el.height * sy)),
            rotation: Math.round(node.rotation()),
          },
        },
        true,
      );
    },
    [design.elements, onBatchUpdateElements],
  );

  const gradPoints = useMemo(
    () => computeGradientPoints(design.bgAngle, design.width, design.height),
    [design.bgAngle, design.height, design.width],
  );

  const visibleElements = useMemo(
    () => design.elements.filter((el) => el.visible !== false),
    [design.elements],
  );

  const selectedSet = useMemo(
    () => new Set(selectedElementIds),
    [selectedElementIds],
  );

  const ratioLabel =
    TARGET_ASPECT_PRESETS.find((p) => p.id === design.presetId)?.ratioLabel ??
    "16:9";

  // Wheel pan & Ctrl/Cmd+Wheel pinch zoom (same Figma UX as KonvaCanvas2D)
  function handleWheel(e: React.WheelEvent<HTMLDivElement>) {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) {
      const factor = e.deltaY < 0 ? 1.08 : 0.92;
      const nextZoom = Math.max(
        STUDIO_ZOOM.min,
        Math.min(STUDIO_ZOOM.max, Math.round(zoom * factor * 100) / 100),
      );
      onZoomChange(nextZoom);
    } else {
      setPan((p) => ({ x: p.x - e.deltaX, y: p.y - e.deltaY }));
    }
  }

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes(TARGET_ELEMENT_DRAG_MIME)) {
          e.preventDefault();
          e.dataTransfer.dropEffect = "copy";
          setDropActive(true);
        }
      }}
      onDragLeave={() => setDropActive(false)}
      onDrop={(e) => {
        const type = e.dataTransfer.getData(
          TARGET_ELEMENT_DRAG_MIME,
        ) as TargetElementType;
        setDropActive(false);
        if (!type || !containerRef.current) return;
        e.preventDefault();
        const rect = containerRef.current.getBoundingClientRect();
        const localX = (e.clientX - rect.left - artboardX) / effectiveScale;
        const localY = (e.clientY - rect.top - artboardY) / effectiveScale;
        onDropElement(type, {
          x: Math.max(20, Math.min(design.width - 20, Math.round(localX))),
          y: Math.max(20, Math.min(design.height - 20, Math.round(localY))),
        });
      }}
      className="relative flex flex-1 overflow-hidden select-none"
      style={{
        backgroundColor: studioBg,
        cursor: isHandMode ? (panning ? "grabbing" : "grab") : "default",
      }}
    >
      {/* Subtle dotted studio background grid matching 2D Canvas */}
      {showGrid ? (
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "radial-gradient(circle, currentColor 0.8px, transparent 0.8px)",
            backgroundSize: "20px 20px",
            backgroundPosition: `${pan.x % 20}px ${pan.y % 20}px`,
          }}
        />
      ) : null}

      {/* Subtle Figma-style Artboard label */}
      <div
        className="pointer-events-none absolute z-10 flex items-center gap-2 text-[11px] text-muted-foreground"
        style={{
          left: artboardX,
          top: Math.max(10, artboardY - 22),
        }}
      >
        <span className="font-medium text-foreground/85">{targetName}</span>
        <span className="font-mono text-[10px] opacity-75">
          {design.width} × {design.height} · {ratioLabel}
        </span>
      </div>

      {/* Drop highlight */}
      {dropActive ? (
        <div className="pointer-events-none absolute inset-3 z-20 rounded-xl border-2 border-dashed border-[#0d99ff] bg-[#0d99ff]/5" />
      ) : null}

      <Stage
        ref={stageRef}
        width={viewport.width}
        height={viewport.height}
        onMouseDown={(e) => {
          const pos = e.target.getStage()?.getPointerPosition();
          if (!pos) return;
          if (isHandMode || e.evt.button === 1) {
            setPanning(true);
            panDragRef.current = {
              startX: pos.x,
              startY: pos.y,
              origPanX: pan.x,
              origPanY: pan.y,
            };
            return;
          }
          const isBg =
            e.target === e.target.getStage() ||
            e.target.name() === "target-bg-rect";
          if (isBg) {
            onSelectElement(null);
            setMarquee({ x1: pos.x, y1: pos.y, x2: pos.x, y2: pos.y });
          }
        }}
        onMouseMove={(e) => {
          const pos = e.target.getStage()?.getPointerPosition();
          if (!pos) return;
          if (panDragRef.current) {
            const p = panDragRef.current;
            setPan({
              x: p.origPanX + (pos.x - p.startX),
              y: p.origPanY + (pos.y - p.startY),
            });
            return;
          }
          if (marquee) {
            setMarquee((m) => (m ? { ...m, x2: pos.x, y2: pos.y } : null));
          }
        }}
        onMouseUp={() => {
          if (panDragRef.current) {
            panDragRef.current = null;
            setPanning(false);
          }
          if (marquee) {
            const minX =
              (Math.min(marquee.x1, marquee.x2) - artboardX) / effectiveScale;
            const maxX =
              (Math.max(marquee.x1, marquee.x2) - artboardX) / effectiveScale;
            const minY =
              (Math.min(marquee.y1, marquee.y2) - artboardY) / effectiveScale;
            const maxY =
              (Math.max(marquee.y1, marquee.y2) - artboardY) / effectiveScale;

            if (Math.abs(maxX - minX) > 4 || Math.abs(maxY - minY) > 4) {
              const hits = visibleElements
                .filter(
                  (el) =>
                    !el.locked &&
                    el.x < maxX &&
                    el.x + el.width > minX &&
                    el.y < maxY &&
                    el.y + el.height > minY,
                )
                .map((el) => el.id);
              onSelectMany(hits);
            }
            setMarquee(null);
          }
        }}
      >
        <Layer>
          {/* Artboard drop shadow backing */}
          <Rect
            x={artboardX}
            y={artboardY}
            width={design.width * effectiveScale}
            height={design.height * effectiveScale}
            fill={design.bgColor || "#0f172a"}
            shadowColor="rgba(0,0,0,0.32)"
            shadowBlur={28}
            shadowOffsetY={10}
            listening={false}
          />

          {/* Scaled Artboard Container (clipped cleanly to print dimensions) */}
          <Group
            ref={artboardGroupRef}
            x={artboardX}
            y={artboardY}
            scaleX={effectiveScale}
            scaleY={effectiveScale}
            clipX={0}
            clipY={0}
            clipWidth={design.width}
            clipHeight={design.height}
          >
            <Rect
              name="target-bg-rect"
              width={design.width}
              height={design.height}
              fill={
                design.backgroundType === "solid"
                  ? design.bgColor
                  : design.backgroundType === "image"
                    ? design.bgColor
                    : undefined
              }
              fillLinearGradientStartPoint={
                design.backgroundType === "gradient"
                  ? gradPoints.start
                  : undefined
              }
              fillLinearGradientEndPoint={
                design.backgroundType === "gradient"
                  ? gradPoints.end
                  : undefined
              }
              fillLinearGradientColorStops={
                design.backgroundType === "gradient"
                  ? [0, design.bgColor, 1, design.bgColorTo]
                  : undefined
              }
            />

            {design.backgroundType === "image" && bgImage ? (
              <KonvaImage
                image={bgImage}
                width={design.width}
                height={design.height}
                crop={computeCoverCrop(
                  bgImage.naturalWidth,
                  bgImage.naturalHeight,
                  design.width,
                  design.height,
                )}
                listening={false}
              />
            ) : null}

            <PatternOverlay
              pattern={design.pattern}
              color={design.patternColor}
              opacity={design.patternOpacity}
              width={design.width}
              height={design.height}
            />

            {visibleElements.map((el) => (
              <TargetElementNode
                key={el.id}
                el={el}
                qrImage={qrImage}
                selected={selectedSet.has(el.id)}
                editing={editingElId === el.id}
                draggable={!isHandMode && editingElId !== el.id}
                onRegister={handleRegister}
                onSelect={(id, additive) => onSelectElement(id, additive)}
                onStartEdit={handleStartEdit}
                onDragStart={handleNodeDragStart}
                onDragMove={handleNodeDragMove}
                onDragEnd={handleNodeDragEnd}
                onTransformEnd={handleNodeTransformEnd}
              />
            ))}

            {/* Magnetic Pink Snaplines */}
            {snapLines.map((line, i) => (
              <Line
                key={i}
                points={line.points}
                stroke="#ff3b8d"
                strokeWidth={1 / effectiveScale}
                dash={[4 / effectiveScale, 4 / effectiveScale]}
                listening={false}
              />
            ))}

            <Transformer
              ref={transformerRef}
              keepRatio={false}
              ignoreStroke
              borderStroke="#0d99ff"
              borderStrokeWidth={1.5}
              anchorStroke="#0d99ff"
              anchorFill="#ffffff"
              anchorSize={8}
              anchorCornerRadius={2}
              rotateEnabled
              boundBoxFunc={(oldBox, newBox) => {
                if (Math.abs(newBox.width) < 16 || Math.abs(newBox.height) < 4) {
                  return oldBox;
                }
                return newBox;
              }}
            />
          </Group>

          {/* Marquee Selection Box */}
          {marquee ? (
            <Rect
              x={Math.min(marquee.x1, marquee.x2)}
              y={Math.min(marquee.y1, marquee.y2)}
              width={Math.abs(marquee.x2 - marquee.x1)}
              height={Math.abs(marquee.y2 - marquee.y1)}
              fill="rgba(13, 153, 255, 0.12)"
              stroke="#0d99ff"
              strokeWidth={1}
              listening={false}
            />
          ) : null}
        </Layer>
      </Stage>

      {/* Direct Inline Text Editor Overlay (Double-Click any Text layer on Target Artboard) */}
      {editingEl ? (
        <textarea
          autoFocus
          value={editingText}
          onChange={(e) => setEditingText(e.target.value)}
          onBlur={commitInlineEdit}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              setEditingElId(null);
            } else if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
              e.preventDefault();
              commitInlineEdit();
            }
          }}
          style={{
            position: "absolute",
            left: artboardX + editingEl.x * effectiveScale,
            top: artboardY + editingEl.y * effectiveScale,
            width: Math.max(40, editingEl.width * effectiveScale),
            height: Math.max(24, editingEl.height * effectiveScale),
            transform: editingEl.rotation
              ? `rotate(${editingEl.rotation}deg)`
              : undefined,
            transformOrigin: "top left",
            fontSize: `${Math.max(10, (editingEl.fontSize ?? 28) * effectiveScale)}px`,
            fontWeight:
              editingEl.fontWeight === "bold" ||
              editingEl.fontWeight === "semibold"
                ? 700
                : 400,
            fontFamily: resolveFont(editingEl.fontFamily),
            lineHeight: editingEl.lineHeight ?? 1.25,
            letterSpacing: `${(editingEl.letterSpacing ?? 0) * effectiveScale}px`,
            textAlign: editingEl.align ?? "left",
            color: editingEl.color || "#ffffff",
          }}
          className="z-40 resize-none overflow-hidden rounded bg-black/25 px-1 outline-none ring-2 ring-[#0d99ff] backdrop-blur-[2px]"
        />
      ) : null}

      {/* Bottom-Left Canvas Hint (matching 2D Canvas) */}
      <div className="pointer-events-none absolute bottom-4 left-4 hidden max-w-xs truncate rounded-lg border border-border bg-popover/85 px-2.5 py-1 text-[10px] text-muted-foreground backdrop-blur-md xl:block">
        {tCanvas("dragHint")}
      </div>

      {/* Bottom-Right Zoom HUD Pill (identical to KonvaCanvas2D) */}
      <div className="absolute right-4 bottom-4 z-20 flex items-center gap-0.5 rounded-xl border border-border bg-popover/95 px-1.5 py-1 shadow-md backdrop-blur-md">
        <button
          type="button"
          title={tStudio("zoomOut")}
          onClick={() =>
            onZoomChange(
              Math.max(STUDIO_ZOOM.min, Math.round((zoom - 0.1) * 100) / 100),
            )
          }
          className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <Minus className="size-3.5" />
        </button>
        <span className="min-w-[44px] text-center font-mono text-[11px] font-medium text-foreground">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          title={tStudio("zoomIn")}
          onClick={() =>
            onZoomChange(
              Math.min(STUDIO_ZOOM.max, Math.round((zoom + 0.1) * 100) / 100),
            )
          }
          className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <Plus className="size-3.5" />
        </button>
        <button
          type="button"
          title={tStudio("resetZoom")}
          onClick={() => {
            setPan({ x: 0, y: 0 });
            onZoomChange(1);
          }}
          className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <LocateFixed className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
