import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { VinylForm } from "@/components/crates/VinylForm";
import { ConfirmDeleteButton } from "@/components/reminders/ConfirmDeleteButton";
import { deleteVinyl } from "@/lib/actions/crates";
import { getVinyl } from "@/lib/data/crates";

export default async function EditVinylPage({ params }: PageProps<"/crates/vinyls/[id]/edit">) {
  const vinyl = await getVinyl((await params).id);
  if (!vinyl) notFound();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Edit vinyl" back={{ href: `/crates/vinyls/${vinyl.id}`, label: vinyl.title }} />
      <VinylForm vinyl={vinyl} owned={vinyl.owned} />
      <ConfirmDeleteButton
        action={deleteVinyl}
        id={vinyl.id}
        label={vinyl.tracks.length > 0 ? `Delete vinyl (and its ${vinyl.tracks.length} tracks in crates)` : "Delete vinyl"}
      />
    </div>
  );
}
