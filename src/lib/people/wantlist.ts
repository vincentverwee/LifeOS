// The partner site's wantlist reply, checked field by field: it comes from another server.

export type PartnerWish = { title: string; price: number | null; link: string | null; note: string | null };
export type PartnerVinyl = { artist: string; title: string; year: number | null; cover: string | null; price: number | null };

const str = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null);
/** Only http(s) links and covers get rendered. */
const url = (v: unknown) => {
  const s = str(v, 2000);
  return s && /^https?:\/\/\S+$/i.test(s) ? s : null;
};
const rows = (v: unknown): Record<string, unknown>[] =>
  Array.isArray(v) ? v.filter((r): r is Record<string, unknown> => !!r && typeof r === "object") : [];

/** null when the reply isn't a wantlist at all; bad rows are dropped, bad fields become null. */
export function parseWantlist(data: unknown): { wishes: PartnerWish[]; vinyls: PartnerVinyl[] } | null {
  if (!data || typeof data !== "object") return null;
  const { wishes, vinyls } = data as { wishes?: unknown; vinyls?: unknown };
  if (!Array.isArray(wishes) || !Array.isArray(vinyls)) return null;
  return {
    wishes: rows(wishes).flatMap((w) => {
      const title = str(w.title, 200);
      return title ? [{ title, price: num(w.price), link: url(w.link), note: str(w.note, 200) }] : [];
    }),
    vinyls: rows(vinyls).flatMap((v) => {
      const artist = str(v.artist, 200);
      const title = str(v.title, 200);
      return artist && title ? [{ artist, title, year: num(v.year), cover: url(v.cover), price: num(v.price) }] : [];
    }),
  };
}
