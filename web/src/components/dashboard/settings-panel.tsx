"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Globe, Keyboard, LogOut, User } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/i18n/config";
import { signOut } from "@/lib/auth-client";
import type { SidebarUser } from "@/types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SettingsPanelProps {
  user: SidebarUser;
}

export function SettingsPanel({ user }: SettingsPanelProps) {
  const t = useTranslations("settings");
  const tCommon = useTranslations("common");
  const currentLocale = useLocale() as Locale;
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

  const languages: { id: Locale; label: string; hint: string; flag: string }[] =
    [
      {
        id: "vi",
        label: t("language.vi"),
        hint: t("language.viHint"),
        flag: "VN",
      },
      {
        id: "en",
        label: t("language.en"),
        hint: t("language.enHint"),
        flag: "EN",
      },
    ];

  const shortcuts: { keys: string[]; label: string }[] = [
    { keys: ["V"], label: t("shortcuts.selectTool") },
    { keys: ["H", "Space"], label: t("shortcuts.handTool") },
    { keys: ["Shift", "Click"], label: t("shortcuts.multiSelect") },
    { keys: ["⌘C", "⌘V"], label: t("shortcuts.copyPaste") },
    { keys: ["⌘D"], label: t("shortcuts.duplicate") },
    { keys: ["⌘A"], label: t("shortcuts.selectAll") },
    { keys: ["⌫", "Del"], label: t("shortcuts.delete") },
    { keys: ["⌘Z", "⇧⌘Z"], label: t("shortcuts.undoRedo") },
  ];

  return (
    <div className="max-w-3xl space-y-6 pb-8">
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-foreground">
          {t("title")}
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">{t("description")}</p>
      </div>

      {/* Language Switcher */}
      <section className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-5">
        <div className="flex items-start gap-3">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-foreground">
            <Globe className="size-4" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-medium text-foreground">
              {t("language.title")}
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("language.description")}
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {languages.map((lang) => {
            const active = currentLocale === lang.id;
            return (
              <button
                key={lang.id}
                type="button"
                disabled={switching}
                onClick={() => handleChangeLocale(lang.id)}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-all",
                  active
                    ? "border-[#2f7cf6] bg-[#2f7cf6]/10"
                    : "border-white/[0.07] bg-white/[0.02] hover:border-white/[0.16] hover:bg-white/[0.05]",
                )}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-semibold",
                      active
                        ? "bg-[#2f7cf6] text-white"
                        : "bg-white/[0.07] text-muted-foreground",
                    )}
                  >
                    {lang.flag}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-foreground">
                      {lang.label}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                      {lang.hint}
                    </p>
                  </div>
                </div>
                {active ? (
                  <Check className="size-4 shrink-0 text-[#2f7cf6]" />
                ) : null}
              </button>
            );
          })}
        </div>
      </section>

      {/* Account Info */}
      <section className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-5">
        <div className="flex items-start gap-3">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-foreground">
            <User className="size-4" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-medium text-foreground">
              {t("account.title")}
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("account.description")}
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-col justify-between gap-4 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#2f7cf6]/20 text-sm font-semibold text-blue-300">
              {user.name.trim().charAt(0).toUpperCase() || "U"}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-foreground">
                {user.name}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {user.email} · {tCommon("freePlan")}
              </p>
            </div>
          </div>

          <Button
            variant="destructive"
            size="sm"
            onClick={handleSignOut}
            className="shrink-0"
          >
            <LogOut className="size-3.5" />
            {t("account.signOutButton")}
          </Button>
        </div>
      </section>

      {/* Keyboard Shortcuts Reference */}
      <section className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-5">
        <div className="flex items-start gap-3">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-foreground">
            <Keyboard className="size-4" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-medium text-foreground">
              {t("shortcuts.title")}
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("shortcuts.description")}
            </p>
          </div>
        </div>

        <div className="mt-4 divide-y divide-white/[0.05] rounded-xl border border-white/[0.06]">
          {shortcuts.map((sc) => (
            <div
              key={sc.label}
              className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
            >
              <span className="text-muted-foreground">{sc.label}</span>
              <div className="flex items-center gap-1">
                {sc.keys.map((k) => (
                  <kbd
                    key={k}
                    className="rounded border border-white/[0.12] bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] font-medium text-foreground"
                  >
                    {k}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
