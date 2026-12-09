import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { getWantedTracks } from "@/lib/data/crates";
import { TrackLink } from "@/components/crates/ui";

export const metadata = { title: "Wanted tracks" };

/** Digital tracks not on the USB yet: they leave this list on the next USB import, or with "I have it" on the track. */
export default async function WantedPage() {
  const tracks = await getWantedTracks();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader back={{ href: "/crates", label: "Crates" }} title="Wanted tracks" subtitle={`${tracks.length} to get`} />
      {tracks.length === 0 ? (
        <p className="text-sm text-ink-muted">
          Every track you added is on your USB. <Link href="/crates/add" className="btn-ghost underline">Add a track</Link> you want to get.
        </p>
      ) : (
        <ul className="card-list">
          {tracks.map((t) => (
            <li key={t.id} className="flex">
              <TrackLink track={t} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
