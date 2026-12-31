import { readFileSync } from "node:fs";
import {
  aimOf,
  bare,
  commandIn,
  compose,
  defineCatalogue,
  endingIn,
  hasWords,
  isEmptyWish,
  langOf,
  lexiconFor,
  makeSet,
  moveIn,
  onwardIn,
  projectFrom,
  readBrief,
  readSay,
  readVersion,
  readWish,
  saidIn,
  stepsIn,
  withSound,
  writtenBy,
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
/** Offered there right after something was changed: how far that change is to go. */
const after = listed("AFTER", "];", read("js/stage.js"));
/** What the page suggests to say, in Mix and in Make. */
const TRIES = [
  "Try: loop this, build it up, under water, add a house beat, as a tango. Or a name, to put something else on.",
  "Try: something with a slow beat, Satie, dark and dreamy.",
];
const TRY_IN_MAKE =
  "Try: like Satie, for strings, no drums, slower, more echo on the bass, as if under water. Or name another piece.";
/** Other texts of Mix and Make that quote what one could say. */
const QUOTES = [
  "Or say it: “add a beat”, “as a tango”.",
  "Say “build it up”, and wait for the drop.",
  "Recording what you hear. Say “stop recording” to keep it.",
  "Nothing in it could drop yet. Say “add a beat” first.",
  "A finished recording cannot be taken apart into its voices. Its low, middle and high notes can: try “no bass”.",
  "A finished recording cannot be taken apart into its voices. Its drums can be taken out: say “no drums”.",
  "Say or type what should come onto this side, or what should happen to what is on it: “something with a beat”, “loop this”, “build it up”, “as a tango”. Any language.",
];

const cat = withSound(
  defineCatalogue(json("data/music.json")),
  json<{ tracks: Parameters<typeof withSound>[1] }>("data/music-sound.json").tracks,
);
const english = json<Record<string, string>>("i18n/en.json");

/**
 * What the page says for an English text, in one of its languages, as the box hears it. In a
 * language the engine has no word lists for, the page's own sentences are read as the English
 * they were written in (js/music.js, heardHere): two of them that became the same words must
 * still mean something that is understood.
 */
function translator(code: string): (text: string) => string {
  if (code === "en") return (text) => text;
  const theirs = json<Record<string, string>>(`i18n/${code}.json`);
  const says = new Map(Object.entries(english).map(([key, text]) => [text, theirs[key]]));
  const said = (text: string) => says.get(text) ?? text;
  if (hasWords(code)) return said;
  const source = writtenBy(Object.fromEntries(says) as Record<string, string>);
  return (text) => source(said(text));
}

it("the page has words to press and examples", () => {
  expect(offered.length).toBeGreaterThan(12);
  expect(examples.length).toBeGreaterThan(3);
  expect(makes.length).toBeGreaterThan(0);
  expect(during.length).toBeGreaterThan(0);
  expect(ideas.length).toBeGreaterThan(10);
  expect(after.length).toBeGreaterThan(2);
  const texts = Object.values(english);
  expect([...QUOTES, ...TRIES, TRY_IN_MAKE].filter((x) => !texts.includes(x))).toEqual([]);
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

  it.each(after)("hears in “%s” how far a change is to go", (text) => {
    const means = (words: string, lang: string) => onwardIn(words, lang) ?? commandIn(words, lang);
    expect(means(say(text), code), say(text)).toBe(means(text, "en"));
    expect(means(text, "en"), text).not.toBeNull();
  });

  /** "Try: this, that. Or a name": this and that. */
  const suggested = (text: string) =>
    text
      .replace(/^[^:]*:\s*/, "")
      .replace(/\.(?:\s.*)?$/, "")
      .split(/,\s+/);

  it.each(TRIES)("understands every suggestion of “%s”", (text) => {
    expect(suggested(say(text))).toHaveLength(suggested(text).length);
    for (const words of suggested(say(text)))
      for (const x of does(words, code)) expect(x.unknown, words).toEqual([]);
  });

  it("understands in Make what it suggests there", () => {
    const project = projectFrom(compose("Melancholic", { seed: 4 }), "deep house", "New");
    expect(suggested(say(TRY_IN_MAKE))).toHaveLength(suggested(TRY_IN_MAKE).length);
    for (const words of suggested(say(TRY_IN_MAKE))) {
      const lexicon = lexiconFor(cat, langOf(words, code), say);
      const brief = readBrief(words, cat, { project, lang: code, lexicon });
      expect(brief.do, words).toBe("change");
      if (brief.do === "change") expect(brief.changed.unknown, words).toEqual([]);
    }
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
