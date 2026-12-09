import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { getVinylCounts, getVinyls } from "@/lib/data/crates";
import { formatCurrency } from "@/lib/format";

export const metadata = { title: "Vinyls" };

/** Your records: the collection, or the wantlist (`?list=want`). Each opens its own page. */
export default async function VinylsPage({ searchParams }: PageProps<"/crates/vinyls">) {
  const want = (await searchParams).list === "want";
  const [vinyls, counts] = await Promise.all([getVinyls(!want), getVinylCounts()]);
  const tabs = [
    { href: "/crates/vinyls", label: `Collection (${counts.owned})`, on: !want },
    { href: "/crates/vinyls?list=want", label: `Wantlist (${counts.wanted})`, on: want },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        section="crates"
        title="Vinyls"
        action={
          <Link href={`/crates/vinyls/add${want ? "?list=want" : ""}`} className="btn btn-primary inline-flex min-h-11 px-5 text-sm font-semibold">
            + Vinyl
          </Link>
        }
      />
      <div className="flex gap-1 rounded-full bg-surface-muted p-1" role="group" aria-label="List">
        {tabs.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            aria-current={t.on ? "true" : undefined}
            className={`btn flex min-h-11 flex-1 px-2 text-sm ${t.on ? "bg-surface text-foreground shadow-sm" : "text-ink-muted hover:text-foreground"}`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {vinyls.length === 0 ? (
        <p className="text-sm text-ink-muted">{want ? "Nothing on the wantlist. Heard something good? Add it with + Vinyl." : "No records yet. Add one with + Vinyl, or tick one bought on the wantlist."}</p>
      ) : (
        <ul className="card-list">
          {vinyls.map((v) => (
            <li key={v.id}>
              <Link href={`/crates/vinyls/${v.id}`} className="tap flex min-h-11 items-center gap-3 px-4 py-2.5">
                {v.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element -- Discogs' cover, shown small
                  <img src={v.cover} alt="" width={44} height={44} loading="lazy" className="h-11 w-11 shrink-0 rounded object-cover" />
                ) : (
                  <span aria-hidden="true" className="h-11 w-11 shrink-0 rounded bg-surface-muted" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-foreground">
                    {v.artist} <span className="text-ink-muted">–</span> {v.title}
                  </span>
                  <span className="block truncate text-[13px] text-ink-muted">
                    {(want
                      ? [v.price !== null && formatCurrency(v.price), v.heardAt && `heard at ${v.heardAt}`, v.label]
                      : [v.label, v.year, v.inCrates > 0 && `${v.inCrates} in crates`]
                    )
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
