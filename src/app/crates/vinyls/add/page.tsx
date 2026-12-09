import { PageHeader } from "@/components/ui/PageHeader";
import { VinylForm } from "@/components/crates/VinylForm";

export const metadata = { title: "Add a vinyl" };

export default async function AddVinylPage({ searchParams }: PageProps<"/crates/vinyls/add">) {
  const want = (await searchParams).list === "want";
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={want ? "Add to wantlist" : "Add to collection"}
        back={want ? { href: "/crates/vinyls?list=want", label: "Wantlist" } : { href: "/crates/vinyls", label: "Collection" }}
      />
      <VinylForm owned={!want} />
    </div>
  );
}
