import Link from "next/link";
import { ScanLine } from "lucide-react";
import { getTranslations } from "next-intl/server";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const t = await getTranslations("common");

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-muted/40 p-4 sm:p-6">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <Link
            href="/"
            className="flex items-center gap-2 font-semibold tracking-tight text-foreground"
          >
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ScanLine className="size-4" />
            </span>
            <span className="text-lg">{t("brandName")}</span>
          </Link>
          <p className="text-xs text-muted-foreground">{t("brandTagline")}</p>
        </div>
        {children}
      </div>
    </div>
  );
}
