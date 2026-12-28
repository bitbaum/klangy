// The heavy arithmetic of the studio (js/studio.js), away from the page so that nothing on it stutters: hearing the beats, the
// harmony and the tune in a recording, and making the sounds of a project. Recordings stay in memory here.
// What a file sounds like, for whoever adds one (js/own.js), is worked out here as well.
import { clearKey, drumShare, hear, makeSound, measure, packHeard, packRim, soundOf, takesFrom, tuneOf } from "./vendor/soundkit.js";
const sources = new Map(); // id → { channels, rate }, or, where only some of it is here, { parts: Map (first sample → channels), rate }
/** What a sound is made from: the recording, or the stretch of it that is needed, put together from the parts that are here. */
function sourceOf(recipe) {
  const s = sources.get(recipe.source);
  if (!s?.parts) return s ?? null;
  const [from, to] = takesFrom(recipe).map((v) => Math.floor(v * s.rate)), channels = [0, 1].map(() => new Float32Array(to - from));
  for (const [at, part] of s.parts) {
    const a = Math.max(from, at), z = Math.min(to, at + part[0].length);
    if (z > a) channels.forEach((c, i) => c.set(part[i].subarray(a - at, z - at), a - from));
  }
  return { channels, rate: s.rate, from: from / s.rate };
}
onmessage = ({ data: { n, job, id, at, channels, rate, recipe, bpm, known, told, parts, scale, key } }) => {
  try {
    if (job === "source") {
      if (at === undefined) sources.set(id, { channels, rate });
      else if (sources.get(id)?.parts) sources.get(id).parts.set(at, channels);
      else if (!sources.has(id)) sources.set(id, { parts: new Map([[at, channels]]), rate });
      postMessage({ n });
    }
    else if (job === "forget") { sources.delete(id); postMessage({ n }); }
    // `known`: somebody has listened to it already, and only its tune is missing
    else if (job === "hear") { const s = sources.get(id), h = known ?? hear(s.channels, s.rate, told); postMessage({ n, out: { ...h, tune: tuneOf(s.channels, s.rate, h) } }); }
    // a recording on the scale of the catalogue (tools/music/analyse.mjs does the same with ours). `parts`: the stretches its drums are looked for in, 44100 a second
    else if (job === "learn") {
      const h = hear(channels, rate, told), drums = parts?.length ? Math.max(...parts.map((c) => drumShare(c, 44100))) : undefined;
      postMessage({ n, out: { heard: packHeard(h), sound: soundOf(h, measure(channels, rate, h, drums), scale, clearKey(h) ?? key ?? null), rim: packRim(channels[0]) } });
    }
    else if (job === "make") { const out = makeSound(recipe, bpm, sourceOf(recipe)); postMessage({ n, out }, [...new Set(out.channels.map((c) => c.buffer))]); }
  } catch (e) { postMessage({ n, error: String(e?.message || e) }); }
};
