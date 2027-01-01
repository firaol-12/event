"use client";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, MailX, XCircle } from "lucide-react";
import { LinkButton } from "@/components/ui/button";
import { TicketFrame } from "@/components/ui/ticket-frame";
import { api, ApiRequestError } from "@/lib/api";
import { useT } from "@/lib/i18n";
/** Opened from the newsletter emails: ?confirm=<token> or ?unsubscribe=<token>. */
export function NewsletterLink() {
  const params = useSearchParams();
  const t = useT();
  const confirm = params.get("confirm");
  const token = confirm ?? params.get("unsubscribe");
  const action = confirm ? "confirm" : "unsubscribe";
  const [state, setState] = useState<{ email?: string; error?: string }>({});
  const sent = useRef(false);
  useEffect(() => {
    // Single-use tokens: send once even if React runs the effect twice in development
    if (!token || sent.current) return;
    sent.current = true;
    api<{ email: string }>(`/newsletter/${action}`, { method: "POST", json: { token } })
      .then((r) => setState({ email: r.email }))
      .catch((err) => setState({ error: err instanceof ApiRequestError ? err.message : "Could not reach the server. Try again." }));
  }, [token, action]);
  const error = !token ? t("news.failed") : state.error;
  const done = !!state.email;
  const Icon = error ? XCircle : !done ? Loader2 : action === "confirm" ? CheckCircle2 : MailX;
  return (
    <div className="mx-auto max-w-md px-4 pt-32">
      <TicketFrame
        topHeight={96}
        top={
          <div className="grid h-full place-items-center bg-primary/10">
            <Icon className={error ? "size-10 text-accent" : !done ? "size-10 animate-spin text-primary" : "size-10 text-primary"} />
          </div>
        }
        bodyClassName="p-7 pt-5 text-center"
      >
        <div aria-live="polite">
        <h1 className="font-display text-3xl leading-tight">
          {error ? t("news.failed") : !done ? t(action === "confirm" ? "news.confirming" : "news.unsubscribing") : t(action === "confirm" ? "news.confirmed" : "news.unsubscribed")}
        </h1>
        {(error || done) && (
          <p className="mt-2 text-sm text-muted">
            {error ?? t(action === "confirm" ? "news.confirmedText" : "news.unsubscribedText", { email: state.email! })}
          </p>
        )}
        </div>
        {(error || done) && <LinkButton href="/events" className="mt-6">{t("news.browse")}</LinkButton>}
      </TicketFrame>
    </div>
  );
}
