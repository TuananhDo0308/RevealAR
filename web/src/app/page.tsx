import Link from "next/link";
import { ArrowRight, Layers, QrCode, ScanLine, Sparkles } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LiquidGlassLens } from "@/components/ui/liquid-glass-lens";

export default async function HomePage() {
  const [tCommon, tHome] = await Promise.all([
    getTranslations("common"),
    getTranslations("home"),
  ]);

  return (
    <div className="flex min-h-screen flex-col text-foreground">
      <header className="liquid-glass-bar sticky top-0 z-30">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <span className="flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm">
              <ScanLine className="size-4" />
            </span>
            <span className="tracking-tight">{tCommon("brandName")}</span>
          </Link>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" render={<Link href="/login" />}>
              {tCommon("signIn")}
            </Button>
            <Button size="sm" render={<Link href="/register" />}>
              {tCommon("getStartedFree")}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 py-14 text-center sm:px-6">
        <Badge
          variant="secondary"
          className="liquid-glass-pill mb-5 gap-1.5 px-3.5 py-1 text-xs"
        >
          <Sparkles className="size-3.5 text-primary" />
          {tHome("badge")}
        </Badge>

        <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
          {tHome("heroTitle")}
        </h1>

        <p className="mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">
          {tHome("heroDescription")}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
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

        {/* Interactive Optical Liquid Glass Preview */}
        <div className="mt-12 w-full max-w-3xl overflow-hidden rounded-3xl border border-white/60 shadow-2xl dark:border-white/15">
          <LiquidGlassLens
            draggable
            x={0.5}
            y={0.5}
            width={220}
            height={110}
            radius="auto"
          >
            <div className="relative flex h-56 w-full items-center justify-center bg-gradient-to-br from-sky-500/20 via-indigo-500/15 to-fuchsia-500/20 p-6 sm:h-64">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/samples/default-target.svg"
                alt="RevealAR Spatial Target"
                className="h-full max-h-48 w-auto rounded-2xl object-cover shadow-xl"
                draggable={false}
              />
            </div>
          </LiquidGlassLens>
        </div>

        <div className="mt-12 grid w-full gap-4 text-left sm:grid-cols-3">
          <Card>
            <CardHeader>
              <Layers className="mb-2 size-5 text-primary" />
              <CardTitle className="text-base">
                {tHome("features.editorTitle")}
              </CardTitle>
              <CardDescription>
                {tHome("features.editorDescription")}
              </CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <ScanLine className="mb-2 size-5 text-primary" />
              <CardTitle className="text-base">
                {tHome("features.scannerTitle")}
              </CardTitle>
              <CardDescription>
                {tHome("features.scannerDescription")}
              </CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <QrCode className="mb-2 size-5 text-primary" />
              <CardTitle className="text-base">
                {tHome("features.analyticsTitle")}
              </CardTitle>
              <CardDescription>
                {tHome("features.analyticsDescription")}
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </main>
    </div>
  );
}
