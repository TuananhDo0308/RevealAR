import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { Skeleton } from "@/components/ui/skeleton";

async function AuthenticatedGuard({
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

  return <>{children}</>;
}

function DashboardShellFallback() {
  return (
    <div className="flex h-screen w-full bg-background">
      <div className="hidden w-[228px] border-r border-border bg-sidebar p-3 md:block">
        <Skeleton className="h-8 w-full rounded-lg" />
        <div className="mt-4 space-y-2">
          <Skeleton className="h-7 w-full rounded-lg" />
          <Skeleton className="h-7 w-full rounded-lg" />
          <Skeleton className="h-7 w-3/4 rounded-lg" />
        </div>
      </div>
      <div className="flex-1 p-6">
        <Skeleton className="h-8 w-48 rounded-lg" />
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <Skeleton className="aspect-[16/10] rounded-xl" />
          <Skeleton className="aspect-[16/10] rounded-xl" />
        </div>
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
      <AuthenticatedGuard>{children}</AuthenticatedGuard>
    </Suspense>
  );
}
