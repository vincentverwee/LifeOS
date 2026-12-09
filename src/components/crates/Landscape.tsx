import type { ReactNode } from "react";
import Link from "next/link";
import { RotateCw } from "lucide-react";

const PORTRAIT_PHONE = "[@media(orientation:portrait)_and_(max-width:640px)]";

/**
 * Full screen over the app (tab bar and header included). On a phone held
 * upright it only asks to turn the phone: 16 steps don't fit a portrait screen,
 * and iOS can't lock the orientation for a web app.
 */
export function Landscape({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-background pt-[env(safe-area-inset-top)] pr-[max(env(safe-area-inset-right),0.5rem)] pb-[env(safe-area-inset-bottom)] pl-[max(env(safe-area-inset-left),0.5rem)]">
      <div className={`hidden h-full flex-col items-center justify-center gap-4 p-8 text-center ${PORTRAIT_PHONE}:flex`}>
        <RotateCw size={48} className="animate-spin [animation-duration:3s]" aria-hidden="true" />
        <p className="text-lg font-semibold">Turn your phone sideways</p>
        <p className="text-sm text-ink-muted">{title} needs the width for all 16 steps.</p>
        <Link href="/crates/acid" className="btn btn-outline inline-flex min-h-11 px-4 text-sm">
          Back
        </Link>
      </div>
      <div className={`flex h-full flex-col ${PORTRAIT_PHONE}:hidden`}>{children}</div>
    </div>
  );
}
