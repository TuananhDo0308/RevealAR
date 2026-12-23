import Link from "next/link";
import { ArrowRight, Layers, QrCode, ScanLine, Sparkles } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LiquidGlassLens } from "@/components/ui/liquid-glass-lens";
import { RevealARLogo } from "@/components/ui/revealar-logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export default async function HomePage() {
  const [tCommon, tHome] = await Promise.all([
    getTranslations("common"),
    getTranslations("home"),
  ]);

  return (
    <div className="flex min-h-screen flex-col text-foreground">
      {/* Floating Apple Pro Monochrome Glass Pill Navbar */}
      <div className="sticky top-4 z-30 mx-auto w-full max-w-5xl px-4">
        <header className="liquid-glass-pill flex h-13 items-center justify-between px-4 sm:px-5">
          <Link href="/" className="flex items-center gap-2.5 font-semibold">
            <RevealARLogo size={30} />
            <span className="tracking-tight">{tCommon("brandName")}</span>
          </Link>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="ghost" size="sm" render={<Link href="/login" />}>
              {tCommon("signIn")}
            </Button>
            <Button size="sm" render={<Link href="/register" />}>
              {tCommon("getStartedFree")}
            </Button>
          </div>
        </header>
      </div>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
        <span className="liquid-glass-pill mb-6 inline-flex items-center gap-2 px-4 py-1.5 text-xs font-medium text-muted-foreground">
          <Sparkles className="size-3.5 text-foreground" />
          {tHome("badge")}
        </span>

        <h1 className="max-w-3xl bg-gradient-to-b from-foreground via-foreground to-foreground/55 bg-clip-text text-4xl font-semibold tracking-tight text-transparent sm:text-6xl">
          {tHome("heroTitle")}
        </h1>

        <p className="mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
          {tHome("heroDescription")}
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Button size="lg" render={<Link href="/register" />}>
            {tHome("ctaPrimary")}
            <ArrowRight className="size-4" />
          </Button>
          <Button
            size="lg"
            variant="outline"
            render={<Link href="/dashboard" />}
          >
            {tHome("ctaSecondary")}
          </Button>
        </div>

        {/* Interactive Optical Liquid Glass Stage */}
        <div className="liquid-glass mt-14 w-full max-w-3xl rounded-3xl p-2">
          <div className="overflow-hidden rounded-2xl bg-zinc-950">
            <LiquidGlassLens
              draggable
              x={0.5}
              y={0.5}
              width={220}
              height={110}
              radius="auto"
            >
              <div className="relative flex h-60 w-full items-center justify-center bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.12),transparent_65%)] p-6 sm:h-72">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/samples/default-target.svg"
                  alt="RevealAR Spatial Target"
                  className="h-full max-h-52 w-auto rounded-2xl border border-white/10 object-cover shadow-2xl"
                  draggable={false}
                />
              </div>
            </LiquidGlassLens>
          </div>
        </div>

        {/* Minimal Monochrome Bento Feature Cards */}
        <div className="mt-12 grid w-full gap-4 text-left sm:grid-cols-3">
          <Card className="rounded-3xl transition-transform duration-200 hover:-translate-y-0.5">
            <CardHeader>
              <span className="mb-3 flex size-9 items-center justify-center rounded-2xl border border-border bg-muted/60 text-foreground">
                <Layers className="size-4" />
              </span>
              <CardTitle className="text-base font-medium">
                {tHome("features.editorTitle")}
              </CardTitle>
              <CardDescription className="leading-relaxed">
                {tHome("features.editorDescription")}
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="rounded-3xl transition-transform duration-200 hover:-translate-y-0.5">
            <CardHeader>
              <span className="mb-3 flex size-9 items-center justify-center rounded-2xl border border-border bg-muted/60 text-foreground">
                <ScanLine className="size-4" />
              </span>
              <CardTitle className="text-base font-medium">
                {tHome("features.scannerTitle")}
              </CardTitle>
              <CardDescription className="leading-relaxed">
                {tHome("features.scannerDescription")}
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="rounded-3xl transition-transform duration-200 hover:-translate-y-0.5">
            <CardHeader>
              <span className="mb-3 flex size-9 items-center justify-center rounded-2xl border border-border bg-muted/60 text-foreground">
                <QrCode className="size-4" />
              </span>
              <CardTitle className="text-base font-medium">
                {tHome("features.analyticsTitle")}
              </CardTitle>
              <CardDescription className="leading-relaxed">
                {tHome("features.analyticsDescription")}
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </main>
    </div>
  );
}
