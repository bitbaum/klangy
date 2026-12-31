/**
 * A piece, and a composer or player, each at an address of its own: the
 * player's page with that title, description and link preview. The player reads
 * the address and opens the piece (player/js/music-page.js). Everything here is
 * made at build time, once for each language.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { artistsOf, type Catalogue } from "@bitbaum/soundkit";
import { PLAYER_LANGUAGES } from "./player";
import { brand } from "./site";

export type Kind = "piece" | "by" | "for" | "with";
type Language = "en" | (typeof PLAYER_LANGUAGES)[number];
const LANGUAGES: Language[] = ["en", ...PLAYER_LANGUAGES];

const read = (file: string) => readFileSync(join(process.cwd(), "player", file), "utf8");

export const catalogue = JSON.parse(read("data/music.json")) as Catalogue;
const pieces = new Map(catalogue.tracks.map((track) => [track.id, track]));
const people = new Map(artistsOf(catalogue).map((person) => [person.id, person]));
/** `for`: the one address a playlist is sent to somebody at; `with`: the one a room opens at (GIVEN, TOGETHER in ./player). */
export const names = {
  piece: [...pieces.keys()],
  by: [...people.keys()],
  for: ["you"],
  with: ["you"],
};

/** The player's own words (player/i18n, keyed by a hash of the English). */
function wordsOf(language: Language): (english: string) => string {
  const messages = JSON.parse(read(`i18n/${language}.json`)) as Record<string, string>;
  return (english) =>
    messages[createHash("sha1").update(english).digest("hex").slice(0, 10)] || english;
}

const escape = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

function about(kind: Kind, id: string, word: (english: string) => string) {
  const list = (label: string, values: readonly string[] = []) =>
    values.length ? `${word(label)}: ${values.map(word).join(", ")}.` : "";
  // What a messenger shows of the link. Whom it is for and what was written stay after "#": no server is sent them.
  if (kind === "for" || kind === "with")
    return id === "you"
      ? {
          title: word(kind === "for" ? "A playlist for you" : "Listen together"),
          description: word(`On ${brand.name}. Nothing to install, no account.`),
        }
      : null;
  if (kind === "piece") {
    const x = pieces.get(id);
    if (!x) return null;
    const player =
      x.performer && x.performer !== x.composer
        ? `, ${word("played by {name}").replace("{name}", x.performer)}`
        : "";
    const length = `${Math.floor(x.seconds / 60)}:${String(Math.round(x.seconds % 60)).padStart(2, "0")}`;
    return {
      title: `${x.title} – ${x.composer}${player}`,
      description: [
        list("Feeling", x.vibes),
        list("Instrument", x.instruments),
        x.era ? list("Era", [x.era]) : "",
        `${word("Length")}: ${length}.`,
        `${word("Licence")}: ${x.licence.id}.`,
      ]
        .filter(Boolean)
        .join(" "),
    };
  }
  const person = people.get(id);
  if (!person) return null;
  const all = [...person.wrote, ...person.plays];
  return {
    title: person.name,
    description: all
      .map((x) => x.title)
      .join(" · ")
      .slice(0, 300),
  };
}

/** The page, or null when there is nobody and nothing of that name. */
export function playerPage(kind: Kind, id: string, code: string): string | null {
  const language = LANGUAGES.find((l) => l === code);
  const found = language && about(kind, id, wordsOf(language));
  if (!language || !found) return null;
  const title = escape(`${found.title} · ${brand.name}`);
  const description = escape(found.description);
  const page = read(language === "en" ? "index.html" : `${language}/index.html`)
    .replace(/<title>[^<]*<\/title>/, () => `<title>${title}</title>`)
    .replace(/(<meta property="og:title" content=")[^"]*/, (_, tag) => tag + title)
    .replace(
      /(<meta (?:name|property)="(?:og:)?description" content=")[^"]*/g,
      (_, tag) => tag + description,
    )
    // canonical, og:url and the same page in every other language
    .replace(
      /(<(?:link rel="(?:canonical|alternate)"|meta property="og:url")[^>]*(?:href|content)="https:\/\/[^/"]+)(\/[^"]*)/g,
      (_, tag, path) => `${tag}${path === "/" ? "" : path}/${kind}/${id}`,
    );
  // one playlist of millions that could be sent, or the door to any room: nothing for a search engine
  const whole =
    kind === "for" || kind === "with"
      ? page.replace("<head>", '<head>\n<meta name="robots" content="noindex">')
      : page;
  return whole.includes("<base ") ? whole : whole.replace("<head>", '<head>\n<base href="/">');
}

export function answer(kind: Kind, id: string, code: string): Response {
  const page = playerPage(kind, id, code);
  return new Response(page ?? "Not found", {
    status: page ? 200 : 404,
    headers: { "Content-Type": `${page ? "text/html" : "text/plain"}; charset=utf-8` },
  });
}
