"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import Link from "next/link";
import { ArrowLeft, Loader2, MailCheck, XCircle } from "lucide-react";
import type { SessionUser } from "@eventsphere/shared";
import { Button } from "@/components/ui/button";
import { api, ApiRequestError } from "@/lib/api";
import { session } from "@/lib/session";

const homeFor = { customer: "/events", organizer: "/dashboard", admin: "/admin" } as const;

/** Two modes: ?token=... confirms the email; otherwise it asks the user to check their inbox. */
export function VerifyEmail() {
  const params = useSearchParams();
  const token = params.get("token");
  return token ? <ConfirmToken token={token} change={params.get("change") === "1"} /> : <CheckInbox />;
}

function ConfirmToken({ token, change }: { token: string; change: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const sent = useRef(false);

  useEffect(() => {
    // The token is single use, so make sure it is only sent once (React may run effects twice in dev)
    if (sent.current) return;
    sent.current = true;
    // A new-address link from account settings, or the first verification after sign-up
    api<SessionUser>(change ? "/account/email/confirm" : "/auth/verify-email", { method: "POST", json: { token } })
      .then((user) => {
        session.signedIn(user);
        router.replace(change ? "/account" : homeFor[user.role]);
      })
      .catch((err) => setError(err instanceof ApiRequestError ? err.message : "Could not reach the server. Try again."));
  }, [token, change, router]);

  return (
    <Card>
      {error ? (
        <>
          <span className="mx-auto grid size-16 place-items-center rounded-full bg-accent/10 text-accent">
            <XCircle className="size-8" />
          </span>
          <h1 className="mt-5 text-2xl font-bold">We couldn&apos;t confirm your email</h1>
          <p className="mt-2 text-sm text-muted">{error}</p>
          <Button className="mt-6 w-full" variant="outline" onClick={() => router.push(change ? "/account" : "/verify-email")}>
            {change ? "Back to account settings" : "Get a new link"}
          </Button>
        </>
      ) : (
        <>
          <Loader2 className="mx-auto size-10 animate-spin text-primary" />
          <h1 className="mt-5 text-2xl font-bold">Confirming your email…</h1>
        </>
      )}
    </Card>
  );
}

function CheckInbox() {
  const params = useSearchParams();
  const [email, setEmail] = useState(params.get("email") ?? "");
  const organizer = params.get("type") === "organizer";
  const devLink = safeVerifyLink(params.get("dev"));
  const [wait, setWait] = useState(params.get("email") ? 30 : 0);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function resend() {
    setNote(null);
    try {
      await api("/auth/resend-verification", { method: "POST", json: { email } });
      setNote("If that address has an unconfirmed account, a new link is on its way.");
      setWait(30);
    } catch (err) {
      setNote(err instanceof ApiRequestError ? err.message : "Could not reach the server. Try again.");
    }
  }

  return (
    <Card>
      <motion.span
        initial={{ scale: 0, rotate: -20 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", delay: 0.15 }}
        className="mx-auto grid size-16 place-items-center rounded-full bg-primary/10 text-primary"
      >
        <MailCheck className="size-8" />
      </motion.span>
      <h1 className="mt-5 text-2xl font-bold">Check your email</h1>
      <p className="mt-2 text-sm text-muted">
        {params.get("email") ? (
          <>
            We sent a verification link to <b className="text-fg">{params.get("email")}</b>. Click it to activate your account.
          </>
        ) : (
          "Enter your email and we'll send a new verification link."
        )}
      </p>
      {organizer && (
        <p className="mt-3 rounded-2xl bg-amber-400/15 p-3 text-xs text-amber-700 dark:text-amber-300">
          After verifying, your organizer account waits for admin approval before you can publish events.
        </p>
      )}
      {!params.get("email") && (
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          aria-label="Email"
          className="mt-5 h-12 w-full rounded-2xl bg-surface-2 px-4 text-sm outline-none focus:ring-2 focus:ring-primary"
        />
      )}
      <Button variant="outline" className="mt-5 w-full" disabled={wait > 0 || !email.includes("@")} onClick={resend}>
        {wait > 0 ? `Resend in ${wait}s` : "Resend email"}
      </Button>
      {note && <p className="mt-3 text-xs text-muted">{note}</p>}
      {devLink && (
        <a href={devLink} className="mt-4 block text-xs text-muted underline">
          Development: email is off, open the verification link
        </a>
      )}
    </Card>
  );
}

/** The dev link comes from the URL, so only accept our own /verify-email page (no javascript: or other sites). */
function safeVerifyLink(raw: string | null) {
  if (!raw || typeof window === "undefined") return null;
  try {
    const url = new URL(raw, window.location.origin);
    return url.origin === window.location.origin && url.pathname === "/verify-email" && url.searchParams.has("token")
      ? `${url.pathname}${url.search}`
      : null;
  } catch {
    return null;
  }
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-8">
      <Link href="/" className="mb-4 inline-flex w-fit items-center gap-1.5 text-sm font-medium text-muted hover:text-fg">
        <ArrowLeft className="size-4" /> Back to home
      </Link>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="rounded-[2rem] bg-surface p-10 text-center shadow-sm">
        {children}
      </motion.div>
    </div>
  );
}
