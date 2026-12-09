import { Disc, Disc3, ListMusic, AudioWaveform, type LucideIcon } from "lucide-react";

export type CratesTab = { href: string; label: string; icon: LucideIcon };

export const CRATES: CratesTab = { href: "/crates", label: "Crates", icon: Disc3 };
export const VINYLS: CratesTab = { href: "/crates/vinyls", label: "Vinyls", icon: Disc };
export const SETS: CratesTab = { href: "/crates/sets", label: "Sets", icon: ListMusic };
export const ACID: CratesTab = { href: "/crates/acid", label: "303", icon: AudioWaveform };

/** The raised +: add a track. */
export const ADD_HREF = "/crates/add";

export const CRATES_LINKS = [CRATES, VINYLS, SETS, ACID];

/** Crate and track pages belong to Crates. */
export function isTabActive(pathname: string, href: string) {
  if (href === "/crates") return pathname === "/crates" || /^\/crates\/(?!vinyls|sets|acid|add)[^/]+/.test(pathname);
  return pathname.startsWith(href);
}
