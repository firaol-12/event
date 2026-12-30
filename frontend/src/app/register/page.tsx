import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <AuthShell title="Create your account" subtitle="Book events in seconds, or apply to host your own.">
      <Suspense>
        <RegisterForm />
      </Suspense>
    </AuthShell>
  );
}
