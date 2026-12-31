import type { Metadata } from "next";
import { AuthShell, Underlined } from "@/components/auth/auth-shell";
import { ForgotForm } from "@/components/auth/forgot-form";
export const metadata: Metadata = { title: "Forgot password" };
export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Forgot your password?"
      subtitle="Enter your email and we'll send you a reset link"
      panelTitle={<>Back to the <Underlined>good seats</Underlined> in a minute.</>}
      image="/hero/auth-login.jpg"
      imageAlt="A girl waving a yellow flag at a street festival"
      panelText="The link in the email lets you choose a new password. It works once, for one hour."
    >
      <ForgotForm />
    </AuthShell>
  );
}
