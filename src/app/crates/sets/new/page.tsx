import { PageHeader } from "@/components/ui/PageHeader";
import { SetForm } from "@/components/crates/SetForm";

export const metadata = { title: "New set" };

export default function NewSetPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="New set" back={{ href: "/crates/sets", label: "Sets" }} />
      <SetForm />
    </div>
  );
}
