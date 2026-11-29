import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { BreedGrid } from "@/components/breeds/BreedGrid";
import { BREEDS, orderBreeds } from "@/lib/breeds/breeds";
import { getOwnPhotos, getSpotted } from "@/lib/data/breeds";
import { THEME } from "@/lib/theme";

export default async function BreedsPage() {
  if (THEME === "cat") notFound(); // sheep site only
  const [spotted, ownPhotos] = await Promise.all([getSpotted(), getOwnPhotos()]);
  const ordered = orderBreeds(BREEDS, spotted);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        section="breeds"
        title="Sheep breeds"
        subtitle={`${spotted.size} of ${BREEDS.length} spotted`}
        action={
          <Link href="/breeds/identify" className="btn btn-primary inline-flex min-h-11 shrink-0 items-center px-4 text-sm font-semibold">
            Identify
          </Link>
        }
      />
      <BreedGrid breeds={ordered} spotted={[...spotted.keys()]} ownPhotos={Object.fromEntries(ownPhotos)} />
    </div>
  );
}
