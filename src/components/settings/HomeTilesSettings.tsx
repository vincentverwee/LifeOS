"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Reorder, useDragControls } from "framer-motion";
import { GripVertical } from "lucide-react";
import { saveHomeTiles } from "@/lib/homeTiles";

type Tile = { kind: string; name: string; on: boolean };

/** Which Home tiles this device shows, and in what order (/settings → Home tiles). */
export function HomeTilesSettings({ initial }: { initial: Tile[] }) {
  const router = useRouter();
  const [tiles, setTiles] = useState(initial);

  const store = (next: Tile[]) => {
    setTiles(next);
    saveHomeTiles(next);
  };
  // Home sits in the client router cache (staleTimes 60 s); refresh drops it.
  const save = (next: Tile[]) => {
    store(next);
    router.refresh();
  };
  const toggle = (i: number) => save(tiles.map((t, j) => (j === i ? { ...t, on: !t.on } : t)));
  const move = (i: number, by: -1 | 1) => {
    const next = [...tiles];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    save(next);
  };

  return (
    <section className="flex flex-col gap-3">
      <h2 className="section-title">Home tiles</h2>
      <p className="text-sm text-ink-muted">Which tiles Home shows on this device, and in what order.</p>
      {/* Drag by the grip (the rest of the row scrolls the page on touch); the arrows do the same by tap or keyboard. */}
      <Reorder.Group axis="y" values={tiles} onReorder={store} className="card-list sm:max-w-sm">
        {tiles.map((t, i) => (
          <Row
            key={t.kind}
            tile={t}
            first={i === 0}
            last={i === tiles.length - 1}
            onToggle={() => toggle(i)}
            onMove={(by) => move(i, by)}
            onDrop={() => router.refresh()}
          />
        ))}
      </Reorder.Group>
    </section>
  );
}

function Row({
  tile: t,
  first,
  last,
  onToggle,
  onMove,
  onDrop,
}: {
  tile: Tile;
  first: boolean;
  last: boolean;
  onToggle: () => void;
  onMove: (by: -1 | 1) => void;
  onDrop: () => void;
}) {
  const controls = useDragControls();
  return (
    <Reorder.Item
      value={t}
      dragListener={false}
      dragControls={controls}
      onDragEnd={onDrop}
      className="relative flex items-center gap-1 bg-surface pr-3"
    >
      <span
        aria-hidden="true"
        onPointerDown={(e) => controls.start(e)}
        className="flex h-11 w-9 shrink-0 cursor-grab touch-none items-center justify-center text-ink-muted active:cursor-grabbing"
      >
        <GripVertical size={18} />
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={t.on}
        onClick={onToggle}
        className="tap flex min-h-11 flex-1 items-center gap-3 rounded-xl text-left"
      >
        <span
          aria-hidden="true"
          className={`relative h-6 w-10 shrink-0 rounded-full transition-colors motion-reduce:transition-none ${
            t.on ? "bg-primary" : "bg-surface-muted ring-1 ring-border"
          }`}
        >
          <span
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-surface shadow transition-[left] motion-reduce:transition-none ${
              t.on ? "left-[1.125rem]" : "left-0.5"
            }`}
          />
        </span>
        <span className={`text-sm font-medium ${t.on ? "text-foreground" : "text-ink-muted"}`}>{t.name}</span>
      </button>
      <button type="button" onClick={() => onMove(-1)} disabled={first} aria-label={`Move ${t.name} up`} className="btn btn-ghost h-11 w-11">
        ↑
      </button>
      <button type="button" onClick={() => onMove(1)} disabled={last} aria-label={`Move ${t.name} down`} className="btn btn-ghost h-11 w-11">
        ↓
      </button>
    </Reorder.Item>
  );
}
