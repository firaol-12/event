"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bell, CalendarPlus, CheckCheck, Clock, Mail, ReceiptText, ShieldCheck, Ticket } from "lucide-react";
import type { NotificationItem, NotificationKind, NotificationList } from "@eventsphere/shared";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n";
const POLL_MS = 45_000;
const icons: Record<NotificationKind, React.ElementType> = {
  booking: Ticket,
  refund: ReceiptText,
  event: CalendarPlus,
  message: Mail,
  reminder: Clock,
  account: ShieldCheck,
};
function ago(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86_400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86_400)} d ago`;
}
/** The navbar bell: unread count from the API, refreshed every 45 s while the tab is visible. */
export function NotificationBell() {
  const [data, setData] = useState<NotificationList | null>(null);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const t = useT();
  const load = useCallback(() => {
    api<NotificationList>("/notifications", { cache: "no-store" }).then(setData).catch(() => undefined);
  }, []);
  useEffect(() => {
    load();
    const t = setInterval(() => document.visibilityState === "visible" && load(), POLL_MS);
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(t);
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  function markRead(n: NotificationItem) {
    setOpen(false);
    if (n.read) return;
    setData((d) => d && { unread: Math.max(0, d.unread - 1), items: d.items.map((x) => (x.id === n.id ? { ...x, read: true } : x)) });
    void api(`/notifications/${n.id}/read`, { method: "POST" }).catch(() => undefined);
  }
  function markAll() {
    setData((d) => d && { unread: 0, items: d.items.map((x) => ({ ...x, read: true })) });
    void api("/notifications/read", { method: "POST" }).catch(() => undefined);
  }
  const unread = data?.unread ?? 0;
  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => {
          setOpen((o) => !o);
          if (!open) load();
        }}
        className="relative grid size-9 place-items-center rounded-full hover:bg-surface-2"
        aria-label={unread ? `${t("bell.title")} (${unread})` : t("bell.title")}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <Bell className="size-[18px]" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-accent px-1 text-[10px] font-bold leading-none text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label={t("bell.title")}
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            // On phones the panel is pinned to the screen edges so it never runs off screen
            className="fixed inset-x-3 top-20 origin-top rounded-2xl border border-line bg-surface shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-80 sm:origin-top-right"
          >
            <div className="flex items-center justify-between px-4 pb-2 pt-3">
              <p className="text-sm font-bold">{t("bell.title")}</p>
              {unread > 0 && (
                <button onClick={markAll} className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                  <CheckCheck className="size-3.5" /> {t("bell.markAll")}
                </button>
              )}
            </div>
            <ul className="max-h-[min(420px,calc(100dvh-8rem))] overflow-y-auto p-1.5 pt-0">
              {!data && <li className="m-2 h-14 animate-pulse rounded-xl bg-surface-2" />}
              {data?.items.length === 0 && <li className="px-3 py-8 text-center text-sm text-muted">{t("bell.empty")}</li>}
              {data?.items.map((n) => {
                const Icon = icons[n.kind];
                const inner = (
                  <>
                    <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", n.read ? "bg-surface-2 text-muted" : "bg-primary/15 text-primary")}>
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("block text-sm leading-snug", !n.read && "font-semibold")}>{n.title}</span>
                      {n.body && <span className="mt-0.5 line-clamp-2 block text-xs text-muted">{n.body}</span>}
                      <span className="mt-1 block text-[11px] text-muted">{ago(n.createdAt)}</span>
                    </span>
                    {!n.read && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-accent" aria-label="Unread" />}
                  </>
                );
                const cls = "flex w-full items-start gap-3 rounded-xl px-2.5 py-2.5 text-left hover:bg-surface-2";
                return (
                  <li key={n.id}>
                    {n.link ? (
                      <Link href={n.link} onClick={() => markRead(n)} className={cls}>{inner}</Link>
                    ) : (
                      <button onClick={() => markRead(n)} className={cls}>{inner}</button>
                    )}
                  </li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
