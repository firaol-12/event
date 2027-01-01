"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { LayoutDashboard, Mail, PlusCircle, ScanLine, Store } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/cn";

const items = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/events/new", label: "Create event", icon: PlusCircle },
  { href: "/dashboard/check-in", label: "Check-in", icon: ScanLine },
  { href: "/dashboard/messages", label: "Messages", icon: Mail },
  { href: "/dashboard/profile", label: "Profile", icon: Store },
];

export function DashboardNav() {
  const pathname = usePathname();
  const { user } = useSession();

  return (
    <aside className="h-fit rounded-[2rem] bg-surface p-3 shadow-sm lg:sticky lg:top-28">
      {user?.organizerId && (
        <Link
          href={user.organizerStatus === "approved" ? `/organizers/${user.organizerId}` : "/dashboard"}
          className="mb-2 flex items-center gap-3 rounded-2xl p-3 hover:bg-surface-2"
        >
          <Avatar src={user.avatarUrl} name={user.name} alt="" size={40} ring />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">{user.name}</p>
            <p className="text-xs text-muted">Organizer portal{user.organizerStatus === "pending" ? " · pending approval" : ""}</p>
          </div>
        </Link>
      )}
      <nav className="flex gap-1 overflow-x-auto lg:flex-col">
        {items.map((i) => {
          const active = pathname === i.href;
          return (
            <Link key={i.href} href={i.href} className={cn("relative flex shrink-0 items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium", active ? "text-primary-fg" : "text-muted hover:text-fg")}>
              {active && <motion.span layoutId="dash-nav" className="absolute inset-0 rounded-2xl bg-primary" />}
              <i.icon className="relative size-4" /> <span className="relative">{i.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
