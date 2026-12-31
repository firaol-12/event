"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, Loader2, Send, X } from "lucide-react";
import { organizerMessageSchema } from "@eventsphere/shared";
import { Button } from "@/components/ui/button";
import { api, ApiRequestError } from "@/lib/api";
import { useSession } from "@/lib/session";
/** "Message" button plus the dialog that sends a note to the organizer's dashboard inbox. */
export function MessageButton({ organizerId, organizerName, className }: { organizerId: string; organizerName: string; className?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useSession();
  const [open, setOpen] = useState(false);
  if (user?.organizerId === organizerId) return null;
  return (
    <>
      <button
        className={className}
        onClick={() => (user ? setOpen(true) : router.push(`/login?next=${encodeURIComponent(pathname)}`))}
      >
        Message
      </button>
      <AnimatePresence>{open && <MessageDialog organizerId={organizerId} organizerName={organizerName} onClose={() => setOpen(false)} />}</AnimatePresence>
    </>
  );
}
function MessageDialog({ organizerId, organizerName, onClose }: { organizerId: string; organizerName: string; onClose: () => void }) {
  const { user } = useSession();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    box.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = organizerMessageSchema.safeParse({ body: box.current?.value });
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setError(null);
    setBusy(true);
    try {
      await api(`/organizers/${encodeURIComponent(organizerId)}/messages`, { method: "POST", json: parsed.data });
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Could not send. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <motion.div className="fixed inset-0 z-[90] grid place-items-end bg-black/50 p-3 sm:place-items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="msg-title"
        initial={{ y: 30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 30, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl bg-surface p-6 text-left text-fg shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="msg-title" className="text-lg font-bold">Message {organizerName}</h2>
            <p className="text-xs text-muted">They see your name and email ({user?.email}) and can reply by email.</p>
          </div>
          <button onClick={onClose} className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-surface-2" aria-label="Close">
            <X className="size-4" />
          </button>
        </div>
        {sent ? (
          <div className="py-8 text-center">
            <CheckCircle2 className="mx-auto size-10 text-green-500" />
            <p className="mt-3 font-semibold">Message sent</p>
            <Button className="mt-5" variant="outline" onClick={onClose}>Close</Button>
          </div>
        ) : (
          <form onSubmit={send} className="mt-4 space-y-3" noValidate>
            <label htmlFor="msg-body" className="sr-only">Your message</label>
            <textarea id="msg-body" ref={box} rows={5} maxLength={2000} placeholder="Ask about tickets, access, groups…" className="w-full rounded-2xl border border-transparent bg-surface-2 p-4 text-sm outline-none focus:border-primary" />
            {error && <p className="text-xs text-accent" role="alert">{error}</p>}
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Send message
            </Button>
          </form>
        )}
      </motion.div>
    </motion.div>
  );
}
