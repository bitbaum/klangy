import { compose, projectFrom, type Project } from "@bitbaum/soundkit";
import { describe, expect, it } from "vitest";
import { isMadeId, madeId, MADE_LIMITS, readMade } from "./made";

const known = (id: string) => id === "satie-gymnopedie-1";
const good = (): Project =>
  projectFrom(compose("Dreamlike", { seed: 3, seconds: 60 }), "deep house", "A night piece");
const withSound = (source: string): Project => {
  const p = good();
  const part: Project["sounds"][string] = {
    name: "part",
    source,
    semitones: 0,
    make: "take",
    from: 1,
    seconds: 4,
  };
  return { ...p, sounds: { ...p.sounds, s1: part } };
};

describe("a made piece with a link", () => {
  it("keeps a piece the studio made", () => {
    const made = readMade({ project: good() }, known);
    expect(typeof made).toBe("object");
    expect((made as { name: string }).name).toBe("A night piece");
  });

  it("keeps one made from a recording of ours", () => {
    expect(typeof readMade({ project: withSound("satie-gymnopedie-1") }, known)).toBe("object");
  });

  it("refuses one made from the maker's own recording: it never left their computer", () => {
    expect(readMade({ project: withSound("own:abc") }, known)).toBe("own_recording");
  });

  it("refuses a recording we do not have", () => {
    expect(readMade({ project: withSound("somebody-elses-song") }, known)).toBe("unknown_source");
  });

  it("refuses what is not a piece", () => {
    for (const body of [null, "x", {}, { project: [] }, { project: { name: "x" } }])
      expect(readMade(body, known)).toBe("bad_request");
    expect(readMade({ project: { ...good(), tracks: "none" } }, known)).toBe("bad_request");
  });

  it("refuses a name or any text longer than a line", () => {
    expect(
      readMade({ project: { ...good(), name: "x".repeat(MADE_LIMITS.name + 1) } }, known),
    ).toBe("bad_request");
    expect(readMade({ project: { ...good(), name: "  " } }, known)).toBe("bad_request");
    expect(
      readMade({ project: { ...good(), credits: ["y".repeat(MADE_LIMITS.text + 1)] } }, known),
    ).toBe("bad_request");
  });

  it("refuses one too large to keep", () => {
    const credits = Array.from({ length: MADE_LIMITS.credits }, () => "z".repeat(MADE_LIMITS.text));
    const p = good();
    const sections = Array.from({ length: 2000 }, (_, i) => ({
      name: "s".repeat(250),
      at: i,
      beats: 1,
    }));
    expect(readMade({ project: { ...p, credits, sections } }, known)).toBe("too_large");
  });

  it("names a link so that nobody can guess it", () => {
    const ids = new Set(Array.from({ length: 200 }, madeId));
    expect(ids.size).toBe(200);
    for (const id of ids) expect(isMadeId(id)).toBe(true);
    for (const id of ["", "short", "UPPERCASE1", "with-dash1", "a".repeat(11), null, 5])
      expect(isMadeId(id)).toBe(false);
  });
});
