// A recording as it comes over the network: from anywhere in it, what is wanted soonest first. So a record that is put on is
// heard as soon as its first seconds are here, and not when all four minutes of it are; it goes on coming in while it plays, and
// a jump brings in the place that was jumped to. In which bytes a second is, and how a stretch of them is decoded to the
// sample, is known to @bitbaum/soundkit (mp3.ts); the map of each recording lies in data/heard. Mix (js/booth.js) and Make
// (js/studio.js) take what they need from here, and it is fetched once. Somebody's own file (js/own.js) comes the same way, only
// that it comes from this device.
window.KlangyFlow = function flow({ signal, sk, own }) {
  const LANES = 4; // requests at a time
  const SOON = 96 * 1024; // bytes: what a request reaches after so many more is not asked for a second time
  const KEPT = 8; // recordings whose bytes stay, those used last
  const SEEN = 480; // samples of a joint that are compared
  const urlOf = (id) => new URL(`audio/${id}.mp3`, document.baseURI);
  const thrifty = () => navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType || "");

  // ---- what is known of a recording before any of it is here: its beats, harmony and phrases, its outline, and the map of its file
  const known = new Map();
  let sure = true; // that this browser decodes a stretch of a file as it decodes the whole of it
  /** `{ heard, map, rim }`, or null for a recording nobody has listened to. */
  function about(id) {
    if (id.startsWith("own:")) return own.about(id);
    let p = known.get(id);
    if (!p) {
      p = fetch(new URL(`data/heard/${id}.json`, document.baseURI)).then((r) => (r.ok ? r.json() : null))
        .then((h) => h && { heard: sk.unpackHeard(h), map: h.mp3 ? sk.unpackMp3(h.mp3) : null, rim: h.rim || null }).catch(() => null);
      known.set(id, p);
      p.then((h) => { if (!h) known.delete(id); });
    }
    return p;
  }

  // ---- the bytes that are here, and who wants which of the others
  const tapes = new Map(); // id → { bytes, have: [[from, to]…], users, … }
  let runs = []; // what is on its way
  let speed = 0; // bytes a second, as they came lately
  function tapeOf(id, map) {
    const t = tapes.get(id) || { id, map, bytes: null, have: [], users: new Set(), waits: [], joints: new Map(), tries: 0, not: 0, failed: false, other: false };
    if (t.failed && !t.users.size) Object.assign(t, { failed: false, tries: 0, not: 0 }); // it is asked for anew
    tapes.delete(id); tapes.set(id, t);
    for (const [k, o] of tapes) if (tapes.size > KEPT && !o.users.size && o !== t) tapes.delete(k);
    return t;
  }
  /** What is missing of the bytes `a` to `z`. */
  function gaps(have, a, z) {
    const out = [];
    for (const [from, to] of have) { if (to <= a) continue; if (from >= z) break; if (from > a) out.push([a, from]); a = to; }
    if (a < z) out.push([a, z]);
    return out;
  }
  function put(t, at, bytes) {
    t.bytes ??= new Uint8Array(t.map.size);
    t.bytes.set(bytes.subarray(0, t.map.size - at), at);
    let a = at, z = Math.min(t.map.size, at + bytes.length);
    t.have = t.have.filter(([from, to]) => { if (to < a || from > z) return true; a = Math.min(a, from); z = Math.max(z, to); return false; });
    t.have.push([a, z]); t.have.sort((p, q) => p[0] - q[0]);
  }
  const news = (t) => { const w = t.waits; t.waits = []; w.forEach((go) => go()); };
  /** Sees to it that what is wanted soonest is on its way. */
  function see() {
    const open = [...tapes.values()].flatMap((t) => (t.failed || t.other ? [] : [...t.users])).map((u) => ({ u, gap: u.list.reduce((g, [a, z]) => g ?? gaps(u.t.have, a, z)[0], undefined) })).filter((o) => o.gap).sort((a, b) => a.u.due - b.u.due);
    const keep = new Set(), fresh = [], hurry = open.length && open[0].u.due < 5;
    for (const { u, gap } of open) {
      const on = runs.find((r) => r.t === u.t && r.at <= gap[0] && gap[0] < r.to && (r.all || gap[0] - r.at <= SOON));
      // while somebody waits, a record that has enough for now lets that go first, and comes back when it has much less
      if (hurry && u.due > (on ? 20 : 12)) continue;
      const beside = fresh.find((f) => f.t === u.t && f.at <= gap[0] && gap[0] <= f.to);
      if (on) keep.add(on);
      else if (beside) beside.to = Math.max(beside.to, gap[1]); // what lies side by side is one request
      else if (performance.now() >= u.t.not) fresh.push({ t: u.t, at: gap[0], to: gap[1], low: u.due >= 1000, stop: new AbortController() });
    }
    const stopped = runs.filter((r) => !keep.has(r)), free = fresh.slice(0, Math.max(0, LANES - keep.size));
    runs = [...keep, ...free];
    stopped.forEach((r) => r.stop.abort());
    free.forEach(run);
  }
  /** A file of this device, asked for as if it came over the network. */
  const here = (file, r) => new Response(file.slice(r.at, r.to), { status: 206, headers: { "content-range": `bytes ${r.at}-${r.to - 1}/${file.size}` } });
  async function run(r) {
    const { t } = r, range = r.at === 0 && r.to === t.map.size ? {} : { range: `bytes=${r.at}-${r.to - 1}` };
    try {
      const res = own.file(t.id) ? here(own.file(t.id), r) : await fetch(urlOf(t.id), { signal: r.stop.signal, priority: r.low ? "low" : "high", headers: range });
      if (!res.ok) throw Object.assign(new Error(`${res.status}`), { gone: res.status < 500 && res.status !== 408 && res.status !== 429 });
      const size = Number(res.status === 206 ? /\/(\d+)$/.exec(res.headers.get("content-range") || "")?.[1] : res.headers.get("content-length"));
      if (size && size !== t.map.size) { t.other = true; return; } // another file than the one that was listened to
      if (res.status !== 206 && range.range) { Object.assign(r, { at: 0, to: t.map.size, all: true }); see(); } // whoever knows no ranges sends all of it, from its beginning
      const reader = res.body.getReader();
      let since = performance.now(), came = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done || r.stop.signal.aborted) break;
        put(t, r.at, value); r.at += value.length; t.tries = 0;
        came += value.length;
        const took = performance.now() - since;
        if (took > 250) { const v = (1000 * came) / took; speed = speed ? 0.6 * speed + 0.4 * v : v; since += took; came = 0; }
        news(t);
        if (r.at >= r.to || (!r.all && (gaps(t.have, r.at, r.to)[0]?.[0] ?? r.to) > r.at + SOON)) break; // the rest of it is here already
      }
    } catch (e) {
      if (r.stop.signal.aborted) return;
      // the network is gone for a moment: again, and then again after a longer while
      t.failed = !!e.gone || (navigator.onLine === false && !t.have.length) || ++t.tries > 7;
      const wait = Math.min(8000, 250 * 2 ** t.tries);
      t.not = performance.now() + wait;
      if (!t.failed) setTimeout(() => { if (!signal.aborted) see(); }, wait + 5);
    } finally {
      const given = r.stop.signal.aborted; // up, for something that is wanted sooner: that is on its way already
      r.stop.abort(); runs = runs.filter((o) => o !== r);
      news(t); if (!given && !signal.aborted) see();
    }
  }
  signal.addEventListener("abort", () => { for (const r of runs) r.stop.abort(); });

  /** Somebody who wants something of a recording. `close()` when nothing more is wanted. */
  function open(id, map) {
    const t = tapeOf(id, map), u = { t, list: [], due: 0 };
    let shut = false;
    const unsure = (e) => { sure = false; t.other = true; see(); throw e; };
    /** Two stretches that meet have to say the same where they do. */
    function meets(rate, at, samples) {
      const key = `${rate} ${at}`, was = t.joints.get(key);
      if (!was) { t.joints.set(key, samples); return; }
      t.joints.delete(key);
      let off = 0, all = 1e-5;
      for (let k = 0; k < samples.length; k++) { off += (samples[k] - was[k]) ** 2; all += was[k] ** 2; }
      if (off > 0.1 * all) unsure(new Error(`joint ${id} ${at}`));
    }
    return {
      seconds: sk.mp3Seconds(map), size: map.size,
      /** The bytes in which the samples `from` to `to` are, `rate` to a second. */
      span: (rate, from, to) => sk.cutMp3(map, rate, from, to).bytes,
      /** These bytes, those first that stand first; `due`: in how many seconds they are needed. */
      want(list, due) { if (shut) return; Object.assign(u, { list, due }); t.users.add(u); see(); },
      has: ([a, z]) => !gaps(t.have, a, z).length,
      /** Comes at a rate at which it does not run dry. */
      quick: () => !speed || speed > (2 * map.size) / sk.mp3Seconds(map),
      /** When more of it has come, or nobody wants it any more. Throws where it will not come, or is not what we know. */
      async more() { if (!t.failed && !t.other && !shut) await new Promise((ok) => t.waits.push(ok)); if (t.failed || t.other) throw new Error(t.other ? "other" : "gone"); },
      /** Two channels from sample `from` to `to`, as `ctx` counts them. Their bytes have to be here. */
      async sound(ctx, from, to) {
        const rate = ctx.sampleRate, cut = sk.cutMp3(map, rate, from, to), n = to - from;
        const b = await ctx.decodeAudioData(sk.mp3Of(map, cut, t.bytes.subarray(...cut.bytes))).catch(unsure);
        const side = (c) => { const out = new Float32Array(n); out.set(b.getChannelData(c).subarray(cut.skip, cut.skip + n)); return out; };
        const out = [side(0), side(b.numberOfChannels > 1 ? 1 : 0)];
        if (from >= SEEN && cut.skip >= SEEN) meets(rate, from, b.getChannelData(0).slice(cut.skip - SEEN, cut.skip));
        if (n >= SEEN) meets(rate, to, out[0].slice(n - SEEN));
        return out;
      },
      /** Whether it is not the file, or this is not the browser, for which stretches of it will do. */
      other: () => t.other,
      close() { shut = true; t.users.delete(u); news(t); see(); },
    };
  }
  /** All of its bytes, for where a stretch of it will not do. */
  async function whole(id) {
    const t = tapes.get(id);
    if (t?.bytes && !gaps(t.have, 0, t.map.size).length) return t.bytes.slice().buffer;
    if (own.file(id)) return own.file(id).arrayBuffer();
    const r = await fetch(urlOf(id), { signal });
    if (!r.ok) throw new Error(`${r.status}`);
    return r.arrayBuffer();
  }
  /** A few seconds from `from` on, before anybody asked for them, so that a press is answered at once. Not on a connection that is slow, or paid for by the byte. */
  let early = 0;
  async function ahead(id, from = 0, seconds = 7) {
    if (thrifty()) return;
    const map = await mapOf(id);
    if (!map || signal.aborted) return;
    const u = open(id, map), span = u.span(map.rate, Math.floor(from * map.rate), Math.ceil((from + seconds) * map.rate));
    try { u.want([span], 1000 + ++early); while (!u.has(span)) await u.more(); } catch { /* whoever presses will hear of it */ } finally { u.close(); }
  }
  /** The map of a recording, or null where it has to be decoded as a whole. */
  const mapOf = async (id) => { const map = (await about(id))?.map; return (sure && !tapes.get(id)?.other && map) || null; };

  return { about, mapOf, open, whole, ahead };
};
