"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { THEME_COLORS } from "@/lib/theme";

export type ExportPub = { id: string; name: string; latitude: number; longitude: number };

const SOURCE = "pubs";

/**
 * The map inside the exported picture, at full image size (its parent only displays it
 * shrunk). Pubs and names change in place, so the framing stays; a new `fitKey` shows all
 * pubs again. Mount it anew (key) for another size. `onInView` gets the pubs that are in
 * the picture above the caption.
 */
export default function PubExportMap({
  pubs,
  showNames,
  fitKey,
  scale,
  captionRef,
  onInView,
  onMove,
}: {
  pubs: ExportPub[];
  showNames: boolean;
  fitKey: string;
  scale: number;
  /** covers the bottom of the map */
  captionRef: RefObject<HTMLDivElement | null>;
  onInView: (ids: string[]) => void;
  onMove: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<maplibregl.Map | null>(null);
  const latest = useRef({ pubs, onInView, onMove });
  useEffect(() => {
    latest.current = { pubs, onInView, onMove };
  });

  useEffect(() => {
    if (!containerRef.current) return;
    const color = getComputedStyle(document.documentElement).getPropertyValue("--color-primary").trim() || THEME_COLORS.primary;
    const created = new maplibregl.Map({
      container: containerRef.current,
      style: "https://tiles.openfreemap.org/styles/liberty",
      center: [-9.05, 53.27],
      zoom: 13,
      // One canvas pixel per image pixel, kept readable for the capture (like Waypoint's export).
      pixelRatio: 1,
      preserveDrawingBuffer: true,
      // The caption writes the credits out: here they'd be tiny and under its shade.
      attributionControl: false,
      cooperativeGestures: window.matchMedia("(pointer: coarse)").matches,
    });
    created.on("load", () => {
      created.addSource(SOURCE, { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      created.addLayer({
        id: "pub-dots",
        type: "circle",
        source: SOURCE,
        paint: {
          "circle-color": color,
          "circle-radius": 11 * scale,
          "circle-stroke-color": "#ffffff",
          "circle-stroke-width": 3 * scale,
        },
      });
      created.addLayer({
        id: "pub-labels",
        type: "symbol",
        source: SOURCE,
        layout: {
          "text-field": ["get", "name"],
          "text-font": ["Noto Sans Bold"],
          "text-size": 26 * scale,
          // Another side when the first one is taken; still no room = no name.
          "text-variable-anchor": ["top", "bottom", "left", "right"],
          "text-radial-offset": 0.8,
          "text-justify": "auto",
        },
        paint: { "text-color": "#1f2933", "text-halo-color": "#ffffff", "text-halo-width": 3 * scale },
      });
      setMap(created);
    });
    created.on("movestart", () => latest.current.onMove());
    return () => {
      setMap(null);
      created.remove();
    };
  }, [scale]);

  const pubsKey = JSON.stringify(pubs);
  useEffect(() => {
    if (!map) return;
    const shown: ExportPub[] = JSON.parse(pubsKey);
    map.getSource<maplibregl.GeoJSONSource>(SOURCE)?.setData({
      type: "FeatureCollection",
      features: shown.map((p) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: [p.longitude, p.latitude] },
        properties: { name: p.name },
      })),
    });
    const report = () => {
      const { clientWidth, clientHeight } = map.getContainer();
      const bottom = clientHeight - (captionRef.current?.offsetHeight ?? 0);
      const inView = shown.filter((p) => {
        const { x, y } = map.project([p.longitude, p.latitude]);
        return x >= 0 && x <= clientWidth && y >= 0 && y <= bottom;
      });
      latest.current.onInView(inView.map((p) => p.id));
    };
    report();
    map.on("moveend", report);
    return () => {
      map.off("moveend", report);
    };
  }, [map, pubsKey, captionRef]);

  useEffect(() => {
    map?.setLayoutProperty("pub-labels", "visibility", showNames ? "visible" : "none");
  }, [map, showNames]);

  useEffect(() => {
    const shown = latest.current.pubs;
    if (!map || shown.length === 0) return;
    const bounds = new maplibregl.LngLatBounds();
    for (const p of shown) bounds.extend([p.longitude, p.latitude]);
    const side = 110 * scale;
    map.fitBounds(bounds, {
      padding: { top: side, left: side, right: side, bottom: (captionRef.current?.offsetHeight ?? 0) + side / 2 },
      maxZoom: 16,
      duration: 0,
    });
  }, [map, fitKey, scale, captionRef]);

  // Inline: MapLibre's own CSS makes its container position: relative.
  return <div ref={containerRef} style={{ position: "absolute", inset: 0 }} />;
}
