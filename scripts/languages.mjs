// The languages this product speaks: i18n/languages.json is the one list, English first. Everything else that has to
// name them is written from it here, with each language's own name and direction from @bitbaum/langkit.
//
//   node scripts/languages.mjs            write what follows from the list
//   node scripts/languages.mjs --check    fail where something no longer follows from it (part of `verify`)
//   node scripts/languages.mjs add ru     a new language: on the list, with empty tables, and what is left to translate
//   node scripts/languages.mjs missing    for each language, what is not translated yet
//
// A language is live when nothing is missing: `pnpm run check:messages`, `check:player` and the tests fail until then.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LANGUAGES } from "@bitbaum/langkit";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const at = (file) => join(root, file);
const read = (file) => readFileSync(at(file), "utf8");
const LIST = "i18n/languages.json";
const [order, code] = process.argv.slice(2);
const say = (line) => process.stdout.write(`${line}\n`);

const known = (c) => {
  const info = LANGUAGES[c];
  if (!info)
    throw new Error(
      `@bitbaum/langkit does not know "${c}": it knows ${Object.keys(LANGUAGES).join(", ")}`,
    );
  return info;
};
let codes = JSON.parse(read(LIST));
if (codes[0] !== "en")
  throw new Error(`${LIST}: English comes first; every translation is made from it`);

/** Every file that follows from the list: [file, what it should hold]. */
function derived() {
  const others = codes.slice(1);
  const out = [];
  // the player's own list, with each language's name in itself
  out.push([
    "player/tools/i18n/locales.json",
    "[\n" +
      codes
        .map((c) =>
          ` ${JSON.stringify({ code: c, name: known(c).name, dir: known(c).dir })}`
            .replace(/":/g, '": ')
            .replace(/,"/g, ', "'),
        )
        .join(",\n") +
      "\n]\n",
  ]);
  const line = (file, pattern, text) => {
    const now = read(file);
    if (!pattern.test(now))
      throw new Error(`${file}: the line that lists the languages is no longer there`);
    out.push([file, now.replace(pattern, () => text)]);
  };
  line(
    "player/js/base.js",
    /const LOCALES = \[.*?\];/,
    `const LOCALES = ${JSON.stringify(codes.map((c) => [c, known(c).name]))};`,
  );
  line("player/sw.js", /!\/\^\\\/\([^)]*\)\?\\\/\?\$\|/, `!/^\\/(${others.join("|")})?\\/?$|`);
  line(
    ".github/workflows/live-check.yml",
    /for path in \/ (?:\/[A-Za-z-]+ )*\/data\/music\.json/,
    `for path in / ${others.map((c) => `/${c} `).join("")}/data/music.json`,
  );
  // the site's words, one table for each language, for what cannot wait for a request (mails)
  const name = (c) => c.replace(/-(\w)/g, (_, x) => x.toUpperCase());
  out.push([
    "messages/index.ts",
    `// Written by scripts/languages.mjs from ${LIST}: every language's words beside English.\n` +
      others.map((c) => `import ${name(c)} from "./${c}.json";\n`).join("") +
      `\nexport const TABLES = { ${others.map((c) => (name(c) === c ? c : `"${c}": ${name(c)}`)).join(", ")} };\n`,
  ]);
  return out;
}

/** What a language still lacks, as lines a person can act on. */
function missing(c) {
  const lines = [];
  const keys = (o, p = "") =>
    Object.entries(o).flatMap(([k, v]) =>
      v && typeof v === "object" ? keys(v, `${p}${k}.`) : [`${p}${k}`],
    );
  const table = (file) => (existsSync(at(file)) ? JSON.parse(read(file)) : {});
  const site = keys(table("messages/en.json")),
    mine = new Set(keys(table(`messages/${c}.json`)));
  const siteLeft = site.filter((k) => !mine.has(k)).length;
  if (siteLeft)
    lines.push(`messages/${c}.json: ${siteLeft} of ${site.length} messages of the pages`);
  const player = Object.keys(table("player/i18n/en.json")),
    had = table(`player/i18n/${c}.json`);
  const playerLeft = player.filter((k) => !(k in had)).length;
  if (playerLeft)
    lines.push(`player/i18n/${c}.json: ${playerLeft} of ${player.length} messages of the player`);
  for (const kind of ["pages", "science"]) {
    const all = readdirSync(at(`content/${kind}/en`));
    const left = all.filter((f) => !existsSync(at(`content/${kind}/${c}/${f}`)));
    if (left.length)
      lines.push(
        `content/${kind}/${c}/: ${left.length} of ${all.length} files (${left.slice(0, 4).join(", ")}${left.length > 4 ? ", …" : ""})`,
      );
  }
  const shots = existsSync(at("player/img/about/en")) ? readdirSync(at("player/img/about/en")) : [];
  const shotsLeft = shots.filter((f) => !existsSync(at(`player/img/about/${c}/${f}`)));
  if (shotsLeft.length)
    lines.push(`player/img/about/${c}/: ${shotsLeft.length} pictures of the app in this language`);
  return lines;
}

if (order === "add") {
  known(code);
  if (codes.includes(code)) throw new Error(`${code} is on the list already`);
  codes = [...codes, code];
  // spaced as the formatter writes it, so that adding a language leaves nothing for it to complain about
  writeFileSync(at(LIST), `[${codes.map((c) => JSON.stringify(c)).join(", ")}]\n`);
  for (const file of [`messages/${code}.json`, `player/i18n/${code}.json`])
    if (!existsSync(at(file))) writeFileSync(at(file), "{}\n");
  for (const dir of [`content/pages/${code}`, `content/science/${code}`])
    mkdirSync(at(dir), { recursive: true });
}

if (order === "missing") {
  let open = 0;
  for (const c of code ? [code] : codes.slice(1)) {
    const lines = missing(c);
    open += lines.length;
    say(
      `${c} (${known(c).name}): ${lines.length ? "\n  " + lines.join("\n  ") : "nothing is missing"}`,
    );
  }
  process.exit(open && process.argv.includes("--fail") ? 1 : 0);
}

const stale = derived().filter(([file, text]) => !existsSync(at(file)) || read(file) !== text);
if (order === "--check") {
  if (stale.length) {
    console.error(
      `languages: ${stale.map(([f]) => f).join(", ")} no longer follow${stale.length === 1 ? "s" : ""} from ${LIST}: run node scripts/languages.mjs`,
    );
    process.exit(1);
  }
  say(
    `languages: ${codes.length} (${codes.map((c) => known(c).name).join(", ")}), and every list follows from ${LIST}`,
  );
} else {
  for (const [file, text] of stale) writeFileSync(at(file), text);
  say(
    `languages: ${codes.join(", ")}${stale.length ? `; wrote ${stale.map(([f]) => f).join(", ")}` : "; nothing to write"}`,
  );
  if (order === "add") {
    say(
      `\n${code} (${known(code).name}) is on the list. Left to translate:\n  ${missing(code).join("\n  ")}`,
    );
    say(
      `\nThen: python3 -I player/tools/i18n/build.py --build, and pnpm run check:messages, check:player, check:languages and the tests.`,
    );
  }
}
