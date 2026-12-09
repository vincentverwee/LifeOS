"use client";

import { usePathname } from "next/navigation";
import { SectionTabBar } from "@/components/ui/SectionTabBar";
import { ACID, ADD_HREF, CRATES, SETS, VINYLS, isTabActive } from "./nav";

/** Crates' phone tabs; + adds a track. */
export function CratesTabBar() {
  const pathname = usePathname();
  const t = (tab: typeof CRATES) => ({ ...tab, active: isTabActive(pathname, tab.href) });
  return (
    <SectionTabBar
      label="Crates"
      tabs={[t(CRATES), t(VINYLS), t(SETS), t(ACID)]}
      add={{ href: ADD_HREF, label: "Add a track", active: pathname.startsWith(ADD_HREF) }}
    />
  );
}
