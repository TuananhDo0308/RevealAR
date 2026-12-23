"use client";

import { useTranslations } from "next-intl";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { useWorkspaceSidebar } from "./workspace-sidebar-context";

export function WorkspaceTopbar() {
  const tCommon = useTranslations("common");
  const { studioHeader } = useWorkspaceSidebar();

  return (
    <div className="sticky top-0 z-20 shrink-0 px-4 pt-3 pb-1.5 md:px-5">
      <header className="liquid-glass-pill flex h-13 items-center justify-between gap-2 px-3.5">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <SidebarTrigger className="shrink-0 rounded-full" />
          <Separator orientation="vertical" className="h-4 shrink-0" />
          {studioHeader ? (
            <div className="flex min-w-0 flex-1 items-center justify-between gap-2 animate-in fade-in-0 duration-250">
              {studioHeader}
            </div>
          ) : (
            <span className="text-xs font-medium text-muted-foreground animate-in fade-in-0 duration-250">
              {tCommon("workspaceLabel")}
            </span>
          )}
        </div>
        <ThemeToggle />
      </header>
    </div>
  );
}
