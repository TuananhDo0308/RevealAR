"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Camera, QrCode, X } from "lucide-react";
import { useTranslations } from "next-intl";
import QRCode from "qrcode";
import type { Campaign, Target } from "@/db/schema";
import { Button } from "@/components/ui/button";

interface DesktopGalleryProps {
  campaign: Campaign;
  targets: Target[];
}

export function DesktopGallery({ campaign, targets }: DesktopGalleryProps) {
  const t = useTranslations("gallery");
  const [activeIndex, setActiveIndex] = useState(0);
  const [showQr, setShowQr] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const wheelLockRef = useRef(0);
  const touchStartXRef = useRef<number | null>(null);

  const count = targets.length;
  const current = targets[activeIndex] ?? null;

  const goTo = useCallback(
    (nextIndex: number) => {
      if (count <= 1) return;
      const wrapped = ((nextIndex % count) + count) % count;
      setActiveIndex(wrapped);
    },
    [count]
  );

  // Keyboard navigation
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "ArrowRight") goTo(activeIndex + 1);
      if (e.key === "ArrowLeft") goTo(activeIndex - 1);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, goTo]);

  // Generate QR code for /scan/[slug]
  useEffect(() => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const scannerUrl = `${origin}/scan/${campaign.slug}`;
    QRCode.toDataURL(scannerUrl, {
      width: 360,
      margin: 2,
      color: { dark: "#09090b", light: "#ffffff" },
    })
      .then(setQrDataUrl)
      .catch(() => undefined);
  }, [campaign.slug]);

  function handleWheel(e: React.WheelEvent) {
    const now = Date.now();
    if (now - wheelLockRef.current < 320) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(delta) < 18) return;
    wheelLockRef.current = now;
    goTo(activeIndex + (delta > 0 ? 1 : -1));
  }

  function handleTouchStart(e: React.TouchEvent) {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const diff = touchStartXRef.current - endX;
    touchStartXRef.current = null;
    if (Math.abs(diff) > 40) {
      goTo(activeIndex + (diff > 0 ? 1 : -1));
    }
  }

  if (!current) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-950 p-6 text-center text-white">
        <h1 className="text-lg font-semibold">{t("emptyTitle")}</h1>
        <p className="mt-1 text-sm text-zinc-400">{t("emptyDescription")}</p>
      </div>
    );
  }

  return (
    <div
      className="relative flex h-dvh w-screen flex-col overflow-hidden bg-zinc-950 text-white select-none"
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top Minimal Info Bar */}
      <header className="flex h-12 shrink-0 items-center justify-between px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="truncate text-sm font-semibold">
            {campaign.title}
          </span>
          <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[11px] text-zinc-300">
            #{activeIndex} {current.name}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden text-xs text-zinc-500 md:inline">
            {t("keyboardHint")}
          </span>
          <Button
            size="xs"
            variant="secondary"
            onClick={() => setShowQr((s) => !s)}
          >
            <QrCode className="size-3.5" />
            {t("scanQrTitle")}
          </Button>
          <Button
            size="xs"
            variant="outline"
            className="border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
            nativeButton={false}
            render={<Link href={`/scan/${campaign.slug}`} />}
          >
            <Camera className="size-3.5" />
            {t("openScannerHere")}
          </Button>
        </div>
      </header>

      {/* Full-Viewport Target Image with Optical L-Bracket Frame */}
      <main className="relative flex min-h-0 flex-1 items-center justify-center px-6 py-4">
        <div className="relative flex max-h-full max-w-full items-center justify-center p-5">
          {/* Optical L-Brackets for fast AR camera lock */}
          <span className="pointer-events-none absolute top-0 left-0 h-8 w-8 border-t-3 border-l-3 border-white/85" />
          <span className="pointer-events-none absolute top-0 right-0 h-8 w-8 border-t-3 border-r-3 border-white/85" />
          <span className="pointer-events-none absolute bottom-0 left-0 h-8 w-8 border-b-3 border-l-3 border-white/85" />
          <span className="pointer-events-none absolute right-0 bottom-0 h-8 w-8 border-r-3 border-b-3 border-white/85" />

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={current.imageUrl}
            alt={current.name}
            className="max-h-[calc(100dvh-190px)] max-w-[calc(100vw-96px)] rounded-lg object-contain shadow-2xl"
            draggable={false}
          />
        </div>

        {/* Floating QR Code Popover */}
        {showQr && qrDataUrl ? (
          <div className="absolute top-4 right-6 z-30 w-60 rounded-2xl border border-white/15 bg-zinc-900/95 p-4 text-center shadow-2xl backdrop-blur-md">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold">{t("scanQrTitle")}</span>
              <button
                type="button"
                onClick={() => setShowQr(false)}
                className="rounded-full p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="size-3.5" />
              </button>
            </div>
            <div className="mx-auto w-fit rounded-xl bg-white p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrDataUrl} alt="Scan QR" className="size-40" />
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-zinc-400">
              {t("scanQrHint")}
            </p>
          </div>
        ) : null}
      </main>

      {/* Bottom Thumbnail Preview Strip */}
      <footer className="flex h-20 shrink-0 items-center justify-center gap-2 overflow-x-auto border-t border-white/10 bg-zinc-950/90 px-4">
        {targets.map((tgt, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={tgt.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`group relative h-13 w-20 shrink-0 overflow-hidden rounded-md border-2 transition-all ${
                isActive
                  ? "scale-105 border-white shadow-lg"
                  : "border-transparent opacity-55 hover:opacity-90"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={tgt.imageUrl}
                alt={tgt.name}
                className="h-full w-full object-cover"
                draggable={false}
              />
              <span className="absolute bottom-0.5 left-1 rounded bg-black/70 px-1 font-mono text-[9px] text-white">
                #{idx}
              </span>
            </button>
          );
        })}
      </footer>
    </div>
  );
}
