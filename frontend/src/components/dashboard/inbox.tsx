"use client";
import { useEffect, useState } from "react";
import { Mail, MailOpen, Reply } from "lucide-react";
import type { OrganizerMessage } from "@eventsphere/shared";
import { api, ApiRequestError } from "@/lib/api";
import { formatDate, formatTime } from "@/lib/format";
import { cn } from "@/lib/cn";
/** Messages people sent from the organizer's public page. Replies go by email. */
export function Inbox() {
  const [messages, setMessages] = useState<OrganizerMessage[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  useEffect(() => {
    api<OrganizerMessage[]>("/organizer/messages", { cache: "no-store" })
      .then(setMessages)
      .catch((err) => setError(err instanceof ApiRequestError ? err.message : "Could not load your messages"));
  }, []);
  function open(m: OrganizerMessage) {
    setOpenId((id) => (id === m.id ? null : m.id));
    if (m.read) return;
    setMessages((list) => list?.map((x) => (x.id === m.id ? { ...x, read: true } : x)) ?? null);
    void api(`/organizer/messages/${m.id}/read`, { method: "POST" }).catch(() => undefined);
  }
  const unread = messages?.filter((m) => !m.read).length ?? 0;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Messages</h1>
        <p className="mt-1 text-sm text-muted">{messages ? `${unread} unread` : "Questions from people who visited your page"}</p>
      </div>
      {error && <p className="rounded-2xl bg-accent/10 p-3 text-sm text-accent" role="alert">{error}</p>}
      {!messages && !error && <div className="h-64 animate-pulse rounded-3xl bg-surface" />}
      {messages?.length === 0 && (
        <div className="rounded-3xl bg-surface p-10 text-center text-sm text-muted shadow-sm">
          <Mail className="mx-auto mb-3 size-8" /> No messages yet. They show up here when someone presses Message on your page.
        </div>
      )}
      {!!messages?.length && (
        <ul className="overflow-hidden rounded-3xl bg-surface shadow-sm">
          {messages.map((m) => (
            <li key={m.id} className="border-t border-line first:border-t-0">
              <button onClick={() => open(m)} aria-expanded={openId === m.id} className="flex w-full items-start gap-3 px-5 py-4 text-left hover:bg-surface-2">
                <span className={cn("mt-0.5 grid size-9 shrink-0 place-items-center rounded-full", m.read ? "bg-surface-2 text-muted" : "bg-primary/15 text-primary")}>
                  {m.read ? <MailOpen className="size-4" /> : <Mail className="size-4" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className={cn("truncate text-sm", !m.read && "font-bold")}>{m.senderName}</span>
                    <span className="shrink-0 text-xs text-muted">{formatDate(m.createdAt)}, {formatTime(m.createdAt)}</span>
                  </span>
                  <span className={cn("mt-0.5 block text-sm text-muted", openId !== m.id && "truncate")}>{m.body}</span>
                </span>
              </button>
              {openId === m.id && (
                <div className="px-5 pb-4 pl-[68px]">
                  <a
                    href={`mailto:${m.senderEmail}?subject=${encodeURIComponent("Re: your message on Elite Events")}`}
                    className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-fg"
                  >
                    <Reply className="size-3.5" /> Reply to {m.senderEmail}
                  </a>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
