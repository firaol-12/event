import type { Metadata } from "next";
import { T } from "@/lib/i18n";
import { AuthShell, Underlined } from "@/components/auth/auth-shell";
import { ForgotForm } from "@/components/auth/forgot-form";
export const metadata: Metadata = { title: "Forgot password" };
export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title={<T k="forgot.title" />}
      subtitle={<T k="forgot.subtitle" />}
      panelTitle={<><T k="forgot.panel1" /><Underlined><T k="forgot.panelU" /></Underlined><T k="forgot.panel2" /></>}
      image="/hero/auth-login.jpg"
      imageAlt="A girl waving a yellow flag at a street festival"
      panelText={<T k="forgot.panelText" />}
    >
      <ForgotForm />
    </AuthShell>
  );
}
