import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { BreedGrid } from "@/components/breeds/BreedGrid";
import { BREEDS } from "@/lib/breeds/breeds";
import { getOwnPhotos, getSpotted } from "@/lib/data/breeds";
import { THEME } from "@/lib/theme";

export default async function BreedsPage() {
  if (THEME === "cat") notFound(); // sheep site only
  const [spotted, ownPhotos] = await Promise.all([getSpotted(), getOwnPhotos()]);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader section="breeds" title="Sheep breeds" subtitle={`${spotted.size} of ${BREEDS.length} spotted`} />
      <BreedGrid breeds={BREEDS} spotted={[...spotted.keys()]} ownPhotos={Object.fromEntries(ownPhotos)} />
    </div>
  );
}
