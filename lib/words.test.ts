import { readFileSync } from "node:fs";
import {
  aimOf,
  bare,
  commandIn,
  defineCatalogue,
  isEmptyWish,
  langOf,
  lexiconFor,
  makeSet,
  readWish,
  withSound,
} from "@bitbaum/soundkit";
import { describe, expect, it } from "vitest";
import { PLAYER_LANGUAGES } from "./player";

/**
 * The words Listen offers to press ("a rainy night") and shows as examples are
 * sentences like any other: the box has to understand them, in every language
 * of the page, or the first thing somebody tries plays the wrong music.
 */
const read = (file: string) => readFileSync(new URL(`../player/${file}`, import.meta.url), "utf8");
const json = <T>(file: string) => JSON.parse(read(file)) as T;

const page = read("js/music-page.js");
const listed = (name: string, end: string) => {
  const at = page.indexOf(`const ${name} = `);
  const block = page.slice(at, page.indexOf(end, at));
  return [...new Set([...block.matchAll(/\bt\("([^"]+)"\)/g)].map((m) => m[1] as string))];
};
const offered = listed("HOURS", "};");
const examples = listed("EXAMPLES", "];");
/** Shown between them: what is made and not found, a piece in another style and new music. */
const makes = listed("MAKES", "];");
/** Shown between them while something plays, and said about it. */
const during = listed("DURING", "];");

const cat = withSound(
  defineCatalogue(json("data/music.json")),
  json<{ tracks: Parameters<typeof withSound>[1] }>("data/music-sound.json").tracks,
);
const english = json<Record<string, string>>("i18n/en.json");

/** What the page says for an English text, in one of its languages. */
function translator(code: string): (text: string) => string {
  if (code === "en") return (text) => text;
  const theirs = json<Record<string, string>>(`i18n/${code}.json`);
  const says = new Map(Object.entries(english).map(([key, text]) => [text, theirs[key]]));
  return (text) => says.get(text) ?? text;
}

it("the page has words to press and examples", () => {
  expect(offered.length).toBeGreaterThan(12);
  expect(examples.length).toBeGreaterThan(3);
  expect(makes.length).toBeGreaterThan(0);
  expect(during.length).toBeGreaterThan(0);
});

describe.each(["en", ...PLAYER_LANGUAGES])("%s", (code) => {
  const say = translator(code);
  const wishFor = (text: string) => {
    const words = say(text);
    const lang = langOf(words, code);
    return readWish(bare(words, lang), cat, lexiconFor(cat, lang, say));
  };

  it.each([...offered, ...examples])("understands “%s”", (text) => {
    const wish = wishFor(text);
    expect(wish.unknown, say(text)).toEqual([]);
    expect(isEmptyWish(wish), say(text)).toBe(false);
    expect(makeSet(cat, "", { wish, day: 1 }).own, say(text)).toBeGreaterThan(2);
  });

  it.each(makes)("takes “%s” for something to be made", (text) => {
    expect(aimOf(say(text), cat, { lang: code }), say(text)).toBe("make");
  });

  it.each([...offered, ...examples])("takes “%s” for something to be found", (text) => {
    for (const loaded of [false, true])
      expect(aimOf(say(text), cat, { lang: code, loaded }), say(text)).toBe("find");
  });

  it.each(during)("takes “%s” for something about what plays", (text) => {
    const said = commandIn(say(text), code) ?? aimOf(say(text), cat, { lang: code, loaded: true });
    expect(["add", "what"], say(text)).toContain(said);
  });

  it.each(offered)("means by “%s” what it means in English", (text) => {
    const strongest = (feel: Record<string, number>) => {
      const most = Math.max(...Object.values(feel));
      return Object.keys(feel)
        .filter((name) => feel[name] === most)
        .sort();
    };
    const theirs = wishFor(text);
    const ours = readWish(text, cat);
    expect(strongest(theirs.feel), say(text)).toEqual(strongest(ours.feel));
    expect(theirs.beat, say(text)).toBe(ours.beat);
  });
});
