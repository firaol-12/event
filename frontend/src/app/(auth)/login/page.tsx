import type { Metadata } from "next";
import { Suspense } from "react";
import { T } from "@/lib/i18n";
import { AuthShell, Underlined } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <AuthShell
      title={<T k="login.title" />}
      subtitle={<T k="login.subtitle" />}
      panelTitle={<><T k="login.panel1" /><Underlined><T k="login.panelU" /></Underlined><T k="login.panel2" /></>}
      image="/hero/auth-login.jpg"
      imageAlt="A girl waving a yellow flag at a street festival"
      panelText={<T k="login.panelText" />}
    >
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
