// Prepares a recording: <id>.mp3 from an untouched download, always in the same way.
//   AUDIO=<folder> nix shell nixpkgs#ffmpeg-headless -c node player/tools/music/import.mjs <id> <source file> [from seconds] [to seconds]
// The folder is where the recordings are kept, which is not this repository (lib/player.ts says where they are served
// from). Then: data/music.json gets its entry, analyse.mjs measures it, tools/ear listens to it, credits.mjs names it.
//   STUDIO=1 before it for electronic and other studio music: no search for applause at the end
// Cuts silence at both ends, and applause after the music (a second of clapping crosses zero about 4,000 times,
// music rarely over 2,500); takes off rumble below 25 Hz, which nobody hears and which fools the loudness meter;
// brings the whole piece to -20 LUFS by ONE gain, so quiet stays quiet beside loud, and only a peak that would pass
// -1.5 dB is held; fades in 1.5 s and out 3.5 s. Prints the numbers data/music.json records.
import { spawnSync } from "node:child_process";
import { join } from "node:path";

const AUDIO = process.env.AUDIO;
if (!AUDIO) throw new Error("AUDIO=<folder for the recording> is missing");
const [id, file, from, to] = process.argv.slice(2);
const SR = 22050;
const ff = (args, encoding) => {
  const r = spawnSync("ffmpeg", ["-nostdin", "-hide_banner", "-threads", "1", ...args], { encoding, maxBuffer: 2 ** 30 });
  if (r.status !== 0) throw new Error(`ffmpeg: ${r.error ?? r.stderr}`);
  return r;
};
const raw = ff(["-v", "error", "-i", file, "-vn", "-af", "highpass=f=25", "-ac", "1", "-ar", String(SR), "-f", "f32le", "-"]).stdout;
const x = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + (raw.length & ~3)));
const STEP = SR / 5, n = Math.floor(x.length / STEP); // fifths of a second
const level = [], cross = [];
for (let i = 0; i < n; i++) {
  let e = 0, z = 0;
  for (let k = i * STEP + 1; k < (i + 1) * STEP; k++) { e += x[k] * x[k]; if (x[k] * x[k - 1] < 0) z++; }
  level.push(10 * Math.log10(e / STEP + 1e-12)); cross.push(z * 5);
}
let a = from ? Math.round(from * 5) : 0, b = to ? Math.round(to * 5) : n;
while (a < b && level[a] < -55) a++;
while (b > a && level[b - 1] < -55) b--;
// walk back through clapping: allow single quieter-crossing moments inside it, then drop the pause before it
let clap = b;
for (let i = b - 1, miss = 0; i > b - 200 && miss < 5; i--) { if (cross[i] > 3200) { clap = i; miss = 0; } else miss++; }
// STUDIO=1 for music made in a studio: nobody claps there, and hi-hats and noise cross zero as often as clapping does
const applause = process.env.STUDIO ? 0 : (b - clap) / 5;
if (applause > 3) { b = clap - 2; while (b > a && level[b - 1] < -50) b--; }
const start = Math.max(0, a / 5 - 0.1), end = b / 5 + 0.1, len = end - start;
const cut = ["-ss", start.toFixed(2), "-t", len.toFixed(2), "-i", file, "-vn"];
const meter = (args, chain) => {
  const log = ff(["-nostats", ...args, "-af", `${chain}ebur128=peak=true`, "-f", "null", "-"], "utf8").stderr, s = log.slice(log.lastIndexOf("Summary:"));
  return { lufs: +s.match(/I:\s+(-?[\d.]+) LUFS/)[1], range: +s.match(/LRA:\s+(-?[\d.]+) LU/)[1], truePeak: +s.match(/Peak:\s+(-?[\d.]+) dBFS/)[1] };
};
const m = meter(cut, "highpass=f=25,"), gain = Math.max(-30, -20 - m.lufs);
const held = m.truePeak + gain > -1.8;
const out = join(AUDIO, `${id}.mp3`);
const chain = `highpass=f=25,volume=${gain.toFixed(2)}dB,${held ? "aresample=176400,alimiter=limit=0.79:level=false:attack=5:release=120,aresample=44100," : ""}afade=t=in:d=1.5,afade=t=out:st=${(len - 3.5).toFixed(2)}:d=3.5`;
ff(["-v", "error", "-y", ...cut, "-af", chain, "-ac", "2", "-ar", "44100", "-map_metadata", "-1", "-c:a", "libmp3lame", "-q:a", "5", out]);
const r = meter(["-i", out], "");
console.log(JSON.stringify({ id, seconds: Math.round(len), start: +start.toFixed(1), end: +end.toFixed(1), applause: applause > 3 ? applause : 0, gain: +gain.toFixed(1), held, before: m, loudness: { lufs: r.lufs, truePeak: r.truePeak }, range: r.range }));
