"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type Konva from "konva";
import {
  Circle,
  Group,
  Image as KonvaImage,
  Layer,
  Line,
  Rect,
  Stage,
  Text,
  Transformer,
} from "react-konva";
import QRCode from "qrcode";
import { TARGET_ASPECT_PRESETS } from "@/constants/target-designer";
import type {
  CampaignFontFamily,
  TargetDesign,
  TargetElement,
  TargetPatternStyle,
} from "@/types";
import { useKonvaImage } from "../canvas/konva-block-node";
import {
  analyzeCanvasTrackability,
  type ARTrackabilityScore,
} from "./ar-score";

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
              points={[s.x, s.y - 10, s.x + 10, s.y, s.x, s.y + 10, s.x - 10, s.y]}
              closed
              stroke={color}
              strokeWidth={1.4}
            />
          ) : (
            <Line
              key={i}
              points={[s.x - 7, s.y, s.x + 7, s.y, s.x, s.y, s.x, s.y - 7, s.x, s.y + 7]}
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

  // botanical-dots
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
  onRegister,
  onSelect,
  onChange,
}: {
  el: TargetElement;
  qrImage: HTMLImageElement | null;
  onRegister: (id: string, node: Konva.Group | null) => void;
  onSelect: (id: string) => void;
  onChange: (id: string, patch: Partial<TargetElement>) => void;
}) {
  const img = useKonvaImage(el.type === "image" ? el.imageUrl : undefined);
  const radius = el.borderRadius ?? 0;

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
      draggable
      onMouseDown={(e) => {
        e.cancelBubble = true;
        onSelect(el.id);
      }}
      onTap={(e) => {
        e.cancelBubble = true;
        onSelect(el.id);
      }}
      onDragEnd={(e) => {
        onChange(el.id, {
          x: Math.round(e.target.x()),
          y: Math.round(e.target.y()),
        });
      }}
      onTransformEnd={(e) => {
        const node = e.target as unknown as Konva.Group;
        const sx = node.scaleX();
        const sy = node.scaleY();
        node.scaleX(1);
        node.scaleY(1);
        onChange(el.id, {
          x: Math.round(node.x()),
          y: Math.round(node.y()),
          width: Math.max(20, Math.round(el.width * sx)),
          height: Math.max(4, Math.round(el.height * sy)),
          rotation: Math.round(node.rotation()),
        });
      }}
    >
      {el.type === "shape" ? (
        <Rect
          width={el.width}
          height={el.height}
          cornerRadius={radius}
          fill={el.fill === "transparent" ? undefined : (el.fill || "#0d99ff")}
          stroke={el.stroke}
          strokeWidth={el.strokeWidth ?? 0}
        />
      ) : null}

      {el.type === "divider" ? (
        <Rect
          width={el.width}
          height={Math.max(2, el.height)}
          cornerRadius={radius || 99}
          fill={el.fill || "#38bdf8"}
        />
      ) : null}

      {el.type === "text" ? (
        <>
          <Rect
            width={el.width}
            height={el.height}
            fill="rgba(0,0,0,0.001)"
          />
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
            lineHeight={1.25}
            wrap="word"
          />
        </>
      ) : null}

      {el.type === "image" ? (
        <>
          <Rect
            width={el.width}
            height={el.height}
            cornerRadius={radius}
            fill="rgba(255,255,255,0.08)"
            stroke={el.stroke || "rgba(255,255,255,0.35)"}
            strokeWidth={el.strokeWidth ?? 1.5}
            dash={img ? undefined : [6, 4]}
          />
          {img ? (
            <Group
              clipFunc={(ctx) => {
                ctx.beginPath();
                ctx.roundRect(0, 0, el.width, el.height, radius);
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
            cornerRadius={radius || 12}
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
  selectedElementId: string | null;
  studioBg: string;
  zoom: number;
  exporterRef: React.MutableRefObject<TargetCanvasExporter | null>;
  onScoreChange: (score: ARTrackabilityScore) => void;
  onSelectElement: (id: string | null) => void;
  onUpdateElement: (id: string, patch: Partial<TargetElement>) => void;
}

export function TargetDesignerCanvas({
  campaignSlug,
  targetName,
  design,
  selectedElementId,
  studioBg,
  zoom,
  exporterRef,
  onScoreChange,
  onSelectElement,
  onUpdateElement,
}: TargetDesignerCanvasProps) {
  const stageRef = useRef<Konva.Stage | null>(null);
  const transformerRef = useRef<Konva.Transformer | null>(null);
  const nodeMapRef = useRef<Map<string, Konva.Group>>(new Map());
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [fitScale, setFitScale] = useState(0.85);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  const bgImage = useKonvaImage(
    design.backgroundType === "image" ? design.bgImageUrl : undefined,
  );
  const qrImage = useKonvaImage(qrDataUrl || undefined);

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

  // Fit Artboard cleanly inside center workspace (leaving space for bottom dock)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateFit = () => {
      const rect = el.getBoundingClientRect();
      const availW = Math.max(240, rect.width - 80);
      const availH = Math.max(240, rect.height - 136);
      const scale = Math.min(1, availW / design.width, availH / design.height);
      setFitScale(Math.max(0.35, scale));
    };
    updateFit();
    const obs = new ResizeObserver(updateFit);
    obs.observe(el);
    return () => obs.disconnect();
  }, [design.height, design.width]);

  // Attach Konva Transformer to selected element
  useEffect(() => {
    const tr = transformerRef.current;
    if (!tr) return;
    const node = selectedElementId
      ? nodeMapRef.current.get(selectedElementId)
      : null;
    tr.nodes(node ? [node] : []);
    tr.getLayer()?.batchDraw();
  }, [selectedElementId, design.elements]);

  // Recompute real-time AR Trackability Score whenever design changes
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const stage = stageRef.current;
      if (!stage) return;
      const tr = transformerRef.current;
      const prevNodes = tr ? tr.nodes() : [];
      if (tr) tr.nodes([]);
      const canvas = stage.toCanvas({ pixelRatio: 0.5 });
      if (tr) tr.nodes(prevNodes);
      onScoreChange(analyzeCanvasTrackability(canvas));
    }, 220);
    return () => window.clearTimeout(timer);
  }, [design, bgImage, qrImage, onScoreChange]);

  const renderCleanCanvas = useCallback((pixelRatio: number) => {
    const stage = stageRef.current;
    if (!stage) return null;
    const tr = transformerRef.current;
    const prevNodes = tr ? tr.nodes() : [];
    if (tr) {
      tr.nodes([]);
      tr.getLayer()?.draw();
    }
    const canvas = stage.toCanvas({ pixelRatio });
    if (tr) {
      tr.nodes(prevNodes);
      tr.getLayer()?.batchDraw();
    }
    return canvas;
  }, []);

  // Expose exporter to StudioWorkspace (Right Panel & Save button)
  useEffect(() => {
    exporterRef.current = {
      renderJpegBlob: async () => {
        const canvas = renderCleanCanvas(2.5);
        if (!canvas) return null;
        return new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), "image/jpeg", 0.94),
        );
      },
      downloadPrintPng: async () => {
        const canvas = renderCleanCanvas(3);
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
  }, [campaignSlug, exporterRef, renderCleanCanvas]);

  const handleRegister = useCallback((id: string, node: Konva.Group | null) => {
    if (node) nodeMapRef.current.set(id, node);
    else nodeMapRef.current.delete(id);
  }, []);

  const gradPoints = useMemo(
    () => computeGradientPoints(design.bgAngle, design.width, design.height),
    [design.bgAngle, design.height, design.width],
  );

  const effectiveScale = Math.max(0.25, Math.min(2, fitScale * zoom));
  const ratioLabel =
    TARGET_ASPECT_PRESETS.find((p) => p.id === design.presetId)?.ratioLabel ??
    "16:9";

  return (
    <div
      ref={containerRef}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onSelectElement(null);
      }}
      className="relative flex flex-1 flex-col items-center justify-center overflow-auto pb-16 select-none"
      style={{ backgroundColor: studioBg }}
    >
      <div className="flex flex-col items-start gap-1.5">
        {/* Figma-style subtle frame label above artboard */}
        <div className="flex items-center gap-2 px-0.5 text-[11px] text-muted-foreground">
          <span className="font-medium text-foreground/80">{targetName}</span>
          <span className="font-mono text-[10px] opacity-75">
            {design.width} × {design.height} · {ratioLabel}
          </span>
        </div>

        {/* Centered Konva Artboard */}
        <div
          className="relative overflow-hidden rounded-lg border border-border shadow-2xl"
          style={{
            width: Math.round(design.width * effectiveScale),
            height: Math.round(design.height * effectiveScale),
          }}
        >
          <div
            style={{
              transform: `scale(${effectiveScale})`,
              transformOrigin: "top left",
              width: design.width,
              height: design.height,
            }}
          >
            <Stage
              ref={stageRef}
              width={design.width}
              height={design.height}
              onMouseDown={(e) => {
                if (
                  e.target === e.target.getStage() ||
                  e.target.name() === "target-bg-rect"
                ) {
                  onSelectElement(null);
                }
              }}
            >
              <Layer>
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

                {design.elements.map((el) => (
                  <TargetElementNode
                    key={el.id}
                    el={el}
                    qrImage={qrImage}
                    onRegister={handleRegister}
                    onSelect={onSelectElement}
                    onChange={onUpdateElement}
                  />
                ))}

                <Transformer
                  ref={transformerRef}
                  borderStroke="#0d99ff"
                  borderStrokeWidth={1.5}
                  anchorStroke="#0d99ff"
                  anchorFill="#ffffff"
                  anchorSize={8}
                  anchorCornerRadius={2}
                  rotateEnabled
                  boundBoxFunc={(oldBox, newBox) => {
                    if (
                      Math.abs(newBox.width) < 18 ||
                      Math.abs(newBox.height) < 4
                    ) {
                      return oldBox;
                    }
                    return newBox;
                  }}
                />
              </Layer>
            </Stage>
          </div>
        </div>
      </div>
    </div>
  );
}
