import { readFileSync } from "node:fs";
import type { Catalogue } from "@bitbaum/soundkit";
import { describe, expect, it } from "vitest";
import { besideWork, byHour, HOURS, WORLDS } from "../scripts/worlds.mjs";

const cat = JSON.parse(readFileSync("player/data/music.json", "utf8")) as Catalogue;
const lists = byHour(cat) as {
  any: Record<string, string[]>;
  worlds: Record<string, Record<string, string[]>>;
};
const byId = new Map(cat.tracks.map((x) => [x.id, x]));

describe("the music of the desktop's Worlds", () => {
  it("has something for every World at every hour, all of it in the catalogue", () => {
    expect(["any", ...Object.keys(lists.worlds)]).toEqual(Object.keys(WORLDS));
    for (const [world, hours] of Object.entries({ any: lists.any, ...lists.worlds }))
      for (const hour of HOURS) {
        const ids = hours[hour] ?? [];
        expect(ids.length, `${world}, ${hour}`).toBeGreaterThan(9);
        expect(new Set(ids).size).toBe(ids.length);
        expect(ids.filter((id) => !byId.has(id))).toEqual([]);
        expect(
          ids.filter((id) => !besideWork(byId.get(id))),
          world,
        ).toEqual([]);
      }
  });
  it("keeps the night and the morning apart", () => {
    expect(lists.any.night?.slice(0, 5)).not.toEqual(lists.any.morning?.slice(0, 5));
  });
});
