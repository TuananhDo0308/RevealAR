import Image from "next/image";

interface RevealARLogoProps {
  size?: number;
  className?: string;
}

export function RevealARLogo({
  size = 34,
  className = "",
}: RevealARLogoProps) {
  return (
    <Image
      src="/brand/revealar-icon.png"
      alt="RevealAR"
      width={size}
      height={size}
      priority
      className={`shrink-0 select-none transition-transform duration-300 ease-out hover:scale-105 drop-shadow-[0_6px_16px_rgba(0,0,0,0.45)] ${className}`}
    />
  );
}
