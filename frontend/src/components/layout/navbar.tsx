"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { LayoutDashboard, LogOut, Menu, Search, Settings, ShieldCheck, Ticket, X } from "lucide-react";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { LinkButton } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { session, useSession } from "@/lib/session";
import { cn } from "@/lib/cn";
import { NotificationBell } from "./notification-bell";
import { LanguageSwitcher } from "./language-switcher";
import { useT } from "@/lib/i18n";
import type { MessageKey } from "@/lib/i18n/messages";

const links: { href: string; label: MessageKey }[] = [
  { href: "/", label: "nav.home" },
  { href: "/events", label: "nav.events" },
  { href: "/organizers", label: "nav.organizers" },
  { href: "/about", label: "nav.about" },
];

/** Same footprint as the navbar, shown for the moment before it renders. */
export function NavbarFallback() {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-4" aria-hidden>
      <div className="mx-auto h-16 max-w-6xl rounded-full bg-surface/80 shadow-sm backdrop-blur-xl" />
    </div>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const t = useT();
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the mobile menu when the route is hidden by Next's Activity
  useLayoutEffect(() => () => setMobileOpen(false), []);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-4">
      <nav
        className={cn(
          "pointer-events-auto mx-auto flex h-16 max-w-6xl items-center justify-between rounded-full border px-3 pl-5 transition-all duration-300",
          scrolled
            ? "border-line bg-surface/80 shadow-lg shadow-black/5 backdrop-blur-xl"
            : "border-transparent bg-surface shadow-md shadow-black/5",
        )}
        aria-label="Main"
      >
        <Logo />

        <ul className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className={cn(
                  "relative block rounded-full px-4 py-2 text-sm font-medium transition",
                  isActive(l.href) ? "text-fg" : "text-muted hover:text-fg",
                )}
              >
                {t(l.label)}
                {isActive(l.href) && (
                  <motion.span
                    layoutId="nav-dot"
                    className="absolute bottom-0.5 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-accent"
                  />
                )}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-1">
          <Link href="/events" className="hidden size-9 place-items-center rounded-full hover:bg-surface-2 sm:grid" aria-label={t("nav.search")}>
            <Search className="size-[18px]" />
          </Link>
          <LanguageSwitcher />
          <ThemeToggle />
          <UserArea />
          <button
            className="grid size-9 place-items-center rounded-full hover:bg-surface-2 md:hidden"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            className="pointer-events-auto mx-auto mt-2 max-w-6xl rounded-3xl border border-line bg-surface p-3 shadow-xl md:hidden"
          >
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onNavigate={() => setMobileOpen(false)}
                className={cn("block rounded-2xl px-4 py-3 font-medium", isActive(l.href) ? "bg-surface-2" : "text-muted")}
              >
                {t(l.label)}
              </Link>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

function UserArea() {
  const { user, status } = useSession();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const t = useT();
  useLayoutEffect(() => () => setOpen(false), []);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (status === "loading") return <span className="ml-1 h-9 w-24 animate-pulse rounded-full bg-surface-2" />;

  if (!user)
    return (
      <div className="ml-1 flex items-center gap-1">
        <Link href="/login" className="hidden rounded-full px-3 py-2 text-sm font-medium text-muted hover:text-fg sm:block">
          {t("nav.signIn")}
        </Link>
        <LinkButton href="/register" size="sm">
          {t("nav.signUp")}
        </LinkButton>
      </div>
    );

  const items = [
    { href: "/tickets", label: t("menu.tickets"), icon: Ticket, show: true },
    { href: "/dashboard", label: t("menu.portal"), icon: LayoutDashboard, show: user.role === "organizer" },
    { href: "/admin", label: t("menu.admin"), icon: ShieldCheck, show: user.role === "admin" },
    { href: "/account", label: t("menu.account"), icon: Settings, show: true },
  ];

  return (
    <div className="relative ml-1 flex items-center gap-1" ref={ref}>
      <NotificationBell />
      <button onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} className="rounded-full">
        <Avatar src={user.avatarUrl} name={user.name} size={36} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-12 w-60 origin-top-right rounded-2xl border border-line bg-surface p-2 shadow-xl"
          >
            <div className="px-3 py-2">
              <p className="text-sm font-semibold">{user.name}</p>
              <p className="truncate text-xs text-muted">{user.email}</p>
            </div>
            <div className="my-1 h-px bg-line" />
            {items
              .filter((i) => i.show)
              .map((i) => (
                <Link
                  key={i.href}
                  href={i.href}
                  role="menuitem"
                  onNavigate={() => setOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm hover:bg-surface-2"
                >
                  <i.icon className="size-4 text-muted" /> {i.label}
                </Link>
              ))}
            <button
              role="menuitem"
              onClick={() => {
                setOpen(false);
                void session.signOut().then(() => router.push("/"));
              }}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-accent hover:bg-surface-2"
            >
              <LogOut className="size-4" /> {t("menu.signOut")}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
