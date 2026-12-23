// Puts the player into public/, where Next serves it as files:
//   public/                            player/ without its tools and message files
//   public/js/vendor/soundkit.js       @bitbaum/soundkit, one ES module
//   public/js/vendor/langkit-format.js @bitbaum/langkit's formatter, as published
//   public/js/vendor/account.js        @bitbaum/accountkit's control (web/account.tsx)
//   public/css/vendor/account.css      its look, as published
//   public/js/vendor/stretch.js        signalsmith-stretch, as published
// Runs before `dev` and `build`. public/ is made here and never committed.
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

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
await build({
  stdin: { contents: 'export * from "@bitbaum/soundkit";', resolveDir: root },
  bundle: true,
  format: "esm",
  minify: true,
  outfile: join(to, "js/vendor/soundkit.js"),
  logLevel: "warning",
});
// the account corner: accountkit's control and its look, for the player's plain files
await build({
  entryPoints: [join(root, "web/account.tsx")],
  bundle: true,
  format: "iife",
  minify: true,
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
  outfile: join(to, "js/vendor/account.js"),
  logLevel: "warning",
});
// the stretcher the desk's decks play through (Signalsmith Stretch, MIT): one file that is
// both the page's module and the audio worklet, so nothing is made from a string
cpSync(
  join(root, "node_modules/signalsmith-stretch/SignalsmithStretch.mjs"),
  join(to, "js/vendor/stretch.js"),
);
mkdirSync(join(to, "css/vendor"), { recursive: true });
cpSync(
  join(root, "node_modules/@bitbaum/accountkit/styles.css"),
  join(to, "css/vendor/account.css"),
);
const formatter = join(root, "node_modules/@bitbaum/langkit/dist/format.global.js");
if (!existsSync(formatter)) throw new Error("langkit no longer ships dist/format.global.js");
cpSync(formatter, join(to, "js/vendor/langkit-format.js"));
