// The drums of a recording and the rest of it, apart (@bitbaum/soundkit/split), away from the page so that nothing on it
// stutters. The recording comes in short pieces, one after the other, a list of channels each.
//   { n, pieces, rate, from, to }     the drums from sample `from` to `to` of what was sent, a channel each, in whole numbers
//                                     (16384 is full)
//   { n, pieces, rate, measure }      how much of it is drums, 0 to 1
import { drumsOf, drumShare } from "./vendor/split.js";
const whole = (pieces, c) => {
  const out = new Float32Array(pieces.reduce((n, p) => n + p[c].length, 0));
  let at = 0;
  for (const p of pieces) { out.set(p[c], at); at += p[c].length; }
  return out;
};
onmessage = ({ data: { n, pieces, rate, from, to, measure } }) => {
  try {
    const channels = pieces[0].map((_, c) => whole(pieces, c));
    if (measure) return postMessage({ n, out: drumShare(channels, rate) });
    const drums = drumsOf(channels, rate, from, to).map((x) => Int16Array.from(x, (v) => Math.max(-32767, Math.min(32767, v * 16384))));
    postMessage({ n, out: drums }, drums.map((d) => d.buffer));
  } catch (e) { postMessage({ n, error: String(e?.message || e) }); }
};
