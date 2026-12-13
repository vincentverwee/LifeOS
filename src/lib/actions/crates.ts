"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { knownError } from "@/lib/prismaErrors";
import { parseAmount, parseDateKey } from "@/lib/format";
import { getTodayKey, readPastDate } from "@/lib/today";
import { isCategoryColorSlot } from "@/lib/categoryPalette";
import { normalizeKey } from "@/lib/crates/mix";
import { parsePattern } from "@/lib/crates/acid";
import { MAX_LEVEL, type TrainingMode } from "@/lib/crates/training";
import { ACID_LESSONS_BY_ID } from "@/lib/crates/acidLessons";
import { monthFor } from "@/lib/data/ensureMonth";
import { createExpense, deleteExpense } from "@/lib/actions/expenses";
import { getRelease } from "@/lib/data/discogs";
import { getTrackKeys } from "@/lib/data/crates";
import { readTracklist } from "@/lib/crates/discogs";
import { notifyPartnerWish } from "@/lib/data/partner";
import { after } from "next/server";

export type CratesFormState = { ok: false; error: string } | null;
export type CratesResult = { ok: true } | { ok: false; error: string };

const MAX_NOTES = 2000;

function revalidate() {
  revalidatePath("/"); // Home tile
  revalidatePath("/crates", "layout");
}

const text = (fd: FormData, key: string, max: number) => String(fd.get(key) ?? "").trim().slice(0, max) || null;

function readLink(fd: FormData): string | null | { error: string } {
  const link = text(fd, "link", 2000);
  if (link && !/^https?:\/\/\S+$/i.test(link)) return { error: "Links start with http:// or https://." };
  // the DB check is case-sensitive and iOS capitalises "Https://"
  return link && link.replace(/^https?:/i, (scheme) => scheme.toLowerCase());
}

// ── Crates ──

export async function saveCrate(_prev: CratesFormState, fd: FormData): Promise<CratesFormState> {
  await requireAuth();
  const id = text(fd, "id", 40);
  const name = text(fd, "name", 60);
  if (!name) return { ok: false, error: "Give the crate a name." };
  const color = String(fd.get("color") ?? "blue");
  const data = {
    name,
    description: text(fd, "description", 200),
    notes: text(fd, "notes", MAX_NOTES),
    color: isCategoryColorSlot(color) ? color : "blue",
  };
  let crateId = id;
  try {
    if (id) {
      const { count } = await prisma.crate.updateMany({ where: { id }, data });
      if (count === 0) return { ok: false, error: "That crate no longer exists." };
    } else {
      crateId = (await prisma.crate.create({ data, select: { id: true } })).id;
    }
  } catch (e) {
    return knownError(e, { P2002: "You already have a crate with that name." });
  }
  revalidate();
  redirect(`/crates/${crateId}`);
}

export async function setCrateArchived(id: string, archived: boolean): Promise<void> {
  await requireAuth();
  await prisma.crate.updateMany({ where: { id: String(id) }, data: { isArchived: archived === true } });
  revalidate();
}

/** The tracks stay; only their place in this crate goes. */
export async function deleteCrate(fd: FormData): Promise<void> {
  await requireAuth();
  await prisma.crate.deleteMany({ where: { id: String(fd.get("id") ?? "") } });
  revalidate();
  redirect("/crates");
}

/** `restore` = what `removeFromCrate` returned, so Undo puts it back in its place with its note. */
export async function addToCrate(
  crateId: string,
  trackId: string,
  restore?: { position: number; note: string | null },
): Promise<CratesResult> {
  await requireAuth();
  const last = await prisma.crateItem.aggregate({ where: { crateId: String(crateId) }, _max: { position: true } });
  const position = Number.isInteger(restore?.position) ? restore!.position : (last._max.position ?? -1) + 1;
  const note = typeof restore?.note === "string" ? restore.note.slice(0, 500) : null;
  try {
    await prisma.crateItem.upsert({
      where: { crateId_trackId: { crateId: String(crateId), trackId: String(trackId) } },
      create: { crateId: String(crateId), trackId: String(trackId), position, note },
      update: {},
    });
  } catch (e) {
    return knownError(e, { P2003: "That crate or track no longer exists." });
  }
  revalidate();
  return { ok: true };
}

