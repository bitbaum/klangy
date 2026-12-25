import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { locales } from "@/i18n/routing";
import { isPlayer, PLAYER_LANGUAGES } from "./player";

const read = (file: string) => readFileSync(new URL(`../player/${file}`, import.meta.url), "utf8");
const pages = ["index.html", ...PLAYER_LANGUAGES.map((code) => `${code}/index.html`)];

describe("the player's addresses", () => {
  it("are the root and one for each language, and nothing else", () => {
    for (const path of ["/", "/de", "/de/", "/pt-BR", "/piece/x-1", "/es/by/satie"])
      expect(isPlayer(path)).toBe(true);
    for (const path of ["/en", "/de/account", "/sign-in", "/index.html", "/piece", "/en/piece/x"])
      expect(isPlayer(path)).toBe(false);
  });

  it("are the languages the player is written in", () => {
    const listed = JSON.parse(read("i18n/locales.json")) as { code: string }[];
    expect(listed.map((l) => l.code)).toEqual(["en", ...PLAYER_LANGUAGES]);
    // and the pages beside it speak the same ones
    expect([...locales].sort()).toEqual(["en", ...PLAYER_LANGUAGES].sort());
  });
});

describe.each(pages)("%s", (page) => {
  const html = read(page);

  it("names only files that are there", () => {
    const built = [
      "js/vendor/langkit-format.js",
      "css/vendor/account.css",
      "css/vendor/chat.css",
      "manifest.webmanifest",
    ];
    const files = [...html.matchAll(/<(?:script|link|img)\b[^>]*?\b(?:src|href)="([^"#?:]+)"/g)]
      .map((m) => (m[1] ?? "").replace(/^\//, ""))
      .filter((file) => file && !built.includes(file));
    expect(files.length).toBeGreaterThan(15);
    expect(files.filter((f) => !existsSync(new URL(`../player/${f}`, import.meta.url)))).toEqual(
      [],
    );
  });

  it("has no inline script, which the content security policy refuses", () => {
    expect(html).not.toMatch(/<script(?![^>]*\bsrc=)[^>]*>/);
    expect(html).not.toMatch(/\son[a-z]+="/);
  });
});

it("every recording has its source, its licence and its measurements", () => {
  const { tracks } = JSON.parse(read("data/music.json")) as {
    tracks: { id: string; source: string; licence: { id: string } }[];
  };
  const sound = (JSON.parse(read("data/music-sound.json")) as { tracks: Record<string, unknown> })
    .tracks;
  expect(tracks.length).toBeGreaterThan(100);
  for (const track of tracks) {
    expect(track.source, track.id).toMatch(/^https?:/);
    expect(track.licence.id, track.id).toMatch(/^(CC0|PD|Public domain|CC BY(-SA)?)/i);
    expect(sound[track.id], track.id).toBeTruthy();
  }
});

// A block left open swallows every rule after it: once, half the stylesheet applied to wide screens only.
it.each(readdirSync(new URL("../player/css/", import.meta.url)).filter((f) => f.endsWith(".css")))(
  "%s closes every block it opens",
  (file) => {
    const css = read(`css/${file}`)
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/"[^"\n]*"/g, "");
    const open: string[] = [];
    for (const [, before = "", brace] of css.matchAll(/([^{}]*)([{}])/g)) {
      if (brace === "{") open.push((before.split(";").pop() ?? "").trim());
      else expect(open.pop(), `one "}" too many after ${before.trim()}`).toBeDefined();
    }
    expect(open).toEqual([]);
  },
);
