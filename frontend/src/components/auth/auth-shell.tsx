import Image from "next/image";
import { img } from "@/lib/data";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid max-w-6xl px-3 pt-24 sm:px-6">
      <div className="grid overflow-hidden rounded-[2.5rem] bg-surface shadow-xl shadow-black/5 lg:grid-cols-2">
        <div className="p-6 sm:p-12">
          <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
          <p className="mt-2 text-sm text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
        <div className="relative hidden min-h-[600px] lg:block">
          <Image src={img("1506157786151-b8491531f063", 1200)} alt="" fill sizes="576px" className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
          <div className="absolute inset-x-10 bottom-10 text-white">
            <p className="text-2xl font-bold leading-snug">“I found the venue, looked around in 360° and had my ticket in a minute.”</p>
            <p className="mt-3 text-sm text-white/75">Hanna, Addis Ababa</p>
          </div>
        </div>
      </div>
    </div>
  );
}
