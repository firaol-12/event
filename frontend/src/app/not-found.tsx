import { LinkButton } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto mt-40 max-w-md px-6 text-center">
      <p className="text-7xl font-black text-primary">404</p>
      <h1 className="mt-4 text-2xl font-bold">This page left the venue</h1>
      <p className="mt-2 text-muted">The event or page you are looking for doesn&apos;t exist or has ended.</p>
      <div className="mt-8 flex justify-center gap-3">
        <LinkButton href="/" variant="outline">Back to home</LinkButton>
        <LinkButton href="/events">Browse events</LinkButton>
      </div>
    </div>
  );
}
