"use client";

import { useEffect } from "react";

const TICK_MS = 30_000;
const STALLED_MS = 5 * 60_000;

/**
 * Reloads the page when it comes back from sleep (laptop lid, a tab the browser froze, the
 * phone app in the background). The first request after that can hang on a dead connection,
 * and Next runs server actions one at a time, so every button after it waits forever (links
 * still work). Sleep is spotted by this page's timer standing still, since a sleeping laptop
 * never fires `visibilitychange`. Only reloads when the server answers, so offline you keep the page.
 */
export function ResumeReload() {
  useEffect(() => {
    let last = Date.now();
    let slept = false;
    let checking = false;
    async function check() {
      const now = Date.now();
      if (now - last > STALLED_MS) slept = true;
      last = now;
      if (!slept || checking || document.visibilityState !== "visible") return;
      checking = true;
      try {
        const res = await fetch("/api/ping", { cache: "no-store", signal: AbortSignal.timeout(5000) });
        if (res.ok) location.reload();
      } catch {
        // Offline or too slow: keep the page, try again on the next tick.
      } finally {
        checking = false;
      }
    }
    const timer = window.setInterval(check, TICK_MS);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, []);

  return null;
}
