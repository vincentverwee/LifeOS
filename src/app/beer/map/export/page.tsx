import { connection } from "next/server";
import { PageHeader } from "@/components/ui/PageHeader";
import { PubExportLoader } from "@/components/beer/PubExportLoader";
import { pubMonths } from "@/lib/beer/exportMap";
import { getBeerVisits, getPubs } from "@/lib/data/beer";

export default async function BeerMapExportPage() {
  await connection();
  const [visits, pubs] = await Promise.all([getBeerVisits(), getPubs()]);
  const mapped = pubs.flatMap((p) =>
    p.latitude !== null && p.longitude !== null ? [{ id: p.id, name: p.name, latitude: p.latitude, longitude: p.longitude }] : []
  );
  const ids = new Set(mapped.map((p) => p.id));
  const months = pubMonths(visits).filter((r) => ids.has(r.pubId));

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Export map" back={{ href: "/beer/map", label: "Map" }} />
      {months.length === 0 ? (
        <p className="text-sm text-ink-muted">Log a beer at a pub that&apos;s on the map first.</p>
      ) : (
        <PubExportLoader pubs={mapped} months={months} />
      )}
    </div>
  );
}
