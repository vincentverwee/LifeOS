import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { getCrateMembership, getCrates, getSet, getTracks } from "@/lib/data/crates";
import { formatDate } from "@/lib/format";
import { SetEditor } from "@/components/crates/SetEditor";

export default async function SetPage({ params }: PageProps<"/crates/sets/[id]">) {
  const { id } = await params;
  const [set, tracks, crates, membership] = await Promise.all([getSet(id), getTracks(), getCrates(), getCrateMembership()]);
  if (!set) notFound();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        back={{ href: "/crates/sets", label: "Sets" }}
        title={set.name}
        subtitle={[set.playedOn ? formatDate(set.playedOn) : "Not played yet", set.venue].filter(Boolean).join(" · ")}
        action={
          <Link href={`/crates/sets/${set.id}/edit`} className="btn btn-outline inline-flex min-h-11 px-4 text-sm">
            Edit
          </Link>
        }
      />
      {set.notes && <p className="card p-4 text-sm whitespace-pre-line">{set.notes}</p>}
      <SetEditor
        setId={set.id}
        entries={set.tracks.map((t) => ({ track: t.track, note: t.note }))}
        tracks={tracks}
        crates={crates.filter((c) => !c.isArchived).map(({ id, name, color }) => ({ id, name, color }))}
        membership={membership}
      />
    </div>
  );
}
