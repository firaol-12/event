"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { LayoutDashboard, ShieldCheck, User } from "lucide-react";
import { loginSchema, type Role } from "@eventsphere/shared";
import { Button } from "@/components/ui/button";
import { Field, fieldErrors } from "./field";
import { HumanCheck } from "./human-check";
import { DEMO_ACCOUNTS, actions } from "@/lib/store";
import { safeNext } from "@/lib/safe-next";

const homeFor: Record<Role, string> = { customer: "/tickets", organizer: "/dashboard", admin: "/admin" };

export function LoginForm() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const [token, setToken] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  function finish(role: Role) {
    router.push(safeNext(next, homeFor[role]));
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = loginSchema.safeParse({ email: fd.get("email"), password: fd.get("password"), turnstileToken: token });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error.issues));
    setErrors({});
    setLoading(true);
    // TODO(phase 1 API): POST /auth/login { email, password, turnstileToken } -> httpOnly cookie
    const demo = Object.values(DEMO_ACCOUNTS).find((a) => a.email === parsed.data.email.toLowerCase());
    const user = demo ?? {
      ...DEMO_ACCOUNTS.customer,
      id: `user-${parsed.data.email}`,
      email: parsed.data.email,
      name: parsed.data.email.split("@")[0],
    };
    setTimeout(() => {
      actions.signIn(user);
      finish(user.role);
    }, 500);
  }

  const demos: { role: Role; icon: React.ElementType; label: string }[] = [
    { role: "customer", icon: User, label: "Customer" },
    { role: "organizer", icon: LayoutDashboard, label: "Organizer" },
    { role: "admin", icon: ShieldCheck, label: "Admin" },
  ];

  return (
    <>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="Email" name="email" type="email" autoComplete="email" placeholder="you@example.com" error={errors.email} />
        <Field label="Password" name="password" type="password" autoComplete="current-password" placeholder="••••••••" error={errors.password} />
        <HumanCheck onToken={setToken} />
        {errors.turnstileToken && <p className="text-xs text-accent">{errors.turnstileToken}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading ? "Signing in…" : "Sign in"}
        </Button>
      </form>
      <p className="mt-4 text-center text-sm text-muted">
        New here? <Link href="/register" className="font-semibold text-primary">Create an account</Link>
      </p>

      <div className="mt-8 rounded-3xl border border-dashed border-line p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Demo accounts (fake data)</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {demos.map((d) => (
            <button
              key={d.role}
              onClick={() => { actions.signIn(DEMO_ACCOUNTS[d.role]); finish(d.role); }}
              className="flex flex-col items-center gap-1 rounded-2xl bg-surface-2 p-3 text-xs font-semibold transition hover:bg-primary hover:text-primary-fg"
            >
              <d.icon className="size-5" /> {d.label}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
