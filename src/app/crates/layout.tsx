import { CratesNavigation } from "@/components/crates/CratesNavigation";
import { CratesTabBar } from "@/components/crates/CratesTabBar";

export default function CratesLayout({ children }: LayoutProps<"/crates">) {
  return (
    <div className="pb-tabbar">
      <CratesNavigation />
      {children}
      <CratesTabBar />
    </div>
  );
}
