import Link from "next/link";
import { Logo } from "./logo";

const cols = [
  { title: "Discover", links: [["Events", "/events"], ["Organizers", "/organizers"], ["Map view", "/events?view=map"]] },
  { title: "Organizers", links: [["Host an event", "/register?type=organizer"], ["Organizer portal", "/dashboard"], ["Ticket check-in", "/dashboard/check-in"]] },
  { title: "Company", links: [["About", "/about"], ["My tickets", "/tickets"], ["Sign in", "/login"]] },
];

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="space-y-4">
          <Logo size={52} />
          <p className="max-w-xs text-sm text-muted">
            Discover events, walk through the venue in 360° and book your seat in a minute.
          </p>
          <p className="text-xs text-muted">Payments run in test mode. All demo data is fake.</p>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <h3 className="mb-3 text-sm font-semibold">{c.title}</h3>
            <ul className="space-y-2 text-sm text-muted">
              {c.links.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="hover:text-fg">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line py-5 text-center text-xs text-muted">
        © 2027 EventSphere · Portfolio project
      </div>
    </footer>
  );
}
