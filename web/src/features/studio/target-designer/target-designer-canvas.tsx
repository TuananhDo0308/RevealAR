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
import {
  Check,
  ChevronDown,
  Download,
  Image as ImageIcon,
  LayoutTemplate,
  Loader2,
  Minus,
  QrCode,
  ShieldCheck,
  Sparkles,
  Square,
  Type,
} from "lucide-react";
import { useTranslations } from "next-intl";
import QRCode from "qrcode";
import {
  createTargetElement,
  TARGET_ASPECT_PRESETS,
  TARGET_DESIGN_STARTERS,
} from "@/constants/target-designer";
import type {
  CampaignFontFamily,
  TargetAspectPresetId,
  TargetDesign,
  TargetElement,
  TargetElementType,
  TargetPatternStyle,
} from "@/types";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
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

export interface TargetDesignerCanvasProps {
  campaignTitle: string;
  campaignSlug: string;
  design: TargetDesign;
  selectedElementId: string | null;
  studioBg: string;
  applying: boolean;
  onSelectElement: (id: string | null) => void;
  onChangeDesign: (next: TargetDesign) => void;
  onUpdateElement: (id: string, patch: Partial<TargetElement>) => void;
  onApplyRenderedTarget: (
    blob: Blob,
    aspectRatio: number,
    design: TargetDesign,
  ) => Promise<void>;
}

