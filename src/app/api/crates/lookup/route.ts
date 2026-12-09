import { isAuthed } from "@/lib/auth";
import { getTrackKeys, searchUsb } from "@/lib/data/crates";
import { searchReleases } from "@/lib/data/discogs";
import { matchKey } from "@/lib/crates/usb";

/**
 * Look-up while typing (Discogs only with `DISCOGS_TOKEN`; repeats cached for a day):
 * - `?artist=&title=` (track form): your USB, Discogs releases with that track, your own track with the same name (`&discogs=0` skips Discogs).
 * - `?kind=vinyl&artist=&title=` (vinyl form): Discogs releases with that record title only.
 * - `?q=` (Crates search): your USB only.
 */
export async function GET(request: Request): Promise<Response> {
  const none = { usb: [], discogs: [], mine: null };
  if (!(await isAuthed())) return Response.json(none, { status: 401 });

  const params = new URL(request.url).searchParams;
  const artist = params.get("artist")?.trim().slice(0, 120) ?? "";
  const title = params.get("title")?.trim().slice(0, 160) ?? "";
  const q = (params.get("q")?.trim().slice(0, 200) || `${artist} ${title}`).trim();
  if (q.length < 3) return Response.json(none);

  if (params.get("kind") === "vinyl") return Response.json({ ...none, discogs: await searchReleases({ artist, release: title }) });

  const key = artist && title ? matchKey(artist, title) : "";
  const [usb, discogs, keys] = await Promise.all([
    searchUsb(q, key),
    (artist || title) && params.get("discogs") !== "0" ? searchReleases({ artist, track: title }) : [],
    key ? getTrackKeys() : null,
  ]);
  return Response.json({ usb, discogs, mine: (key && keys?.get(key)) || null });
}
