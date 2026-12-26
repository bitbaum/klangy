// The drums of a recording and the rest of it, apart (@bitbaum/soundkit/split), away from the page so that nothing on it
// stutters. The recording comes in short pieces, one after the other, a list of channels each.
//   { n, pieces, rate, from, to }     the drums from sample `from` to `to` of what was sent, a channel each, in whole numbers
//                                     (16384 is full), and a copy of them for the hand on the record (js/platter-worklet.js)
//   { n, pieces, rate, measure }      how much of it is drums, 0 to 1
import { drumsOf, drumShare } from "./vendor/split.js";
const whole = (pieces, c) => {
  const out = new Float32Array(pieces.reduce((n, p) => n + p[c].length, 0));
  let at = 0;
  for (const p of pieces) { out.set(p[c], at); at += p[c].length; }
  return out;
};
const inside = (v, most) => Math.max(-most, Math.min(most, v));
onmessage = ({ data: { n, pieces, rate, from, to, measure } }) => {
  try {
    const channels = pieces[0].map((_, c) => whole(pieces, c));
    if (measure) return postMessage({ n, out: drumShare(channels, rate) });
    const [L, R = L] = drumsOf(channels, rate, from, to), small = new Int16Array(L.length >> 1);
    for (let k = 0; k < small.length; k++) small[k] = inside((L[2 * k] + L[2 * k + 1] + R[2 * k] + R[2 * k + 1]) * 8191, 32767);
    const drums = [L, R].map((x) => Int16Array.from(x, (v) => inside(v * 16384, 32767)));
    postMessage({ n, out: { drums, small } }, [...drums.map((d) => d.buffer), small.buffer]);
  } catch (e) { postMessage({ n, error: String(e?.message || e) }); }
};
