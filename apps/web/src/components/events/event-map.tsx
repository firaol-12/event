"use client";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import Link from "next/link";
import { useTheme } from "next-themes";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import type { EventItem } from "@eventsphere/shared";
import { formatDate, formatPrice } from "@/lib/format";


function priceIcon(e: EventItem) {
  const label = formatPrice(e.price, e.currency);
  return L.divIcon({
    className: "",
    html: `<span style="display:inline-block;transform:translate(-50%,-100%);white-space:nowrap;background:var(--primary);color:var(--primary-fg);font:600 12px/1 var(--font-jakarta),sans-serif;padding:7px 10px;border-radius:999px;box-shadow:0 6px 16px rgba(0,0,0,.25)">${label}</span>`,
    iconSize: [0, 0],
  });
}

export function EventMap({ events, height = 560 }: { events: EventItem[]; height?: number }) {
  const { resolvedTheme } = useTheme();
  const center: [number, number] = events.length
    ? [events.reduce((s, e) => s + e.location.lat, 0) / events.length, events.reduce((s, e) => s + e.location.lng, 0) / events.length]
    : [9.0108, 38.7613];

  return (
    <div className="overflow-hidden rounded-3xl border border-line" style={{ height }}>
      <MapContainer center={center} zoom={events.length > 1 ? 7 : 13} scrollWheelZoom={false} style={{ height: "100%", width: "100%" }}>
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          className={resolvedTheme === "dark" ? "map-tiles-dark" : undefined}
          key={resolvedTheme}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        {events.map((e) => (
          <Marker key={e.id} position={[e.location.lat, e.location.lng]} icon={priceIcon(e)}>
            <Popup>
              <Link href={`/events/${e.id}`} className="block font-semibold text-[var(--fg)]">
                {e.title}
              </Link>
              <span className="text-xs">
                {formatDate(e.startsAt)} · {e.location.venue}
              </span>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