/** One tap on the crate page's USB list: your track with the same matchKey, else a new one from the file, into the crate. */
export async function addUsbToCrate(crateId: string, usbId: string): Promise<{ ok: true; trackId: string } | { ok: false; error: string }> {
  await requireAuth();
  const [crate, usb] = await Promise.all([
    prisma.crate.count({ where: { id: String(crateId) } }),
    prisma.usbTrack.findUnique({ where: { id: String(usbId) }, select: { artist: true, title: true, genre: true, bpm: true, matchKey: true } }),
  ]);
  if (!crate) return { ok: false, error: "That crate no longer exists." };
  if (!usb) return { ok: false, error: "That file is no longer on your USB." };
  let trackId = (await getTrackKeys()).get(usb.matchKey);
  if (!trackId) {
    if (!usb.artist.trim()) return { ok: false, error: "No artist on this file: add it by hand." };
    const bpm = usb.bpm === null ? null : Math.round(usb.bpm * 10) / 10;
    const track = await prisma.crateTrack.create({
      data: {
        artist: usb.artist.trim().slice(0, 120),
        title: usb.title.trim().slice(0, 160),
        genre: usb.genre.slice(0, 40) || null,
        bpm: bpm !== null && bpm >= 40 && bpm <= 250 ? bpm : null,
      },
      select: { id: true },
    });
    trackId = track.id;
  }
  const added = await addToCrate(String(crateId), trackId);
  return added.ok ? { ok: true, trackId } : added;
}

export async function removeFromCrate(crateId: string, trackId: string): Promise<{ position: number; note: string | null } | null> {
  await requireAuth();
  const where = { crateId_trackId: { crateId: String(crateId), trackId: String(trackId) } };
  const removed = await prisma.crateItem.delete({ where, select: { position: true, note: true } }).catch(() => null);
  revalidate();
  return removed;
}

/** Saves the order the screen shows (a list of track ids). */
export async function reorderCrate(crateId: string, trackIds: string[]): Promise<void> {
  await requireAuth();
  if (!Array.isArray(trackIds) || trackIds.length > 2000) return;
  await prisma.$transaction(
    trackIds.map((trackId, position) =>
      prisma.crateItem.updateMany({ where: { crateId: String(crateId), trackId: String(trackId) }, data: { position } }),
    ),
  );
  revalidate();
}

export async function setCrateItemNote(crateId: string, trackId: string, note: string): Promise<void> {
  await requireAuth();
  await prisma.crateItem.updateMany({
    where: { crateId: String(crateId), trackId: String(trackId) },
    data: { note: String(note ?? "").trim().slice(0, 500) || null },
  });
  revalidate();
}

// ── Tracks ──

type TrackFields = {
  artist: string;
  title: string;
  label: string | null;
  catalogNo: string | null;
  year: number | null;
  bpm: number | null;
  musicalKey: string | null;
  energy: number | null;
  link: string | null;
  notes: string | null;
  genre: string | null;
};

function readTrack(fd: FormData): TrackFields | string {
  const artist = text(fd, "artist", 120);
  const title = text(fd, "title", 160);
  if (!artist || !title) return "Fill in the artist and the title.";
  const yearRaw = text(fd, "year", 4);
  const year = yearRaw ? Number(yearRaw) : null;
  if (year !== null && !(Number.isInteger(year) && year >= 1900 && year <= 2100)) return "That year isn't valid.";
  const bpmRaw = text(fd, "bpm", 8)?.replace(",", ".");
  const bpm = bpmRaw ? Math.round(Number(bpmRaw) * 10) / 10 : null;
  if (bpm !== null && !(bpm >= 40 && bpm <= 250)) return "BPM goes from 40 to 250.";
  const keyRaw = text(fd, "musicalKey", 3);
  const musicalKey = keyRaw ? normalizeKey(keyRaw) : null;
  if (keyRaw && !musicalKey) return "Keys are Camelot, like 8A or 11B.";
  const energyRaw = text(fd, "energy", 1);
  const energy = energyRaw ? Number(energyRaw) : null;
  if (energy !== null && !(Number.isInteger(energy) && energy >= 1 && energy <= 5)) return "Energy goes from 1 to 5.";
  const link = readLink(fd);
  if (link && typeof link === "object") return link.error;
  return {
    artist,
    title,
    label: text(fd, "label", 120),
    catalogNo: text(fd, "catalogNo", 40),
    year,
    bpm,
    musicalKey,
    energy,
    link,
    notes: text(fd, "notes", MAX_NOTES),
    genre: text(fd, "genre", 40),
  };
}

