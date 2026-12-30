"use client";
import { usePathname } from "next/navigation";
import { Lock } from "lucide-react";
import type { Role } from "@eventsphere/shared";
import { LinkButton } from "@/components/ui/button";
import { useDemoStore, useHydrated } from "@/lib/store";

/**
 * Client-side gate for a nicer UX only. Real access control is enforced by the API
 * (JWT cookie + role checks + organizer_id filtering).
 */
export function RequireAuth({ roles, children }: { roles?: Role[]; children: React.ReactNode }) {
  const user = useDemoStore((s) => s.user);
  const hydrated = useHydrated();
  const pathname = usePathname();

  if (!hydrated) return <div className="mx-auto mt-32 h-64 max-w-3xl animate-pulse rounded-[2rem] bg-surface" />;

  if (!user || (roles && !roles.includes(user.role))) {
    return (
      <div className="mx-auto mt-32 max-w-md rounded-[2rem] bg-surface p-10 text-center shadow-sm">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-primary/10 text-primary">
          <Lock className="size-6" />
        </span>
        <h1 className="mt-4 text-xl font-bold">{user ? "You don't have access to this page" : "Sign in to continue"}</h1>
        <p className="mt-2 text-sm text-muted">
          {user
            ? `This area is for ${roles?.join(" or ")} accounts.`
            : "You need an account to book tickets and see your bookings."}
        </p>
        <LinkButton href={`/login?next=${encodeURIComponent(pathname)}`} className="mt-6">
          {user ? "Switch account" : "Sign in"}
        </LinkButton>
      </div>
    );
  }
  return <>{children}</>;
}
