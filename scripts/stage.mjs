// Puts the player into public/, where Next serves it as files:
//   public/                            player/ without its tools and message files
//   public/js/vendor/soundkit.js       @bitbaum/soundkit, one ES module
//   public/js/vendor/ear.js            what its ear has learned, fetched when somebody begins to write (player/js/ear.js)
//   public/js/vendor/langkit-format.js @bitbaum/langkit's formatter, as published
//   public/js/vendor/islands.js        the fleet's React pieces for the player (web/islands.tsx):
//                                      accountkit's account corner, chatkit's box with a microphone
//   public/css/vendor/chat.css         chatkit's look, as published
//   public/css/vendor/account.css      its look, as published
//   public/js/vendor/split.js          takes the drums out of a recording (player/js/apart-worker.js)
//   public/js/vendor/stretch.js        signalsmith-stretch, with one place mended, and able to play a
//                                      recording's drums and the rest of it at their own loudness
//   public/img/record.svg              the record with all the music on it (scripts/record.mjs)
//   public/data/habits.json            what can be counted in every recording: for the formula of a
//                                      piece or a person, and for new music after them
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
import { habitsOf, SPLIT_PART, unpackHeard } from "@bitbaum/soundkit";
import { build } from "esbuild";
import { drawRecord } from "./record.mjs";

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
// the stretcher the desk's decks play through (Signalsmith Stretch, MIT): one file that is
// both the page's module and the audio worklet, so nothing is made from a string. As published
// but for these places; each must be there exactly once, or this says so.
const CHANGED = [
  // Where a read goes on from one part of a recording into the next, 1.3.2 counts from the wrong
  // sample, throws in the audio thread, and that record stays silent. One that is still being
  // made comes in parts (player/js/booth.js). Mended as in their pull request 30; once a release
  // has it, this is no longer found and can go.
  [
    /audioSamples \+= count;(\s+)blockSamples \+= count;/,
    "audioSamples += audioBuffer[0].length;$1inputSamples += count;$1blockSamples += count;",
  ],
  // A recording comes over the network from where it is needed (player/js/flow.js): it is laid
  // out silent, in parts of one size, and each part is put in its place as it comes.
  [
    /let buffers = this\.audioBuffers\.flat\(1\)\.map\(b => b\.buffer\);/,
    "let buffers = [...new Set(this.audioBuffers.flat(1).map(b => b.buffer))];",
  ],
  // The drums of a recording can have their own loudness. It is read anew from the recording for
  // every block, so that costs next to nothing: the page asks for a part of the recording
  // (`partOf`), has its drums taken out elsewhere, and hands those in beside it (`addDrums`).
  [
    /this\.audioBuffersEnd = 0; \/\/ just to be helpful/,
    "$&\n\t\t\tthis.drums = [];\n\t\t\tthis.loud = [1, 1];",
  ],
  [/this\.audioBuffers = \[\];(\s+)this\.audioBuffersStart = /, "this.drums = [];$1$&"],
  [
    /addBuffers: sampleBuffers => \{/,
    `layOut: (total, size) => {
					const quiet = new Float32Array(size);
					this.audioBuffers = [];
					for (let at = 0; at < total; at += size) {
						const part = quiet.subarray(0, Math.min(size, total - at));
						this.audioBuffers.push([part, part]);
					}
					this.audioBuffersStart = 0;
					this.audioBuffersEnd = total;
				},
				lay: (part, channels) => {
					if (this.audioBuffers[part]) this.audioBuffers[part] = channels;
				},
				partOf: (from, count) => {
					const value = (this.audioBuffers[0] ?? []).map((_, c) => {
						const out = new Float32Array(count);
						let at = this.audioBuffersStart;
						for (const buffer of this.audioBuffers) {
							const a = Math.max(from, at), z = Math.min(from + count, at + buffer[c].length);
							if (z > a) out.set(buffer[c].subarray(a - at, z - at), a - from);
							at += buffer[c].length;
						}
						return out;
					});
					return {value, transfer: value.map(v => v.buffer)};
				},
				addDrums: (part, drums) => {
					this.drums[part] = drums;
				},
				setLoud: (drums, rest) => {
					this.loud = [drums, rest];
				},
				$&`,
  ],
  [
    /\/\/ constantly seeking, so we don't have to worry/,
    `if (this.loud[0] !== 1 || this.loud[1] !== 1) {
					const [loud, rest] = this.loud, first = inputSamplesEnd - this.bufferLength;
					for (let p = Math.max(0, Math.floor(first/${SPLIT_PART})); p*${SPLIT_PART} < inputSamplesEnd; ++p) {
						const drums = this.drums[p], from = p*${SPLIT_PART};
						if (!drums) continue; // not taken out yet: as it was recorded
						const a = Math.max(first, from), z = Math.min(inputSamplesEnd, from + drums[0].length);
						buffers.forEach((buffer, c) => {
							const d = drums[c%drums.length];
							for (let n = a; n < z; ++n) buffer[n - first] = rest*buffer[n - first] + (loud - rest)*d[n - from]/16384;
						});
					}
				}

				$&`,
  ],
];
let stretcher = readFileSync(
  join(root, "node_modules/signalsmith-stretch/SignalsmithStretch.mjs"),
  "utf8",
);
for (const [place, now] of CHANGED) {
  if (stretcher.split(place).length !== (place.source.includes("(\\s+)") ? 3 : 2))
    throw new Error(`signalsmith-stretch is written differently now: ${place} is not there once`);
  stretcher = stretcher.replace(place, now);
}
writeFileSync(join(to, "js/vendor/stretch.js"), stretcher);
mkdirSync(join(to, "css/vendor"), { recursive: true });
cpSync(
  join(root, "node_modules/@bitbaum/accountkit/styles.css"),
  join(to, "css/vendor/account.css"),
);
cpSync(join(root, "node_modules/@bitbaum/chatkit/styles.css"), join(to, "css/vendor/chat.css"));
const formatter = join(root, "node_modules/@bitbaum/langkit/dist/format.global.js");
if (!existsSync(formatter)) throw new Error("langkit no longer ships dist/format.global.js");
cpSync(formatter, join(to, "js/vendor/langkit-format.js"));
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
