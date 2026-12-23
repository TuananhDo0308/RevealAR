"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  BookOpen,
  ChevronDown,
  FilePenLine,
  Home,
  LayoutGrid,
  LogOut,
  Plus,
  ScanLine,
  Search,
  Settings,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { signOut } from "@/lib/auth-client";
import type { CampaignCardItem, SidebarUser } from "@/types";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export type DashboardSection =
  | "home"
  | "myFiles"
  | "templates"
  | "community"
  | "academy"
  | "analytics"
  | "settings";

interface SplineSidebarProps {
  user: SidebarUser;
  activeSection: DashboardSection;
  onSelectSection: (section: DashboardSection) => void;
  onCreateProject: () => void;
  onFocusSearch: () => void;
  publishedCampaign?: CampaignCardItem;
  className?: string;
}

function getInitial(name: string): string {
  return name.trim().charAt(0).toUpperCase() || "U";
}

export function SplineSidebar({
  user,
  activeSection,
  onSelectSection,
  onCreateProject,
  onFocusSearch,
  publishedCampaign,
  className,
}: SplineSidebarProps) {
  const tCommon = useTranslations("common");
  const tSidebar = useTranslations("sidebar");
  const router = useRouter();

  const navItems: {
    id: DashboardSection;
    label: string;
    icon: typeof Home;
  }[] = [
    { id: "home", label: tSidebar("nav.home"), icon: Home },
    { id: "myFiles", label: tSidebar("nav.myFiles"), icon: FilePenLine },
    { id: "templates", label: tSidebar("nav.templates"), icon: LayoutGrid },
    { id: "community", label: tSidebar("nav.community"), icon: Users },
    { id: "academy", label: tSidebar("nav.academy"), icon: BookOpen },
    { id: "analytics", label: tSidebar("nav.analytics"), icon: BarChart3 },
    { id: "settings", label: tSidebar("nav.settings"), icon: Settings },
  ];

  async function handleSignOut() {
    await signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <aside
      className={cn(
        "flex h-full w-[228px] shrink-0 flex-col border-r border-border bg-sidebar text-sidebar-foreground select-none",
        className,
      )}
    >
      {/* Top Workspace Header */}
      <div className="flex h-14 items-center justify-between gap-1 px-3">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-1.5 py-1 text-left transition-colors hover:bg-sidebar-accent"
              />
            }
          >
            <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-white/10 text-xs font-medium text-foreground">
              {getInitial(user.name)}
            </span>
            <span className="truncate text-[13px] font-medium text-foreground">
              {user.name}
            </span>
            <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" sideOffset={6} className="w-56">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-0.5">
                <p className="text-sm font-medium text-foreground">
                  {user.name}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {user.email}
                </p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled>
              <Sparkles className="size-4" />
              {tCommon("freePlan")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={handleSignOut}>
              <LogOut className="size-4" />
              {tCommon("signOut")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={onFocusSearch}
            title={tSidebar("search")}
            aria-label={tSidebar("search")}
            className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
          >
            <Search className="size-3.5" />
          </button>

          <Popover>
            <PopoverTrigger
              render={
                <button
                  type="button"
                  title={tSidebar("notifications")}
                  aria-label={tSidebar("notifications")}
                  className="relative flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
                />
              }
            >
              <Bell className="size-3.5" />
              <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-red-500" />
            </PopoverTrigger>
            <PopoverContent align="start" sideOffset={8} className="w-64 p-3">
              <p className="text-xs font-medium text-foreground">
                {tSidebar("notifications")}
              </p>
              <p className="mt-1.5 text-xs text-muted-foreground">
                {tSidebar("notificationsEmpty")}
              </p>
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {/* Primary Nav */}
      <nav className="flex-1 overflow-y-auto px-2.5 pt-1 pb-4">
        <div className="space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={cn(
                  "flex h-8 w-full items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition-colors",
                  active
                    ? "bg-white/[0.08] font-medium text-foreground"
                    : "text-muted-foreground hover:bg-white/[0.04] hover:text-foreground",
                )}
              >
                <Icon className="size-4 shrink-0 stroke-[1.75]" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Projects Section */}
        <div className="mt-6">
          <p className="px-2.5 pb-1.5 text-[11px] font-medium text-muted-foreground/75">
            {tSidebar("projectsGroup")}
          </p>
          <button
            type="button"
            onClick={onCreateProject}
            className="flex h-8 w-full items-center gap-2.5 rounded-lg px-2.5 text-[13px] text-muted-foreground transition-colors hover:bg-white/[0.04] hover:text-foreground"
          >
            <Plus className="size-4 shrink-0 stroke-[1.75]" />
            <span className="truncate">{tSidebar("newProject")}</span>
          </button>
        </div>
      </nav>

      {/* Bottom Promo Cards */}
      <div className="space-y-2 p-2.5">
        {publishedCampaign ? (
          <Link
            href={`/scan/${publishedCampaign.slug}`}
            target="_blank"
            className="flex items-start gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.03] p-3 transition-colors hover:bg-white/[0.06]"
          >
            <ScanLine className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-foreground">
                {tSidebar("promo.arTitle")}
              </p>
              <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
                {tSidebar("promo.arSubtitle")}
              </p>
            </div>
          </Link>
        ) : (
          <button
            type="button"
            onClick={onCreateProject}
            className="flex w-full items-start gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.03] p-3 text-left transition-colors hover:bg-white/[0.06]"
          >
            <ScanLine className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-foreground">
                {tSidebar("promo.arTitle")}
              </p>
              <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
                {tSidebar("promo.arSubtitle")}
              </p>
            </div>
          </button>
        )}

        <div className="flex items-start gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.03] p-3 transition-colors hover:bg-white/[0.06]">
          <Zap className="mt-0.5 size-4 shrink-0 text-indigo-400" />
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-foreground">
              {tSidebar("promo.upgradeTitle")}
            </p>
            <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
              {tSidebar("promo.upgradeSubtitle")}
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
