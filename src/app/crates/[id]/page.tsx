import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { getCrate, getTrackKeys, getTracks, getUsbGenres, getUsbTracks, getWantedTracks } from "@/lib/data/crates";
import { setCrateArchived } from "@/lib/actions/crates";
import { CrateTracks } from "@/components/crates/CrateTracks";
import { UsbPicker } from "@/components/crates/UsbPicker";
import { FundDot } from "@/components/invest/FundDot";

export default async function CratePage({ params, searchParams }: PageProps<"/crates/[id]">) {
  const [{ id }, { usb }] = await Promise.all([params, searchParams]);
  const genre = typeof usb === "string" ? usb : null;
  const [crate, allTracks, wanted, genres, usbTracks, keys] = await Promise.all([
    getCrate(id),
    getTracks(),
    getWantedTracks(),
    getUsbGenres(),
    genre ? getUsbTracks(genre) : [],
    genre ? getTrackKeys() : new Map<string, string>(),
  ]);
  if (!crate) notFound();
  const open = genres.some((g) => g.genre === genre) ? genre : null;
  const archive = setCrateArchived.bind(null, crate.id, !crate.isArchived);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        back={{ href: "/crates", label: "Crates" }}
        title={
          <span className="flex items-center gap-2">
            <FundDot color={crate.color} className="h-3.5 w-3.5" />
            {crate.name}
          </span>
        }
        subtitle={crate.isArchived ? `Archived${crate.description ? ` · ${crate.description}` : ""}` : crate.description}
        action={
          <Link href={`/crates/${crate.id}/edit`} className="btn btn-outline inline-flex min-h-11 px-4 text-sm">
            Edit
          </Link>
        }
      />

      {crate.notes && <p className="card p-4 text-sm whitespace-pre-line">{crate.notes}</p>}

      <CrateTracks crateId={crate.id} items={crate.items.map((i) => ({ track: i.track, note: i.note }))} allTracks={allTracks} wanted={wanted.map((t) => t.id)} />

      {genres.length > 0 && (
        <UsbPicker
          crateId={crate.id}
          genres={genres}
          open={open}
          tracks={open ? usbTracks : []}
          yours={Object.fromEntries(usbTracks.flatMap((u) => (keys.has(u.matchKey) ? [[u.matchKey, keys.get(u.matchKey)!]] : [])))}
          inCrate={crate.items.map((i) => i.track.id)}
        />
      )}

      <div className="flex flex-wrap gap-2">
        <Link href={`/crates/add?crate=${crate.id}`} className="btn btn-primary inline-flex min-h-11 px-4 text-sm font-semibold">
          + New track in this crate
        </Link>
        <form action={archive}>
          <button type="submit" className="btn btn-ghost inline-flex min-h-11 px-4 text-sm">
            {crate.isArchived ? "Bring back" : "Archive"}
          </button>
        </form>
      </div>
    </div>
  );
}
