import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { BackToWantlist, BoughtButton, SideList } from "@/components/crates/VinylActions";
import { getCrates, getVinyl } from "@/lib/data/crates";
import { getActiveCategories } from "@/lib/data/categories";
import { getTodayKey } from "@/lib/today";
import { formatCurrency, formatDate } from "@/lib/format";

/** One record: cover, details, and on the wantlist "Bought it"; in the collection its sides go into crates. */
export default async function VinylPage({ params }: PageProps<"/crates/vinyls/[id]">) {
  const vinyl = await getVinyl((await params).id);
  if (!vinyl) notFound();
  const [categories, crates, todayKey] = await Promise.all([
    vinyl.owned ? [] : getActiveCategories(),
    vinyl.owned ? getCrates() : [],
    getTodayKey(),
  ]);
  const added = Object.fromEntries(vinyl.tracks.map((t) => [t.side, t.id]));
  const meta = [vinyl.label, vinyl.catalogNo, vinyl.year].filter(Boolean).join(" · ");

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        back={vinyl.owned ? { href: "/crates/vinyls", label: "Collection" } : { href: "/crates/vinyls?list=want", label: "Wantlist" }}
        title={vinyl.title}
        subtitle={vinyl.artist}
        action={
          <Link href={`/crates/vinyls/${vinyl.id}/edit`} className="btn btn-outline inline-flex min-h-11 px-4 text-sm">
            Edit
          </Link>
        }
      />

      <section className="card flex gap-4 p-4 text-sm">
        {vinyl.cover && (
          // eslint-disable-next-line @next/next/no-img-element -- Discogs' cover
          <img src={vinyl.cover} alt={`Cover of ${vinyl.title}`} width={112} height={112} className="h-28 w-28 shrink-0 rounded-lg object-cover" />
        )}
        <div className="flex min-w-0 flex-col gap-1">
          {meta && <p>{meta}</p>}
          {vinyl.price !== null && <p className="text-ink-muted">{vinyl.owned ? "Paid" : "Price"} {formatCurrency(vinyl.price)}</p>}
          {vinyl.boughtOn && <p className="text-ink-muted">Bought {formatDate(vinyl.boughtOn)}</p>}
          {vinyl.heardAt && <p className="text-ink-muted">Heard at {vinyl.heardAt}</p>}
          {vinyl.note && <p className="whitespace-pre-line">{vinyl.note}</p>}
          {vinyl.link && (
            <a href={vinyl.link} target="_blank" rel="noopener noreferrer" className="btn btn-outline mt-1 inline-flex min-h-11 items-center gap-2 self-start px-4">
              Open <ExternalLink size={14} aria-hidden="true" />
            </a>
          )}
        </div>
      </section>

      {!vinyl.owned && (
        <BoughtButton id={vinyl.id} title={vinyl.title} price={vinyl.price} categories={categories.map(({ id, name }) => ({ id, name }))} todayKey={todayKey} />
      )}

      {vinyl.tracklist.length > 0 ? (
        <SideList
          vinylId={vinyl.id}
          sides={vinyl.tracklist}
          added={added}
          crates={crates.filter((c) => !c.isArchived).map(({ id, name }) => ({ id, name }))}
          owned={vinyl.owned}
        />
      ) : (
        <p className="text-sm text-ink-muted">No tracklist yet. Edit the vinyl and pick it from the Discogs results to bring its tracklist in.</p>
      )}

      {vinyl.owned && vinyl.boughtOn && <BackToWantlist id={vinyl.id} logged={!!vinyl.expenseId} />}
    </div>
  );
}
