import { describe, expect, it } from "vitest";
import { catalogue, names, playerPage } from "./player-page";

const piece = catalogue.tracks.find((t) => t.performer && t.performer !== t.composer)!;

describe("the page of a piece", () => {
  it("says what it is, at its own address, in every language", () => {
    const page = playerPage("piece", piece.id, "de") ?? "";
    expect(page).toContain(
      `<title>${piece.title.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)}`,
    );
    expect(page).toContain("gespielt von");
    expect(page).toMatch(new RegExp(`rel="canonical" href="https://[^/"]+/de/piece/${piece.id}"`));
    expect(page).toMatch(new RegExp(`hreflang="en" href="https://[^/"]+/piece/${piece.id}"`));
    expect(page.match(/<base href="\/">/g)).toHaveLength(1);
    expect(playerPage("piece", piece.id, "en")?.match(/<base href="\/">/g)).toHaveLength(1);
  });

  it("does not exist for a name nobody has", () => {
    expect(playerPage("piece", "nothing", "en")).toBeNull();
    expect(playerPage("by", "nobody", "en")).toBeNull();
    expect(playerPage("piece", piece.id, "it")).toBeNull();
  });
});

it("every piece and every person can be reached, by a name an address can carry", () => {
  for (const id of [...names.piece, ...names.by]) expect(id).toMatch(/^[a-z0-9-]+$/);
  for (const id of names.piece) expect(playerPage("piece", id, "en"), id).toContain("<title>");
  for (const id of names.by) expect(playerPage("by", id, "en"), id).toContain("<title>");
});