export function TargetDesignerCanvas({
  campaignTitle,
  campaignSlug,
  design,
  selectedElementId,
  studioBg,
  applying,
  onSelectElement,
  onChangeDesign,
  onUpdateElement,
  onApplyRenderedTarget,
}: TargetDesignerCanvasProps) {
  const t = useTranslations("studio.targetDesigner");
  const tRoot = useTranslations();

  const stageRef = useRef<Konva.Stage | null>(null);
  const transformerRef = useRef<Konva.Transformer | null>(null);
  const nodeMapRef = useRef<Map<string, Konva.Group>>(new Map());
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [fitScale, setFitScale] = useState(0.85);
  const [arScore, setArScore] = useState<ARTrackabilityScore>({
    score: 86,
    rating: "excellent",
  });
  const [justApplied, setJustApplied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  const bgImage = useKonvaImage(
    design.backgroundType === "image" ? design.bgImageUrl : undefined,
  );
  const qrImage = useKonvaImage(qrDataUrl || undefined);

  // Generate real QR code for /scan/[slug] inside the Target Artboard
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

  // Fit Artboard nicely inside viewport container
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateFit = () => {
      const rect = el.getBoundingClientRect();
      const availW = Math.max(240, rect.width - 72);
      const availH = Math.max(240, rect.height - 170);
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

  // Recompute real-time AR Trackability Score whenever design changes (debounced 220ms)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const stage = stageRef.current;
      if (!stage) return;
      const tr = transformerRef.current;
      const prevNodes = tr ? tr.nodes() : [];
      if (tr) tr.nodes([]);
      const canvas = stage.toCanvas({ pixelRatio: 0.5 });
      if (tr) tr.nodes(prevNodes);
      setArScore(analyzeCanvasTrackability(canvas));
    }, 220);
    return () => window.clearTimeout(timer);
  }, [design, bgImage, qrImage]);

  const handleRegister = useCallback((id: string, node: Konva.Group | null) => {
    if (node) nodeMapRef.current.set(id, node);
    else nodeMapRef.current.delete(id);
  }, []);

  const gradPoints = useMemo(
    () => computeGradientPoints(design.bgAngle, design.width, design.height),
    [design.bgAngle, design.height, design.width],
  );

  function handleAddElement(type: TargetElementType) {
    const el = createTargetElement(type, design.width, design.height);
    onChangeDesign({
      ...design,
      elements: [...design.elements, el],
    });
    onSelectElement(el.id);
  }

  function handleChangeAspect(presetId: TargetAspectPresetId) {
    const preset = TARGET_ASPECT_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const sx = preset.width / design.width;
    const sy = preset.height / design.height;
    onChangeDesign({
      ...design,
      presetId: preset.id,
      width: preset.width,
      height: preset.height,
      elements: design.elements.map((el) => ({
        ...el,
        x: Math.round(el.x * sx),
        y: Math.round(el.y * sy),
        width: Math.max(24, Math.round(el.width * sx)),
        height: Math.max(4, Math.round(el.height * sy)),
      })),
    });
  }

  function handleBoostAR() {
    onChangeDesign({
      ...design,
      pattern: design.pattern === "none" ? "geometric" : design.pattern,
      patternOpacity: Math.max(0.32, design.patternOpacity),
    });
  }

  async function renderCleanCanvas(pixelRatio: number): Promise<HTMLCanvasElement | null> {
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
  }

  async function handleDownloadPrintPng() {
    const canvas = await renderCleanCanvas(3);
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `${campaignSlug || "revealar-target"}-print-300dpi.png`;
    a.click();
  }

  async function handleApplyTarget() {
    const canvas = await renderCleanCanvas(2.5);
    if (!canvas) return;
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/jpeg", 0.94),
    );
    if (!blob) return;
    await onApplyRenderedTarget(
      blob,
      design.width / Math.max(1, design.height),
      design,
    );
    setJustApplied(true);
    window.setTimeout(() => setJustApplied(false), 2000);
  }

  const scoreTone =
    arScore.rating === "excellent"
      ? "text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10"
      : arScore.rating === "good"
        ? "text-amber-600 dark:text-amber-400 border-amber-500/30 bg-amber-500/10"
        : "text-destructive border-destructive/30 bg-destructive/10";

  return (
    <div
      ref={containerRef}
      className="relative flex flex-1 flex-col items-center justify-center overflow-hidden select-none"
      style={{ backgroundColor: studioBg }}
    >
      {/* Top Floating Control Bar inside Target Designer */}
      <div className="absolute top-3.5 left-1/2 z-30 flex max-w-[calc(100%-24px)] -translate-x-1/2 flex-wrap items-center justify-center gap-1.5 rounded-xl border border-border bg-popover/95 px-2.5 py-1.5 shadow-sm backdrop-blur-md">
        {/* Live AR Trackability Score Badge */}
        <div
          className={cn(
            "inline-flex h-7 items-center gap-1.5 rounded-md border px-2 font-mono text-[11px] font-semibold",
            scoreTone,
          )}
          title={t("scoreHint")}
        >
          <ShieldCheck className="size-3.5" />
          <span>
            AR {arScore.score}/100 · {t(`rating.${arScore.rating}`)}
          </span>
        </div>

        {arScore.score < 78 ? (
          <button
            type="button"
            onClick={handleBoostAR}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-muted/60 px-2 text-[11px] font-medium text-foreground transition-colors hover:bg-accent"
          >
            <Sparkles className="size-3 text-[#0d99ff]" />
            <span>{t("boostAr")}</span>
          </button>
        ) : null}

        <span className="h-4 w-px bg-border" />

        {/* Starter Target Templates Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium text-foreground transition-colors hover:bg-accent"
              />
            }
          >
            <LayoutTemplate className="size-3.5 text-muted-foreground" />
            <span>{t("starterButton")}</span>
            <ChevronDown className="size-3 text-muted-foreground" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-52">
            {TARGET_DESIGN_STARTERS.map((st) => (
              <DropdownMenuItem
                key={st.id}
                onClick={() => {
                  onChangeDesign(st.create(campaignTitle));
                  onSelectElement(null);
                }}
                className="gap-2 text-xs"
              >
                <span
                  className="size-3 shrink-0 rounded-full"
                  style={{ backgroundColor: st.accentColor }}
                />
                <span>{tRoot(st.nameKey)}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Aspect Ratio Selector */}
        <div className="inline-flex items-center rounded-md bg-muted/70 p-0.5">
          {TARGET_ASPECT_PRESETS.map((p) => {
            const active = design.presetId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleChangeAspect(p.id)}
                className={cn(
                  "h-6 rounded px-1.5 font-mono text-[10px] font-medium transition-colors",
                  active
                    ? "bg-background text-foreground shadow-2xs dark:bg-white/[0.14]"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {p.ratioLabel}
              </button>
            );
          })}
        </div>

        <span className="h-4 w-px bg-border" />

        {/* Quick Insert Target Elements */}
        <div className="flex items-center gap-0.5">
          {(
            [
              { type: "text", icon: Type, label: t("addText") },
              { type: "shape", icon: Square, label: t("addShape") },
              { type: "image", icon: ImageIcon, label: t("addImage") },
              { type: "qrBadge", icon: QrCode, label: t("addQrBadge") },
              { type: "divider", icon: Minus, label: t("addDivider") },
            ] as const
          ).map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.type}
                type="button"
                title={tool.label}
                onClick={() => handleAddElement(tool.type)}
                className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <Icon className="size-3.5" />
              </button>
            );
          })}
        </div>

        <span className="h-4 w-px bg-border" />

        {/* Download Print PNG & Apply to AR Target */}
        <Button
          type="button"
          size="xs"
          variant="outline"
          onClick={handleDownloadPrintPng}
          className="h-7 gap-1 px-2 text-[11px]"
        >
          <Download className="size-3" />
          <span className="hidden sm:inline">{t("downloadPrint")}</span>
        </Button>

        <Button
          type="button"
          size="xs"
          disabled={applying}
          onClick={handleApplyTarget}
          className="h-7 gap-1 bg-[#0d99ff] px-2.5 text-[11px] font-medium text-white hover:bg-[#0b87e3]"
        >
          {applying ? (
            <Loader2 className="size-3 animate-spin" />
          ) : justApplied ? (
            <Check className="size-3" />
          ) : null}
          <span>{justApplied ? t("applied") : t("applyTarget")}</span>
        </Button>
      </div>

      {/* Centered Konva Artboard */}
      <div
        className="relative overflow-hidden rounded-lg border border-border shadow-2xl"
        style={{
          width: Math.round(design.width * fitScale),
          height: Math.round(design.height * fitScale),
        }}
      >
        <div
          style={{
            transform: `scale(${fitScale})`,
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
              {/* Artboard Background */}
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

              {/* High-Keypoint AR Pattern Overlay */}
              <PatternOverlay
                pattern={design.pattern}
                color={design.patternColor}
                opacity={design.patternOpacity}
                width={design.width}
                height={design.height}
              />

              {/* Editable Elements */}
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

              {/* Konva Transformer */}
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
                  if (Math.abs(newBox.width) < 18 || Math.abs(newBox.height) < 4) {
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
  );
}
