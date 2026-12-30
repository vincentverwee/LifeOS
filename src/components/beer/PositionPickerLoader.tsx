"use client";

import dynamic from "next/dynamic";
import { SheepSpinner } from "@/components/icons/SheepSpinner";
import type { Position } from "./PositionPicker";

/** MapLibre needs the browser, so the map loads on the client only (like PubMapLoader). */
export const PositionPickerLoader = dynamic(() => import("./PositionPicker"), {
  ssr: false,
  loading: () => (
    <div className="flex h-64 items-center justify-center rounded-2xl bg-surface-muted">
      <SheepSpinner size={32} />
    </div>
  ),
});

export type { Position };