/** Add (straight into `crateId` when given) or edit a track. */
export async function saveTrack(_prev: CratesFormState, fd: FormData): Promise<CratesFormState> {
  await requireAuth();
  const id = text(fd, "id", 40);
  const fields = readTrack(fd);
  if (typeof fields === "string") return { ok: false, error: fields };
  if (id) {
    const { count } = await prisma.crateTrack.updateMany({ where: { id }, data: fields });
    if (count === 0) return { ok: false, error: "That track no longer exists." };
    revalidate();
    redirect(`/crates/tracks/${id}`);
  }
  const crateId = text(fd, "crateId", 40);
  // checked first, or the track is saved while the form shows an error and a resubmit makes a copy
  if (crateId && !(await prisma.crate.count({ where: { id: crateId } }))) return { ok: false, error: "That crate no longer exists." };
  const track = await prisma.crateTrack.create({ data: fields, select: { id: true } });
  if (crateId) {
    const added = await addToCrate(crateId, track.id);
    if (!added.ok) return added;
  }
  revalidate();
  redirect(crateId ? `/crates/${crateId}` : `/crates/tracks/${track.id}`);
}

/** "I have it" (or back to wanted) for a digital track the USB match misses. */
export async function setHasFile(id: string, hasFile: boolean): Promise<void> {
  await requireAuth();
  await prisma.crateTrack.updateMany({ where: { id, vinylId: null }, data: { hasFile } });
  revalidate();
}

/** Leaves every crate and set it was in. */
export async function deleteTrack(fd: FormData): Promise<void> {
  await requireAuth();
  await prisma.crateTrack.deleteMany({ where: { id: String(fd.get("id") ?? "") } });
  revalidate();
  redirect("/crates");
}

// ── Vinyls (collection + wantlist) ──

export type VinylFormState = CratesFormState;

/** Add a vinyl (to the collection or the wantlist) or edit one. A Discogs pick brings its tracklist along. */
export async function saveVinyl(_prev: VinylFormState, fd: FormData): Promise<VinylFormState> {
  await requireAuth();
  const id = text(fd, "id", 40);
  const artist = text(fd, "artist", 120);
  const title = text(fd, "title", 160);
  if (!artist || !title) return { ok: false, error: "Fill in the artist and the title." };
  const priceRaw = text(fd, "price", 20);
  const price = priceRaw ? parseAmount(priceRaw) : null;
  if (priceRaw && price === null) return { ok: false, error: "That price isn't valid." };
  const yearRaw = text(fd, "year", 4);
  const year = yearRaw ? Number(yearRaw) : null;
  if (year !== null && !(Number.isInteger(year) && year >= 1900 && year <= 2100)) return { ok: false, error: "That year isn't valid." };
  const link = readLink(fd);
  if (link && typeof link === "object") return { ok: false, error: link.error };
  const discogsId = Number(text(fd, "discogsId", 12)) || null;
  const data = {
    artist,
    title,
    label: text(fd, "label", 120),
    catalogNo: text(fd, "catalogNo", 40),
    year,
    link,
    price,
    heardAt: text(fd, "heardAt", 120),
    note: text(fd, "note", 500),
    discogsId,
  };

  const before = id ? await prisma.vinyl.findUnique({ where: { id }, select: { discogsId: true, tracklist: true } }) : null;
  if (id && !before) return { ok: false, error: "That vinyl no longer exists." };
  // a new Discogs pick, or one whose tracklist never came through, fetches it now (one request)
  const found = discogsId && (discogsId !== before?.discogsId || readTracklist(before?.tracklist).length === 0) ? await getRelease(discogsId) : null;
  const fromDiscogs = found ? { tracklist: found.tracklist, cover: found.cover } : discogsId ? {} : { tracklist: [], cover: null };

  const vinyl = id
    ? await prisma.vinyl.update({ where: { id }, data: { ...data, ...fromDiscogs }, select: { id: true } })
    : await prisma.vinyl.create({ data: { ...data, ...fromDiscogs, owned: fd.get("owned") === "1" }, select: { id: true } });
  // A new record on the wantlist shows on the partner's site: tell them.
  if (!id && fd.get("owned") !== "1") after(() => notifyPartnerWish(vinyl.id, `${data.artist} – ${data.title}`));
  revalidate();
  redirect(`/crates/vinyls/${vinyl.id}`);
}

