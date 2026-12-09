import { describe, expect, it } from "vitest";
import { formatDuration, matchKey, parseLibrary } from "./usb";
import { parseDiscogs, parseRelease, readTracklist } from "./discogs";

describe("matchKey", () => {
  it("ignores case, accents, punctuation, mix names and featured artists", () => {
    expect(matchKey("Artist & B", "Title (Original Mix)")).toBe("artist and b title");
    expect(matchKey("ARTIST x B", "Títle")).toBe(matchKey("artist and b", "title"));
    expect(matchKey("A feat. C", "Song")).toBe("a song");
    expect(matchKey("A", "Song (feat. C) [Extended Mix]")).toBe("a song");
  });
  it("keeps remix names apart", () => {
    expect(matchKey("A", "Song (B Remix)")).not.toBe(matchKey("A", "Song"));
  });
});

describe("parseLibrary", () => {
  const lib = {
    genres: {
      "01-Feest": { pad: "01 Feest & Populair/Feest", niveaus: ["1 Opwarmen", "2 Dansen"] },
      "03": { pad: "03 Techno", niveaus: ["1 Warm-up", "2 Driving"] },
      "07b": { pad: "07b Bassline", niveaus: [] },
    },
    tracks: [
      { pad: "03 Techno/2 Driving/X - Y.mp3", artiest: "X", titel: "Y", genre: "03", niveau: "2", bpm: 140, duur: 6.5 },
      { pad: "01 Feest & Populair/Feest/1 Opwarmen/Calvin harris - miracle.mp3", naam: "Calvin harris - miracle", artiest: "", titel: "", genre: "01-Feest", niveau: "1", bpm: 0 },
      { pad: "07b Bassline/Wasted Love.mp3", naam: "Wasted Love", genre: "07b", niveau: "" },
      { pad: "", titel: "skipped" },
    ],
  };
  it("names genres and levels without their numbers, falls back to the file name", () => {
    const rows = parseLibrary(lib);
    expect(rows).toHaveLength(3);
    expect(rows[0]).toMatchObject({ artist: "X", title: "Y", genre: "Techno", genreOrder: 1, level: "Driving", bpm: 140, durationMin: 6.5 });
    expect(rows[1]).toMatchObject({ artist: "Calvin harris", title: "miracle", genre: "Feest", genreOrder: 0, level: "Opwarmen", bpm: null });
    expect(rows[2]).toMatchObject({ artist: "", title: "Wasted Love", genre: "Bassline", level: null, matchKey: "wasted love" });
  });
  it("refuses something else", () => {
    expect(() => parseLibrary({ foo: 1 })).toThrow();
  });
});

describe("parseDiscogs", () => {
  it("splits artist and release, cleans Discogs numbering", () => {
    const hits = parseDiscogs({
      results: [
        { id: 1, title: "DJ Rush (2) - Motherfucker Is Jammin'", label: ["Kne' Deep (3)"], catno: "KD-12", year: "1996", style: ["Techno"], genre: ["Electronic"], thumb: "https://i.discogs.com/a.jpg", uri: "/release/1-x" },
        { id: 2, title: "No Separator", catno: "none", year: "", genre: ["Electronic"], thumb: "" },
        { title: "no id" },
      ],
    });
    expect(hits).toHaveLength(2);
    expect(hits[0]).toMatchObject({ artist: "DJ Rush", release: "Motherfucker Is Jammin'", label: "Kne' Deep", catalogNo: "KD-12", year: 1996, genre: "Techno", link: "https://www.discogs.com/release/1-x" });
    expect(hits[1]).toMatchObject({ artist: "", release: "No Separator", catalogNo: null, year: null, genre: "Electronic", thumb: null, link: "https://www.discogs.com/release/2" });
    expect(parseDiscogs(null)).toEqual([]);
  });
});

describe("formatDuration", () => {
  it("never shows 60 seconds", () => {
    expect(formatDuration(6.5)).toBe("6:30");
    expect(formatDuration(3.999)).toBe("4:00");
    expect(formatDuration(null)).toBeNull();
  });
});

describe("parseRelease", () => {
  it("keeps real sides, cleans names, finds the cover", () => {
    const r = parseRelease({
      id: 7,
      title: "Acid Tracks EP",
      artists: [{ name: "Phuture (2)" }],
      labels: [{ name: "Trax Records", catno: "TX142" }],
      year: 1987,
      styles: ["Acid House"],
      images: [{ type: "secondary", uri: "https://i.discogs.com/b.jpg" }, { type: "primary", uri: "https://i.discogs.com/a.jpg" }],
      uri: "https://www.discogs.com/release/7-acid",
      tracklist: [
        { position: "", title: "Side A", type_: "heading" },
        { position: "A", title: "Acid Tracks", duration: "11:43", type_: "track" },
        { position: "B1", title: "Your Only Friend", type_: "track", artists: [{ name: "Spanky*" }] },
      ],
    });
    expect(r).toMatchObject({ artist: "Phuture", release: "Acid Tracks EP", label: "Trax Records", catalogNo: "TX142", year: 1987, genre: "Acid House", cover: "https://i.discogs.com/a.jpg" });
    expect(r!.tracklist).toEqual([
      { position: "A", title: "Acid Tracks", duration: "11:43", artist: null },
      { position: "B1", title: "Your Only Friend", duration: null, artist: "Spanky" },
    ]);
    expect(readTracklist(JSON.parse(JSON.stringify(r!.tracklist)))).toEqual(r!.tracklist);
    expect(readTracklist([{ position: 1 }, null, "x"])).toEqual([]);
    expect(parseRelease({ message: "Release not found." })).toBeNull();
  });
});
