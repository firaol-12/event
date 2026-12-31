import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell, Underlined } from "@/components/auth/auth-shell";
import { ResetForm } from "@/components/auth/reset-form";
export const metadata: Metadata = { title: "Choose a new password" };
export default function ResetPasswordPage() {
  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Pick something you don't use on other sites"
      panelTitle={<>Your tickets are <Underlined>waiting</Underlined> for you.</>}
      image="/hero/auth-register.jpg"
      imageAlt="A crowd at a festival"
      panelText="After saving, you are signed in here and signed out everywhere else."
    >
      <Suspense>
        <ResetForm />
      </Suspense>
    </AuthShell>
  );
}
