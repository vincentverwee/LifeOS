"use client";

import { useRef, useState } from "react";
import { Download, ImageDown, Maximize, Share2 } from "lucide-react";
import { Disclosure } from "@/components/Disclosure";
import { SheepSpinner } from "@/components/icons/SheepSpinner";
import { defaultHeadline, monthName, monthsOf, pintsByPub, statsLine, type PubMonth } from "@/lib/beer/exportMap";
import { plural } from "@/lib/format";
import { DESIGN_WIDTH, EXPORT_FORMATS, PREVIEW_MAX_WIDTH, SANS_STACK, slugify } from "@/lib/waypoint/exportFormats";
import { useElementWidth } from "@/lib/waypoint/useElementWidth";
import { isIOS, useImageExport } from "@/lib/waypoint/useImageExport";
import PubExportMap, { type ExportPub } from "./PubExportMap";

/** Pubs left out of the picture (homes…), remembered on this device. */
const HIDDEN_KEY = "beer-export-hidden";

function readHidden(): Set<string> {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(HIDDEN_KEY) ?? "[]");
    return new Set(Array.isArray(ids) ? ids.filter((id) => typeof id === "string") : []);
  } catch {
    return new Set();
  }
}

/** The Beer map as an image: frame it in the live preview, then render and save (two taps, see useImageExport). */
export default function PubExport({ pubs, months }: { pubs: ExportPub[]; months: PubMonth[] }) {
  const { rendered, error, busy, render, save, clear } = useImageExport();
  const [hidden, setHidden] = useState(readHidden);
  const [month, setMonth] = useState<string | null>(null);
  const [customHeadline, setCustomHeadline] = useState("");
  const [formatId, setFormatId] = useState(EXPORT_FORMATS[0].id);
  const [dark, setDark] = useState(true);
  const [showNames, setShowNames] = useState(true);
  const [showAll, setShowAll] = useState(0);
  const [inView, setInView] = useState<string[]>([]);
  const stageRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLDivElement>(null);
  const [boxRef, boxWidth] = useElementWidth<HTMLDivElement>();

  const allMonths = monthsOf(months);
  const pints = pintsByPub(months, month);
  const listed = pubs.filter((p) => pints.has(p.id));
  // Most pints first: when names don't all fit on the map, the first ones win.
  const shown = listed.filter((p) => !hidden.has(p.id)).sort((a, b) => (pints.get(b.id) ?? 0) - (pints.get(a.id) ?? 0));
  const headline = customHeadline.trim() || defaultHeadline(allMonths, month);

  const format = EXPORT_FORMATS.find((f) => f.id === formatId) ?? EXPORT_FORMATS[0];
  const scale = format.width / DESIGN_WIDTH;
  const shrink = Math.min(PREVIEW_MAX_WIDTH, boxWidth ?? PREVIEW_MAX_WIDTH) / format.width;

  /** Every option goes through here: an image rendered before the change is dropped. */
  function change(apply: () => void) {
    clear();
    apply();
  }

  function hide(ids: string[], on: boolean) {
    const next = new Set(hidden);
    for (const id of ids) {
      if (on) next.add(id);
      else next.delete(id);
    }
    change(() => setHidden(next));
    try {
      localStorage.setItem(HIDDEN_KEY, JSON.stringify([...next]));
    } catch {
      // storage full or blocked: it holds for this visit
    }
  }

  function renderImage() {
    if (!stageRef.current) return;
    void render(stageRef.current, {
      width: format.width,
      height: format.height,
      backgroundColor: dark ? "#000000" : "#ffffff",
      fileName: `${slugify(headline)}-${format.width}x${format.height}.png`,
    });
  }

  const choice = (label: string, selected: boolean, onClick: () => void) => (
    <button
      key={label}
      type="button"
      aria-pressed={selected}
      onClick={() => change(onClick)}
      className={`btn min-h-11 px-3 text-sm ${selected ? "btn-primary" : "btn-outline"}`}
    >
      {label}
    </button>
  );

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <div ref={boxRef} className="flex min-w-0 flex-col items-center gap-2">
        <div className="overflow-hidden rounded-2xl" style={{ width: format.width * shrink, height: format.height * shrink }}>
          <div style={{ transform: `scale(${shrink})`, transformOrigin: "top left" }}>
            {/* Full image size and itself untransformed, so it's captured 1:1. */}
            <div ref={stageRef} className="relative overflow-hidden" style={{ width: format.width, height: format.height }}>
              <PubExportMap
                key={formatId}
                pubs={shown}
                showNames={showNames}
                fitKey={`${month} ${showAll}`}
                scale={scale}
                captionRef={captionRef}
                onInView={setInView}
                onMove={clear}
              />
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 z-10 text-center"
                style={{
                  paddingTop: 120 * scale,
                  background: dark
                    ? "linear-gradient(to top, rgba(0,0,0,0.88), rgba(0,0,0,0))"
                    : "linear-gradient(to top, rgba(255,255,255,0.94), rgba(255,255,255,0))",
                  color: dark ? "#ffffff" : "#111111",
                  fontFamily: SANS_STACK,
                }}
              >
                <div ref={captionRef} style={{ padding: `0 ${56 * scale}px ${28 * scale}px` }}>
                  <p
                    className="break-words"
                    style={{
                      fontSize: (headline.length > 26 ? 62 : headline.length > 16 ? 74 : 88) * scale,
                      fontWeight: 800,
                      lineHeight: 1.05,
                      letterSpacing: "-0.02em",
                    }}
                  >
                    {headline}
                  </p>
                  <p style={{ marginTop: 22 * scale, fontSize: 38 * scale, lineHeight: 1.3, fontWeight: 600, opacity: 0.9 }}>
                    {statsLine(inView, pints)}
                  </p>
                  {/* The map data's licence asks for this. */}
                  <p style={{ marginTop: 26 * scale, fontSize: 18 * scale, lineHeight: 1.3, opacity: 0.75 }}>
                    OpenFreeMap © OpenMapTiles, data from OpenStreetMap
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="flex w-full items-center justify-between gap-3">
          <p className="text-sm text-ink-muted">Move and zoom the map to frame it.</p>
          <button
            type="button"
            onClick={() => change(() => setShowAll((n) => n + 1))}
            className="btn btn-ghost -mr-3 inline-flex min-h-11 shrink-0 items-center gap-1.5 px-3 text-sm"
          >
            <Maximize size={16} aria-hidden="true" />
            Show all
          </button>
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        <label className="flex flex-col gap-1">
          <span className="text-sm text-ink-muted">Period</span>
          <select value={month ?? ""} onChange={(e) => change(() => setMonth(e.target.value || null))} className="field">
            <option value="">All time</option>
            {allMonths.map((m) => (
              <option key={m} value={m}>
                {monthName(m)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-ink-muted">Headline</span>
          <input
            type="text"
            maxLength={60}
            value={customHeadline}
            placeholder={headline}
            onChange={(e) => change(() => setCustomHeadline(e.target.value))}
            className="field"
          />
        </label>
        <div className="flex flex-col gap-1" role="group" aria-label="Format">
          <span className="text-sm text-ink-muted">Format</span>
          <div className="grid grid-cols-2 gap-2">
            {EXPORT_FORMATS.map((f) => choice(f.label, f.id === formatId, () => setFormatId(f.id)))}
          </div>
        </div>
        <div className="flex flex-col gap-1" role="group" aria-label="Caption">
          <span className="text-sm text-ink-muted">Caption</span>
          <div className="grid grid-cols-2 gap-2">
            {choice("Light", !dark, () => setDark(false))}
            {choice("Dark", dark, () => setDark(true))}
          </div>
        </div>
        <div className="flex flex-col gap-1" role="group" aria-label="Pub names">
          <span className="text-sm text-ink-muted">Pub names</span>
          <div className="grid grid-cols-2 gap-2">
            {choice("Show", showNames, () => setShowNames(true))}
            {choice("Hide", !showNames, () => setShowNames(false))}
          </div>
        </div>

        <Disclosure title={`Pubs (${shown.length} of ${listed.length})`}>
          <div className="flex flex-col gap-1">
            <p className="text-sm text-ink-muted">Untick homes before you share. This device remembers it.</p>
            <div className="-mx-3 flex">
              <button type="button" onClick={() => hide(listed.map((p) => p.id), false)} className="btn btn-ghost min-h-11 px-3 text-sm">
                All
              </button>
              <button type="button" onClick={() => hide(listed.map((p) => p.id), true)} className="btn btn-ghost min-h-11 px-3 text-sm">
                None
              </button>
            </div>
            <ul>
              {listed.map((p) => (
                <li key={p.id}>
                  <label className="flex min-h-11 cursor-pointer items-center gap-3 text-foreground">
                    <input
                      type="checkbox"
                      checked={!hidden.has(p.id)}
                      onChange={(e) => hide([p.id], !e.target.checked)}
                      className="h-5 w-5 shrink-0 accent-primary"
                    />
                    <span className="min-w-0 flex-1 truncate">{p.name}</span>
                    <span className="shrink-0 text-sm text-ink-muted">{plural(pints.get(p.id) ?? 0, "pint", "pints")}</span>
                  </label>
                </li>
              ))}
            </ul>
          </div>
        </Disclosure>

        <button
          type="button"
          onClick={renderImage}
          disabled={busy || shown.length === 0}
          className="btn btn-primary inline-flex min-h-11 items-center justify-center gap-2 px-5"
        >
          {busy ? <SheepSpinner size={18} /> : <ImageDown size={18} aria-hidden="true" />}
          {busy ? "Rendering…" : rendered ? "Render again" : "Render image"}
        </button>
        {error && <p className="text-sm text-critical">Rendering failed: {error}</p>}
        {rendered && (
          <div className="card flex flex-col gap-3 p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={rendered.url} alt="The exported map" className="w-full rounded-xl" />
            <button type="button" onClick={save} className="btn btn-primary inline-flex min-h-11 items-center justify-center gap-2 px-5">
              {isIOS() ? <Share2 size={18} aria-hidden="true" /> : <Download size={18} aria-hidden="true" />}
              {isIOS() ? "Save image" : "Download PNG"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
