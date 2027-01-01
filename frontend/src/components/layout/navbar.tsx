"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Languages, LayoutDashboard, LogOut, Menu, Search, Settings, ShieldCheck, Ticket, X } from "lucide-react";
import type { SessionUser } from "@eventsphere/shared";
import { Logo } from "./logo";
import { ThemeSwitchRow, ThemeToggle } from "./theme-toggle";
import { LinkButton } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { session, useSession } from "@/lib/session";
import { cn } from "@/lib/cn";
import { NotificationBell, useUnreadCount } from "./notification-bell";
import { LanguageSwitcher } from "./language-switcher";
import { LANGS, setLang, useLang, useT } from "@/lib/i18n";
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
  const { user } = useSession();
  const unread = useUnreadCount(!!user && !mobileOpen);
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMobileOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileOpen]);
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-4">
      <nav
        className={cn(
          "pointer-events-auto mx-auto flex h-14 max-w-6xl items-center justify-between rounded-full border px-2 pl-4 transition-all duration-300 md:h-16 md:px-3 md:pl-5",
          scrolled
            ? "border-line bg-surface/80 shadow-lg shadow-black/5 backdrop-blur-xl"
            : "border-transparent bg-surface shadow-md shadow-black/5",
        )}
        aria-label="Main"
      >
        <Logo phoneSize={28} />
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

        {/* Laptop: everything in the bar. Phone: only the logo and the menu button */}
        <div className="hidden items-center gap-1 md:flex">
          <Link href="/events" className="grid size-9 place-items-center rounded-full hover:bg-surface-2" aria-label={t("nav.search")}>
            <Search className="size-[18px]" />
          </Link>
          <LanguageSwitcher />
          <ThemeToggle />
          <UserArea />
        </div>
        <button
          className="relative grid size-10 place-items-center rounded-full hover:bg-surface-2 md:hidden"
          onClick={() => setMobileOpen((o) => !o)}
          aria-label={mobileOpen ? t("menu.close") : unread ? `${t("menu.open")} (${unread})` : t("menu.open")}
          aria-expanded={mobileOpen}
          aria-controls="phone-menu"
        >
          {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          {!mobileOpen && unread > 0 && <span className="absolute right-1.5 top-1.5 size-2.5 rounded-full bg-accent ring-2 ring-surface" aria-hidden />}
        </button>
      </nav>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            id="phone-menu"
            // data-chat-avoid hides the round chat button while the menu covers the screen
            data-chat-avoid
            className="pointer-events-auto mx-auto mt-2 max-h-[calc(100dvh-5.5rem)] max-w-6xl overflow-y-auto overscroll-contain rounded-3xl border border-line bg-surface p-2 shadow-xl md:hidden"
          >
            <PhoneMenu links={links} isActive={isActive} close={() => setMobileOpen(false)} />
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

  const items = accountItems(user, t);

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

function accountItems(user: SessionUser, t: ReturnType<typeof useT>) {
  return [
    { href: "/tickets", label: t("menu.tickets"), icon: Ticket, show: true },
    { href: "/dashboard", label: t("menu.portal"), icon: LayoutDashboard, show: user.role === "organizer" },
    { href: "/admin", label: t("menu.admin"), icon: ShieldCheck, show: user.role === "admin" },
    { href: "/account", label: t("menu.account"), icon: Settings, show: true },
  ];
}
/** Everything the laptop bar shows, stacked for phones. */
function PhoneMenu({ links, isActive, close }: { links: { href: string; label: MessageKey }[]; isActive: (href: string) => boolean; close: () => void }) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const { user, status } = useSession();
  const row = "flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left font-medium hover:bg-surface-2";
  const heading = "px-4 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted";
  return (
    <nav aria-label="Phone menu">
      {user && (
        <div className="flex items-center gap-3 px-3 py-2">
          <Avatar src={user.avatarUrl} name={user.name} size={44} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{user.name}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
          </div>
        </div>
      )}
      {user && <NotificationBell inline />}
      <p className={heading}>{t("menu.browse")}</p>
      {links.map((l) => (
        <Link key={l.href} href={l.href} onNavigate={close} aria-current={isActive(l.href) ? "page" : undefined} className={cn(row, isActive(l.href) ? "bg-surface-2 text-fg" : "text-muted")}>
          {t(l.label)}
        </Link>
      ))}
      <Link href="/events" onNavigate={close} className={cn(row, "text-muted")}>
        <Search className="size-5" /> {t("nav.search")}
      </Link>
      {status !== "loading" && (
        <>
          <div className="mx-3 my-2 h-px bg-line" />
          {user ? (
            <>
              <p className={heading}>{t("menu.you")}</p>
              {accountItems(user, t)
                .filter((i) => i.show)
                .map((i) => (
                  <Link key={i.href} href={i.href} onNavigate={close} className={row}>
                    <i.icon className="size-5 text-muted" /> {i.label}
                  </Link>
                ))}
              <button
                onClick={() => {
                  close();
                  void session.signOut().then(() => router.push("/"));
                }}
                className={cn(row, "text-accent")}
              >
                <LogOut className="size-5" /> {t("menu.signOut")}
              </button>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-2 p-2">
              <LinkButton href="/login" variant="outline" onNavigate={close}>{t("nav.signIn")}</LinkButton>
              <LinkButton href="/register" onNavigate={close}>{t("nav.signUp")}</LinkButton>
            </div>
          )}
        </>
      )}
      <div className="mx-3 my-2 h-px bg-line" />
      <p className={heading}>{t("menu.settings")}</p>
      <div className="px-4 py-2">
        <p className="mb-2 flex items-center gap-3 font-medium">
          <Languages className="size-5 text-muted" /> {t("lang.choose")}
        </p>
        <div className="grid grid-cols-3 gap-1 rounded-2xl bg-surface-2 p-1" role="radiogroup" aria-label={t("lang.choose")}>
          {LANGS.map((l) => (
            <button
              key={l.id}
              role="radio"
              aria-checked={lang === l.id}
              lang={l.id}
              onClick={() => setLang(l.id)}
              className={cn("flex min-h-10 items-center justify-center gap-1 rounded-xl px-1.5 py-1.5 text-center text-[13px] font-semibold leading-tight", lang === l.id ? "bg-surface shadow" : "text-muted")}
            >
              {lang === l.id && <Check className="size-3.5 shrink-0 text-primary" />}
              <span>{l.label}</span>
            </button>
          ))}
        </div>
      </div>
      <ThemeSwitchRow label={t("menu.theme")} />
    </nav>
  );
}
