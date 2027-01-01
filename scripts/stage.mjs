// Puts the player into public/, where Next serves it as files:
//   public/                            player/ without its tools and message files
//   public/js/vendor/soundkit.js       @bitbaum/soundkit, one ES module
//   public/js/vendor/ear.js            what its ear has learned, fetched when somebody begins to write (player/js/ear.js)
//   public/js/vendor/langkit-format.js @bitbaum/langkit's formatter, as published
//   public/js/vendor/qrcode.js         qrcode-generator, as published: the code a street session is joined by
//   public/js/vendor/islands.js        the fleet's React pieces for the player (web/islands.tsx):
//                                      accountkit's account corner, chatkit's box with a microphone
//   public/css/vendor/chat.css         chatkit's look, as published
//   public/css/vendor/account.css      its look, as published
//   public/js/vendor/split.js          takes the drums out of a recording (player/js/apart-worker.js)
//   public/js/vendor/record.js         a record as the sound thread plays it: at any speed, under a hand, its
//                                      drums apart (@bitbaum/soundkit/record-worklet)
//   public/img/record.svg              the record with all the music on it (scripts/record.mjs)
//   public/data/habits.json            what can be counted in every recording: for the formula of a
//                                      piece or a person, and for new music after them
//   public/data/by-hour.json           what to play in each World of the Tlonix desktop (scripts/worlds.mjs)
// Runs before `dev` and `build`. public/ is made here and never committed.
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { habitsOf, unpackHeard } from "@bitbaum/soundkit";
import { build } from "esbuild";
import { drawRecord } from "./record.mjs";
import { byHour } from "./worlds.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const from = join(root, "player");
const to = join(root, "public");
const LEFT_OUT = new Set(["tools", "i18n"]);

rmSync(to, { recursive: true, force: true });
cpSync(from, to, {
  recursive: true,
  filter: (file) => !LEFT_OUT.has(relative(from, file).split(sep)[0]),
});
mkdirSync(join(to, "js/vendor"), { recursive: true });
for (const [name, contents] of [
  ["soundkit", 'export * from "@bitbaum/soundkit";'],
  ["ear", 'export { EAR } from "@bitbaum/soundkit/ear";'],
  ["split", 'export { drumsOf, drumShare } from "@bitbaum/soundkit/split";'],
  ["record", 'import "@bitbaum/soundkit/record-worklet";'],
])
  await build({
    stdin: { contents, resolveDir: root },
    bundle: true,
    format: "esm",
    minify: true,
    outfile: join(to, `js/vendor/${name}.js`),
    logLevel: "warning",
  });
// the fleet's React pieces for the player's plain files: the account corner, the microphone
await build({
  entryPoints: [join(root, "web/islands.tsx")],
  bundle: true,
  format: "iife",
  minify: true,
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
  outfile: join(to, "js/vendor/islands.js"),
  logLevel: "warning",
});
mkdirSync(join(to, "css/vendor"), { recursive: true });
cpSync(
  join(root, "node_modules/@bitbaum/accountkit/styles.css"),
  join(to, "css/vendor/account.css"),
);
cpSync(join(root, "node_modules/@bitbaum/chatkit/styles.css"), join(to, "css/vendor/chat.css"));
const formatter = join(root, "node_modules/@bitbaum/langkit/dist/format.global.js");
if (!existsSync(formatter)) throw new Error("langkit no longer ships dist/format.global.js");
cpSync(formatter, join(to, "js/vendor/langkit-format.js"));
cpSync(join(root, "node_modules/qrcode-generator/dist/qrcode.js"), join(to, "js/vendor/qrcode.js"));
writeFileSync(
  join(to, "img/record.svg"),
  drawRecord(
    JSON.parse(readFileSync(join(from, "data/music.json"), "utf8")),
    readFileSync(join(from, "css/tokens.css"), "utf8"),
  ),
);
const habits = {};
for (const file of readdirSync(join(from, "data/heard"))) {
  const counted = habitsOf(unpackHeard(JSON.parse(readFileSync(join(from, "data/heard", file)))));
  if (counted) habits[basename(file, ".json")] = counted; // none where it is over in a few bars
}
writeFileSync(join(to, "data/habits.json"), JSON.stringify(habits));
const catalogue = JSON.parse(readFileSync(join(from, "data/music.json"), "utf8"));
writeFileSync(join(to, "data/by-hour.json"), JSON.stringify(byHour(catalogue)));
