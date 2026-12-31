import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell, Underlined } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <AuthShell
      title="Welcome Back"
      subtitle="Please sign in to your account"
      panelTitle={<>Your next event is <Underlined>one ticket</Underlined> away.</>}
      image="/hero/auth-login.jpg"
      imageAlt="A girl waving a yellow flag at a street festival"
      panelText="Find concerts, festivals and meetups across Ethiopia, check the details and book your seat in a minute."
    >
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
