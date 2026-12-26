// Listens to every recording with arithmetic and writes player/data/music-sound.json: what @bitbaum/soundkit needs to
// say which pieces sound alike, what fits on top of what, and how one goes over into the next.
//   AUDIO=<folder with the .mp3 files> nix shell nixpkgs#ffmpeg-headless -c node player/tools/music/analyse.mjs
//   node player/tools/music/analyse.mjs --check          every piece of the catalogue has its numbers, and no other
//   AUDIO=<folder> … analyse.mjs --tunes [ids]           reads only the tunes again, all or some
//   AUDIO=<folder> … analyse.mjs --drums [ids]           measures only again how much of them is drums, all or some
//   AUDIO=<folder> … analyse.mjs --files [ids]           reads only the files again: where in them which second is
//   AUDIO=<folder> … analyse.mjs --sounds               measures only again what they sound like: how lively, how dark
//   node player/tools/music/analyse.mjs --keys           decides only the keys again, from what is kept: no recordings needed
// The recordings are not in this repository (lib/player.ts says where they are served from). WORKERS=2 leaves the
// computer to whoever is using it. Only pieces that are in data/music.json are measured.
// "scale" is what is little and what is much here, so that somebody's own file can be measured beside them (js/own.js).
// Per piece: motion (0-1, how much happens), bright (0-1, dull to brilliant), range (0-1, even to wide), timbre (twelve
// numbers for the colour of the sound, each on the scale of this catalogue), key (of all of it, from the score or where it
// is clear to the ear), keyIn and keyOut (of its first and last 45 seconds, only when clear), from and to (where the music has properly begun and where it starts to leave), wave
// (its outline, 96 letters, a = silent, z = loudest), notesIn and notesOut (its first and last 20 seconds as twelve notes,
// 0-99), enters and leaves (how loud it begins and ends against its usual level, dB). And from hear(): steady (0-1; from
// 0.6 on it runs on a machine's grid), bpm (only then, and exact), notes (all of it as twelve notes), tonal (0-1, how much
// of it is notes and not drums), punch (0-1, how hard it strikes), low (0-1, how much bass). drums (0-1) is how much of it
// drums are, which hasDrums() reads: whether they can be taken out of it.
// "ear" is what a music model heard (tools/ear); it is kept from the file that is there.
// It also writes data/heard/<id>.json: every beat with its harmony and its bass, the bars, the key and the phrases worth
// taking, and the tune, note by note, which is what "as if Satie had written it" is made from. The decks and the studio work
// from these. SCORES has what the printed scores say. With it stands what has to be known of the file itself, so that it is
// heard before all of it is there (js/flow.js): "mp3", in which of its bytes which second is (@bitbaum/soundkit, mp3.ts), and
// "rim", its outline as Mix draws it round the record: its loudest moment, of 1000, and 168 steps of up to that, 0 to z.
// These are measurements, not judgements: what a piece is LIKE (its vibes) is a person's word in data/music.json.
import { spawn, spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const { clearKey, drumShare, hear, keysOf, mapMp3, measure, packHeard, packMp3, scaleOf, soundOf, tuneOf, unpackHeard, writtenKey } = await import(process.env.SOUNDKIT || "@bitbaum/soundkit");

const SELF = fileURLToPath(import.meta.url), ROOT = join(dirname(SELF), "../.."), OUT = join(ROOT, "data/music-sound.json"), AUDIO = process.env.AUDIO || join(ROOT, "audio");
const RATE = 22050, TRACKS = JSON.parse(readFileSync(join(ROOT, "data/music.json"), "utf8")).tracks, ids = TRACKS.map((x) => x.id).sort();
// one of these in front of others: its tune is not the highest thing that sounds
const SOLO = new Set(["cello", "viola", "voice", "erhu", "duduk", "bamboo flute", "shakuhachi", "low whistle", "sarod", "sitar", "veena", "setar", "guqin", "qin"]);
const withTune = (id, h, x, rate) => ({ ...h, tune: tuneOf([x], rate, h, { solo: !!TRACKS.find((y) => y.id === id)?.instruments?.some((i) => SOLO.has(i)) }) });
const HEARD = (id) => join(ROOT, "data/heard", `${id}.json`), keep = (id, all) => writeFileSync(HEARD(id), JSON.stringify(all) + "\n");
const heardOf = (id) => unpackHeard(JSON.parse(readFileSync(HEARD(id), "utf8")));
const keepHeard = (id, h, file = null) => { const { mp3, rim } = file ?? JSON.parse(readFileSync(HEARD(id), "utf8")); keep(id, { ...packHeard(h), ...(mp3 && { mp3 }), rim }); };

// beats to a bar, and the key, where the score is known; arrangements and performances at another pitch have no key here
const SCORES = Object.fromEntries(`bach-goldberg-aria 3 G; satie-gymnopedie-1 3 D; satie-gymnopedie-3 3 Am; chopin-nocturne-op9-2 4 Eb; debussy-clair-de-lune 3 C#; bach-wtc-prelude-1 4 C;
satie-gnossienne-1 4 Fm; satie-gnossienne-3 4 Am; satie-gnossienne-4 4 Dm; satie-gnossienne-5 4 G; chopin-nocturne-op37-1 4 Gm; debussy-arabesque-1 4 E; bach-goldberg-variation-13 3 G; bach-goldberg-variation-15 4 Gm;
bach-goldberg-variation-21 4 Gm; bach-wtc-prelude-8 3 Ebm; chopin-nocturne-op72-1 4 Em; chopin-nocturne-op27-1 4 C#m; chopin-nocturne-c-sharp-minor 4 C#m; chopin-prelude-op28-15 4 C#; debussy-cathedrale-engloutie 3 C;
grieg-morning-mood 3 E; grieg-holberg-air 3 Gm; schubert-sonata-d664-andante 3 D; debussy-reflets-dans-l-eau 4 C#; ravel-oiseaux-tristes 4 Ebm; ravel-valses-nobles-assez-lent 3 -; ravel-le-gibet 4 Ebm; bach-cello-suite-1-prelude 4 G;
haydn-lark-adagio 3 A; borodin-notturno 3 A; dvorak-song-to-the-moon 3 F#; handel-ombra-mai-fu 3 F; mendelssohn-scottish-adagio 4 A; dvorak-american-lento 3 Dm; bach-air-usaf 4 D; haydn-87-adagio 3 D; brahms-3-poco-allegretto 3 Cm;
beethoven-pathetique-adagio 4 Ab; saint-saens-swan 3 G; tchaikovsky-andante-cantabile 4 Bb; marcello-shakuhachi-adagio 3 -;
beethoven-symphony-5-allegro 4 Cm; beethoven-moonlight-adagio 4 C#m; beethoven-fur-elise 3 Am; beethoven-ode-to-joy 4 -; bach-jesu-joy 3 G; bach-toccata-d-minor 4 Dm; pachelbel-canon 4 D; vivaldi-winter-allegro 4 Fm; vivaldi-winter-largo 4 Eb;
bach-brandenburg-3-allegro 4 G; mozart-symphony-40-allegro 4 Gm; mozart-figaro-overture 4 D; mozart-rondo-alla-turca 4 Am; mozart-sonata-facile 4 C; grieg-mountain-king 4 Bm; grieg-anitras-dance 3 Am; tchaikovsky-waltz-of-the-flowers 3 -;
tchaikovsky-sugar-plum-fairy 4 Em; chopin-nocturne-op9-1 3 Bbm; chopin-waltz-op64-2 3 C#m; chopin-minute-waltz 3 C#; chopin-fantaisie-impromptu 4 C#m; chopin-prelude-op28-4 4 Em; schumann-traumerei 4 F;
rachmaninoff-prelude-c-sharp-minor 4 C#m; elgar-salut-d-amour 4 E; arirang-army-strings 3 -`.split(";").map((l) => { const [id, m, k] = l.trim().split(" "); return [id, { metre: +m, key: k }]; }));

const NAME = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
const MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88]; // Krumhansl & Kessler 1982
const MINOR = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
const round = (v, d = 2) => +v.toFixed(d), mean = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
function decode(file, rate, { cut = [], channels = 1 } = {}) {
  const r = spawnSync("ffmpeg", ["-nostdin", "-v", "error", ...cut, "-i", file, "-vn", "-ac", String(channels), "-ar", String(rate), "-f", "f32le", "-"], { maxBuffer: 2 ** 30 });
  if (r.status !== 0) throw new Error(`${file}: ${r.error ?? r.stderr}`);
  return new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + (r.stdout.length & ~3)));
}
// the most that three stretches of ten seconds have, in both channels: many a piece begins and ends without its drums
const DRUMS_AT = [0.25, 0.5, 0.72];
function drumsIn(id) {
  const { seconds } = TRACKS.find((x) => x.id === id);
  return round(Math.max(...DRUMS_AT.map((at) => {
    const x = decode(join(AUDIO, `${id}.mp3`), 44100, { cut: ["-ss", String(at * seconds), "-t", "10"], channels: 2 });
    return drumShare([0, 1].map((c) => Float32Array.from({ length: x.length >> 1 }, (_, i) => x[2 * i + c])), 44100);
  })));
}
function filed(id) {
  const file = join(AUDIO, `${id}.mp3`), map = mapMp3(readFileSync(file)), x = decode(file, 44100, { channels: 2 }), n = x.length >> 1, STEPS = 168;
  const loud = Array.from({ length: STEPS }, (_, k) => { let m = 0; for (let i = Math.floor((k * n) / STEPS), z = Math.floor(((k + 1) * n) / STEPS); i < z; i += 6) m = Math.max(m, Math.abs(x[2 * i])); return m; }), top = Math.max(0.05, ...loud);
  // one that cannot be read frame by frame has no map, and is fetched as a whole
  return { mp3: map && packMp3(map), rim: `${Math.round(1000 * top)} ${loud.map((v) => Math.round((35 * v) / top).toString(36)).join("")}` };
}
const corr = (a, b) => { const ma = mean(a), mb = mean(b); let n = 0, p = 0, q = 0; for (let i = 0; i < 12; i++) { n += (a[i] - ma) * (b[i] - mb); p += (a[i] - ma) ** 2; q += (b[i] - mb) ** 2; } return n / Math.sqrt(p * q || 1); };
function analyse(id) {
  const x = decode(join(AUDIO, `${id}.mp3`), RATE), h = listen(id, decode(join(AUDIO, `${id}.mp3`), 11025), x);
  return { id, key: keyOfAll(id, h), measured: measure([x], RATE, h, drumsIn(id)) };
}
/** The numbers of these recordings, on the scale of all of them. */
function sounds(raw, scale) {
  return Object.fromEntries(raw.map(({ id, key, measured }) => [id, soundOf(heardOf(id), measured, scale, key)]));
}

