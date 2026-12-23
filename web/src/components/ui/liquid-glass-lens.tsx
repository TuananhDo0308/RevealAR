"use client";

import { useSyncExternalStore } from "react";
import { LiquidGlass, type LiquidGlassProps } from "liquid-glass-web-react";

const emptySubscribe = () => () => {};

/**
 * Client-only wrapper for liquid-glass-web-react to avoid SSR hydration mismatches.
 * Best used over imagery/visual backdrops (not small UI typography).
 */
export function LiquidGlassLens({
  strength = 0.08,
  chromaticAberration = 0.2,
  curvature = 0.75,
  glow = 0.14,
  edgeHighlight = 0.3,
  children,
  ...props
}: LiquidGlassProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!mounted) {
    return <div className="relative">{children}</div>;
  }

  return (
    <LiquidGlass
      strength={strength}
      chromaticAberration={chromaticAberration}
      curvature={curvature}
      glow={glow}
      edgeHighlight={edgeHighlight}
      {...props}
    >
      {children}
    </LiquidGlass>
  );
}
