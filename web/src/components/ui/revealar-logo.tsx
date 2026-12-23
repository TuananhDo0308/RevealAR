import Image from "next/image";

interface RevealARLogoProps {
  size?: number;
  className?: string;
}

export function RevealARLogo({
  size = 32,
  className = "",
}: RevealARLogoProps) {
  return (
    <Image
      src="/brand/revealar-icon.png"
      alt="RevealAR"
      width={size}
      height={size}
      priority
      className={`shrink-0 select-none drop-shadow-[0_4px_12px_rgba(0,0,0,0.28)] ${className}`}
    />
  );
}
