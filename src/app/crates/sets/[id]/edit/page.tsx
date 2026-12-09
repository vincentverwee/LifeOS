import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { SetForm } from "@/components/crates/SetForm";
import { ConfirmDeleteButton } from "@/components/reminders/ConfirmDeleteButton";
import { deleteSet } from "@/lib/actions/crates";
import { getSet } from "@/lib/data/crates";

export default async function EditSetPage({ params }: PageProps<"/crates/sets/[id]/edit">) {
  const { id } = await params;
  const set = await getSet(id);
  if (!set) notFound();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Edit set" back={{ href: `/crates/sets/${set.id}`, label: set.name }} />
      <SetForm set={set} />
      <ConfirmDeleteButton action={deleteSet} id={set.id} label="Delete set" />
    </div>
  );
}