/** The key of a piece by its name: the one of its score, or, where that is not known, the one that is clear to the ear. */
const keyOfAll = (id, h) => (SCORES[id] && SCORES[id].key !== "-" ? writtenKey(`${NAME[h.key.root]} ${h.key.minor ? "minor" : "major"}`) : clearKey(h));

// beats, harmony and phrases for the studio, and the two ends for what follows what
function listen(id, low, x) {
  const score = SCORES[id], known = {};
  if (score) known.metre = score.metre;
  let h = hear([low], 11025, known);
  if (score && score.key !== "-") {
    // a recording may sound a little above or below the score (an old pitch, a fast tape): the key is moved to where it sounds
    const all = Array(12).fill(0); h.chroma.forEach((c) => c.forEach((v, i) => (all[i] += v)));
    const minor = score.key.endsWith("m"), root = NAME.indexOf(minor ? score.key.slice(0, -1) : score.key), share = (r) => corr(all, Array.from({ length: 12 }, (_, i) => (minor ? MINOR : MAJOR)[(i - r + 24) % 12]));
    const at = [0, -1, 1].map((d) => [share(root + d) + (d ? 0 : 0.05), (root + d + 12) % 12]).sort((a, b) => b[0] - a[0])[0][1];
    h = { ...h, key: { root: at, minor } };
  }
  mkdirSync(join(ROOT, "data/heard"), { recursive: true });
  keepHeard(id, withTune(id, unpackHeard(packHeard(h)), x, RATE), filed(id)); // from what is kept, so that --tunes reads the same one
  return heardOf(id);
}

