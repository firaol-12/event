import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/require-auth";
import { AdminPanel } from "@/components/dashboard/admin-panel";

export const metadata: Metadata = { title: "Admin" };

export default function AdminPage() {
  return (
    <RequireAuth roles={["admin"]}>
      <AdminPanel />
    </RequireAuth>
  );
}
