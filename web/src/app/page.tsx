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

export default async function HomePage() {
  const [tCommon, tHome] = await Promise.all([
    getTranslations("common"),
    getTranslations("home"),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <ScanLine className="size-4" />
            </span>
            <span>{tCommon("brandName")}</span>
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

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
        <Badge variant="secondary" className="mb-4 gap-1.5">
          <Sparkles className="size-3.5" />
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

        <div className="mt-16 grid w-full gap-4 text-left sm:grid-cols-3">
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
