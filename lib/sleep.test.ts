import { readFileSync } from "node:fs";
import {
  isForSleep,
  makeSet,
  readWish,
  RESTFUL,
  restOf,
  withSound,
  type Catalogue,
  type Sounds,
} from "@bitbaum/soundkit";
import { describe, expect, it } from "vitest";

const read = (file: string) => JSON.parse(readFileSync(`player/data/${file}`, "utf8"));
const sounds = (read("music-sound.json") as { tracks: Sounds }).tracks;
const cat = withSound(read("music.json") as Catalogue, sounds);

describe("music to fall asleep to (docs/sleep.md)", () => {
  it("has been measured in every recording", () => {
    expect(cat.tracks.filter((t) => restOf(t) === null).map((t) => t.id)).toEqual([]);
  });
  it.each(["music to fall asleep", "I can't sleep", "a lullaby"])("%s", (words) => {
    expect(isForSleep(readWish(words, cat))).toBe(true);
    for (const day of [1, 2, 3, 4, 5]) {
      const { tracks } = makeSet(cat, words, { minutes: 45, day });
      const rest = tracks.map((t) => restOf(t) ?? 0);
      expect(tracks.length).toBeGreaterThan(4);
      expect(Math.min(...rest)).toBeGreaterThanOrEqual(RESTFUL);
    }
  });
});
