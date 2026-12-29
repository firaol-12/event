"use client";
import "@photo-sphere-viewer/core/index.css";
import "@photo-sphere-viewer/markers-plugin/index.css";
import { useEffect, useRef } from "react";
import { Viewer } from "@photo-sphere-viewer/core";
import { MarkersPlugin } from "@photo-sphere-viewer/markers-plugin";
import type { Hotspot } from "@eventsphere/shared";

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Drag-to-rotate 360° panorama with clickable hotspots. */
export function PanoramaViewer({
  url,
  hotspots = [],
  caption,
  onSelect,
}: {
  url: string;
  hotspots?: Hotspot[];
  caption?: string;
  onSelect?: (h: Hotspot) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onSelectRef.current = onSelect;
  });

  useEffect(() => {
    if (!ref.current) return;
    const viewer = new Viewer({
      container: ref.current,
      panorama: url,
      // Hotspot text comes from organizers, so it is escaped before going into HTML
      caption: caption ? escapeHtml(caption) : undefined,
      defaultZoomLvl: 20,
      navbar: ["zoom", "move", "caption", "fullscreen"],
      loadingTxt: "Loading venue…",
      touchmoveTwoFingers: false,
      mousewheelCtrlKey: true,
      plugins: [
        [
          MarkersPlugin,
          {
            markers: hotspots.map((h) => ({
              id: h.id,
              position: { yaw: `${h.yaw}deg`, pitch: `${h.pitch}deg` },
              html: `<span class="es-hotspot" aria-label="${escapeHtml(h.label)}"><span></span></span>`,
              anchor: "center center",
              size: { width: 36, height: 36 },
              tooltip: { content: escapeHtml(h.label), position: "top center" },
              data: h,
            })),
          },
        ],
      ],
    });
    const markers = viewer.getPlugin<MarkersPlugin>(MarkersPlugin);
    markers?.addEventListener("select-marker", ({ marker }) => {
      markers.gotoMarker(marker.id, 1200);
      onSelectRef.current?.(marker.data as Hotspot);
    });
    return () => viewer.destroy();
  }, [url, hotspots, caption]);

  return <div ref={ref} className="size-full" />;
}
