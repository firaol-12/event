"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { LayoutDashboard, ShieldCheck, User } from "lucide-react";
import { loginSchema, type Role, type SessionUser } from "@eventsphere/shared";
import { Button } from "@/components/ui/button";
import { Field, PasswordField, fieldErrors } from "./field";
import { HumanCheck } from "./human-check";
import { GoogleButton, OrDivider, googleError } from "./google-button";
import { api, ApiRequestError } from "@/lib/api";
import { session, useSession } from "@/lib/session";
import { safeNext } from "@/lib/safe-next";

const homeFor: Record<Role, string> = { customer: "/tickets", organizer: "/dashboard", admin: "/admin" };

const demos: { role: Role; icon: React.ElementType; label: string }[] = [
  { role: "customer", icon: User, label: "Customer" },
  { role: "organizer", icon: LayoutDashboard, label: "Organizer" },
  { role: "admin", icon: ShieldCheck, label: "Admin" },
];

const message = (err: unknown) => (err instanceof ApiRequestError ? err.message : "Could not reach the server. Try again.");

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  const fromGoogle = googleError(params.get("error"));
  const { demoLogin } = useSession();
  const [token, setToken] = useState("");
  // Turnstile tokens are single use, so the widget remounts after a failed attempt
  const [widget, setWidget] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [unverified, setUnverified] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function finish(role: Role) {
    router.push(safeNext(next, homeFor[role]));
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = loginSchema.safeParse({ email: fd.get("email"), password: fd.get("password"), turnstileToken: token });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error.issues));
    setErrors({});
    setUnverified(null);
    setLoading(true);
    try {
      const user = await api<SessionUser>("/auth/login", { method: "POST", json: parsed.data });
      session.signedIn(user);
      finish(user.role);
    } catch (err) {
      setLoading(false);
      setToken("");
      setWidget((w) => w + 1);
      if (err instanceof ApiRequestError && err.errorCode === "EMAIL_NOT_VERIFIED") setUnverified(parsed.data.email);
      setErrors({ form: message(err) });
    }
  }

  async function demo(role: Role) {
    setErrors({});
    try {
      const user = await session.demoLogin(role);
      finish(user.role);
    } catch (err) {
      setErrors({ form: message(err) });
    }
  }

  return (
    <>
      {fromGoogle && <p className="mb-4 rounded-xl bg-accent/10 p-3 text-sm text-accent" role="alert">{fromGoogle}</p>}
      <form onSubmit={onSubmit} className="space-y-3" noValidate>
        <Field hideLabel label="Email address" name="email" type="email" autoComplete="email" placeholder="Email address" error={errors.email} />
        <PasswordField hideLabel label="Password" name="password" autoComplete="current-password" placeholder="Password" error={errors.password} />
        <div className="pt-1">
          <HumanCheck key={widget} onToken={setToken} />
          {errors.turnstileToken && <p className="text-xs text-accent">{errors.turnstileToken}</p>}
        </div>
        {errors.form && (
          <p className="rounded-xl bg-accent/10 p-3 text-sm text-accent" role="alert">
            {errors.form}{" "}
            {unverified && (
              <Link href={`/verify-email?email=${encodeURIComponent(unverified)}`} className="font-semibold underline">
                Send the link again
              </Link>
            )}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full rounded-xl" disabled={loading}>
          {loading ? "Signing in…" : "Sign in"}
        </Button>
      </form>
      <OrDivider label="Or sign in with" />
      <GoogleButton label="Google" query={{ next: next ?? undefined }} />
      <p className="mt-6 text-center text-sm text-muted">
        Don&apos;t have an account? <Link href="/register" className="font-semibold text-primary underline-offset-4 hover:underline">Sign up</Link>
      </p>
      {demoLogin && (
        <div className="mt-6 rounded-2xl border border-dashed border-line p-3">
          <p className="text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Try a demo account</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {demos.map((d) => (
              <button
                key={d.role}
                onClick={() => demo(d.role)}
                className="flex flex-col items-center gap-1 rounded-xl bg-surface-2 p-2.5 text-xs font-semibold transition hover:bg-primary hover:text-primary-fg"
              >
                <d.icon className="size-4" /> {d.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
