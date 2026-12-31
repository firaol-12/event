/** Sign-in, registration and email verification: no navbar, footer or assistant. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <main className="flex flex-1 flex-col">{children}</main>;
}
