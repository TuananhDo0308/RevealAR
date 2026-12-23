"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Camera, QrCode, X } from "lucide-react";
import { useTranslations } from "next-intl";
import QRCode from "qrcode";
import type { Campaign, Target } from "@/types";
import { Button } from "@/components/ui/button";

interface DesktopGalleryProps {
  campaign: Campaign;
  targets: Target[];
}

const DARK_GLASS =
  "border border-white/22 bg-white/10 backdrop-blur-2xl backdrop-saturate-200 shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.42),inset_0_-1px_1px_rgba(255,255,255,0.08),0_20px_50px_-14px_rgba(0,0,0,0.65)]";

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

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "ArrowRight") goTo(activeIndex + 1);
      if (e.key === "ArrowLeft") goTo(activeIndex - 1);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, goTo]);

  useEffect(() => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const scannerUrl = `${origin}/s/${campaign.slug}`;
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
      {/* Floating Liquid Glass Top Pill Bar */}
      <div className="flex shrink-0 justify-center px-4 pt-3">
        <header
          className={`flex h-12 w-full max-w-4xl items-center justify-between rounded-full px-4 ${DARK_GLASS}`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="truncate text-sm font-semibold">
              {campaign.title}
            </span>
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-mono text-[11px] text-white/85">
              #{activeIndex} {current.name}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden text-xs text-white/55 md:inline">
              {t("keyboardHint")}
            </span>
            <Button
              size="xs"
              variant="secondary"
              className="bg-white/20 text-white hover:bg-white/30"
              onClick={() => setShowQr((s) => !s)}
            >
              <QrCode className="size-3.5" />
              {t("scanQrTitle")}
            </Button>
            <Button
              size="xs"
              variant="outline"
              className="border-white/25 bg-transparent text-white hover:bg-white/15 hover:text-white"
              render={<Link href={`/s/${campaign.slug}`} />}
            >
              <Camera className="size-3.5" />
              {t("openScannerHere")}
            </Button>
          </div>
        </header>
      </div>

      {/* Full-Viewport Target Image with Optical L-Bracket Frame */}
      <main className="relative flex min-h-0 flex-1 items-center justify-center px-6 py-4">
        <div className="relative flex max-h-full max-w-full items-center justify-center p-5">
          <span className="pointer-events-none absolute top-0 left-0 h-8 w-8 border-t-3 border-l-3 border-white/85" />
          <span className="pointer-events-none absolute top-0 right-0 h-8 w-8 border-t-3 border-r-3 border-white/85" />
          <span className="pointer-events-none absolute bottom-0 left-0 h-8 w-8 border-b-3 border-l-3 border-white/85" />
          <span className="pointer-events-none absolute right-0 bottom-0 h-8 w-8 border-r-3 border-b-3 border-white/85" />

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={current.imageUrl}
            alt={current.name}
            className="max-h-[calc(100dvh-210px)] max-w-[calc(100vw-96px)] rounded-xl object-contain shadow-2xl"
            draggable={false}
          />
        </div>

        {/* Floating Liquid Glass QR Popover */}
        {showQr && qrDataUrl ? (
          <div
            className={`absolute top-4 right-6 z-30 w-60 rounded-3xl p-4 text-center ${DARK_GLASS}`}
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold">{t("scanQrTitle")}</span>
              <button
                type="button"
                onClick={() => setShowQr(false)}
                className="rounded-full p-1 text-white/70 hover:bg-white/15 hover:text-white"
              >
                <X className="size-3.5" />
              </button>
            </div>
            <div className="mx-auto w-fit rounded-2xl bg-white p-2 shadow-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrDataUrl} alt="Scan QR" className="size-40" />
            </div>
            <p className="mt-2.5 text-[11px] leading-relaxed text-white/70">
              {t("scanQrHint")}
            </p>
          </div>
        ) : null}
      </main>

      {/* Floating macOS Liquid Glass Dock */}
      <footer className="flex shrink-0 justify-center px-4 pb-4">
        <div
          className={`flex max-w-full items-center gap-2 overflow-x-auto rounded-3xl px-3 py-2 ${DARK_GLASS}`}
        >
          {targets.map((tgt, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={tgt.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`group relative h-13 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition-all duration-200 hover:-translate-y-1 hover:scale-105 ${
                  isActive
                    ? "scale-105 border-white shadow-[0_0_18px_rgba(255,255,255,0.35)]"
                    : "border-transparent opacity-60 hover:opacity-100"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={tgt.imageUrl}
                  alt={tgt.name}
                  className="h-full w-full object-cover"
                  draggable={false}
                />
                <span className="absolute bottom-1 left-1 rounded-full bg-black/70 px-1.5 py-0.2 font-mono text-[9px] text-white">
                  #{idx}
                </span>
              </button>
            );
          })}
        </div>
      </footer>
    </div>
  );
}
