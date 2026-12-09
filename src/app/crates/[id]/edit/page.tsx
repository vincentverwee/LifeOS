import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { CrateForm } from "@/components/crates/CrateForm";
import { ConfirmDeleteButton } from "@/components/reminders/ConfirmDeleteButton";
import { deleteCrate } from "@/lib/actions/crates";
import { getCrate } from "@/lib/data/crates";

export default async function EditCratePage({ params }: PageProps<"/crates/[id]/edit">) {
  const { id } = await params;
  const crate = await getCrate(id);
  if (!crate) notFound();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Edit crate" back={{ href: `/crates/${crate.id}`, label: crate.name }} />
      <CrateForm crate={crate} />
      <ConfirmDeleteButton action={deleteCrate} id={crate.id} label="Delete crate (the tracks stay)" />
    </div>
  );
}
