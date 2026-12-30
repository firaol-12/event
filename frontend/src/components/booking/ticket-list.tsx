"use client";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import { CalendarDays, CheckCircle2, MapPin, PartyPopper, Ticket as TicketIcon, X } from "lucide-react";
import { Button, LinkButton } from "@/components/ui/button";
import { getEvent } from "@/lib/data";
import { actions, useDemoStore, type DemoBooking } from "@/lib/store";
import { formatLongDate, formatPrice, formatTime } from "@/lib/format";
import { cn } from "@/lib/cn";

const statusStyle: Record<DemoBooking["status"], string> = {
  confirmed: "bg-green-500/15 text-green-600 dark:text-green-400",
  held: "bg-amber-400/20 text-amber-600 dark:text-amber-400",
  cancelled: "bg-fg/10 text-muted",
  expired: "bg-fg/10 text-muted",
};

export function TicketList() {
  const user = useDemoStore((s) => s.user);
  const bookings = useDemoStore((s) => s.bookings).filter((b) => b.userId === user?.id && b.status !== "expired");
  const newId = useSearchParams().get("new");
  const [confirmCancel, setConfirmCancel] = useState<string | null>(null);

  return (
    <div className="mx-auto max-w-4xl px-4 pt-28 sm:px-6">
      <AnimatePresence>
        {newId && bookings.some((b) => b.id === newId && b.status === "confirmed") && (
          <motion.div initial={{ opacity: 0, y: -10, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="mb-8 flex items-center gap-4 rounded-[2rem] bg-gradient-to-r from-primary to-sky p-6 text-white shadow-xl shadow-primary/20">
            <PartyPopper className="size-10 shrink-0" />
            <div>
              <p className="text-lg font-bold">You&apos;re going!</p>
              <p className="text-sm text-white/85">Your ticket is below. A copy has been sent to {user?.email}.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <h1 className="text-3xl font-extrabold tracking-tight">My tickets</h1>
      <p className="mt-1 text-muted">Show the QR code at the entrance.</p>

      {bookings.length === 0 ? (
        <div className="mt-10 rounded-[2rem] bg-surface p-12 text-center">
          <TicketIcon className="mx-auto size-10 text-muted" />
          <p className="mt-4 font-semibold">No tickets yet</p>
          <LinkButton href="/events" className="mt-6">Find an event</LinkButton>
        </div>
      ) : (
        <ul className="mt-8 space-y-5">
          {bookings.map((b, i) => {
            const e = getEvent(b.eventId);
            if (!e) return null;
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
                    <p className="flex items-center gap-1.5 text-xs text-muted"><MapPin className="size-3.5" /> {e.location.venue}</p>
                    <p className="mt-2 text-sm">{b.quantity} × ticket · <b>{formatPrice(b.amount, e.currency)}</b> <span className="text-xs uppercase text-muted">({b.provider})</span></p>
                    {b.status === "confirmed" && !b.ticket?.checkedInAt && (
                      <button onClick={() => setConfirmCancel(b.id)} className="mt-3 text-xs font-semibold text-accent hover:underline">Cancel booking</button>
                    )}
                    {b.status === "held" && <LinkButton href={`/events/${e.id}/book`} size="sm" className="mt-3">Book again</LinkButton>}
                  </div>
                </div>
                {b.status === "confirmed" && b.ticket && (
                  <div className="relative flex flex-col items-center justify-center gap-2 border-t-2 border-dashed border-line p-5 sm:border-l-2 sm:border-t-0">
                    <span className="absolute -left-3 -top-3 hidden size-6 rounded-full bg-bg sm:block" />
                    <span className="absolute -bottom-3 -left-3 hidden size-6 rounded-full bg-bg sm:block" />
                    <div className="rounded-2xl bg-white p-3">
                      <QRCodeSVG value={b.ticket.qrToken} size={120} level="M" />
                    </div>
                    {b.ticket.checkedInAt ? (
                      <span className="flex items-center gap-1 text-xs font-semibold text-green-600 dark:text-green-400"><CheckCircle2 className="size-3.5" /> Checked in</span>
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
              <h2 id="cancel-title" className="text-lg font-bold">Cancel this booking?</h2>
              <p className="mt-2 text-sm text-muted">Your seats will be released. Paid bookings are refunded to the original payment method.</p>
              <div className="mt-6 flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setConfirmCancel(null)}>Keep it</Button>
                <Button variant="accent" className="flex-1" onClick={() => { actions.cancelBooking(confirmCancel); setConfirmCancel(null); }}>Yes, cancel</Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
