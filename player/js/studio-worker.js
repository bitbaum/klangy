// The heavy arithmetic of the studio (js/studio.js), away from the page so that nothing on it stutters: hearing the beats, the
// harmony and the tune in a recording, and making the sounds of a project. Recordings stay in memory here.
import { hear, makeSound, tuneOf } from "./vendor/soundkit.js";
const sources = new Map(); // id → { channels, rate }
onmessage = ({ data: { n, job, id, channels, rate, recipe, bpm, beside, told } }) => {
  try {
    if (job === "source") { sources.set(id, { channels, rate }); postMessage({ n }); }
    else if (job === "forget") { sources.delete(id); postMessage({ n }); }
    else if (job === "hear") { const s = sources.get(id), h = hear(s.channels, s.rate, told); postMessage({ n, out: beside ? h : { ...h, tune: tuneOf(s.channels, s.rate, h) } }); } // what is only to be mixed needs no tune
    else if (job === "make") { const out = makeSound(recipe, bpm, sources.get(recipe.source) ?? null); postMessage({ n, out }, [...new Set(out.channels.map((c) => c.buffer))]); }
  } catch (e) { postMessage({ n, error: String(e?.message || e) }); }
};
