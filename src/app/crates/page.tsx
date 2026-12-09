import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { getCrates, getTracks, getUsbGenres, getWantedTracks } from "@/lib/data/crates";
import { FundDot } from "@/components/invest/FundDot";
import { TrackSearch } from "@/components/crates/TrackSearch";
import { Disclosure } from "@/components/Disclosure";

export const metadata = { title: "Crates" };

export default async function CratesPage() {
  const [crates, tracks, usbGenres, wanted] = await Promise.all([getCrates(), getTracks(), getUsbGenres(), getWantedTracks()]);
  const usbTracks = usbGenres.reduce((n, g) => n + g.tracks, 0);
  const active = crates.filter((c) => !c.isArchived);
  const archived = crates.filter((c) => c.isArchived);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        section="crates"
        title="Crates"
        action={
          <Link href="/crates/new" className="btn btn-primary inline-flex min-h-11 px-5 text-sm font-semibold">
            + Crate
          </Link>
        }
      />

      {active.length === 0 ? (
        <div className="card flex flex-col gap-2 p-4">
          <p className="font-medium">Start your first crate</p>
          <p className="text-sm text-ink-muted">A crate is a bunch of records that belong together: a vibe, a gig, a mood. Tracks can sit in as many crates as you like.</p>
          <Link href="/crates/new" className="btn btn-outline mt-1 inline-flex min-h-11 self-start px-4 text-sm">
            New crate
          </Link>
        </div>
      ) : (
        <ul className="card-list">
          {active.map((c) => (
            <li key={c.id}>
              <Link href={`/crates/${c.id}`} className="tap flex min-h-11 items-center gap-3 px-4 py-3">
                <FundDot color={c.color} className="h-3 w-3" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{c.name}</span>
                  {c.description && <span className="block truncate text-[13px] text-ink-muted">{c.description}</span>}
                </span>
                <span className="shrink-0 text-sm tabular-nums text-ink-muted">{c.tracks}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {usbTracks > 0 && (
        <Link href="/crates/usb" className="card tap flex min-h-11 items-center gap-3 px-4 py-3">
          <span className="min-w-0 flex-1">
            <span className="block font-medium">Your USB</span>
            <span className="block truncate text-[13px] text-ink-muted">
              {usbTracks} tracks · {usbGenres.length} genres
            </span>
          </span>
          <span aria-hidden="true" className="text-ink-muted">
            ›
          </span>
        </Link>
      )}

      {wanted.length > 0 && (
        <Link href="/crates/wanted" className="card tap flex min-h-11 items-center gap-3 px-4 py-3">
          <span className="min-w-0 flex-1">
            <span className="block font-medium">Wanted tracks</span>
            <span className="block truncate text-[13px] text-ink-muted">{wanted.length} not on your USB yet</span>
          </span>
          <span aria-hidden="true" className="text-ink-muted">
            ›
          </span>
        </Link>
      )}

      {(tracks.length > 0 || usbTracks > 0) && <TrackSearch tracks={tracks} usb={usbTracks > 0} />}

      {archived.length > 0 && (
        <Disclosure title={`Archived crates (${archived.length})`}>
          <ul className="card-list">
            {archived.map((c) => (
              <li key={c.id}>
                <Link href={`/crates/${c.id}`} className="tap flex min-h-11 items-center gap-3 px-4 py-3 text-ink-muted">
                  <FundDot color={c.color} className="h-3 w-3" />
                  <span className="flex-1 truncate">{c.name}</span>
                  <span className="text-sm tabular-nums">{c.tracks}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Disclosure>
      )}
    </div>
  );
}
