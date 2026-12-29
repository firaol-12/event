import { RequireAuth } from "@/components/auth/require-auth";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <RequireAuth roles={["organizer"]}>
      <div className="mx-auto grid max-w-6xl gap-6 px-4 pt-28 sm:px-6 lg:grid-cols-[220px_1fr]">
        <DashboardNav />
        <div className="min-w-0">{children}</div>
      </div>
    </RequireAuth>
  );
}
