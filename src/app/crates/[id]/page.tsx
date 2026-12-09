import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { getCrate, getTracks, getWantedTracks } from "@/lib/data/crates";
import { setCrateArchived } from "@/lib/actions/crates";
import { CrateTracks } from "@/components/crates/CrateTracks";
import { FundDot } from "@/components/invest/FundDot";

export default async function CratePage({ params }: PageProps<"/crates/[id]">) {
  const { id } = await params;
  const [crate, allTracks, wanted] = await Promise.all([getCrate(id), getTracks(), getWantedTracks()]);
  if (!crate) notFound();
  const archive = setCrateArchived.bind(null, crate.id, !crate.isArchived);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        back={{ href: "/crates", label: "Crates" }}
        title={
          <span className="flex items-center gap-2">
            <FundDot color={crate.color} className="h-3.5 w-3.5" />
            {crate.name}
          </span>
        }
        subtitle={crate.isArchived ? `Archived${crate.description ? ` · ${crate.description}` : ""}` : crate.description}
        action={
          <Link href={`/crates/${crate.id}/edit`} className="btn btn-outline inline-flex min-h-11 px-4 text-sm">
            Edit
          </Link>
        }
      />

      {crate.notes && <p className="card p-4 text-sm whitespace-pre-line">{crate.notes}</p>}

      <CrateTracks crateId={crate.id} items={crate.items.map((i) => ({ track: i.track, note: i.note }))} allTracks={allTracks} wanted={wanted.map((t) => t.id)} />

      <div className="flex flex-wrap gap-2">
        <Link href={`/crates/add?crate=${crate.id}`} className="btn btn-primary inline-flex min-h-11 px-4 text-sm font-semibold">
          + New track in this crate
        </Link>
        <form action={archive}>
          <button type="submit" className="btn btn-ghost inline-flex min-h-11 px-4 text-sm">
            {crate.isArchived ? "Bring back" : "Archive"}
          </button>
        </form>
      </div>
    </div>
  );
}
