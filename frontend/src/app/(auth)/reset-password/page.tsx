import type { Metadata } from "next";
import { Suspense } from "react";
import { T } from "@/lib/i18n";
import { AuthShell, Underlined } from "@/components/auth/auth-shell";
import { ResetForm } from "@/components/auth/reset-form";
export const metadata: Metadata = { title: "Choose a new password" };
export default function ResetPasswordPage() {
  return (
    <AuthShell
      title={<T k="reset.title" />}
      subtitle={<T k="reset.subtitle" />}
      panelTitle={<><T k="reset.panel1" /><Underlined><T k="reset.panelU" /></Underlined><T k="reset.panel2" /></>}
      image="/hero/auth-register.jpg"
      imageAlt="A crowd at a festival"
      panelText={<T k="reset.panelText" />}
    >
      <Suspense>
        <ResetForm />
      </Suspense>
    </AuthShell>
  );
}
