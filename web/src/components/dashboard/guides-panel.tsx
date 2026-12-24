"use client";

import { useState } from "react";
import {
  ArrowRight,
  Box,
  Check,
  FolderOpen,
  Layers2,
  MousePointerClick,
  Play,
  QrCode,
  ScanLine,
  Smartphone,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type GuideTopic = "quickstart" | "target" | "studio" | "media" | "publish";

interface GuidesPanelProps {
  onCreateProject: () => void;
  onBrowseTemplates: () => void;
}

export function GuidesPanel({
  onCreateProject,
  onBrowseTemplates,
}: GuidesPanelProps) {
  const t = useTranslations("guides");
  const [activeTopic, setActiveTopic] = useState<GuideTopic>("quickstart");

  const topics: { id: GuideTopic; label: string }[] = [
    { id: "quickstart", label: t("nav.quickstart") },
    { id: "target", label: t("nav.target") },
    { id: "studio", label: t("nav.studio") },
    { id: "media", label: t("nav.media") },
    { id: "publish", label: t("nav.publish") },
  ];

  return (
    <div className="mx-auto grid max-w-5xl gap-8 pb-16 pt-2 lg:grid-cols-[200px_1fr]">
      {/* Left Sticky Docs TOC */}
      <aside className="lg:sticky lg:top-4 lg:self-start">
        <p className="mb-2 px-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
          {t("tocHeading")}
        </p>
        <nav className="flex flex-wrap gap-1 lg:flex-col">
          {topics.map((topic) => {
            const active = activeTopic === topic.id;
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => setActiveTopic(topic.id)}
                className={cn(
                  "rounded-md px-2.5 py-1.5 text-left text-xs transition-colors",
                  active
                    ? "bg-muted font-medium text-foreground"
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                )}
              >
                {topic.label}
              </button>
            );
          })}
        </nav>

        <div className="mt-6 hidden space-y-2 border-t border-border pt-4 lg:block">
          <Button
            size="sm"
            onClick={onCreateProject}
            className="h-8 w-full bg-[#0d99ff] text-xs text-white hover:bg-[#0b87e3]"
          >
            {t("ctaCreate")}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={onBrowseTemplates}
            className="h-8 w-full text-xs"
          >
            {t("ctaTemplates")}
          </Button>
        </div>
      </aside>

      {/* Main Documentation Content */}
      <div className="min-w-0 space-y-8">
        {/* Header */}
        <div className="border-b border-border pb-5">
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            {t("title")}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("subtitle")}
          </p>
        </div>

        {/* SECTION 1: QUICK START 4-STEP VISUAL PIPELINE */}
        {activeTopic === "quickstart" ? (
          <section className="space-y-6">
            <div>
              <h3 className="text-base font-semibold text-foreground">
                {t("quickstart.heading")}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {t("quickstart.intro")}
              </p>
            </div>

            {/* 4-Step Visual Pipeline Diagram */}
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                {
                  step: "01",
                  icon: Upload,
                  title: t("quickstart.steps.s1Title"),
                  desc: t("quickstart.steps.s1Desc"),
                  visual: (
                    <div className="flex h-20 items-center justify-center rounded-lg border border-dashed border-border bg-muted/40">
                      <div className="flex items-center gap-2 rounded-md border border-border bg-background px-3 py-1.5 shadow-2xs">
                        <Upload className="size-3.5 text-[#0d99ff]" />
                        <span className="font-mono text-[10px] text-foreground">
                          poster-target.jpg
                        </span>
                      </div>
                    </div>
                  ),
                },
                {
                  step: "02",
                  icon: Layers2,
                  title: t("quickstart.steps.s2Title"),
                  desc: t("quickstart.steps.s2Desc"),
                  visual: (
                    <div className="relative flex h-20 items-center justify-center gap-1.5 rounded-lg border border-border bg-muted/40 px-3">
                      <div className="h-10 w-10 rounded border border-border bg-background p-1 shadow-2xs">
                        <span className="block h-1 w-6 rounded bg-[#0d99ff]" />
                        <span className="mt-1 block h-1 w-7 rounded bg-muted-foreground/30" />
                      </div>
                      <div className="relative h-11 w-16 rounded border border-[#0d99ff]/50 bg-zinc-900">
                        <span className="absolute top-1 left-1 size-1.5 border-t border-l border-white/80" />
                        <span className="absolute right-1 bottom-1 size-1.5 border-r border-b border-white/80" />
                      </div>
                      <div className="flex h-10 w-10 flex-col justify-between rounded border border-border bg-background p-1 shadow-2xs">
                        <span className="block h-1 w-6 rounded bg-muted-foreground/40" />
                        <span className="block h-2.5 w-full rounded bg-[#0d99ff]" />
                      </div>
                    </div>
                  ),
                },
                {
                  step: "03",
                  icon: Sparkles,
                  title: t("quickstart.steps.s3Title"),
                  desc: t("quickstart.steps.s3Desc"),
                  visual: (
                    <div className="flex h-20 flex-col items-center justify-center gap-1.5 rounded-lg border border-border bg-muted/40 px-4">
                      <div className="flex w-full items-center justify-between text-[10px]">
                        <span className="font-medium text-foreground">
                          8th Wall SLAM Target
                        </span>
                        <span className="font-mono text-emerald-500">100%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
                        <div className="h-full w-full rounded-full bg-emerald-500" />
                      </div>
                    </div>
                  ),
                },
                {
                  step: "04",
                  icon: Smartphone,
                  title: t("quickstart.steps.s4Title"),
                  desc: t("quickstart.steps.s4Desc"),
                  visual: (
                    <div className="flex h-20 items-center justify-center gap-3 rounded-lg border border-border bg-muted/40">
                      <div className="flex size-12 items-center justify-center rounded-lg border border-border bg-background shadow-2xs">
                        <QrCode className="size-7 text-foreground" />
                      </div>
                      <ArrowRight className="size-3.5 text-muted-foreground" />
                      <div className="flex h-12 w-9 items-center justify-center rounded-lg border-2 border-foreground/70 bg-zinc-900">
                        <ScanLine className="size-4 text-[#0d99ff]" />
                      </div>
                    </div>
                  ),
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4"
                >
                  {item.visual}
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] font-semibold text-muted-foreground">
                        {item.step}
                      </span>
                      <h4 className="text-[13px] font-semibold text-foreground">
                        {item.title}
                      </h4>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* SECTION 2: TARGET IMAGE QUALITY VISUAL DO / DON'T */}
        {activeTopic === "target" ? (
          <section className="space-y-6">
            <div>
              <h3 className="text-base font-semibold text-foreground">
                {t("target.heading")}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {t("target.intro")}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {/* GOOD TARGET VISUAL */}
              <div className="space-y-3 rounded-xl border border-border bg-card p-4">
                <div className="relative flex h-32 items-center justify-center overflow-hidden rounded-lg border border-emerald-500/30 bg-gradient-to-br from-slate-900 via-teal-900 to-amber-900">
                  {/* Simulated rich feature keypoints */}
                  {[
                    "top-5 left-7",
                    "top-9 left-16",
                    "top-6 right-10",
                    "bottom-8 left-12",
                    "bottom-6 right-14",
                    "top-14 left-1/2",
                    "bottom-12 right-8",
                  ].map((pos, i) => (
                    <span
                      key={i}
                      className={cn(
                        "absolute size-1.5 rounded-full bg-emerald-400 ring-2 ring-emerald-400/30",
                        pos,
                      )}
                    />
                  ))}
                  <span className="rounded bg-black/60 px-2.5 py-1 font-mono text-[10px] font-semibold text-emerald-300 backdrop-blur-xs">
                    HIGH CONTRAST • 120+ KEYPOINTS
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <Check className="size-3.5" />
                  <span>{t("target.goodTitle")}</span>
                </div>
                <ul className="space-y-1.5 text-xs text-muted-foreground">
                  <li>• {t("target.good1")}</li>
                  <li>• {t("target.good2")}</li>
                  <li>• {t("target.good3")}</li>
                </ul>
              </div>

              {/* BAD TARGET VISUAL */}
              <div className="space-y-3 rounded-xl border border-border bg-card p-4">
                <div className="relative flex h-32 items-center justify-center overflow-hidden rounded-lg border border-destructive/30 bg-zinc-200 dark:bg-zinc-900">
                  <div className="size-16 rounded-full bg-zinc-300/80 blur-md dark:bg-zinc-800" />
                  <span className="absolute rounded bg-black/60 px-2.5 py-1 font-mono text-[10px] font-semibold text-red-300 backdrop-blur-xs">
                    LOW DETAIL • BLURRY / BLANK
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-destructive">
                  <X className="size-3.5" />
                  <span>{t("target.badTitle")}</span>
                </div>
                <ul className="space-y-1.5 text-xs text-muted-foreground">
                  <li>• {t("target.bad1")}</li>
                  <li>• {t("target.bad2")}</li>
                  <li>• {t("target.bad3")}</li>
                </ul>
              </div>
            </div>
          </section>
        ) : null}

        {/* SECTION 3: STUDIO 2D & 3D ARCHITECTURE SCHEMATIC */}
        {activeTopic === "studio" ? (
          <section className="space-y-6">
            <div>
              <h3 className="text-base font-semibold text-foreground">
                {t("studio.heading")}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {t("studio.intro")}
              </p>
            </div>

            {/* Annotated Mini Studio Wireframe Diagram */}
            <div className="overflow-hidden rounded-xl border border-border bg-card">
              <div className="grid h-56 grid-cols-[36px_110px_1fr_130px] divide-x divide-border bg-muted/20">
                {/* Left Rail */}
                <div className="flex flex-col items-center gap-2 bg-muted/40 py-3">
                  <span className="size-5 rounded bg-foreground/80" />
                  <span className="size-4 rounded bg-muted-foreground/30" />
                  <span className="size-4 rounded bg-muted-foreground/30" />
                  <span className="size-4 rounded bg-muted-foreground/30" />
                </div>

                {/* Layers Drawer */}
                <div className="space-y-2 p-2.5">
                  <span className="block text-[9px] font-semibold text-foreground">
                    1. Layers
                  </span>
                  <div className="space-y-1">
                    <div className="h-3.5 rounded bg-muted" />
                    <div className="ml-2 h-3 rounded bg-muted/70" />
                    <div className="ml-2 h-3 rounded bg-[#0d99ff]/25" />
                    <div className="h-3.5 rounded bg-muted" />
                  </div>
                </div>

                {/* Center Canvas + Floating Dock */}
                <div className="relative flex flex-col items-center justify-center p-4">
                  {/* Magenta snaplines visual */}
                  <div className="pointer-events-none absolute inset-y-4 left-1/2 w-px border-l border-dashed border-pink-500/70" />
                  <div className="flex items-center gap-2">
                    <div className="h-12 w-12 rounded border border-border bg-background shadow-xs" />
                    <div className="h-14 w-20 rounded border-2 border-[#0d99ff] bg-zinc-900 shadow" />
                    <div className="h-12 w-12 rounded border border-border bg-background shadow-xs" />
                  </div>
                  <span className="mt-2 rounded bg-[#0d99ff] px-1.5 py-0.5 font-mono text-[8px] text-white">
                    2. Canvas 2D / 3D
                  </span>

                  {/* Floating bottom dock */}
                  <div className="absolute bottom-2.5 flex items-center gap-1 rounded-lg border border-border bg-background px-2 py-1 shadow-sm">
                    <span className="size-3 rounded bg-[#0d99ff]" />
                    <span className="size-3 rounded bg-muted" />
                    <span className="size-3 rounded bg-muted" />
                    <span className="h-3 w-px bg-border" />
                    <span className="rounded bg-muted px-1 text-[7px] font-medium">
                      2D | 3D
                    </span>
                  </div>
                </div>

                {/* Right Inspector */}
                <div className="space-y-2 p-2.5">
                  <div className="flex justify-between">
                    <span className="text-[9px] font-semibold text-foreground">
                      3. Inspector
                    </span>
                    <span className="rounded bg-[#0d99ff] px-1.5 py-0.5 text-[7px] text-white">
                      Publish
                    </span>
                  </div>
                  <div className="grid grid-cols-6 gap-0.5">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <span key={i} className="h-3 rounded-xs bg-muted" />
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <span className="h-4 rounded bg-muted" />
                    <span className="h-4 rounded bg-muted" />
                    <span className="h-4 rounded bg-muted" />
                    <span className="h-4 rounded bg-muted" />
                  </div>
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-card p-4">
                <p className="text-xs font-semibold text-foreground">
                  {t("studio.mode2dTitle")}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {t("studio.mode2dDesc")}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-center gap-1.5">
                  <Box className="size-3.5 text-muted-foreground" />
                  <p className="text-xs font-semibold text-foreground">
                    {t("studio.mode3dTitle")}
                  </p>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {t("studio.mode3dDesc")}
                </p>
              </div>
            </div>
          </section>
        ) : null}

        {/* SECTION 4: GROUPS, VIDEO & INTERACTIVE CTA */}
        {activeTopic === "media" ? (
          <section className="space-y-6">
            <div>
              <h3 className="text-base font-semibold text-foreground">
                {t("media.heading")}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {t("media.intro")}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {/* Hierarchy Visual */}
              <div className="space-y-3 rounded-xl border border-border bg-card p-4">
                <div className="space-y-1.5 rounded-lg border border-border bg-muted/40 p-3 font-mono text-[11px]">
                  <div className="flex items-center gap-1.5 font-semibold text-foreground">
                    <FolderOpen className="size-3.5 text-[#0d99ff]" />
                    <span>Card Frame (Parent)</span>
                  </div>
                  <div className="ml-4 space-y-1 border-l border-border pl-3 text-muted-foreground">
                    <div>T Tiêu đề (Text)</div>
                    <div>T Mô tả chi tiết (Text)</div>
                    <div className="text-[#0d99ff]">▸ Nút CTA (Button)</div>
                  </div>
                </div>
                <h4 className="text-[13px] font-semibold text-foreground">
                  {t("media.groupTitle")}
                </h4>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {t("media.groupDesc")}
                </p>
              </div>

              {/* Video & CTA Visual */}
              <div className="space-y-3 rounded-xl border border-border bg-card p-4">
                <div className="flex h-[108px] flex-col items-center justify-center gap-2 rounded-lg border border-border bg-zinc-950 p-3">
                  <span className="flex size-8 items-center justify-center rounded-full bg-[#0d99ff] text-white">
                    <Play className="ml-0.5 size-3.5 fill-current" />
                  </span>
                  <div className="flex items-center gap-1.5">
                    {["Website", "Maps", "Zalo", "Phone"].map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded bg-white/10 px-1.5 py-0.5 text-[9px] text-white/85"
                      >
                        <MousePointerClick className="size-2.5" />
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
                <h4 className="text-[13px] font-semibold text-foreground">
                  {t("media.videoTitle")}
                </h4>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {t("media.videoDesc")}
                </p>
              </div>
            </div>
          </section>
        ) : null}

        {/* SECTION 5: PUBLISH & MOBILE QR TESTING */}
        {activeTopic === "publish" ? (
          <section className="space-y-6">
            <div>
              <h3 className="text-base font-semibold text-foreground">
                {t("publish.heading")}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {t("publish.intro")}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 rounded-xl border border-border bg-card p-4">
                <code className="inline-block rounded bg-muted px-2 py-0.5 font-mono text-xs text-foreground">
                  /scan/[slug]
                </code>
                <h4 className="text-[13px] font-semibold text-foreground">
                  {t("publish.scanTitle")}
                </h4>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {t("publish.scanDesc")}
                </p>
              </div>
              <div className="space-y-2 rounded-xl border border-border bg-card p-4">
                <code className="inline-block rounded bg-muted px-2 py-0.5 font-mono text-xs text-foreground">
                  /gallery/[slug]
                </code>
                <h4 className="text-[13px] font-semibold text-foreground">
                  {t("publish.galleryTitle")}
                </h4>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {t("publish.galleryDesc")}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-muted/35 p-4 text-xs leading-relaxed text-muted-foreground">
              <span className="font-semibold text-foreground">
                {t("publish.tipLabel")}:{" "}
              </span>
              {t("publish.tipBody")}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
