"use client";
import Link from "next/link";
import { useState } from "react";
import { MailCheck } from "lucide-react";
import { forgotPasswordSchema } from "@eventsphere/shared";
import { Button } from "@/components/ui/button";
import { Field, fieldErrors } from "./field";
import { HumanCheck } from "./human-check";
import { api, ApiRequestError } from "@/lib/api";
import { useT } from "@/lib/i18n";
export function ForgotForm() {
  const t = useT();
  const [token, setToken] = useState("");
  const [widget, setWidget] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [devLink, setDevLink] = useState<string | null>(null);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = forgotPasswordSchema.safeParse({ email: new FormData(e.currentTarget).get("email"), turnstileToken: token });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error.issues));
    setErrors({});
    setLoading(true);
    try {
      const res = await api<{ devResetUrl?: string }>("/auth/forgot-password", { method: "POST", json: parsed.data });
      setSentTo(parsed.data.email);
      setDevLink(res.devResetUrl ? new URL(res.devResetUrl).pathname + new URL(res.devResetUrl).search : null);
    } catch (err) {
      setErrors({ form: err instanceof ApiRequestError ? err.message : "Could not reach the server. Try again." });
    } finally {
      setLoading(false);
      setToken("");
      setWidget((w) => w + 1);
    }
  }
  if (sentTo) {
    return (
      <div className="text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-primary/10 text-primary">
          <MailCheck className="size-7" />
        </span>
        <p className="mt-4 text-sm text-muted">
          {t("forgot.sent", { email: sentTo })}
        </p>
        {devLink && (
          <Link href={devLink} className="mt-3 block text-xs text-muted underline">
            Development: email is off, open the reset link
          </Link>
        )}
        <Link href="/login" className="mt-5 inline-block text-sm font-semibold text-primary underline-offset-4 hover:underline">
          {t("forgot.backToSignIn")}
        </Link>
      </div>
    );
  }
  return (
    <>
      <form onSubmit={onSubmit} className="space-y-2.5" noValidate>
        <Field hideLabel label={t("auth.email")} name="email" type="email" autoComplete="email" placeholder={t("auth.email")} error={errors.email} />
        <div>
          <HumanCheck key={widget} onToken={setToken} />
          {errors.turnstileToken && <p className="text-xs text-accent">{errors.turnstileToken}</p>}
        </div>
        {errors.form && <p className="rounded-xl bg-accent/10 p-3 text-sm text-accent" role="alert">{errors.form}</p>}
        <Button type="submit" className="h-11 w-full rounded-xl" disabled={loading}>
          {loading ? t("forgot.sending") : t("forgot.submit")}
        </Button>
      </form>
      <p className="mt-4 text-center text-sm text-muted">
        {t("forgot.remembered")} <Link href="/login" className="font-semibold text-primary underline-offset-4 hover:underline">{t("nav.signIn")}</Link>
      </p>
    </>
  );
}
