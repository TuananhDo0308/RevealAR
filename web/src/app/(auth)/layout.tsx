import Link from "next/link";
import { ScanLine } from "lucide-react";
import { getTranslations } from "next-intl/server";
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
            className="flex items-center gap-2.5 font-semibold tracking-tight text-foreground"
          >
            <span className="flex size-10 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.55),0_8px_20px_-4px_rgba(0,113,227,0.55)]">
              <ScanLine className="size-5" />
            </span>
            <span className="text-xl">{t("brandName")}</span>
          </Link>
          <p className="text-xs text-muted-foreground">{t("brandTagline")}</p>
        </div>
        {children}
      </div>
    </div>
  );
}