/** Its sides leave every crate and set too. */
export async function deleteVinyl(fd: FormData): Promise<void> {
  await requireAuth();
  const vinyl = await prisma.vinyl.findUnique({ where: { id: String(fd.get("id") ?? "") }, select: { id: true, owned: true } });
  if (vinyl) await prisma.vinyl.delete({ where: { id: vinyl.id } });
  revalidate();
  redirect(vinyl && !vinyl.owned ? "/crates/vinyls?list=want" : "/crates/vinyls");
}

export type BoughtInput = {
  id: string;
  date: string;
  price: string;
  /** Log a Budget expense in this category (empty = don't). */
  categoryId: string;
};

/** Wantlist → collection, dated, optionally logged in Budget. */
export async function markBought(input: BoughtInput): Promise<CratesResult> {
  await requireAuth();
  const item = await prisma.vinyl.findUnique({ where: { id: String(input.id) } });
  if (!item) return { ok: false, error: "That record is no longer on the list." };
  if (item.owned) return { ok: true }; // a double tap or another device
  const date = await readPastDate(input.date);
  if (typeof date === "object") return { ok: false, error: date.error };
  const priceRaw = String(input.price ?? "").trim();
  const price = priceRaw ? parseAmount(priceRaw) : null;
  if (priceRaw && price === null) return { ok: false, error: "That price isn't valid." };
  if (input.categoryId && !price) return { ok: false, error: "Fill in what you paid to log it in Budget." };

  // Claim it before logging anything: a second device or a retry finds it taken and stops.
  const boughtOn = new Date(`${date}T00:00:00Z`);
  const claim = await prisma.vinyl.updateMany({ where: { id: item.id, owned: false }, data: { owned: true, boughtOn } });
  if (claim.count === 0) return { ok: true };
  const release = () => prisma.vinyl.updateMany({ where: { id: item.id }, data: { owned: false, boughtOn: null } });

  let expenseId: string | null = null;
  if (input.categoryId && price) {
    const month = await monthFor(date, await getTodayKey());
    if (!month) {
      await release();
      return { ok: false, error: "No budget month covers that date." };
    }
    const expense = await createExpense({
      period: { type: "cycle", id: month.id },
      categoryId: String(input.categoryId),
      amount: price,
      date,
      note: `${item.artist} – ${item.title}`,
    });
    if (!expense.ok) {
      await release();
      return expense;
    }
    expenseId = expense.expenseId;
  }

  await prisma.vinyl.updateMany({ where: { id: item.id }, data: { price: price ?? item.price, expenseId } });
  revalidate();
  return { ok: true };
}

/** Back on the wantlist: the expense goes too. Sides already added to crates stay. */
export async function undoBought(id: string): Promise<void> {
  await requireAuth();
  const item = await prisma.vinyl.findUnique({ where: { id: String(id) } });
  if (!item?.boughtOn) return;
  await prisma.vinyl.update({ where: { id: item.id }, data: { owned: false, boughtOn: null, expenseId: null } });
  if (item.expenseId) await deleteExpense(item.expenseId);
  revalidate();
}

/** One side of an owned vinyl as a track (once), optionally straight into a crate. */
export async function addSide(vinylId: string, position: string, crateId: string): Promise<{ ok: true; trackId: string } | { ok: false; error: string }> {
  await requireAuth();
  const vinyl = await prisma.vinyl.findUnique({ where: { id: String(vinylId) } });
  if (!vinyl?.owned) return { ok: false, error: "Only vinyls in your collection go into crates." };
  const side = readTracklist(vinyl.tracklist).find((t) => t.position === String(position));
  if (!side) return { ok: false, error: "That side isn't on this record." };
  const existing = await prisma.crateTrack.findFirst({ where: { vinylId: vinyl.id, side: side.position }, select: { id: true } });
  const trackId =
    existing?.id ??
    (
      await prisma.crateTrack.create({
        data: {
          artist: (side.artist ?? vinyl.artist).slice(0, 120),
          title: side.title,
          label: vinyl.label,
          catalogNo: vinyl.catalogNo,
          year: vinyl.year,
          link: vinyl.link,
          vinylId: vinyl.id,
          side: side.position,
        },
        select: { id: true },
      })
    ).id;
  if (crateId) {
    const added = await addToCrate(String(crateId), trackId);
    if (!added.ok) return added;
  }
  revalidate();
  return { ok: true, trackId };
}

// ── Sets ──

