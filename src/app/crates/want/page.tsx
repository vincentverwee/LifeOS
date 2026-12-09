import { PageHeader } from "@/components/ui/PageHeader";
import { WantBoard } from "@/components/crates/WantBoard";
import { getCrates, getWantItems } from "@/lib/data/crates";
import { getActiveCategories } from "@/lib/data/categories";
import { getTodayKey } from "@/lib/today";

export const metadata = { title: "Wantlist" };

export default async function WantPage() {
  const [items, categories, crates, todayKey] = await Promise.all([getWantItems(), getActiveCategories(), getCrates(), getTodayKey()]);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader section="crates" title="Wantlist" subtitle="Records to dig for" />
      <WantBoard
        items={items}
        categories={categories.map(({ id, name }) => ({ id, name }))}
        crates={crates.filter((c) => !c.isArchived).map(({ id, name }) => ({ id, name }))}
        todayKey={todayKey}
      />
    </div>
  );
}
