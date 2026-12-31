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

describe("the page a playlist is sent to somebody at", () => {
  it("says what it is where the link is shown, in the language it was sent in", () => {
    const page = playerPage("for", "you", "de") ?? "";
    expect(page).toContain("<title>Eine Playlist für dich");
    expect(page).toMatch(/property="og:title" content="Eine Playlist für dich/);
    expect(page).toMatch(/rel="canonical" href="https:\/\/[^/"]+\/de\/for\/you"/);
    expect(playerPage("for", "you", "en")).toContain("<title>A playlist for you");
  });
  it("is the player itself, and is not offered to search engines", () => {
    const page = playerPage("for", "you", "en") ?? "";
    expect(page).toContain('<meta name="robots" content="noindex">');
    expect(page).toContain("js/gift.js");
    expect(page.match(/<base href="\/">/g)).toHaveLength(1);
  });
  it("is one address, not one for each name", () => {
    expect(playerPage("for", "anna", "en")).toBeNull();
  });
});

describe("the page a room of listeners opens at", () => {
  it("says what it is where the link is shown, and is the player itself", () => {
    const page = playerPage("with", "you", "de") ?? "";
    expect(page).toContain("<title>Zusammen hören");
    expect(page).toMatch(/rel="canonical" href="https:\/\/[^/"]+\/de\/with\/you"/);
    expect(page).toContain('<meta name="robots" content="noindex">');
    expect(page).toContain("js/together.js");
    expect(playerPage("with", "you", "en")).toContain("<title>Listen together");
    expect(playerPage("with", "abcdefghij0123456789", "en")).toBeNull();
  });
});
