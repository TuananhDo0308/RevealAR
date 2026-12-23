import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { auth } from "@/lib/auth";
import { AppSidebar } from "@/components/dashboard/app-sidebar";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { ThemeToggle } from "@/components/ui/theme-toggle";

async function AuthenticatedShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const [session, tCommon] = await Promise.all([
    auth.api.getSession({
      headers: await headers(),
    }),
    getTranslations("common"),
  ]);

  if (!session?.user) {
    redirect("/login");
  }

  return (
    <SidebarProvider>
      <AppSidebar user={session.user} />
      <SidebarInset className="bg-transparent">
        <div className="sticky top-0 z-20 px-4 pt-3 pb-1 md:px-6">
          <header className="liquid-glass-pill flex h-12 items-center justify-between px-3.5">
            <div className="flex items-center gap-2">
              <SidebarTrigger className="rounded-full" />
              <Separator orientation="vertical" className="h-4" />
              <span className="text-xs font-medium text-muted-foreground">
                {tCommon("workspaceLabel")}
              </span>
            </div>
            <ThemeToggle />
          </header>
        </div>
        <main className="flex-1 px-4 pt-4 pb-10 md:px-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}

function DashboardShellFallback() {
  return (
    <div className="flex min-h-screen w-full items-center justify-center p-6">
      <div className="w-full max-w-md space-y-3">
        <Skeleton className="h-8 w-40 rounded-full" />
        <Skeleton className="h-32 w-full rounded-3xl" />
      </div>
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<DashboardShellFallback />}>
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  );
}
