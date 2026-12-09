import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { getTrack, getTracks, usbMatch } from "@/lib/data/crates";
import { mixSuggestions } from "@/lib/crates/mix";
import { formatDate } from "@/lib/format";
import { FundDot } from "@/components/invest/FundDot";
import { TrackLink, trackMeta } from "@/components/crates/ui";
import { usbLine } from "@/lib/crates/usb";
import { setHasFile } from "@/lib/actions/crates";

const ENERGY = ["", "Chill", "Warm", "Groovy", "Driving", "Peak"];

export default async function TrackPage({ params }: PageProps<"/crates/tracks/[id]">) {
  const { id } = await params;
  const [track, all] = await Promise.all([getTrack(id), getTracks()]);
  if (!track) notFound();
  const usb = await usbMatch(track.artist, track.title);
  const mixes = mixSuggestions(track, all);
  const meta = trackMeta(track);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        back={{ href: "/crates", label: "Crates" }}
        title={track.title}
        subtitle={track.artist}
        action={
          <Link href={`/crates/tracks/${track.id}/edit`} className="btn btn-outline inline-flex min-h-11 px-4 text-sm">
            Edit
          </Link>
        }
      />

      <section className="card flex flex-col gap-1 p-4 text-sm">
        {meta && <p>{meta}</p>}
        {track.vinyl && (
          <Link href={`/crates/vinyls/${track.vinyl.id}`} className="btn-ghost self-start underline">
            Side {track.side} of {track.vinyl.title} →
          </Link>
        )}
        {usb ? (
          <p className="text-ink-muted">✓ On your USB · {usbLine(usb)}</p>
        ) : track.vinylId ? null : (
          <form action={setHasFile.bind(null, track.id, !track.hasFile)} className="flex flex-wrap items-center gap-2">
            <span className="text-ink-muted">{track.hasFile ? "✓ You have it (not matched on your USB)" : "Wanted · not on your USB"}</span>
            <button type="submit" className="btn btn-ghost min-h-11 px-2 text-sm underline">
              {track.hasFile ? "Back to wanted" : "I have it"}
            </button>
          </form>
        )}
        {track.catalogNo && <p className="text-ink-muted">Cat. no. {track.catalogNo}</p>}
        {track.energy && (
          <p className="text-ink-muted">
            Energy {track.energy}/5 · {ENERGY[track.energy]}
          </p>
        )}
        {track.link && (
          <a href={track.link} target="_blank" rel="noopener noreferrer" className="btn btn-outline mt-2 inline-flex min-h-11 items-center gap-2 self-start px-4">
            Listen <ExternalLink size={14} aria-hidden="true" />
          </a>
        )}
      </section>

      {track.notes && (
        <section className="flex flex-col gap-2">
          <h2 className="section-title">Notes</h2>
          <p className="card p-4 text-sm whitespace-pre-line">{track.notes}</p>
        </section>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="section-title">In crates</h2>
        {track.crates.length === 0 ? (
          <p className="text-sm text-ink-muted">Not in a crate yet. Open a crate to add it.</p>
        ) : (
          <ul className="card-list">
            {track.crates.map(({ crate, note }) => (
              <li key={crate.id}>
                <Link href={`/crates/${crate.id}`} className="tap flex min-h-11 items-center gap-3 px-4 py-2.5">
                  <FundDot color={crate.color} className="h-3 w-3" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{crate.name}</span>
                    {note && <span className="block truncate text-[13px] text-ink-muted">{note}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {track.sets.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="section-title">Played in</h2>
          <ul className="card-list">
            {track.sets.map(({ set }) => (
              <li key={set.id}>
                <Link href={`/crates/sets/${set.id}`} className="tap flex min-h-11 items-center justify-between gap-3 px-4 py-2.5">
                  <span className="truncate">{set.name}</span>
                  {set.playedOn && <span className="text-sm text-ink-muted">{formatDate(set.playedOn)}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="section-title">Goes well with</h2>
        {mixes.length === 0 ? (
          <p className="text-sm text-ink-muted">
            {track.bpm || track.musicalKey ? "Nothing in your crates fits its BPM and key yet." : "Add a BPM or key to get mix suggestions."}
          </p>
        ) : (
          <ul className="card-list">
            {mixes.map((t) => (
              <li key={t.id} className="flex">
                <TrackLink track={t} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
