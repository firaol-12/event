"use client";
import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, Loader2, Mail, Send } from "lucide-react";
import { newsletterSubscribeSchema } from "@eventsphere/shared";
import { api, ApiRequestError } from "@/lib/api";
import { useLang, useT } from "@/lib/i18n";
/** Footer newsletter sign-up in a horizontal ticket. Double opt-in: the emailed link confirms it. */
export function NewsletterForm() {
  const t = useT();
  const lang = useLang();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [devLink, setDevLink] = useState<string | null>(null);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = newsletterSubscribeSchema.safeParse({ email: email.trim(), lang });
    if (!parsed.success) return setError(t("news.invalid"));
    setError(null);
    setBusy(true);
    try {
      const res = await api<{ devConfirmUrl?: string }>("/newsletter/subscribe", { method: "POST", json: parsed.data });
      setSentTo(parsed.data.email);
      setDevLink(res.devConfirmUrl ? new URL(res.devConfirmUrl).pathname + new URL(res.devConfirmUrl).search : null);
      setEmail("");
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Could not reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    // Horizontal ticket: an icon stub on the left, notches at the tear line
    <section aria-labelledby="news-title" className="flex items-stretch rounded-3xl bg-primary/10 ticket-h [--cut:84px] [--r:12px]">
      <span className="hidden w-[84px] shrink-0 place-items-center sm:grid">
        <span className="grid size-12 place-items-center rounded-2xl bg-primary text-primary-fg">
          <Mail className="size-6" />
        </span>
      </span>
      <span className="my-4 hidden border-l-2 border-dashed border-primary/30 sm:block" aria-hidden />
      <div className="flex min-w-0 flex-1 flex-col gap-4 p-5 sm:p-6 lg:flex-row lg:items-center lg:gap-8">
        <div className="min-w-0 lg:max-w-sm">
          <h2 id="news-title" className="font-display text-2xl leading-tight">{t("news.title")}</h2>
          <p className="mt-1 text-sm text-muted">{t("news.text")}</p>
        </div>
        <div className="min-w-0 flex-1">
          {sentTo ? (
            <div role="status">
              <p className="flex items-start gap-2 text-sm font-medium">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-green-600 dark:text-green-400" />
                {t("news.sent", { email: sentTo })}
              </p>
              {devLink && (
                <Link href={devLink} className="mt-2 block text-xs text-muted underline">{t("news.dev")}</Link>
              )}
              <button onClick={() => setSentTo(null)} className="mt-2 text-xs font-semibold text-primary hover:underline">{t("news.again")}</button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="flex flex-col gap-2 sm:flex-row">
              <label htmlFor="news-email" className="sr-only">{t("news.email")}</label>
              <input
                id="news-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t("news.email")}
                aria-invalid={!!error}
                aria-describedby={error ? "news-error" : undefined}
                className="h-11 w-full min-w-0 shrink-0 rounded-full border border-transparent bg-surface px-5 sm:w-auto sm:flex-1 text-sm outline-none transition placeholder:text-muted focus:border-primary"
              />
              <button
                type="submit"
                disabled={busy}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-fg transition hover:brightness-110 disabled:opacity-60"
              >
                {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} {busy ? t("news.sending") : t("news.submit")}
              </button>
            </form>
          )}
          {error && <p id="news-error" className="mt-2 text-xs text-accent" role="alert">{error}</p>}
        </div>
      </div>
    </section>
  );
}
