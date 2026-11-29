import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { Identifier } from "@/components/breeds/Identifier";
import { THEME } from "@/lib/theme";

export const metadata = { title: "Identify a sheep" };

export default function IdentifyPage() {
  if (THEME === "cat") notFound(); // sheep site only
  return (
    <div className="flex flex-col gap-6">
      <PageHeader back={{ href: "/breeds", label: "Breeds" }} title="Identify a sheep" subtitle="Answer what you can see; skip what you can't." />
      <Identifier />
    </div>
  );
}
