import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/require-auth";
import { AccountSettings } from "@/components/account/account-settings";
export const metadata: Metadata = { title: "Account settings" };
export default function AccountPage() {
  return (
    <RequireAuth>
      <AccountSettings />
    </RequireAuth>
  );
}
