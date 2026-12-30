"use client";

import dynamic from "next/dynamic";
import { SheepSpinner } from "@/components/icons/SheepSpinner";

/** MapLibre and the remembered pubs (localStorage) need the browser, like PubMapLoader. */
export const PubExportLoader = dynamic(() => import("./PubExport"), {
  ssr: false,
  loading: () => (
    <div role="status" className="flex h-96 items-center justify-center rounded-2xl bg-surface-muted">
      <SheepSpinner size={40} />
    </div>
  ),
});
