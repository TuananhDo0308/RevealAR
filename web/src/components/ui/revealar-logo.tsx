"use client";

interface RevealARLogoProps {
  size?: number;
  className?: string;
}

/**
 * Live 3D Optical Liquid Glass RevealAR Mark (no opaque background).
 * Three floating translucent spatial cards that dynamically refract and reflect
 * whatever Light/Dark UI surface sits behind them, with subtle 3D fan-out on hover.
 */
export function RevealARLogo({
  size = 34,
  className = "",
}: RevealARLogoProps) {
  const cardW = Math.round(size * 0.62);
  const cardH = Math.round(size * 0.68);
  const radius = Math.max(4, Math.round(size * 0.16));

  return (
    <span
      aria-label="RevealAR"
      role="img"
      className={`group/logo relative inline-flex shrink-0 items-center justify-center select-none ${className}`}
      style={{
        width: size,
        height: size,
        perspective: `${size * 5.5}px`,
      }}
    >
      {/* Back Card — Matte Frosted Alabaster / Smoked Glass */}
      <span
        aria-hidden="true"
        className="absolute border border-slate-900/15 bg-gradient-to-br from-slate-200/90 via-slate-100/75 to-slate-300/80 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.95),0_4px_10px_-3px_rgba(15,23,42,0.18)] backdrop-blur-md transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/logo:-translate-x-[18%] group-hover/logo:-translate-y-[8%] dark:border-white/25 dark:from-white/55 dark:via-white/30 dark:to-white/15 dark:shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.6),0_6px_14px_rgba(0,0,0,0.45)]"
        style={{
          width: cardW * 0.84,
          height: cardH * 0.84,
          borderRadius: Math.max(3, radius - 1),
          transform: `translate(-${Math.round(size * 0.14)}px, -${Math.round(size * 0.05)}px) rotateY(-28deg) rotateX(10deg)`,
        }}
      />

      {/* Middle Card — Translucent Frosted Glass Layer */}
      <span
        aria-hidden="true"
        className="absolute border border-white/80 bg-gradient-to-br from-white/75 via-sky-100/45 to-slate-200/55 shadow-[inset_0_1px_1px_rgba(255,255,255,0.95),0_6px_14px_-4px_rgba(15,23,42,0.2)] backdrop-blur-lg backdrop-saturate-150 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/logo:scale-[1.03] dark:border-white/35 dark:from-white/30 dark:via-sky-200/15 dark:to-white/10 dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.5),0_8px_18px_rgba(0,0,0,0.5)]"
        style={{
          width: cardW * 0.92,
          height: cardH * 0.92,
          borderRadius: radius,
          transform: "rotateY(-26deg) rotateX(10deg)",
        }}
      />

      {/* Front Card — Clear Optical Liquid Glass Lens with Chrome Specular Rim */}
      <span
        aria-hidden="true"
        className="absolute overflow-hidden border border-white/90 bg-gradient-to-br from-white/45 via-white/10 to-sky-300/25 shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.98),inset_0_-1px_1px_rgba(56,189,248,0.35),inset_1px_0_1px_rgba(255,255,255,0.7),0_8px_18px_-4px_rgba(15,23,42,0.25)] backdrop-blur-xl backdrop-saturate-200 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/logo:translate-x-[16%] group-hover/logo:translate-y-[6%] dark:border-white/55 dark:from-white/25 dark:via-white/5 dark:to-sky-400/20 dark:shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.8),inset_0_-1px_1px_rgba(125,211,252,0.35),0_10px_22px_rgba(0,0,0,0.6)]"
        style={{
          width: cardW,
          height: cardH,
          borderRadius: radius,
          transform: `translate(${Math.round(size * 0.14)}px, ${Math.round(size * 0.06)}px) rotateY(-24deg) rotateX(10deg)`,
        }}
      >
        {/* Specular diagonal lens sheen */}
        <span
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(125deg, rgba(255,255,255,0.68) 0%, rgba(255,255,255,0.12) 42%, transparent 62%)",
          }}
        />
      </span>
    </span>
  );
}
