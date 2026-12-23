"use client";

import { LiquidGlass, type LiquidGlassProps } from "liquid-glass-web-react";

export function LiquidGlassLens({
  strength = 0.12,
  chromaticAberration = 0.28,
  curvature = 0.85,
  glow = 0.16,
  edgeHighlight = 0.32,
  ...props
}: LiquidGlassProps) {
  return (
    <LiquidGlass
      strength={strength}
      chromaticAberration={chromaticAberration}
      curvature={curvature}
      glow={glow}
      edgeHighlight={edgeHighlight}
      {...props}
    />
  );
}
