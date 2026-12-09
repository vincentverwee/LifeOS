import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { getTrackKeys, getUsbGenres, getUsbTracks, type UsbRow } from "@/lib/data/crates";
import { formatDuration } from "@/lib/crates/usb";

export const metadata = { title: "Your USB" };

/** The DJ USB by genre folder (copied in by prisma/import-usb.ts); a genre lists its files by energy level. */
export default async function UsbPage({ searchParams }: PageProps<"/crates/usb">) {
  const { genre } = await searchParams;
  const genres = await getUsbGenres();
  const open = typeof genre === "string" ? genres.find((g) => g.genre === genre) : undefined;

  if (!open) {
    const total = genres.reduce((n, g) => n + g.tracks, 0);
    return (
      <div className="flex flex-col gap-6">
        <PageHeader back={{ href: "/crates", label: "Crates" }} title="Your USB" subtitle={`${total} tracks`} />
        {genres.length === 0 ? (
          <p className="text-sm text-ink-muted">
            Nothing imported yet. Run <code>npx tsx prisma/import-usb.ts</code> on your laptop.
          </p>
        ) : (
          <ul className="card-list">
            {genres.map((g) => (
              <li key={g.genre}>
                <Link href={`/crates/usb?genre=${encodeURIComponent(g.genre)}`} className="tap flex min-h-11 items-center gap-3 px-4 py-3">
                  <span className="min-w-0 flex-1 truncate font-medium">{g.genre}</span>
                  <span className="shrink-0 text-sm tabular-nums text-ink-muted">{g.tracks}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  const [tracks, mine] = await Promise.all([getUsbTracks(open.genre), getTrackKeys()]);
  const byLevel = new Map<string, UsbRow[]>();
  for (const t of tracks) byLevel.set(t.level ?? "", [...(byLevel.get(t.level ?? "") ?? []), t]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader back={{ href: "/crates/usb", label: "Your USB" }} title={open.genre} subtitle={`${open.tracks} tracks`} />
      {[...byLevel].map(([level, rows]) => (
        <section key={level} className="flex flex-col gap-2">
          {level && <h2 className="section-title">{level}</h2>}
          <ul className="card-list">
            {rows.map((u) => {
              const id = mine.get(u.matchKey);
              return (
                <li key={u.id}>
                  <Link href={id ? `/crates/tracks/${id}` : `/crates/add?usb=${u.id}`} className="tap flex min-h-11 items-center gap-3 px-4 py-2.5">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-foreground">
                        {u.artist ? `${u.artist} – ` : ""}
                        {u.title}
                      </span>
                      <span className="block truncate text-[13px] text-ink-muted">
                        {[u.bpm && `${Math.round(u.bpm)} BPM`, formatDuration(u.durationMin)].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm text-ink-muted">{id ? "✓ Yours" : "+ Add"}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
