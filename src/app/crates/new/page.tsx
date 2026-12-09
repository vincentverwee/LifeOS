import { PageHeader } from "@/components/ui/PageHeader";
import { CrateForm } from "@/components/crates/CrateForm";
import { getCrates } from "@/lib/data/crates";
import { CATEGORY_COLOR_SLOTS } from "@/lib/categoryPalette";

export const metadata = { title: "New crate" };

export default async function NewCratePage() {
  const used = new Set((await getCrates()).map((c) => c.color));
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="New crate" back={{ href: "/crates", label: "Crates" }} />
      <CrateForm nextColor={CATEGORY_COLOR_SLOTS.find((c) => !used.has(c)) ?? "blue"} />
    </div>
  );
}
