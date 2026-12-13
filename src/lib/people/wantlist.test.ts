import { describe, expect, it } from "vitest";
import { parseWantlist } from "./wantlist";

describe("parseWantlist", () => {
  it("rejects replies that aren't a wantlist", () => {
    expect(parseWantlist(null)).toBeNull();
    expect(parseWantlist("<html>")).toBeNull();
    expect(parseWantlist({ wishes: [] })).toBeNull();
  });

  it("keeps good rows and cleans bad fields", () => {
    const parsed = parseWantlist({
      wishes: [
        { title: " Socks ", price: 12.5, link: "https://shop.example/socks", note: "size 43" },
        { title: "Book", price: -1, link: "javascript:alert(1)", note: 5 },
        { title: "" },
        null,
      ],
      vinyls: [
        { artist: "Artist", title: "Record", year: 1999, cover: "http://img.example/c.jpg", price: "20" },
        { artist: "No title" },
      ],
    });
    expect(parsed).toEqual({
      wishes: [
        { title: "Socks", price: 12.5, link: "https://shop.example/socks", note: "size 43" },
        { title: "Book", price: null, link: null, note: null },
      ],
      vinyls: [{ artist: "Artist", title: "Record", year: 1999, cover: "http://img.example/c.jpg", price: null }],
    });
  });

  it("cuts long titles", () => {
    expect(parseWantlist({ wishes: [{ title: "x".repeat(500) }], vinyls: [] })!.wishes[0].title).toHaveLength(200);
  });
});
