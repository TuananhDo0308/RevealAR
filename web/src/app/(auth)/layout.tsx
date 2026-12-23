import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { RevealARLogo } from "@/components/ui/revealar-logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const t = await getTranslations("common");

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center p-4 sm:p-6">
      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-2.5 text-center">
          <Link
            href="/"
            className="flex flex-col items-center gap-2.5 font-semibold tracking-tight text-foreground"
          >
            <RevealARLogo size={56} />
            <span className="text-xl">{t("brandName")}</span>
          </Link>
          <p className="text-xs text-muted-foreground">{t("brandTagline")}</p>
        </div>
        {children}
      </div>
    </div>
  );
}
