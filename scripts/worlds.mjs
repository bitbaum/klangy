// The music of the Tlonix desktop, for a player that has no page and no browser: per World and part of
// the day the ids of recordings, the best first. scripts/stage.mjs writes it to data/by-hour.json, and
// it travels in every release. The choosing is soundkit's, the hours are the player's own (js/odds.js).
import { makeSet } from "@bitbaum/soundkit";
import "../player/js/odds.js";

export const HOURS = ["night", "morning", "day", "evening"];
const DANCE = ["Techno", "House", "Drum & Bass", "Dubstep"];
const SUNG = ["Choral", "Early music"]; // voices one can work beside

/** What each World is like, in the catalogue's own words. `only`: one of these it has to be.
 * `silent`: no voices at all. `first`: a piece that opens it, once the catalogue has it. */
export const WORLDS = {
  any: { feel: { Serene: 1, Dreamlike: 0.7 }, energy: 0.2 },
  babel: {
    feel: { Sacred: 1, Night: 0.6, Vast: 0.5, Serene: 0.4 },
    kinds: { "Early music": 1, Choral: 0.9, Medieval: 0.8, Renaissance: 0.8 },
    energy: 0.15,
  },
  brutalist: {
    feel: { Rain: 1, Vast: 0.8, Night: 0.7, Melancholic: 0.4 },
    kinds: { Ambient: 1, Electronic: 0.8, IDM: 0.4 },
    energy: 0.2,
    silent: true,
  },
  cathedral: {
    feel: { Sacred: 1, Vast: 0.9, Psychedelic: 0.4, Dark: 0.3 },
    kinds: { "Early music": 1, organ: 1, Choral: 1, choir: 0.9 },
    energy: 0.25,
    only: ["Early music", "Choral", "organ"],
  },
  cyclical: {
    feel: { Dreamlike: 1, Psychedelic: 0.7, Tender: 0.4, Night: 0.4 },
    kinds: { Ambient: 1, Electronic: 0.9 },
    energy: 0.2,
    only: ["Ambient"],
    first: "tlonix-the-cyclical-night",
  },
  doorway: {
    feel: { Tender: 1, Night: 0.8, Serene: 0.6 },
    kinds: { piano: 1, Piano: 1 },
    energy: 0.15,
  },
  forking: {
    feel: { Serene: 1, Night: 0.5, Dreamlike: 0.4 },
    kinds: { piano: 1, Piano: 1, "string quartet": 0.9, cello: 0.8, violin: 0.7, flute: 0.6 },
    energy: 0.15,
  },
  foundry: {
    feel: { Deep: 1, Dark: 0.9, Vast: 0.7 },
    kinds: { Ambient: 1, Electronic: 0.9, IDM: 0.4 },
    energy: 0.2,
    silent: true,
  },
  garden: {
    feel: { Morning: 1, Serene: 1, Tender: 0.4 },
    kinds: { piano: 1, Piano: 1, Ambient: 0.9, harp: 0.8, celesta: 0.8 },
    energy: 0.2,
  },
  lake: {
    feel: { Night: 1, Serene: 0.9, Vast: 0.9 },
    kinds: { piano: 0.9, Piano: 0.9, Ambient: 1 },
    energy: 0.1,
  },
  neurons: {
    feel: { Dreamlike: 1, Psychedelic: 0.5, Serene: 0.4 },
    kinds: { Electronic: 1, Ambient: 0.9, IDM: 0.5 },
    energy: 0.3,
    only: ["Ambient", "Electronic", "IDM"],
  },
  playa: {
    feel: { Vast: 1, Psychedelic: 0.5, Tender: 0.4 },
    kinds: {
      Ambient: 0.7,
      Traditional: 0.6,
      "Middle East": 1,
      "North Africa": 1,
      "Central Asia": 0.9,
    },
    energy: 0.25,
    only: ["Ambient", "Middle East", "North Africa", "Central Asia"],
  },
  rotorelief: {
    feel: { Dreamlike: 1, Vast: 0.7, Psychedelic: 0.6 },
    kinds: { Ambient: 1, Electronic: 0.6 },
    energy: 0.2,
  },
  village: {
    feel: { Tender: 1, Serene: 0.7, Playful: 0.3 },
    kinds: { piano: 1, Piano: 1, Classical: 0.7, Romantic: 0.6 },
    energy: 0.25,
  },
};

/** Somebody works while it plays: nothing to dance to, and no voice that wants to be listened to. */
export const besideWork = (track, silent = false) => {
  const kinds = track.genres ?? [];
  if (kinds.some((kind) => DANCE.includes(kind))) return false;
  if (!track.vocals) return true;
  return !silent && kinds.some((kind) => SUNG.includes(kind)) && !kinds.includes("Opera");
};

const isOne = (x, kinds) =>
  [...(x.genres ?? []), ...(x.instruments ?? []), x.region, x.era].some((k) => kinds.includes(k));

/** { any: { night: [ids] … }, worlds: { babel: { night: [ids] … } } } */
export function byHour(cat, minutes = 120) {
  const list = ({ first, silent, only, ...wish }, time) => {
    const fits = (x) => besideWork(x, silent) && (!only || isOne(x, only));
    const hidden = cat.tracks.filter((x) => !fits(x)).map((x) => x.id);
    const { tracks } = makeSet(cat, "", {
      wish: { must: {}, not: [], like: [], unknown: [], ...wish },
      hidden: [...hidden, first],
      odds: (track) => globalThis.KlangyOdds(track.mood, { time }),
      minutes,
    });
    const ids = tracks.map((x) => x.id);
    return first && cat.tracks.some((x) => x.id === first) ? [first, ...ids] : ids;
  };
  const hours = (wish) => Object.fromEntries(HOURS.map((time) => [time, list(wish, time)]));
  const { any, ...worlds } = WORLDS;
  return {
    any: hours(any),
    worlds: Object.fromEntries(Object.entries(worlds).map(([id, wish]) => [id, hours(wish)])),
  };
}
