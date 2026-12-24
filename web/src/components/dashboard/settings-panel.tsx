"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Monitor, Moon, Sun } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/i18n/config";
import { signOut } from "@/lib/auth-client";
import type { SidebarUser } from "@/types";
import { type ThemeMode, useTheme } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SettingsPanelProps {
  user: SidebarUser;
}

export function SettingsPanel({ user }: SettingsPanelProps) {
  const t = useTranslations("settings");
  const tCommon = useTranslations("common");
  const currentLocale = useLocale() as Locale;
  const { theme, setTheme } = useTheme();
  const router = useRouter();
  const [switching, setSwitching] = useState(false);

  async function handleChangeLocale(nextLocale: Locale) {
    if (nextLocale === currentLocale || switching) return;
    setSwitching(true);
    try {
      const res = await fetch("/api/locale", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale: nextLocale }),
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setSwitching(false);
    }
  }

  async function handleSignOut() {
    await signOut();
    router.push("/login");
    router.refresh();
  }

  const themeOptions: {
    id: ThemeMode;
    label: string;
    icon: typeof Sun;
  }[] = [
    { id: "light", label: t("theme.light"), icon: Sun },
    { id: "dark", label: t("theme.dark"), icon: Moon },
    { id: "system", label: t("theme.system"), icon: Monitor },
  ];

  const languages: { id: Locale; label: string }[] = [
    { id: "vi", label: t("language.vi") },
    { id: "en", label: t("language.en") },
  ];

  const shortcuts: { keys: string[]; label: string }[] = [
    { keys: ["V"], label: t("shortcuts.selectTool") },
    { keys: ["H", "Space"], label: t("shortcuts.handTool") },
    { keys: ["Shift", "Click"], label: t("shortcuts.multiSelect") },
    { keys: ["⌘C", "⌘V"], label: t("shortcuts.copyPaste") },
    { keys: ["⌘D"], label: t("shortcuts.duplicate") },
    { keys: ["⌘A"], label: t("shortcuts.selectAll") },
    { keys: ["⌫"], label: t("shortcuts.delete") },
    { keys: ["⌘Z", "⇧⌘Z"], label: t("shortcuts.undoRedo") },
  ];

  return (
    <div className="mx-auto max-w-2xl pb-12 pt-2">
      <div className="pb-6">
        <h2 className="text-lg font-semibold tracking-tight text-foreground">
          {t("title")}
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">{t("description")}</p>
      </div>

      {/* Clean Linear/Figma Row-Based Preferences */}
      <div className="divide-y divide-border border-t border-border">
        {/* Appearance Row */}
        <div className="flex flex-col justify-between gap-3 py-5 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-foreground">
              {t("theme.title")}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("theme.description")}
            </p>
          </div>

          <div className="inline-flex shrink-0 items-center rounded-lg border border-border bg-muted/60 p-0.5">
            {themeOptions.map((opt) => {
              const Icon = opt.icon;
              const active = theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTheme(opt.id)}
                  className={cn(
                    "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors",
                    active
                      ? "bg-background text-foreground shadow-2xs dark:bg-white/[0.12]"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="size-3.5" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Language Row */}
        <div className="flex flex-col justify-between gap-3 py-5 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-foreground">
              {t("language.title")}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("language.description")}
            </p>
          </div>

          <div className="inline-flex shrink-0 items-center rounded-lg border border-border bg-muted/60 p-0.5">
            {languages.map((lang) => {
              const active = currentLocale === lang.id;
              return (
                <button
                  key={lang.id}
                  type="button"
                  disabled={switching}
                  onClick={() => handleChangeLocale(lang.id)}
                  className={cn(
                    "inline-flex h-7 items-center rounded-md px-3 text-xs font-medium transition-colors",
                    active
                      ? "bg-background text-foreground shadow-2xs dark:bg-white/[0.12]"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {lang.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Account Row */}
        <div className="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-xs font-semibold text-foreground">
              {user.name.trim().charAt(0).toUpperCase() || "U"}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate text-[13px] font-medium text-foreground">
                  {user.name}
                </p>
                <span className="rounded border border-border bg-muted/60 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                  {tCommon("freePlan")}
                </span>
              </div>
              <p className="truncate text-xs text-muted-foreground">
                {user.email}
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handleSignOut}
            className="h-8 shrink-0 text-xs text-muted-foreground hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
          >
            <LogOut className="size-3.5" />
            {t("account.signOutButton")}
          </Button>
        </div>

        {/* Keyboard Shortcuts Compact 2-Column Reference */}
        <div className="py-5">
          <p className="text-[13px] font-medium text-foreground">
            {t("shortcuts.title")}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {t("shortcuts.description")}
          </p>

          <div className="mt-4 grid gap-x-8 gap-y-0.5 sm:grid-cols-2">
            {shortcuts.map((sc) => (
              <div
                key={sc.label}
                className="flex items-center justify-between gap-3 border-b border-border/60 py-2 text-xs"
              >
                <span className="truncate text-muted-foreground">
                  {sc.label}
                </span>
                <div className="flex shrink-0 items-center gap-1">
                  {sc.keys.map((k) => (
                    <kbd
                      key={k}
                      className="rounded border border-border bg-muted/70 px-1.5 py-0.5 font-mono text-[10px] font-medium text-foreground"
                    >
                      {k}
                    </kbd>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
