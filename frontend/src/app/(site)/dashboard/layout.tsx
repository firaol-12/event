import { Suspense } from "react";
import { RequireAuth } from "@/components/auth/require-auth";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";

export default function DashboardLayout({
  children,
}: LayoutProps<"/dashboard">) {
  return (
    // Suspense lets dynamic pages like /dashboard/events/[id]/edit read the URL at request time
    <Suspense
      fallback={
        <div className="mx-auto mt-32 h-64 max-w-3xl animate-pulse rounded-[2rem] bg-surface" />
      }
    >
      <RequireAuth roles={["organizer"]}>
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-6 px-4 pt-28 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)]">
          <DashboardNav />
          <div className="min-w-0">{children}</div>
        </div>
      </RequireAuth>
    </Suspense>
  );
}
