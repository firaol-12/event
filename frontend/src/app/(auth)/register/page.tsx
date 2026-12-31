import type { Metadata } from "next";
import { Suspense } from "react";
import { T } from "@/lib/i18n";
import { AuthShell, Underlined } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <AuthShell
      title={<T k="reg.title" />}
      subtitle={<T k="reg.subtitle" />}
      panelTitle={<><T k="reg.panel1" /><Underlined><T k="reg.panelU" /></Underlined><T k="reg.panel2" /></>}
      image="/hero/auth-register.jpg"
      imageAlt="A drummer in a purple hat at a street festival"
      panelText={<T k="reg.panelText" />}
    >
      <Suspense>
        <RegisterForm />
      </Suspense>
    </AuthShell>
  );
}
