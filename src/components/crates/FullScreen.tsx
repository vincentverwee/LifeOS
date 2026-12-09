import type { ReactNode } from "react";

/**
 * Full screen over the app (tab bar and header included). Portrait is the main
 * layout (the grid wraps into two banks of 8); landscape gets one row of 16.
 */
export function FullScreen({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-background pt-[env(safe-area-inset-top)] pr-[max(env(safe-area-inset-right),0.5rem)] pb-[env(safe-area-inset-bottom)] pl-[max(env(safe-area-inset-left),0.5rem)]">
      {children}
    </div>
  );
}
