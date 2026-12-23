import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { AppSidebar } from "@/components/dashboard/app-sidebar";
import { WorkspaceSidebarProvider } from "@/components/dashboard/workspace-sidebar-context";
import { WorkspaceTopbar } from "@/components/dashboard/workspace-topbar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";

async function AuthenticatedShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/login");
  }

  return (
    <WorkspaceSidebarProvider>
      <SidebarProvider>
        <AppSidebar user={session.user} />
        <SidebarInset className="flex h-dvh flex-col overflow-hidden bg-transparent">
          <WorkspaceTopbar />
          <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">
            {children}
          </main>
        </SidebarInset>
      </SidebarProvider>
    </WorkspaceSidebarProvider>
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
