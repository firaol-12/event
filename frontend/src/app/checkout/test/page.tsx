import type { Metadata } from "next";
import { Suspense } from "react";
import { RequireAuth } from "@/components/auth/require-auth";
import { TestCheckout } from "@/components/booking/test-checkout";

export const metadata: Metadata = { title: "Test checkout", robots: { index: false } };

export default function TestCheckoutPage() {
  return (
    <RequireAuth>
      <Suspense>
        <TestCheckout />
      </Suspense>
    </RequireAuth>
  );
}
