import { PageHeader } from "@/components/ui/PageHeader";
import { Identifier } from "@/components/breeds/Identifier";

export const metadata = { title: "Identify a sheep" };

export default function IdentifyPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader back={{ href: "/sheep", label: "Sheep" }} title="Identify a sheep" subtitle="Answer what you can see; skip what you can't." />
      <Identifier />
    </div>
  );
}
