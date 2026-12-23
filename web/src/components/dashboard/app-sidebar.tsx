"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  ChevronsUpDown,
  Layers,
  LayoutDashboard,
  LogOut,
  Settings,
  Sparkles,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { signOut } from "@/lib/auth-client";
import type { SidebarUser } from "@/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { RevealARLogo } from "@/components/ui/revealar-logo";
import { Separator } from "@/components/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { useWorkspaceSidebar } from "./workspace-sidebar-context";

interface AppSidebarProps {
  user: SidebarUser;
}

function getInitials(name: string): string {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "U"
  );
}

export function AppSidebar({ user }: AppSidebarProps) {
  const tCommon = useTranslations("common");
  const tSidebar = useTranslations("sidebar");
  const tStudio = useTranslations("studio");
  const pathname = usePathname();
  const router = useRouter();
  const { studioSidebar } = useWorkspaceSidebar();

  const isStudioMode = Boolean(studioSidebar);

  const navItems = [
    {
      title: tSidebar("nav.campaigns"),
      href: "/dashboard",
      icon: LayoutDashboard,
      badge: null,
    },
    {
      title: tSidebar("nav.studio"),
      href: "/dashboard#studio",
      icon: Layers,
      badge: tSidebar("badges.phase1"),
    },
    {
      title: tSidebar("nav.analytics"),
      href: "/dashboard#analytics",
      icon: BarChart3,
      badge: tSidebar("badges.phase4"),
    },
    {
      title: tSidebar("nav.settings"),
      href: "/dashboard#settings",
      icon: Settings,
      badge: null,
    },
  ];

  async function handleSignOut() {
    await signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <Sidebar variant="floating" collapsible="icon">
      <SidebarHeader className="px-3.5 pt-3.5 pb-2.5">
        <SidebarMenu>
          <SidebarMenuItem>
            {isStudioMode ? (
              <SidebarMenuButton
                size="lg"
                className="h-11 rounded-2xl px-2.5 transition-all duration-200 hover:bg-foreground/[0.07]"
                render={<Link href="/dashboard" />}
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-border bg-muted/60">
                  <ArrowLeft className="size-4" />
                </span>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold tracking-tight">
                    {tStudio("backToDashboard")}
                  </span>
                  <span className="truncate text-[11px] text-muted-foreground">
                    {tCommon("brandName")} Studio
                  </span>
                </div>
              </SidebarMenuButton>
            ) : (
              <SidebarMenuButton
                size="lg"
                className="h-12 rounded-2xl px-2 transition-all duration-200"
                render={<Link href="/dashboard" />}
              >
                <RevealARLogo size={36} />
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold tracking-tight">
                    {tCommon("brandName")}
                  </span>
                  <span className="truncate text-[11px] text-muted-foreground">
                    {tCommon("brandTagline")}
                  </span>
                </div>
              </SidebarMenuButton>
            )}
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <div className="px-4 pb-1">
        <Separator className="opacity-60" />
      </div>

      {/* Smooth Vercel-style Morphing Content Area */}
      <SidebarContent className="relative overflow-hidden">
        {isStudioMode ? (
          <div
            key="studio-tools"
            className="flex h-full flex-col animate-in fade-in-0 slide-in-from-right-3 duration-300 ease-out"
          >
            {studioSidebar}
          </div>
        ) : (
          <div
            key="workspace-nav"
            className="animate-in fade-in-0 slide-in-from-left-3 duration-300 ease-out"
          >
            <SidebarGroup className="px-3 py-3">
              <SidebarGroupLabel className="mb-2 px-3 text-[11px] font-medium tracking-wider text-muted-foreground/75 uppercase">
                {tSidebar("workspaceGroup")}
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="gap-1.5">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href;
                    return (
                      <SidebarMenuItem key={item.href}>
                        <SidebarMenuButton
                          isActive={isActive}
                          tooltip={item.title}
                          className="h-10 gap-3 rounded-xl px-3.5 text-[13.5px] text-muted-foreground transition-all duration-200 hover:bg-foreground/[0.06] hover:text-foreground data-[active=true]:bg-foreground/[0.09] data-[active=true]:font-medium data-[active=true]:text-foreground data-[active=true]:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                          render={<Link href={item.href} />}
                        >
                          <Icon className="size-4 shrink-0" />
                          <span className="flex-1 truncate">{item.title}</span>
                          {item.badge ? (
                            <Badge
                              variant="secondary"
                              className="ml-auto rounded-full px-2 py-0 text-[10px]"
                            >
                              {item.badge}
                            </Badge>
                          ) : null}
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </div>
        )}
      </SidebarContent>

      <div className="px-4 pt-1">
        <Separator className="opacity-60" />
      </div>

      <SidebarFooter className="p-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <SidebarMenuButton
                    size="lg"
                    className="h-12 rounded-2xl px-2.5 data-[popup-open]:bg-sidebar-accent data-[popup-open]:text-sidebar-accent-foreground"
                  />
                }
              >
                <Avatar className="size-8 rounded-full border border-border">
                  {user.image ? (
                    <AvatarImage src={user.image} alt={user.name} />
                  ) : null}
                  <AvatarFallback className="rounded-full text-xs">
                    {getInitials(user.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">{user.name}</span>
                  <span className="truncate text-[11px] text-muted-foreground">
                    {user.email}
                  </span>
                </div>
                <ChevronsUpDown className="ml-auto size-4 text-muted-foreground" />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-56 rounded-2xl"
                side="top"
                align="end"
                sideOffset={8}
              >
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
                <DropdownMenuItem
                  variant="destructive"
                  onClick={handleSignOut}
                >
                  <LogOut className="size-4" />
                  {tCommon("signOut")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
