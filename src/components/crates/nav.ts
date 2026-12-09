import { Disc3, Heart, ListMusic, AudioWaveform, type LucideIcon } from "lucide-react";

export type CratesTab = { href: string; label: string; icon: LucideIcon };

export const CRATES: CratesTab = { href: "/crates", label: "Crates", icon: Disc3 };
export const WANT: CratesTab = { href: "/crates/want", label: "Want", icon: Heart };
export const SETS: CratesTab = { href: "/crates/sets", label: "Sets", icon: ListMusic };
export const ACID: CratesTab = { href: "/crates/acid", label: "303", icon: AudioWaveform };

/** The raised +: add a track. */
export const ADD_HREF = "/crates/add";

export const CRATES_LINKS = [CRATES, WANT, SETS, ACID];

/** Crate and track pages belong to Crates. */
export function isTabActive(pathname: string, href: string) {
  if (href === "/crates") return pathname === "/crates" || /^\/crates\/(?!want|sets|acid|add)[^/]+/.test(pathname);
  return pathname.startsWith(href);
}