const write = (tracks, scale) => writeFileSync(OUT, `{\n"made": "tools/music/analyse.mjs",\n"scale": ${JSON.stringify(scale)},\n"tracks": {\n${Object.entries(tracks).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n}\n}\n`);

if (process.argv.includes("--worker")) {
  for (const id of process.argv.slice(process.argv.indexOf("--worker") + 1)) console.log(JSON.stringify(analyse(id)));
} else if (process.argv.includes("--tunes")) {
  const some = process.argv.slice(process.argv.indexOf("--tunes") + 1);
  for (const id of some.length ? some : ids) keepHeard(id, withTune(id, unpackHeard(JSON.parse(readFileSync(HEARD(id), "utf8"))), decode(join(AUDIO, `${id}.mp3`), 22050), 22050));
  console.log(`data/heard: the tunes of ${some.length || ids.length} recordings`);
} else if (process.argv.includes("--drums")) {
  const some = process.argv.slice(process.argv.indexOf("--drums") + 1), { tracks, scale } = JSON.parse(readFileSync(OUT, "utf8"));
  for (const id of some.length ? some : ids) { const { from, to, wave, ear, ...rest } = tracks[id]; tracks[id] = { ...rest, drums: drumsIn(id), from, to, wave, ...(ear && { ear }) }; }
  write(tracks, scale);
  console.log(`data/music-sound.json: the drums of ${some.length || ids.length} recordings`);
} else if (process.argv.includes("--files")) {
  const some = process.argv.slice(process.argv.indexOf("--files") + 1);
  for (const id of some.length ? some : ids) { const { mp3: _, rim: __, ...heard } = JSON.parse(readFileSync(HEARD(id), "utf8")), { mp3, rim } = filed(id); keep(id, { ...heard, ...(mp3 && { mp3 }), rim }); }
  console.log(`data/heard: the files of ${some.length || ids.length} recordings`);
} else if (process.argv.includes("--keys")) {
  const { tracks, scale } = JSON.parse(readFileSync(OUT, "utf8"));
  for (const id of ids) {
    const kept = JSON.parse(readFileSync(HEARD(id), "utf8")), h = unpackHeard(kept), told = SCORES[id] && SCORES[id].key !== "-", { root, minor } = told ? h.key : keysOf(h.chroma, h.low)[0];
    keep(id, { ...kept, k: `${root}${minor ? "m" : ""}` });
    const { motion, bright, range, timbre, key: _, ...rest } = tracks[id], key = keyOfAll(id, { ...h, key: { root, minor } });
    tracks[id] = { motion, bright, range, timbre, ...(key && { key }), ...rest };
  }
  write(tracks, scale);
  console.log(`the keys of ${ids.length} recordings; ${ids.filter((id) => !tracks[id].key).length} have none that is clear`);
} else if (process.argv.includes("--sounds")) {
  const { tracks } = JSON.parse(readFileSync(OUT, "utf8"));
  const raw = ids.map((id) => ({ id, key: tracks[id].key ?? null, measured: measure([decode(join(AUDIO, `${id}.mp3`), RATE)], RATE, heardOf(id), tracks[id].drums) })), scale = scaleOf(raw.map((r) => r.measured)), all = sounds(raw, scale);
  write(Object.fromEntries(ids.map((id) => [id, { ...all[id], ...(tracks[id].ear && { ear: tracks[id].ear }) }])), scale);
  console.log(`data/music-sound.json: what ${ids.length} recordings measure like`);
} else if (process.argv.includes("--check")) {
  const have = Object.keys(JSON.parse(readFileSync(OUT, "utf8")).tracks), missing = ids.filter((i) => !have.includes(i)), extra = have.filter((i) => !ids.includes(i));
  const heard = readdirSync(join(ROOT, "data/heard")).map((f) => f.slice(0, -5));
  missing.push(...ids.filter((i) => !heard.includes(i))); extra.push(...heard.filter((i) => !ids.includes(i)));
  if (missing.length || extra.length) { console.error(`data/music-sound.json: missing ${missing.join(", ") || "none"}; no longer there ${extra.join(", ") || "none"}: run node tools/music/analyse.mjs`); process.exit(1); }
  console.log(`data/music-sound.json: ${have.length} recordings measured`);
} else {
  // RAW=<file> keeps what each recording measured, so that a run that was stopped goes on where it was
  const RAW = process.env.RAW, raw = RAW && existsSync(RAW) ? readFileSync(RAW, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((t) => ids.includes(t.id)) : [];
  const left = ids.filter((id) => !raw.some((t) => t.id === id)), n = Math.max(1, Math.min(Number(process.env.WORKERS) || 6, availableParallelism() - 2));
  await Promise.all(Array.from({ length: n }, (_, w) => new Promise((ok, no) => {
    const p = spawn(process.execPath, [SELF, "--worker", ...left.filter((_, i) => i % n === w)], { stdio: ["ignore", "pipe", "inherit"] }); let s = "";
    p.stdout.on("data", (d) => { s += d; const lines = s.split("\n"); s = lines.pop(); for (const l of lines) if (l) { raw.push(JSON.parse(l)); if (RAW) appendFileSync(RAW, l + "\n"); } });
    p.on("close", (c) => (c ? no(new Error("a worker failed")) : ok()));
  })));
  raw.sort((a, b) => (a.id < b.id ? -1 : 1));
  const before = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")).tracks : {};
  const scale = scaleOf(raw.map((r) => r.measured)), all = sounds(raw, scale);
  const tracks = Object.fromEntries(raw.map(({ id }) => [id, { ...all[id], ...(before[id]?.ear && { ear: before[id].ear }) }]));
  for (const f of readdirSync(join(ROOT, "data/heard"))) if (!ids.includes(f.slice(0, -5))) unlinkSync(join(ROOT, "data/heard", f)); // made here, of a recording that is gone
  write(tracks, scale);
  console.log(`wrote data/music-sound.json: ${raw.length} recordings`);
}
