import { PageHeader } from "@/components/ui/PageHeader";
import { TrackForm } from "@/components/crates/TrackForm";
import { getCrates, getGenreNames, getTracks, getUsbTrack } from "@/lib/data/crates";

export const metadata = { title: "Add a track" };

export default async function AddTrackPage({ searchParams }: PageProps<"/crates/add">) {
  const { crate, usb: usbId } = await searchParams;
  const [crates, tracks, genres, usb] = await Promise.all([
    getCrates(),
    getTracks(),
    getGenreNames(),
    typeof usbId === "string" ? getUsbTrack(usbId) : null,
  ]);
  const crateId = typeof crate === "string" ? crate : undefined;
  const from = crates.find((c) => c.id === crateId);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Add a track" back={from ? { href: `/crates/${from.id}`, label: from.name } : { href: "/crates", label: "Crates" }} />
      <TrackForm
        crates={crates.filter((c) => !c.isArchived)}
        crateId={from?.id}
        artists={[...new Set(tracks.map((t) => t.artist))].sort()}
        genres={genres}
        defaults={usb ? { artist: usb.artist, title: usb.title, genre: usb.genre, bpm: usb.bpm } : undefined}
      />
    </div>
  );
}
