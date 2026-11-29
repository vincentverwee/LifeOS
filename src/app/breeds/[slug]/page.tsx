import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { SightingForm } from "@/components/breeds/SightingForm";
import { SightingList } from "@/components/breeds/SightingList";
import { Fragment } from "react";
import { BREEDS_BY_SLUG, breedPhoto, SPOT_LABELS, USE_LABELS } from "@/lib/breeds/breeds";
import { getBreedSightings } from "@/lib/data/breeds";
import { getTodayKey } from "@/lib/today";
import { THEME } from "@/lib/theme";

export default async function BreedPage({ params }: PageProps<"/breeds/[slug]">) {
  const { slug } = await params;
  const breed = BREEDS_BY_SLUG.get(slug);
  if (!breed || THEME === "cat") notFound();
  const [sightings, todayKey] = await Promise.all([getBreedSightings(slug), getTodayKey()]);
  const spot = SPOT_LABELS.filter(([key]) => breed.spot[key]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        back={{ href: "/breeds", label: "Breeds" }}
        title={breed.name}
        subtitle={`${breed.origin} · ${USE_LABELS[breed.use]}`}
      />

      <figure className="overflow-hidden rounded-2xl border border-border bg-surface">
        {/* eslint-disable-next-line @next/next/no-img-element -- a local photo, already sized */}
        <img src={breedPhoto(slug)} alt={`A ${breed.name} sheep`} className="aspect-[4/3] w-full object-cover" />
        <figcaption className="px-3 py-2 text-xs text-ink-muted">
          Photo: {breed.credit.author || "unknown"} ·{" "}
          <a href={breed.credit.url} target="_blank" rel="noreferrer" className="underline">
            {breed.credit.license}, Wikimedia Commons
          </a>
        </figcaption>
      </figure>

      <section className="card flex flex-col gap-4">
        {spot.length > 0 && (
          <div>
            <h2 className="section-title">How to spot it</h2>
            <dl className="mt-2 grid grid-cols-[4.5rem_1fr] gap-x-3 gap-y-2">
              {spot.map(([key, label]) => (
                <Fragment key={key}>
                  <dt className="text-sm text-ink-muted">{label}</dt>
                  <dd className="text-foreground">{breed.spot[key]}</dd>
                </Fragment>
              ))}
            </dl>
          </div>
        )}
        <div>
          <h2 className="section-title">Did you know</h2>
          <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-foreground marker:text-primary">
            {breed.facts.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="section-title">{sightings.length === 0 ? "Not spotted yet" : `Spotted ${sightings.length === 1 ? "once" : `${sightings.length} times`}`}</h2>
        <SightingForm breed={slug} todayKey={todayKey} />
        {sightings.length > 0 && <SightingList sightings={sightings} todayKey={todayKey} />}
      </section>
    </div>
  );
}
