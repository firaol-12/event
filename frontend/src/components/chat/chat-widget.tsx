"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bot, LifeBuoy, MessageCircle, RotateCcw, Send, X } from "lucide-react";
import type { AgentReply } from "@eventsphere/shared";
import { api, ApiRequestError } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/format";
import { useSession } from "@/lib/session";
import { preferencesAllowed, useConsent } from "@/lib/consent";
import { cn } from "@/lib/cn";

type Msg = { id: number; role: "user" | "assistant"; reply?: AgentReply; text?: string; resolved?: boolean };

const suggestions = ["Free tech events", "Something for kids", "Music in Addis", "My bookings"];
const MAX_KEPT = 40;
const greeting = (): Msg => ({
  id: 0,
  role: "assistant",
  reply: { kind: "text", text: "Hi, I'm your Elite Events assistant. Ask me to find events, check your bookings or cancel one." },
});
/** One history per account (and one for signed-out visitors), so a shared browser doesn't mix them. */
const storageKey = (userId: string | undefined) => `chat:${userId ?? "guest"}`;
function loadHistory(key: string): Msg[] {
  try {
    if (!preferencesAllowed()) return [greeting()];
    const raw = JSON.parse(localStorage.getItem(key) ?? "null") as Msg[] | null;
    if (!Array.isArray(raw) || !raw.length) return [greeting()];
    // A cancel question from an earlier visit may be out of date, so it can't be answered any more
    return raw.map((m) => (m.reply?.kind === "confirm-cancel" ? { ...m, resolved: true } : m));
  } catch {
    return [greeting()];
  }
}
/**
 * On phones the round button sits over whatever is at the bottom right of the screen.
 * Elements marked data-chat-avoid (like the slider's Prev / Next) hide it while they are under it;
 * it fades back in as soon as the page scrolls on.
 */
function useCovering() {
  const [covering, setCovering] = useState(false);
  useEffect(() => {
    let frame = 0;
    const check = () => {
      frame = 0;
      const zoneTop = window.innerHeight - 88; // the button's band: bottom-5 + 56px + a little air
      const hit = [...document.querySelectorAll<HTMLElement>("[data-chat-avoid]")].some((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.bottom > zoneTop && r.top < window.innerHeight && r.right > window.innerWidth - 88;
      });
      setCovering(hit);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // Pages stream in and route changes swap content, so re-check whenever the DOM changes
    const mo = new MutationObserver(schedule);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      mo.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return covering;
}

/** Remounts per account, so each one starts from its own saved history. */
export function ChatWidget() {
  const { user } = useSession();
  const key = storageKey(user?.id);
  return <ChatPanel key={key} storageKey={key} />;
}
function ChatPanel({ storageKey: key }: { storageKey: string }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  // On the server localStorage is missing and this returns the greeting; the panel is closed then anyway
  const [msgs, setMsgs] = useState<Msg[]>(() => loadHistory(key));
  const listRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(Math.max(0, ...msgs.map((m) => m.id)) + 1);
  const covering = useCovering();
  const keep = useConsent()?.preferences === true;
  useEffect(() => {
    // Chat history is a preference: kept only with consent
    if (!keep) return;
    try {
      localStorage.setItem(key, JSON.stringify(msgs.slice(-MAX_KEPT)));
    } catch {
      // storage full or blocked: the chat still works, it just isn't kept
    }
  }, [msgs, key, keep]);
  function clearHistory() {
    nextId.current = 1;
    setMsgs([greeting()]);
  }
  useLayoutEffect(() => () => setOpen(false), []);
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, typing]);

  function send(text: string) {
    const t = text.trim().slice(0, 500);
    if (!t || typing) return;
    setMsgs((m) => [...m, { id: nextId.current++, role: "user", text: t }]);
    setInput("");
    setTyping(true);
    // The API knows who is asking from the session cookie; the message carries no user id
    api<AgentReply>("/assistant", { method: "POST", json: { message: t } })
      .catch((err): AgentReply => ({
        kind: "text",
        text: err instanceof ApiRequestError && err.status === 429 ? "You're sending messages quickly. Try again in a minute." : "I can't reach the server right now. Try again in a moment.",
      }))
      .then((reply) => {
        setMsgs((m) => [...m, { id: nextId.current++, role: "assistant", reply }]);
        setTyping(false);
      });
  }

  // Cancelling only happens here, after the user taps "Yes", never from the assistant itself
  async function resolve(id: number, confirmed: boolean, bookingId: string) {
    setMsgs((m) => m.map((x) => (x.id === id ? { ...x, resolved: true } : x)));
    let text = "Okay, I left your booking as it is.";
    if (confirmed) {
      try {
        await api(`/bookings/${bookingId}/cancel`, { method: "POST" });
        text = "Done. Your booking is cancelled and the seats were released.";
      } catch (err) {
        text = err instanceof ApiRequestError ? `I couldn't cancel it: ${err.message}` : "I couldn't reach the server. Try again.";
      }
    }
    setMsgs((m) => [...m, { id: nextId.current++, role: "assistant", reply: { kind: "text", text } }]);
  }

  return (
    <>
      <motion.button
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "fixed bottom-5 right-5 z-[80] grid size-14 place-items-center rounded-full bg-primary text-primary-fg shadow-xl shadow-primary/30 transition-[opacity,scale] duration-200",
          covering && !open && "pointer-events-none scale-50 opacity-0",
        )}
        aria-hidden={covering && !open ? true : undefined}
        tabIndex={covering && !open ? -1 : undefined}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        aria-label={open ? "Close assistant" : "Open assistant"}
        aria-expanded={open}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={String(open)} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}>
            {open ? <X className="size-6" /> : <MessageCircle className="size-6" />}
          </motion.span>
        </AnimatePresence>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: "spring", damping: 26, stiffness: 300 }}
            className="fixed bottom-24 right-3 z-[80] flex h-[min(600px,calc(100dvh-8rem))] w-[calc(100vw-1.5rem)] max-w-sm origin-bottom-right flex-col overflow-hidden rounded-[1.75rem] border border-line bg-surface shadow-2xl sm:right-5"
            aria-label="Event assistant"
          >
            <header className="flex items-center gap-3 bg-gradient-to-r from-primary to-sky p-4 text-white">
              <span className="grid size-10 place-items-center rounded-full bg-white/20"><Bot className="size-5" /></span>
              <div className="flex-1">
                <p className="font-semibold">Elite assistant</p>
                <p className="text-xs text-white/80">Finds events and manages your bookings</p>
              </div>
              {msgs.length > 1 && (
                <button onClick={clearHistory} className="grid size-9 place-items-center rounded-full hover:bg-white/15" aria-label="Clear chat history" title="Clear chat history">
                  <RotateCcw className="size-4" />
                </button>
              )}
            </header>

            <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
              {msgs.map((m) => (
                <motion.div key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={m.role === "user" ? "flex justify-end" : "flex"}>
                  {m.role === "user" ? (
                    <p className="max-w-[80%] rounded-2xl rounded-br-md bg-primary px-4 py-2 text-sm text-primary-fg">{m.text}</p>
                  ) : (
                    <AssistantBubble msg={m} onResolve={resolve} />
                  )}
                </motion.div>
              ))}
              {typing && (
                <div className="flex w-16 gap-1 rounded-2xl bg-surface-2 px-4 py-3">
                  {[0, 1, 2].map((i) => (
                    <motion.span key={i} className="size-1.5 rounded-full bg-muted" animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.8, delay: i * 0.15 }} />
                  ))}
                </div>
              )}
            </div>

            <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-2">
              {suggestions.map((s) => (
                <button key={s} onClick={() => send(s)} className="shrink-0 rounded-full border border-line px-3 py-1.5 text-xs hover:border-primary hover:text-primary">{s}</button>
              ))}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex items-center gap-2 border-t border-line p-3">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about events…"
                maxLength={500}
                className="h-11 flex-1 rounded-full bg-surface-2 px-4 text-sm outline-none focus:ring-2 focus:ring-primary"
                aria-label="Message"
              />
              <button type="submit" disabled={!input.trim() || typing} className="grid size-11 place-items-center rounded-full bg-primary text-primary-fg disabled:opacity-40" aria-label="Send">
                <Send className="size-4" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}

