import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { getSets } from "@/lib/data/crates";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Sets" };

export default async function SetsPage() {
  const sets = await getSets();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        section="crates"
        title="Sets"
        action={
          <Link href="/crates/sets/new" className="btn btn-primary inline-flex min-h-11 px-5 text-sm font-semibold">
            + Set
          </Link>
        }
      />
      {sets.length === 0 ? (
        <div className="card flex flex-col gap-2 p-4">
          <p className="font-medium">Plan your first set</p>
          <p className="text-sm text-ink-muted">Plan a set or log a gig: pick tracks from your crates in the order you play them.</p>
          <Link href="/crates/sets/new" className="btn btn-outline mt-1 inline-flex min-h-11 self-start px-4 text-sm">
            New set
          </Link>
        </div>
      ) : (
        <ul className="card-list">
          {sets.map((s) => (
            <li key={s.id}>
              <Link href={`/crates/sets/${s.id}`} className="tap flex min-h-11 items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{s.name}</span>
                  <span className="block truncate text-[13px] text-ink-muted">
                    {[s.playedOn ? formatDate(s.playedOn) : "Not played yet", s.venue].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <span className="shrink-0 text-sm tabular-nums text-ink-muted">{s.tracks}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