export async function saveSet(_prev: CratesFormState, fd: FormData): Promise<CratesFormState> {
  await requireAuth();
  const id = text(fd, "id", 40);
  const name = text(fd, "name", 80);
  if (!name) return { ok: false, error: "Give the set a name." };
  const playedRaw = text(fd, "playedOn", 10);
  const playedOn = playedRaw ? parseDateKey(playedRaw) : null;
  if (playedRaw && !playedOn) return { ok: false, error: "That date isn't valid." };
  const data = {
    name,
    venue: text(fd, "venue", 120),
    notes: text(fd, "notes", MAX_NOTES),
    playedOn: playedOn ? new Date(`${playedOn}T00:00:00Z`) : null,
  };
  let setId = id;
  if (id) {
    const { count } = await prisma.djSet.updateMany({ where: { id }, data });
    if (count === 0) return { ok: false, error: "That set no longer exists." };
  } else {
    setId = (await prisma.djSet.create({ data, select: { id: true } })).id;
  }
  revalidate();
  redirect(`/crates/sets/${setId}`);
}

export async function deleteSet(fd: FormData): Promise<void> {
  await requireAuth();
  await prisma.djSet.deleteMany({ where: { id: String(fd.get("id") ?? "") } });
  revalidate();
  redirect("/crates/sets");
}

/** Replaces the set's running order with what the screen shows. */
export async function setSetTracks(setId: string, entries: { trackId: string; note: string | null }[]): Promise<CratesResult> {
  await requireAuth();
  if (!Array.isArray(entries) || entries.length > 300) return { ok: false, error: "That's too many tracks for one set." };
  try {
    await prisma.$transaction([
      prisma.djSetTrack.deleteMany({ where: { setId: String(setId) } }),
      prisma.djSetTrack.createMany({
        data: entries.map((e, position) => ({
          setId: String(setId),
          trackId: String(e.trackId),
          position,
          note: String(e.note ?? "").trim().slice(0, 300) || null,
        })),
      }),
    ]);
  } catch (e) {
    return knownError(e, { P2003: "A track or the set no longer exists. Reload and try again." });
  }
  revalidate();
  return { ok: true };
}

// ── 303 patterns ──

export type SavePatternInput = {
  id: string;
  name: string;
  notes: string | null;
  crateId: string | null;
  fromLesson: string | null;
  pattern: unknown;
};

export async function savePattern(input: SavePatternInput): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  await requireAuth();
  const pattern = parsePattern(input.pattern);
  if (!pattern) return { ok: false, error: "That pattern isn't valid." };
  const name = String(input.name ?? "").trim().slice(0, 60);
  if (!name) return { ok: false, error: "Give the pattern a name." };
  const fromLesson = input.fromLesson && ACID_LESSONS_BY_ID.has(input.fromLesson) ? input.fromLesson : null;
  const data = {
    ...pattern,
    steps: pattern.steps,
    name,
    notes: String(input.notes ?? "").trim().slice(0, MAX_NOTES) || null,
    crateId: input.crateId ? String(input.crateId) : null,
  };
  // The editor page owns the id (a fresh UUID for a new pattern), so a retried first save can't make two.
  const id = String(input.id ?? "");
  if (!/^[\w-]{1,40}$/.test(id)) return { ok: false, error: "That pattern isn't valid." };
  try {
    await prisma.acidPattern.upsert({ where: { id }, update: data, create: { ...data, id, fromLesson }, select: { id: true } });
    revalidate();
    return { ok: true, id };
  } catch (e) {
    return knownError(e, { P2003: "That crate no longer exists." });
  }
}

export async function deletePattern(id: string): Promise<void> {
  await requireAuth();
  await prisma.acidPattern.deleteMany({ where: { id: String(id) } });
  revalidate();
}

export async function saveTrainingRound(input: { mode: TrainingMode; level: number; correct: number; total: number }): Promise<CratesResult> {
  await requireAuth();
  const { mode, level, correct, total } = input;
  if (mode !== "notes" && mode !== "sound") return { ok: false, error: "Unknown mode." };
  if (!Number.isInteger(level) || level < 1 || level > MAX_LEVEL[mode]) return { ok: false, error: "Unknown level." };
  if (!Number.isInteger(total) || total < 1 || total > 100 || !Number.isInteger(correct) || correct < 0 || correct > total)
    return { ok: false, error: "That score isn't valid." };
  const today = await getTodayKey();
  await prisma.acidTrainingRound.create({ data: { mode, level, correct, total, playedOn: new Date(`${today}T00:00:00Z`) } });
  revalidatePath("/crates/acid", "layout");
  return { ok: true };
}
