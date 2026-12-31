import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell, Underlined } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <AuthShell
      title="Create Account"
      subtitle="Book events in seconds, or apply to host your own"
      panelTitle={<>Join the crowd at every <Underlined>celebration.</Underlined></>}
      image="/hero/auth-register.jpg"
      imageAlt="A drummer in a purple hat at a street festival"
      panelText="Save your tickets in one place, get reminders before the doors open, and check in with a QR code."
    >
      <Suspense>
        <RegisterForm />
      </Suspense>
    </AuthShell>
  );
}
