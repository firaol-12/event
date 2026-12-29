"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { LayoutDashboard, PlusCircle, ScanLine } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { getOrganizer } from "@/lib/data";
import { useDemoStore } from "@/lib/store";
import { cn } from "@/lib/cn";

const items = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/events/new", label: "Create event", icon: PlusCircle },
  { href: "/dashboard/check-in", label: "Check-in", icon: ScanLine },
];

export function DashboardNav() {
  const pathname = usePathname();
  const user = useDemoStore((s) => s.user);
  const org = user?.organizerId ? getOrganizer(user.organizerId) : undefined;

  return (
    <aside className="h-fit rounded-[2rem] bg-surface p-3 shadow-sm lg:sticky lg:top-28">
      {org && (
        <Link href={`/organizers/${org.id}`} className="mb-2 flex items-center gap-3 rounded-2xl p-3 hover:bg-surface-2">
          <Avatar src={org.avatarUrl} alt="" size={40} ring />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">{org.name}</p>
            <p className="text-xs text-muted">Organizer portal</p>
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
