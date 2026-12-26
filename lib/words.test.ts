import { readFileSync } from "node:fs";
import {
  aimOf,
  bare,
  commandIn,
  defineCatalogue,
  endingIn,
  isEmptyWish,
  langOf,
  lexiconFor,
  makeSet,
  moveIn,
  readSay,
  readVersion,
  readWish,
  saidIn,
  stepsIn,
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
const listed = (name: string, end: string, script = page) => {
  const at = script.indexOf(`const ${name} = `);
  const block = script.slice(at, script.indexOf(end, at));
  return [...new Set([...block.matchAll(/\bt\("([^"]+)"\)/g)].map((m) => m[1] as string))];
};
const offered = listed("HOURS", "};");
const examples = listed("EXAMPLES", "];");
/** Shown between them: what is made and not found, a piece in another style and new music. */
const makes = listed("MAKES", "];");
/** Shown between them while something plays, and said about it. */
const during = listed("DURING", "];");
/** Offered over the box under a record in Mix. */
const ideas = listed("IDEAS", "};", read("js/stage.js"));
/** Other texts of Mix and Make that quote what one could say. */
const QUOTES = [
  "Or say it: “add a beat”, “as a tango”.",
  "Say “build it up”, and wait for the drop.",
  "Recording what you hear. Say “stop recording” to keep it.",
  "Nothing in it could drop yet. Say “add a beat” first.",
  "A finished recording cannot be taken apart into its voices. Its low, middle and high notes can: try “no bass”.",
  "Say or type what should come onto this side, or what should happen to what is on it: “something with a beat”, “loop this”, “build it up”, “as a tango”. Any language.",
];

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
  expect(ideas.length).toBeGreaterThan(10);
  const texts = Object.values(english);
  expect(QUOTES.filter((x) => !texts.includes(x))).toEqual([]);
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
    const words = say(text);
    const done = endingIn(words, code) !== null || moveIn(words, code) !== null;
    const said = commandIn(words, code) ?? aimOf(words, cat, { lang: code, loaded: true });
    expect(done || said === "add" || said === "what", words).toBe(true);
  });

  /** What is done to a record in Mix when somebody says so, as js/stage.js goes about it. */
  const does = (words: string, page_: string) =>
    stepsIn(words, page_).map((step) => {
      if (step.move) return { move: step.move, unknown: [] as string[] };
      const version = readVersion(step.words, cat, { lang: page_, loaded: true });
      if (version) return { style: version.style, unknown: [] as string[] };
      const lang = langOf(step.words, page_);
      const { change, find, unknown } = readSay(step.words, cat, {
        ...saidIn(lang),
        lang,
        loaded: true,
      });
      return { change, find: !!find, unknown };
    });

  it.each(ideas)("does in Mix what “%s” says", (text) => {
    const done = does(say(text), code);
    expect(done, say(text)).toEqual(does(text, "en"));
    expect(
      done.flatMap((x) => x.unknown),
      say(text),
    ).toEqual([]);
  });

  it.each(QUOTES)("understands what is quoted in “%s”", (text) => {
    const quoted = [...say(text).matchAll(/[“„«]\s*(.+?)\s*[”“»]/gu)].map((m) => m[1] as string);
    expect(quoted.length).toBe((text.match(/“/g) ?? []).length);
    for (const words of quoted)
      for (const x of does(words, code)) expect(x.unknown, words).toEqual([]);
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