function AssistantBubble({ msg, onResolve }: { msg: Msg; onResolve: (id: number, confirmed: boolean, bookingId: string) => void }) {
  const r = msg.reply!;
  return (
    <div className="max-w-[88%] space-y-2">
      <p className="rounded-2xl rounded-bl-md bg-surface-2 px-4 py-2 text-sm">{r.text}</p>
      {r.kind === "events" && r.events.map((e) => (
        <Link key={e.id} href={`/events/${e.id}`} className="flex items-center gap-3 rounded-2xl border border-line p-2 hover:border-primary">
          <span className="relative size-12 shrink-0 overflow-hidden rounded-xl"><Image src={e.coverUrl} alt="" fill sizes="48px" className="object-cover" /></span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{e.title}</span>
            <span className="text-xs text-muted">{formatDate(e.startsAt)} · {formatPrice(e.price, e.currency)}</span>
          </span>
        </Link>
      ))}
      {r.kind === "bookings" && r.bookings.map((b) => (
        <div key={b.id} className="rounded-2xl border border-line p-3 text-sm">
          <p className="font-semibold">{b.event.title}</p>
          <p className="text-xs text-muted">{b.quantity} ticket(s) · {b.status}</p>
        </div>
      ))}
      {r.kind === "confirm-cancel" && (
        <div className="rounded-2xl border border-line p-3 text-sm">
          <p className="font-semibold">{r.booking.event.title}</p>
          <p className="text-xs text-muted">{r.booking.quantity} ticket(s)</p>
          {!msg.resolved && (
            <div className="mt-3 flex gap-2">
              <button onClick={() => onResolve(msg.id, true, r.booking.id)} className="rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-white">Yes, cancel</button>
              <button onClick={() => onResolve(msg.id, false, r.booking.id)} className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold">No, keep it</button>
            </div>
          )}
        </div>
      )}
      {r.kind === "support" && (
        <p className="flex items-center gap-2 rounded-2xl bg-amber-400/15 px-3 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
          <LifeBuoy className="size-4" /> Support request {r.ticketId} created
        </p>
      )}
    </div>
  );
}
