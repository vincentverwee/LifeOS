import type { Map } from "maplibre-gl";

/**
 * Starts a small map's credits folded behind their ⓘ (a tap opens them), the state MapLibre
 * itself switches to on the first drag; it has no option for it. Call right after creating
 * the map. Maps wider than 640px keep the full line.
 */
export function foldAttribution(map: Map): void {
  map.getContainer().querySelector(".maplibregl-ctrl-attrib")?.classList.remove("maplibregl-compact-show");
}
