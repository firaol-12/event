"use client";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import { CalendarDays, CheckCircle2, Loader2, MapPin, PartyPopper, Ticket as TicketIcon, X } from "lucide-react";
import type { BookingView } from "@eventsphere/shared";
import { Button, LinkButton } from "@/components/ui/button";
import { api, ApiRequestError } from "@/lib/api";
import { useSession } from "@/lib/session";
import { formatLongDate, formatPrice, formatTime } from "@/lib/format";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n";

const statusStyle: Record<BookingView["status"], string> = {
  confirmed: "bg-green-500/15 text-green-600 dark:text-green-400",
  held: "bg-amber-400/20 text-amber-600 dark:text-amber-400",
  cancelled: "bg-fg/10 text-muted",
  expired: "bg-fg/10 text-muted",
};

export function TicketList() {
  const { user } = useSession();
  const t = useT();
  const params = useSearchParams();
  const newId = params.get("new");
  const sessionId = params.get("session_id");
  const [all, setAll] = useState<BookingView[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState<string | null>(null);
  const bookings = (all ?? []).filter((b) => b.status !== "expired");
  const pending = !!newId && all?.find((b) => b.id === newId)?.status === "held";

  const load = useCallback(
    () =>
      api<BookingView[]>("/bookings", { cache: "no-store" })
        .then((list) => {
          setAll(list);
          setError(null);
        })
        .catch((err) => setError(err instanceof ApiRequestError ? err.message : "Could not load your tickets")),
    [],
  );

  useEffect(() => {
    void load();
  }, [load]);

  // Back from Stripe: ask the API to check the session with Stripe, so we don't wait for the webhook
  useEffect(() => {
    if (!newId || !sessionId) return;
    api<BookingView>(`/bookings/${encodeURIComponent(newId)}/sync`, { method: "POST", json: { sessionId } })
      .then((b) => setAll((list) => list?.map((x) => (x.id === b.id ? b : x)) ?? list))
      .catch(() => undefined);
  }, [newId, sessionId]);
  // The webhook may still land a few seconds later; poll until it does
  useEffect(() => {
    if (!pending) return;
    let tries = 0;
    const t = setInterval(() => {
      if (++tries > 30) return clearInterval(t);
      void load();
    }, 2000);
    return () => clearInterval(t);
  }, [pending, load]);

  async function cancel(id: string) {
    setConfirmCancel(null);
    try {
      const updated = await api<BookingView>(`/bookings/${id}/cancel`, { method: "POST" });
      setAll((list) => list?.map((b) => (b.id === id ? updated : b)) ?? null);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Could not cancel the booking");
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 pt-28 sm:px-6">
      <AnimatePresence>
        {newId && bookings.some((b) => b.id === newId && b.status === "confirmed") && (
          <motion.div initial={{ opacity: 0, y: -10, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="mb-8 flex items-center gap-4 rounded-[2rem] bg-gradient-to-r from-primary to-sky p-6 text-white shadow-xl shadow-primary/20">
            <PartyPopper className="size-10 shrink-0" />
            <div>
              <p className="text-lg font-bold">{t("tickets.going")}</p>
              <p className="text-sm text-white/85">{t("tickets.sent", { email: user?.email ?? "" })}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <h1 className="text-3xl font-extrabold tracking-tight">{t("tickets.title")}</h1>
      <p className="mt-1 text-muted">{t("tickets.text")}</p>
      {error && <p className="mt-6 rounded-2xl bg-accent/10 p-3 text-sm text-accent" role="alert">{error}</p>}
      {pending && (
        <p className="mt-6 flex items-center gap-2 rounded-2xl bg-primary/10 p-4 text-sm font-medium text-primary" role="status">
          <Loader2 className="size-4 animate-spin" /> {t("tickets.waiting")}
        </p>
      )}

      {all === null && !error ? (
        <div className="mt-8 h-40 animate-pulse rounded-[2rem] bg-surface" />
      ) : bookings.length === 0 ? (
        <div className="mt-10 rounded-[2rem] bg-surface p-12 text-center">
          <TicketIcon className="mx-auto size-10 text-muted" />
          <p className="mt-4 font-semibold">{t("tickets.none")}</p>
          <LinkButton href="/events" className="mt-6">{t("tickets.find")}</LinkButton>
        </div>
      ) : (
        <ul className="mt-8 space-y-5">
          {bookings.map((b, i) => {
            const e = b.event;
            return (
              <motion.li
                key={b.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                className={cn("grid overflow-hidden rounded-[2rem] bg-surface shadow-sm sm:grid-cols-[1fr_auto]", b.id === newId && "ring-2 ring-primary")}
              >
                <div className="flex gap-4 p-5">
                  <div className="relative size-24 shrink-0 overflow-hidden rounded-2xl">
                    <Image src={e.coverUrl} alt="" fill sizes="96px" className="object-cover" />
                  </div>
                  <div className="min-w-0">
                    <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize", statusStyle[b.status])}>{b.status}</span>
                    <Link href={`/events/${e.id}`} className="mt-1.5 block font-bold hover:text-primary">{e.title}</Link>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-muted"><CalendarDays className="size-3.5" /> {formatLongDate(e.startsAt)} · {formatTime(e.startsAt)}</p>
                    <p className="flex items-center gap-1.5 text-xs text-muted"><MapPin className="size-3.5" /> {e.venue}</p>
                    <p className="mt-2 text-sm">{b.quantity} × ticket · <b>{formatPrice(b.amount, e.currency)}</b> <span className="text-xs uppercase text-muted">({b.provider})</span></p>
                    {b.status === "confirmed" && !b.ticket?.checkedInAt && (
                      <button onClick={() => setConfirmCancel(b.id)} className="mt-3 text-xs font-semibold text-accent hover:underline">{t("tickets.cancel")}</button>
                    )}
                    {b.status === "held" && !pending && <LinkButton href={`/events/${e.id}/book`} size="sm" className="mt-3">{t("tickets.again")}</LinkButton>}
                  </div>
                </div>
                {b.status === "confirmed" && b.ticket && (
                  <div className="relative flex flex-col items-center justify-center gap-2 border-t-2 border-dashed border-line p-5 sm:border-l-2 sm:border-t-0">
                    <span className="absolute -left-3 -top-3 hidden size-6 rounded-full bg-bg sm:block" />
                    <span className="absolute -bottom-3 -left-3 hidden size-6 rounded-full bg-bg sm:block" />
                    <div className="rounded-2xl bg-white p-3">
                      <QRCodeSVG value={b.ticket.qrToken} size={120} level="M" role="img" aria-label={`QR code for ${e.title}`} />
                    </div>
                    {b.ticket.checkedInAt ? (
                      <span className="flex items-center gap-1 text-xs font-semibold text-green-600 dark:text-green-400"><CheckCircle2 className="size-3.5" /> {t("tickets.checkedIn")}</span>
                    ) : (
                      <code className="max-w-[150px] truncate text-[10px] text-muted" title={b.ticket.qrToken}>{b.ticket.qrToken}</code>
                    )}
                  </div>
                )}
              </motion.li>
            );
          })}
        </ul>
      )}

      <AnimatePresence>
        {confirmCancel && (
          <motion.div className="fixed inset-0 z-[100] grid place-items-center bg-black/50 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-labelledby="cancel-title">
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="w-full max-w-sm rounded-[2rem] bg-surface p-6 text-center">
              <button onClick={() => setConfirmCancel(null)} className="float-right text-muted" aria-label="Close"><X className="size-5" /></button>
              <h2 id="cancel-title" className="text-lg font-bold">{t("tickets.cancelTitle")}</h2>
              <p className="mt-2 text-sm text-muted">{t("tickets.cancelText")}</p>
              <div className="mt-6 flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setConfirmCancel(null)}>{t("tickets.keep")}</Button>
                <Button variant="accent" className="flex-1" onClick={() => cancel(confirmCancel)}>{t("tickets.yesCancel")}</Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
