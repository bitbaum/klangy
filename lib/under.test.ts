import { readFileSync } from "node:fs";
import { planUnder, unpackHeard, withSound, type Catalogue, type Sounds } from "@bitbaum/soundkit";
import { describe, expect, it } from "vitest";

const read = (file: string) => JSON.parse(readFileSync(`player/data/${file}`, "utf8"));
const cat = withSound(
  read("music.json") as Catalogue,
  (read("music-sound.json") as { tracks: Sounds }).tracks,
);
const all = cat.tracks.map((track) => {
  const heard = unpackHeard(read(`heard/${track.id}.json`));
  return { track, heard, plan: planUnder(track, heard) };
});

describe("the drums under every recording", () => {
  it("know where its beats are sure", () => {
    expect(all.filter(({ heard }) => !heard.trust).map(({ track }) => track.id)).toEqual([]);
  });
  it("can go with nearly all of them, and are not asked for where they cannot", () => {
    const lost = all.filter(({ plan }) => plan.why === "lost").map(({ track }) => track.id);
    expect(lost.length).toBeLessThanOrEqual(4);
  });
  it("bring no second bass to a record that has one", () => {
    const techno = all.filter(({ track }) => track.genres[0] === "Techno");
    expect(techno.length).toBeGreaterThan(5);
    expect(techno.filter(({ plan }) => !plan.ownBass).map(({ track }) => track.id)).toEqual([]);
  });
  it("stay behind somebody who plays, everywhere in the piece", () => {
    // beside the passage itself: the drums follow it up and down. A pick-up belongs to what follows it, and below -20 dB nearly nothing is heard of either
    const above = all
      .filter(({ plan }) => plan.why === "drawn")
      .flatMap(({ track, plan }) =>
        plan.parts
          .filter(
            (part) => part.to - part.from >= 8 && part.dB > -20 && plan.at(part.from).full > 0,
          )
          .map((part) => ({
            id: track.id,
            by: 20 * Math.log10(plan.at(part.from).loud) - part.dB,
          })),
      )
      .filter(({ by }) => by > -3);
    expect(above).toEqual([]);
  });
});
