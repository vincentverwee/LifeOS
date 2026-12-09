import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { TrackForm } from "@/components/crates/TrackForm";
import { ConfirmDeleteButton } from "@/components/reminders/ConfirmDeleteButton";
import { deleteTrack } from "@/lib/actions/crates";
import { getTrack } from "@/lib/data/crates";

export default async function EditTrackPage({ params }: PageProps<"/crates/tracks/[id]/edit">) {
  const { id } = await params;
  const track = await getTrack(id);
  if (!track) notFound();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Edit track" back={{ href: `/crates/tracks/${track.id}`, label: track.title }} />
      <TrackForm track={track} />
      <ConfirmDeleteButton action={deleteTrack} id={track.id} label="Delete track (from every crate and set)" />
    </div>
  );
}
