import { join } from "node:path";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { localeNames, locales } from "@/i18n/routing";
import { frontDoor, isPlayer, movedTo, PLAYER_LANGUAGES } from "./player";

const read = (file: string) => readFileSync(new URL(`../player/${file}`, import.meta.url), "utf8");
const pages = ["index.html", ...PLAYER_LANGUAGES.map((code) => `${code}/index.html`)];

describe("the player's addresses", () => {
  it("are the root and one for each language, and nothing else", () => {
    for (const path of ["/", "/de", "/de/", "/pt", "/piece/x-1", "/es/by/satie"])
      expect(isPlayer(path)).toBe(true);
    for (const path of ["/for/you", "/de/for/you", "/for/you/", "/with/you", "/fr/with/you"])
      expect(isPlayer(path)).toBe(true);
    for (const path of ["/en/piece/x", "/for", "/for/anna", "/en/for/you", "/with", "/with/abc"])
      expect(isPlayer(path)).toBe(false);
    for (const path of ["/en", "/de/account", "/sign-in", "/index.html", "/piece"])
      expect(isPlayer(path)).toBe(false);
  });

  it("are the languages the player is written in", () => {
    const listed = JSON.parse(read("tools/i18n/locales.json")) as { code: string; name: string }[];
    expect(listed.map((l) => l.code)).toEqual(["en", ...PLAYER_LANGUAGES]);
    // and the pages beside it speak the same ones, under the same names
    expect([...locales]).toEqual(["en", ...PLAYER_LANGUAGES]);
    expect(listed.map((l) => l.name)).toEqual(locales.map((l) => localeNames[l]));
  });

  it("names a language without a country while it has one form only", () => {
    for (const name of Object.values(localeNames)) expect(name).not.toMatch(/[()]/);
  });

  it("sends an address under a language's old code to the new one", () => {
    expect(movedTo("/pt-BR")).toBe("/pt");
    expect(movedTo("/pt-BR/science/floor")).toBe("/pt/science/floor");
    expect(movedTo("/pt-BR/for/you")).toBe("/pt/for/you");
    expect(movedTo("/pt/science")).toBe(null);
    expect(movedTo("/")).toBe(null);
    expect(isPlayer("/pt-BR")).toBe(false);
  });
});

describe.each(pages)("%s", (page) => {
  const html = read(page);

  it("names only files that are there", () => {
    const built = [
      "js/vendor/langkit-format.js",
      "js/vendor/qrcode.js",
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

/** Every node of one of the player's scripts. */
function* nodes(file: string): Generator<ts.Node> {
  const all: ts.Node[] = [ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest)];
  for (let n = all.pop(); n; n = all.pop()) {
    yield n;
    ts.forEachChild(n, (child) => void all.push(child));
  }
}
const keysOf = (o: ts.ObjectLiteralExpression) =>
  o.properties.map((p) => (p.name && ts.isIdentifier(p.name) ? p.name.text : ""));

describe("the desk", () => {
  /** What a script asks of the desk it was given as `B`. */
  const asked = (file: string) =>
    [...nodes(file)].flatMap((n) =>
      ts.isPropertyAccessExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === "B"
        ? [n.name.text]
        : [],
    );
  const expressionOf = (n: ts.ReturnStatement | ts.VariableDeclaration) =>
    ts.isReturnStatement(n) ? n.expression : n.initializer;
  const objects = (file: string, wanted: (n: ts.Node) => boolean) =>
    [...nodes(file)].flatMap((n) => {
      const o =
        ts.isReturnStatement(n) || ts.isVariableDeclaration(n) ? expressionOf(n) : undefined;
      return o && ts.isObjectLiteralExpression(o) && wanted(n) ? [keysOf(o)] : [];
    });

  it("has all that the pages ask of it", () => {
    const has = objects("js/booth.js", ts.isReturnStatement).find((keys) => keys.includes("fader"));
    for (const file of ["js/stage.js", "js/moves.js", "js/picker.js"])
      expect(asked(file).filter((name) => !has?.includes(name))).toEqual([]);
  });

  it("is stood in for, in Make, by something that has all the list of pieces asks of it", () => {
    const [has] = objects("js/make.js", (n) =>
      Boolean(ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === "slots"),
    );
    expect(asked("js/picker.js").filter((name) => !has?.includes(name))).toEqual([]);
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

describe("the front door", () => {
  it("is shown by a rule in next.config.ts, never by a rewrite from the proxy", () => {
    // Behind the web server Next takes a proxy's rewrite for a call to another machine and
    // answers 500: every first visit did, on 28 December 2026. Nothing on a laptop shows it.
    const read = (name: string) => readFileSync(join(process.cwd(), name), "utf8");
    expect(read("proxy.ts")).not.toContain("NextResponse.rewrite(");
    expect(read("next.config.ts")).toContain("key: FRONT_DOOR");
  });
  const door = (pathname: string, search = "", entered = false) =>
    frontDoor({ pathname, search, entered });
  it("shows what it is to whoever comes for the first time, in their language", () => {
    expect(door("/")).toBe("en");
    expect(door("/de")).toBe("de");
    expect(door("/pt/")).toBe("pt");
  });
  it("lets through whoever has been in, or comes for something", () => {
    expect(door("/", "", true)).toBeNull();
    expect(door("/", "?q=chopin")).toBeNull();
    expect(door("/de", "?set=abc")).toBeNull();
    expect(door("/piece/satie-gymnopedie-1")).toBeNull();
    expect(door("/de/by/erik-satie")).toBeNull();
    expect(door("/for/you", "?set=abc")).toBeNull();
  });
});
