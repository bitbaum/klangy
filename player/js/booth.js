// The booth: everything behind the two records of Mix that can be heard, and nothing of how it looks (js/stage.js).
// A record plays decoded in the sound thread (@bitbaum/soundkit/record-worklet, js/vendor/record.js): as it was recorded
// where nobody changed anything, its speed and its notes apart from each other where somebody did, and as a hand moves it.
// What fits over what and what has to change for it, where the beats are, what a pad does and how one goes over is decided
// in @bitbaum/soundkit (fitOver, createDeck, createDesk, createPads); this file loads the recordings, joins the sound
// together and says when something has changed.
//
// The one gesture everything here serves is pick(): put a piece beside the one that plays, made to fit, and hear both.
window.KlangyBooth = function booth({ signal, sk, cat, rec, P, flow, odds, quietOthers }) {
  const hears = new Set(), tell = (what = "change") => { if (!signal.aborted) hears.forEach((fn) => fn(what)); };
  const byId = new Map(cat.tracks.map((x) => [x.id, x]));
  const other = (i) => (i ? 0 : 1);
  const able = !!window.AudioWorklet;
  /** What lies on each side. `next` is a piece that is on its way there; `pace` how fast somebody wants it, 1 as recorded; `placed` that somebody said where it is to begin; `said` which knobs were turned by a word. */
  const side = [0, 1].map(() => ({ track: null, next: null, heard: null, peaks: null, turn: 0, error: "", since: 0, pace: 1, lent: 0, placed: false, said: new Set() })); // lent: the notes it was moved by to fit
  const gone = []; // what was played, the last one first
  let fitting = true, fit = null; // fit: { to, now } – how the record on side `to` was laid over the other one
  let mind = null; // something to say that is not a state: a file that would not play

  // ---- the sound: made in the first press, since a browser gives sound only then
  let E = null, making = null;
  function engine() {
    outLoud();
    if (E) { if (E.ctx.state !== "running") E.ctx.resume().catch(() => {}); return Promise.resolve(E); } // a phone call stops it as well
    if (making) return making;
    const ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive" });
    ctx.resume?.().catch(() => {});
    making = (async () => {
      await ctx.audioWorklet.addModule(new URL("js/vendor/record.js", document.baseURI).href);
      const safe = ctx.createDynamicsCompressor(); // two loud moments at once must not crackle
      safe.threshold.value = -3; safe.knee.value = 0; safe.ratio.value = 20; safe.attack.value = 0.002;
      const loud = ctx.createGain(); loud.gain.value = 0.9; safe.connect(loud).connect(ctx.destination);
      const music = ctx.createGain(); music.connect(safe); // both records together: they make room for each kick of the drums
      const ahead = sk.RECORD_AHEAD, now = () => ctx.currentTime;
      const nodes = [0, 1].map((i) => sk.createRecord(ctx, ({ at, speed, end }) => { hand[i].seen = at; hand[i].speed = speed; hand[i].told = now(); if (end) forwards(i); }));
      const eyes = [0, 1].map(() => { const a = ctx.createAnalyser(); a.fftSize = 512; a.smoothingTimeConstant = 0.5; return a; });
      const into = [];
      const strips = nodes.map((n, i) => {
        const both = ctx.createGain(), out = ctx.createGain();
        n.node.connect(both); out.connect(music); out.connect(eyes[i]);
        into[i] = both.gain;
        return sk.webStrip(ctx, both, out);
      });
      const decks = nodes.map((n) => sk.createDeck({ stretch: n, now, ahead, onChange: () => tell() }));
      const desk = sk.createDesk({ decks, strips, now, onChange: () => tell(), onOver, onSpin, onRise, onApart });
      const beat = sk.createBeat({ ctx, to: safe, duck: music.gain });
      beat.subscribe((e) => tell(e === "step" ? "step" : "beat"));
      E = { ctx, nodes, decks, desk, beat, safe, loud, eyes, ahead, now, into, riser: sk.createRiser(ctx, safe) };
      const frame = sk.steadyFrame(() => performance.now(), 200);
      const run = () => { if (signal.aborted) return; tick(); frame(run); };
      frame(run);
      tell();
      return E;
    })().catch((e) => { making = null; mind = t("The sound could not start in this browser."); tell(); throw e; });
    return making;
  }
  const st = (i) => E?.decks[i].state() ?? { loaded: false, playing: false, position: 0, seconds: 0, rate: 1, transpose: 0, bpm: 0, beat: 0, loop: null, hot: [], cue: 0, keylock: true, synced: false };
  /** The side that is heard, or -1. With both on, the one the fader leans to. */
  function air() {
    const on = [0, 1].map((i) => st(i).playing || !!hand[i].on);
    if (on[0] && on[1]) return E.desk.value("fader") > 0.5 ? 1 : 0;
    return on[0] ? 0 : on[1] ? 1 : -1;
  }
  const beats = (i) => (side[i].heard?.steady ?? 0) >= sk.LOCKS;
  /** Somebody plays there whose beats are known: it can be drawn along a beat. */
  const breathes = (i) => !beats(i) && !!side[i].heard && sk.keepsTime(side[i].heard);

  // ---- getting a recording: its bytes, and what was heard in it
  /** Every beat, harmony and phrase of a piece: from its file, or, for somebody's own, worked out here. */
  const heardOf = async (x) => x.heard ?? (x.mine ? null : (await flow.about(x.id))?.heard ?? null);
  /** A few seconds of it from `from` on, fetched before they are asked for. */
  function warm(x, from = 0) { if (x && !x.file && !x.parts) flow.ahead(x.id, from); }
  /** This piece may be put on side `i` next: what would be heard of it first is fetched already. `beside`: a piece that will just have begun on the other side. */
  async function near(i, x, beside = null) {
    if (!x || x.file || x.parts || side.some((s) => (s.next ?? s.track) === x)) return;
    const a = beside && (await heardOf(beside)), h = a || st(other(i)).playing ? await heardOf(x) : null;
    const at = h && a ? sk.fitOver({ ...asHeard(sk, beside, a), at: 0.45, rate: 1, shift: 0 }, asHeard(sk, x, h)) : h && st(other(i)).playing ? over(i, x, h) : null;
    warm(x, at?.from ?? 0);
  }
  /** Heavy arithmetic, away from the page so that nothing on it stutters. Gives how something is asked of it; null is the answer where it could not. */
  function helper(file) {
    let thread = null, n = 0;
    const waits = new Map(), answer = (k, out) => { waits.get(k)?.(out); waits.delete(k); };
    return (m, move = []) => {
      if (!thread) {
        thread = new Worker(new URL(file, document.baseURI), { type: "module" });
        thread.onmessage = ({ data }) => answer(data.n, data.error ? null : data.out ?? true);
        thread.onerror = () => { for (const k of waits.keys()) answer(k, null); };
        signal.addEventListener("abort", () => thread.terminate());
      }
      return new Promise((ok) => { waits.set(++n, ok); thread.postMessage({ ...m, n }, move); });
    };
  }
  const ear = helper("js/studio-worker.js"), splitter = helper("js/apart-worker.js");
  /** What is heard in somebody's own file: worked out on their own device. */
  async function listen(mono, rate, told) {
    const ask = (m, move) => ear({ id: "mine", ...m }, move);
    await ask({ job: "source", channels: [mono], rate }, [mono.buffer]);
    const h = await ask({ job: "hear", beside: true, told });
    ask({ job: "forget" });
    return h;
  }
  /** What the catalogue says of its own pieces, for a file it does not know. */
  function soundOf(h, wave) {
    const key = sk.clearKey(h);
    return { ...(key ? { key } : {}), motion: h.punch, bright: 0.5, range: 0.4, timbre: Array(12).fill(0), from: 0, to: Math.max(1, h.seconds - 4), wave, steady: h.steady, ...(h.steady >= sk.LOCKS ? { bpm: h.bpm } : (h.sure ?? 0) >= sk.KNOWN ? { tempo: h.bpm } : {}), ...(h.hard === undefined ? {} : { hard: h.hard }), ...(h.metre === 3 ? { metre: 3 } : {}), notes: sk.notesOf(h).map((v) => Math.round(99 * v)), tonal: h.tonal, punch: h.punch, low: h.bass.reduce((s, v) => s + v, 0) / h.bass.length };
  }

  const PART = sk.SPLIT_PART, REACH = sk.SPLIT_REACH; // a recording lies on its side in parts of some three seconds, and its drums are taken out of it in the same
  /**
   * The sound of a recording as it comes. `next()` gives one stretch of it after the other, [the sample it begins at, its two
   * channels], and null after the last. One of ours comes as it is needed (js/flow.js): first what the needle is about to come to
   * (`needle`: the sample it is at, and whether it goes backwards), then where a press jumps to (`aims`), the rest, and the
   * beginning last. One that is still being made comes as it is made (js/studio.js), and somebody's own file all at once.
   */
  async function reelOf(x, e, { needle, aims, told }) {
    const map = x.file || x.parts ? null : await flow.mapOf(x.id);
    if (!map) return allOf(x, e, told);
    const rate = e.ctx.sampleRate, tape = flow.open(x.id, map), total = Math.round(tape.seconds * rate), n = Math.ceil(total / PART), have = new Uint8Array(n);
    let given = 0, shut = false;
    const span = (k, many = 1) => tape.span(rate, k * PART, Math.min(total, (k + many) * PART));
    /** The part that is wanted most, and in how many seconds. */
    function wanted() {
      const [at, back] = needle(), here = Math.max(0, Math.min(n - 1, Math.floor(at / PART)));
      const near = (back ? [0, -1, -2, 1, -3, 2, -4, 3] : [0, 1, 2, 3, 4, 5, 6, 7, -2, -1]).map((d) => here + d), k = [...near, ...aims().map((v) => Math.floor(v / PART))].find((p) => p >= 0 && p < n && !have[p]) ?? have.indexOf(0, here + 1);
      const p = k < 0 ? have.indexOf(0) : k;
      return [p, !given ? 0 : p < here ? (back ? 5 : 600) : Math.max(0, p * PART - at) / rate];
    }
    async function next() {
      for (;;) {
        const [k, due] = wanted();
        if (shut || k < 0) { tape.close(); return null; }
        let many = 0; while (many < 4 && k + many < n && !have[k + many] && tape.has(span(k, many + 1))) many++;
        // it begins with five seconds of it; on a slow connection with twenty
        const enough = given ? 1 : Math.min(n - k, tape.quick() ? 2 : 4);
        if (many >= enough) {
          const at = k * PART, sound = await tape.sound(e.ctx, at, Math.min(total, at + many * PART));
          if (shut) return null;
          have.fill(1, k, k + many); given++;
          return [at, sound];
        }
        tape.want([[span(k)[0], tape.size], [0, span(k)[0]]], due);
        await tape.more();
      }
    }
    // where stretches of it will not do after all, it is laid down anew as a whole
    let instead = null;
    return { rate, get total() { return instead?.total ?? total; }, close() { shut = true; tape.close(); instead?.close(); }, next: async () => {
      if (instead) return instead.next();
      try { return await next(); } catch (err) { if (!tape.other()) throw err; tape.close(); }
      instead = await allOf(x, e, told);
      return shut ? null : instead.next();
    } };
  }
  /** One that is there as a whole, or comes in its order. */
  async function allOf(x, e, told) {
    const parts = x.parts ? x.parts(told) : null;
    const buf = parts ? null : await e.ctx.decodeAudioData(await (x.file ? x.file.arrayBuffer() : flow.whole(x.id)));
    let part = parts ? (await parts.next()).value : { channels: [0, buf.numberOfChannels > 1 ? 1 : 0].map((c) => buf.getChannelData(c)), rate: buf.sampleRate, seconds: buf.duration }, at = 0, shut = false;
    const { rate, seconds } = part;
    return { rate, total: Math.ceil(rate * seconds), close() { shut = true; }, async next() {
      const now = part ?? (parts && !shut ? (await parts.next()).value : null);
      part = null;
      if (!now || shut) return null;
      const from = at; at += now.channels[0].length;
      return [from, now.channels];
    } };
  }
  /** What is kept of a recording beside its sound: its outline, and what the ear needs. Filled as the recording comes; `rim` is its outline as we know it before. */
  function sketchOf(rate, total, rim, hears, told) {
    const per = Math.round(rate / 50), by = Math.max(1, Math.round(rate / 11025)), loud = new Float32Array(Math.ceil(total / per)).fill(-1), ears = hears ? new Float32Array(Math.floor(total / by)) : null;
    const [most, line] = rim ? rim.split(" ") : ["50", ""];
    let there = 0, top = Number(most) / 1000;
    return {
      /** One more stretch. */
      take(at, [L, R]) {
        const n = L.length, first = (step) => Math.ceil(at / step), last = (step) => Math.floor((at + n) / step);
        // the outline: the loudest moment of every fiftieth of a second
        for (let k = Math.floor(at / per); k * per < at + n && k < loud.length; k++) { let m = Math.max(0, loud[k]); for (let j = Math.max(0, k * per - at), z = Math.min(n, (k + 1) * per - at); j < z; j += 6) { const v = Math.abs(L[j]); if (v > m) m = v; } loud[k] = m; if (m > top) top = m; }
        if (ears) for (let k = first(by); k < Math.min(ears.length, last(by)); k++) { let q = 0; for (let j = k * by - at; j < (k + 1) * by - at; j++) q += L[j] + R[j]; ears[k] = q / (2 * by); }
        there += n;
      },
      peaks: () => loud.map((v, k) => (v >= 0 ? v / top : line ? parseInt(line[Math.floor((k * line.length) / loud.length)], 36) / 35 : 0)),
      whole: () => there >= total - rate / 5,
      hear: () => listen(ears.slice(0, Math.floor(there / by)), rate / by, told),
    };
  }

  /**
   * Puts a piece onto a side, stopped where it is to begin (`begins`: the second, by what was heard in it), as soon as enough of
   * it is here; the rest comes in while it plays. False when it would not load, or something else was asked for meanwhile.
   */
  async function load(i, x, begins = () => 0) {
    const s = side[i], mine = ++s.turn;
    Object.assign(s, { next: x, part: null, error: "" }); mind = null;
    tell("load");
    let reel = null;
    try {
      const going = engine();
      const known = await heardOf(x);
      if (mine !== s.turn) return false;
      const starts = known ? Math.max(0, begins(known)) : 0;
      if (starts || known) warm(x, starts); // while the sound is still being opened
      const e = await going;
      const needle = () => (s.holds === mine ? [place(i) * reel.rate, !!hand[i].on] : [starts * reel.rate, false]);
      reel = await reelOf(x, e, { needle, aims: () => (s.holds === mine ? [st(i).loop?.from, ...st(i).hot].filter((v) => v != null).map((v) => v * reel.rate) : []), told: (part) => { if (mine === s.turn) { s.part = part; tell("part"); } } });
      const first = await reel.next(), { rate, total } = reel;
      if (mine !== s.turn || !first) { reel.close(); return false; }
      // what was made here knows its own tempo (`told`)
      const seconds = total / rate, sketch = sketchOf(rate, total, x.parts || x.file ? null : (await flow.about(x.id))?.rim, !known, x.told);
      sketch.take(...first);
      const soundFrom = (h) => {
        const pk = sketch.peaks(), w = Array.from({ length: 96 }, (_, k) => { const a = Math.floor(k * pk.length / 96), z = Math.max(a + 1, Math.floor((k + 1) * pk.length / 96)); let q = 0; for (let j = a; j < z; j++) q += pk[j]; return q / (z - a); }), most = Math.max(...w) || 1;
        return soundOf(h, w.map((v) => String.fromCharCode(97 + Math.round(25 * v / most))).join(""));
      };
      const learnt = (h) => (h && !signal.aborted ? Object.assign(x, { heard: h, seconds: h.seconds, sound: soundFrom(h) }).heard : null);
      const grows = !sketch.whole(), listening = known ? null : sketch.hear();
      // beside one that plays it is to come in on the beat, so it is listened to first
      const heard = known ?? (grows || st(other(i)).playing ? await listening : null);
      if (listening && heard && !grows) learnt(heard);
      // its beginning is enough to say what goes with it; the rest is heard when it is there
      if (listening && heard && grows) x.sound ??= soundFrom({ ...heard, seconds });
      if (mine !== s.turn) { reel.close(); return false; }
      e.decks[i].unload(); hand[i].on = null;
      s.reel?.close(); s.reel = reel;
      s.holds = mine; // from here on nothing more of the one before comes in
      e.nodes[i].layOut(total, PART);
      const here = new Uint8Array(Math.ceil(total / PART)), open = new Map();
      /** A stretch of it is laid where it belongs. One that is made may end within a part: that is laid as far as it goes, and again when it is whole. */
      const put = ([at, channels]) => {
        const n = channels[0].length;
        for (let k = Math.floor(at / PART); k * PART < at + n; k++) {
          const a = k * PART, long = Math.min(PART, total - a), p = Math.max(a, at), z = Math.min(a + long, at + n);
          let part;
          if (z - p === long) part = channels.map((c) => c.slice(p - at, z - at));
          else {
            const o = open.get(k) ?? { c: channels.map(() => new Float32Array(long)), n: 0 };
            o.c.forEach((c, j) => c.set(channels[j].subarray(p - at, z - at), p - a)); o.n += z - p;
            if (o.n < long) { open.set(k, o); part = o.c.map((c) => c.slice()); } else { open.delete(k); part = o.c; }
          }
          e.nodes[i].lay(k, part, part.map((c) => c.buffer));
          if (!open.has(k)) here[k] = 1;
        }
      };
      put(first);
      if (mine !== s.turn) { reel.close(); return false; }
      Object.assign(s, { track: x, next: null, part: null, heard, peaks: sketch.peaks(), rate, total, here, dry: 0, waits: false, since: 0, pace: 1, lent: 0, placed: false });
      Object.assign(parted[i], { have: [], late: 0 });
      e.decks[i].loaded(seconds, heard && heard.beats.length > 8 ? sk.gridOf(heard) : null, { cue: 0 });
      if (starts) e.decks[i].seek(starts);
      e.desk.loaded(i, x.id); unsaid(i);
      if (grows) (async () => {
        // it is on and may be heard while the rest of it comes, also while the next one is on its way
        for (let part; (part = await reel.next()); ) {
          if (s.holds !== mine) return reel.close();
          sketch.take(...part); put(part);
          s.peaks = sketch.peaks(); tell("part");
        }
        if (s.holds !== mine) return;
        here.fill(1); // nothing more comes: a sample too few at its end is no hole
        const h = listening && learnt(await sketch.hear());
        // where it stands was decided when it came in: only its beats and its harmony are known better now
        if (h && s.holds === mine) { s.heard = h; e.decks[i].regrid(sk.gridOf(h)); tell("load"); }
        measure(i);
      })().catch((err) => { if (s.holds === mine) { mind = t("The rest of “{title}” does not come. Is the connection gone?", { title: x.title }); tell(); } if (x.parts) window.reportError?.(err); });
      else if (listening && !heard) listening.then(learnt).then((h) => {
        if (h && s.track === x) { s.heard = h; e.decks[i].regrid(sk.gridOf(h)); refit(); measure(i); }
        tell("load");
      });
      else measure(i);
      tell("load");
      return true;
    } catch {
      reel?.close();
      if (mine !== s.turn) return false;
      s.next = null; if (E) mind = t("“{title}” would not play. Try another one.", { title: x.title });
      tell("load");
      return false;
    }
  }
  function clear(i) {
    const s = side[i];
    s.turn++; s.holds = 0; s.reel?.close(); s.reel = null;
    if (s.track) { gone.unshift(s.track); gone.splice(40); }
    Object.assign(s, { track: null, next: null, heard: null, peaks: null, here: null, waits: false, error: "" });
    hand[i].on = null;
    if (fit) fit = null;
    if (E) { unsaid(i); E.desk.fit(null); E.desk.pads.clear(i); E.nodes[i].hand({ stop: true }); E.decks[i].unload(); E.nodes[i].drop(); }
    tell("load");
  }

  /** The needle has come to a place that is not here yet. For a moment it is silent there and stays in step; where that takes longer it waits, and goes on from there. */
  function runsDry(i) {
    const s = side[i], d = st(i);
    if (!s.track || !(d.playing || s.waits)) { s.dry = 0; return; }
    const k = Math.floor(((s.waits ? s.dryAt : d.position + 0.05) * s.rate) / PART), empty = s.here[k] === 0;
    if (s.waits) {
      if (empty || s.here[k + 1] === 0) return; // not for one part, and then wait again
      s.waits = false; E.decks[i].seek(s.dryAt); toggle(i);
      return;
    }
    if (!empty) { s.dry = 0; return; }
    if (!s.dry) { s.dry = E.now(); s.dryAt = d.position; }
    if (E.now() - s.dry > 0.8 && !E.desk.state().going) { s.waits = true; E.decks[i].pause(); tell(); }
  }

  // ---- the drums in a recording and everything else in it, each as loud as somebody wants it (@bitbaum/soundkit/split). They
  // are taken apart for what is about to be heard, a part of some three seconds after the other, as soon as a record with
  // drums lies there, so that a press is answered at once. A device that took long over it three times running waits for the press
  const KEPT = 24, LONG = 1000; // a good minute is kept, 13 MB; milliseconds for one part
  const parted = [0, 1].map(() => ({ have: [], busy: false, broken: false, late: 0 }));
  /** How loud the drums in the recording on side `i` are now, and the rest of it, 0 to 1: as a hand or a word left them, and without those it left behind to fit. */
  const shares = (i) => E?.desk.apart(i) ?? { drums: 1, music: 1 };
  /** Has the recording on side `i` drums that can be taken out of it? Null while nobody knows. */
  const drumsOf = (x) => x?.told?.drums ?? (x?.sound?.drums === undefined ? null : sk.hasDrums(x.sound));
  const drumsIn = (i) => drumsOf(side[i].track);
  /** A stretch of the recording on side `i`, in pieces so short that the thread that makes the sound does not feel it. */
  async function stretchOf(i, from, count) {
    const pieces = [];
    for (let at = 0; at < count; at += 65536) pieces.push(await E.nodes[i].partOf(from + at, Math.min(65536, count - at)));
    return pieces;
  }
  const buffersOf = (pieces) => pieces.flat().map((c) => c.buffer);
  /** The part to take apart next: of those about to be heard the nearest that is missing, or -1. */
  function missing(i) {
    const { have } = parted[i], { rate, here } = side[i], { loop, hot } = st(i), of = (s) => Math.floor((s * rate) / PART), at = of(place(i));
    const near = hand[i].on?.back ? [at, at - 1, at - 2, at + 1] : [at, at + 1, ...(loop ? [of(loop.from), of(loop.from) + 1] : []), at + 2, at - 1, at + 3, ...hot.filter((h) => h != null).map(of)]; // also where one press jumps to
    // where one drum ends and the next begins is heard from what lies around it, so its neighbours have to be here as well
    return near.find((p) => here[p] && here[p - 1] !== 0 && here[p + 1] !== 0 && !have.includes(p)) ?? -1;
  }
  async function takeApart(i) {
    const a = parted[i], s = side[i], { holds } = s, wanted = () => Object.values(shares(i)).some((v) => v !== 1) || (a.late < 3 && drumsIn(i));
    if (a.busy || a.broken || !s.track) return;
    a.busy = true;
    try {
      for (let p; wanted() && (p = missing(i)) >= 0; ) {
        const pieces = await stretchOf(i, p * PART - REACH, PART + 2 * REACH), t0 = performance.now(), got = await splitter({ pieces, rate: s.rate, from: REACH, to: REACH + PART }, buffersOf(pieces));
        if (s.holds !== holds) return;
        a.late = performance.now() - t0 > LONG ? a.late + 1 : 0;
        if (!got) { a.broken = true; return; }
        E.nodes[i].addDrums(p, got, got.map((d) => d.buffer));
        a.have.push(p);
        if (a.have.length <= KEPT) continue;
        const at = (place(i) * s.rate) / PART, far = a.have.reduce((q, k) => (Math.abs(k - at) > Math.abs(q - at) ? k : q));
        a.have.splice(a.have.indexOf(far), 1); E.nodes[i].addDrums(far, null);
      }
    } finally { a.busy = false; }
  }
  function onApart(i, loud) {
    E.nodes[i].setLoud(loud.drums, loud.music);
    void takeApart(i);
  }
  /** How much of a recording is drums, where the catalogue does not say: the most that three stretches of it have, as in tools/music/analyse.mjs. */
  async function measure(i) {
    const s = side[i], { track: x, holds, rate, total } = s;
    if (!x.sound || x.sound.drums !== undefined || x.told?.drums) return;
    let most = 0;
    for (const at of [0.25, 0.5, 0.72]) {
      const from = Math.floor(at * total), pieces = await stretchOf(i, from, Math.min(10 * rate, total - from));
      if (s.holds !== holds) return;
      most = Math.max(most, (await splitter({ pieces, rate, measure: true }, buffersOf(pieces))) || 0);
    }
    x.sound.drums = Math.round(100 * most) / 100;
    if (s.holds === holds) { if (fit?.to === i) refit(); tell("load"); }
  }

  // ---- made to fit
  /** How a piece, of which `heard` is known, would stand over the one on the other side of `i`; null where nothing was heard in that. */
  function over(i, x, heard, o = {}) {
    const a = side[other(i)], s = st(other(i));
    if (!a.heard) return null;
    // a piece and a version of it are the same notes already
    if ((a.track.of ?? a.track).id === (x.of ?? x).id) o = { ...o, most: 0 };
    return sk.fitOver(
      { ...asHeard(sk, a.track, a.heard), at: E.decks[other(i)].positionAt(E.now() + 0.4), rate: s.rate, shift: s.transpose }, asHeard(sk, x, heard), o);
  }
  /** Lays side `i` over the other one: how it would stand there, and, unless it is to stay as recorded, what is done about it. */
  function lay(i, o = {}) {
    const b = side[i], now = E && b.heard ? over(i, b.track, b.heard, o) : null;
    if (!now) { fit = null; return null; }
    fit = { to: i, now };
    if (fitting) {
      E.decks[i].setTranspose((b.lent = now.notes.semitones));
      E.desk.fit(i ? now.make : [now.make[1], now.make[0]]);
    } else E.desk.fit(null);
    return now;
  }
  /** Both play already: their notes and the room between them, judged where they are. */
  function refit() {
    if (!E || !side[0].track || !side[1].track) return;
    const i = fit?.to ?? other(Math.max(0, air()));
    lay(i, { from: E.decks[i].positionAt(E.now() + 0.4) });
    tell();
  }
  /** Both play: whoever has to follow keeps to the other one's beat, a person's playing to a machine's, and of two alike the one that came later. */
  function inStep() {
    if (!fitting || !fit || !st(0).playing || !st(1).playing) return;
    const l = fit.now.beat.leads;
    if (l === null) return;
    const lead = l ? fit.to : other(fit.to), who = other(lead);
    if (!st(who).synced || carried === who) { E.decks[who].sync(E.decks[lead], true); if (carried === who) carried = -1; }
  }
  function setFitting(on) {
    fitting = on;
    if (E && fit) {
      const i = fit.to, d = E.decks[i];
      if (on) { refit(); inStep(); }
      else { E.desk.fit(null); [0, 1].forEach((k) => { E.decks[k].unsync(); E.decks[k].setRate(side[k].pace); }); d.setTranspose((side[i].lent = 0)); }
    }
    tell();
  }

  /** How side `i` comes in beside the other one: made to fit, where it fits best, or where somebody put it. */
  const enters = (i) => lay(i, side[i].placed ? { from: st(i).position } : {});
  /** So fast from now on, where nothing else says how fast: not in step with the other one any more. */
  function setPace(i, rate) {
    if (!E || !side[i].track) return;
    E.decks[i].unsync(); E.decks[i].setRate(rate);
    side[i].pace = st(i).rate;
    if (carried === i) { carried = -1; carry(i, true); }
    tell();
  }
  /** Until the drums are out of the first seconds of side `i`, of which only they are to be heard. A slow device is not waited for longer than anybody waits. */
  async function drumsOut(i) {
    const { holds, rate } = side[i], until = performance.now() + 2500, there = () => { const k = Math.floor((st(i).position * rate) / PART); return parted[i].have.includes(k) && parted[i].have.includes(k + 1); };
    while (side[i].holds === holds && !parted[i].broken && !there() && performance.now() < until) await new Promise((ok) => setTimeout(ok, 50));
    return side[i].holds === holds;
  }

  /** The gesture of Mix: this piece, beside what plays, so that both are heard. With nothing playing it simply plays. */
  async function pick(x, i = free()) {
    engine().catch(() => {}); // in the press itself
    const o = other(i);
    // it comes in where it fits best, so that is what is fetched first
    if (!(await load(i, x, (h) => (st(o).playing && over(i, x, h)?.from) || 0))) return false;
    quietOthers(); // what plays on another page goes on until this one is there
    side[i].since = E.now();
    if (st(o).playing) {
      let f = lay(i, st(i).position ? { from: st(i).position } : {});
      if (fitting && f?.comes === "drums") {
        E.decks[i].seek(f.from); tell("load");
        if (!(await drumsOut(i)) || st(i).playing) return false;
        f = lay(i, { from: f.from });
      }
      // two that would be noise at once are heard one after the other
      if (fitting && f?.comes === "after" && st(o).playing) { E.desk.go(i, { style: "blend", apart: true, bars: 8, from: f.from }); tell("load"); return true; }
      E.desk.join(i, { seconds: 3.5, ...(f ? { from: f.from } : {}) });
      if (!fitting) { E.decks[i].unsync(); E.decks[i].setRate(1); }
    } else {
      fit = null; E.desk.fit(null);
      E.desk.set("fader", i);
      E.decks[i].seek(0); E.decks[i].play();
    }
    tell("load");
    return true;
  }
  /** The side a new piece belongs on: an empty one, else the one that is not heard. */
  function free() {
    const a = air();
    if (a >= 0) return other(a);
    return !side[0].track && !side[0].next ? 0 : !side[1].track && !side[1].next ? 1 : 0;
  }

  /** What the page's player is playing goes on, without a break, on the left record. The page that opens and the sentence that opened it both ask for it: it is one handing over. */
  let handing = null;
  const takeOver = () => (handing ??= goesOver().finally(() => { handing = null; }));
  async function goesOver() {
    const x = P.track();
    if (!P.playing() || !x || air() >= 0) return false;
    if (!(await load(0, x, () => P.position() + 1))) return false;
    if (!P.playing() || P.track()?.id !== x.id) return false;
    const at = E.now() + E.ahead + 0.06;
    E.desk.set("fader", 0);
    E.decks[0].start({ at, from: Math.min(st(0).seconds - 1, P.position() + (at - E.now())) });
    side[0].since = E.now();
    P.pause(); // it fades out for a second, while the record is there already
    tell("load");
    return true;
  }

  // ---- hands
  const hand = [0, 1].map(() => ({ on: null, seen: 0, speed: 0, told: -9 }));
  function toggle(i) {
    if (!side[i].track) return;
    if (hand[i].on?.back) { still(i, true); if (air() < 0) E.beat.stop(); return tell(); }
    if (side[i].waits) { side[i].waits = false; return tell(); }
    const s = st(i), e = E;
    if (s.playing) {
      e.nodes[i].hand({ brake: 0.38, from: s.position, speed: s.rate });
      e.decks[i].pause();
      if (!st(other(i)).playing) e.beat.stop();
      return tell();
    }
    quietOthers();
    engine();
    const o = other(i);
    if (!st(o).playing) e.desk.set("fader", i);
    e.decks[i].play();
    inStep();
    side[i].since = e.now();
    tell();
  }
  /** A hand is laid on the record; moved by so many seconds of it; taken off. If it was playing, it goes on where it would have been: nobody loses the place. */
  function grab(i) {
    const s = st(i);
    if (!s.loaded || !E) return;
    engine();
    const at = place(i), ran = !!hand[i].on?.back; // one that ran backwards goes on forwards from where the hand leaves it
    hand[i].on = { was: s.playing || ran, at, t: E.now(), speed: s.rate, pos: at, left: ran };
    hand[i].seen = at; hand[i].told = E.now();
    E.decks[i].pause();
    E.nodes[i].hand({ hold: at });
    tell();
  }
  function turn(i, by) {
    const h = hand[i].on;
    if (!h || h.back) return;
    h.pos = Math.max(0, Math.min(st(i).seconds - 0.05, h.pos + by));
    E.nodes[i].hand({ to: h.pos });
  }
  function letGo(i) {
    const h = hand[i].on;
    if (!h || h.back) return;
    hand[i].on = null;
    if (h.was) {
      const at = E.now() + E.ahead + 0.05;
      E.nodes[i].hand({ go: h.speed, until: at + 0.02 });
      E.decks[i].start({ at, from: Math.min(st(i).seconds, h.left ? h.pos : h.at + (at - h.t) * h.speed) });
    } else { E.nodes[i].hand({ stop: true }); E.decks[i].seek(h.pos); side[i].placed = true; }
    tell();
  }
  /** The record is turned round: it runs backwards, as high as it sounds now, until `forwards` or its beginning. One that has hardly begun runs back from its end. */
  function backwards(i, from = place(i)) {
    const s = st(i);
    if (!E || !s.loaded) return false;
    if (from < 2) from = s.seconds - 0.1;
    quietOthers(); engine();
    if (!s.playing && !hand[i].on && !st(other(i)).playing) E.desk.set("fader", i);
    const speed = 2 ** (s.transpose / 12);
    E.nodes[i].hand({ run: -speed, from, was: hand[i].on?.back ? -speed : s.playing ? s.rate : 0 });
    hand[i].on = { was: true, at: from, t: E.now(), speed, pos: from, back: true };
    hand[i].seen = from; hand[i].told = E.now();
    E.decks[i].pause();
    side[i].since ||= E.now();
    tell();
    return true;
  }
  /** And round again: it goes on from where it is, in step if it was. */
  function forwards(i) {
    if (!hand[i].on?.back) return false;
    const from = place(i), now = E.now(), at = now + E.ahead + 0.15, speed = 2 ** (st(i).transpose / 12);
    hand[i].on = null;
    E.nodes[i].hand({ run: speed, from, was: -speed, until: at + 0.02 });
    E.decks[i].start({ at, from: from + speed * (at - now - 0.1) }); // the turn itself takes about a tenth
    if (st(i).synced && carried !== i) E.decks[i].sync(E.decks[other(i)], true);
    tell();
    return true;
  }
  /** Whatever the hand or the turning did ends, and the deck is where the record is. */
  function still(i, slowly) {
    const h = hand[i].on;
    if (!h) return;
    const from = place(i);
    hand[i].on = null;
    E.nodes[i].hand(slowly ? { brake: 0.38, from, speed: -h.speed } : { stop: true });
    E.decks[i].seek(from);
  }
  /** Where a record is, also while a hand moves it or it is thrown back: what the page draws. */
  function place(i) {
    const s = st(i), h = hand[i];
    if (!E) return s.position;
    if (h.on) return h.told > h.on.t ? h.seen : h.on.pos;
    if (!s.playing && E.now() - h.told < 0.06) return h.seen;
    return s.position;
  }
  const spare = [0, 1].map(() => new Uint8Array(512));
  /** How loud a side is just now, 0 to 1. */
  function level(i) {
    if (!E) return 0;
    const b = spare[i];
    E.eyes[i].getByteTimeDomainData(b);
    let q = 0; for (let k = 0; k < 512; k += 2) q += (b[k] - 128) ** 2;
    return Math.min(1, Math.sqrt(q / 256) / 42);
  }

  // ---- going over
  function onSpin(i, seconds) { E?.nodes[i].hand({ spin: Math.min(1.7, seconds * 0.96), from: E.decks[i].positionAt(E.now()) }); }
  function onOver(to) {
    // its place is free again: that is where the next one goes
    fit = null;
    setTimeout(() => { if (!signal.aborted && !st(other(to)).playing && !side[other(to)].next) clear(other(to)); }, 1500); // its echo rings out first
    side[to].since = E.now();
    tell("over");
  }
  /** Go over to the side that is not on air yet. */
  function go(style, to = E && st(0).playing && st(1).playing ? (E.desk.value("fader") > 0.5 ? 0 : 1) : other(Math.max(0, air())), long = {}) {
    if (!E || !side[to].track) return false;
    quietOthers();
    [0, 1].forEach((i) => forwards(i));
    const f = !st(to).playing && st(other(to)).playing ? enters(to) : null, o = other(to);
    // one that floats builds up in the time of whatever comes
    const how = { style, ...(style === "rise" ? climbs(beats(to) && !beats(o) ? to : o) : { bars: beats(o) || beats(to) ? 8 : 6 }), ...long };
    return E.desk.go(to, f ? { ...how, from: f.from, apart: fitting && f.comes === "after" } : how);
  }
  /** How a build-up is counted: in the beats of side `i`, four bars of them, or two where four would take longer than anybody holds their breath. */
  function climbs(i) { const every = 60 / tempo(i); return { bars: every * 16 > 10 ? 2 : 4, every }; }
  /** More and more on side `i`, and on the bar it breaks loose; a record that keeps no beat gets drums there. Called off with 0 bars. Gives the moment of the clock. */
  function build(i, how = {}) {
    if (!E || !side[i].track) return 0;
    if (how.bars !== 0 && !st(i).playing && !forwards(i)) toggle(i);
    return E.desk.build(i, { ...climbs(i), ...how });
  }
  /** What is heard over a record that builds up. The drums hold their breath as it does, and are back when it breaks loose. */
  let breath = { at: 0, drums: false }; // until when, and whether they were on before
  function onRise(c) {
    const { beat, riser, desk } = E;
    if (!c) {
      riser.stop(); beat.stop();
      // called off, unless the next one has begun already or all is quiet
      setTimeout(() => { if (breath.drums && !desk.state().building && air() >= 0) drums(true); });
      return;
    }
    const { building, going } = desk.state(), i = building.deck;
    riser.start(c);
    breath = { at: c.at, drums: E.now() < breath.at ? breath.drums : beat.playing() };
    beat.stop();
    if (!breath.drums && (going || beats(i))) return; // it has a beat of its own, or the one that comes is to be heard as it is
    drumsFor(going ? going.to : i, true);
    beat.start(c.at);
    carry(going ? going.to : i);
  }
  /** The fader glides to the left (0), the middle or the right (1): a press instead of a pull. */
  let gliding = null;
  function glide(x) {
    if (!E) return;
    const to = x < 0.5 ? 0 : x > 0.5 ? 1 : -1;
    for (const i of [0, 1]) if (side[i].track && !st(i).playing && (to === i || to < 0) && air() >= 0) wake(i);
    gliding = { from: E.desk.value("fader"), to: x, t: E.now() };
  }
  /** The record somebody slides towards has to sound, or sliding is silence. */
  function wake(i) {
    const o = other(i), was = st(i);
    if (!st(o).playing) return;
    const f = side[i].placed || was.position < 1 || !fit ? enters(i) : null;
    const v = E.desk.value("fader");
    E.desk.join(i, { seconds: 0.01, ...(f ? { from: f.from } : {}) });
    E.desk.set("fader", v); // the hand has the fader, not the desk
    if (!fitting) { E.decks[i].unsync(); E.decks[i].setRate(side[i].pace); }
  }
  function setFader(x) {
    if (!E) return;
    gliding = null;
    const a = air(), v = E.desk.value("fader");
    E.desk.set("fader", x);
    if (a >= 0) { const to = x > v + 1e-6 && x > 0.02 ? 1 : x < v - 1e-6 && x < 0.98 ? 0 : -1; if (to >= 0 && side[to].track && !st(to).playing) wake(to); }
  }

  // ---- what takes time
  let lately = 0;
  function tick() {
    const e = E, now = e.now();
    e.desk.tick();
    if (gliding) {
      const p = Math.min(1, (now - gliding.t) / 1.6);
      e.desk.set("fader", gliding.from + (gliding.to - gliding.from) * (p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p)));
      if (p >= 1) gliding = null;
    }
    for (const i of [0, 1]) { const s = st(i); if (s.playing && !s.loop && s.position >= s.seconds - 0.03) e.decks[i].pause(); runsDry(i); void takeApart(i); }
    if (now - lately < 0.4) return;
    lately = now;
    const a = air(), o = a >= 0 ? other(a) : -1;
    if (carried >= 0 && (!e.beat.playing() || !st(carried).playing)) { if (e.decks[carried]) e.decks[carried].unsync(); carried = -1; }
    // one that is left alone follows nobody, and goes back to its own speed, or to the one somebody chose for it, too slowly to be heard
    if (a >= 0 && a !== carried && !st(o).playing && st(a).synced && !e.desk.state().going) e.decks[a].unsync();
    if (a >= 0 && !st(o).playing && !hand[a].on && !e.desk.state().going) {
      const s = st(a), off = side[a].pace - s.rate;
      if (!s.synced && Math.abs(off) > 1e-4) e.decks[a].setRate(s.rate + Math.max(-0.002, Math.min(0.002, off)));
    }
    keepTime();
    steer();
    tell("time");
  }

  // ---- drums under it: in the tempo and on the bar of whichever record has a beat of its own
  const leads = (i) => i >= 0 && st(i).playing && beats(i); // one in a hand, or running backwards, leads nobody
  function leader() { const a = air(); return leads(a) ? a : a >= 0 && leads(other(a)) ? other(a) : -1; }
  function keepTime() {
    const b = E.beat, l = leader();
    if (!b.playing() || l < 0 || E.desk.state().building) return;
    const s = st(l), g = E.decks[l].grid(), groove = b.groove();
    const bpm = groove ? sk.tempoFor(sk.GROOVES[groove], s.bpm) : { follows: false };
    if (!bpm.follows) return;
    if (Math.abs(b.bpm() - bpm.bpm) > 0.02) b.setBpm(bpm.bpm);
    const at = E.decks[l].positionAt(E.now());
    b.align(E.now() + (sk.nextBar(g, at) - at) / (s.bpm / g.bpm));
  }
  /** The side whose player is drawn along the drums, or -1. */
  let carried = -1;
  /** How fast somebody plays on side `i`, in beats a minute: their usual tempo there. */
  const ownTempo = (i) => side[i].heard.bpm * side[i].pace;
  /** The drums play for somebody whose beats are known, and nothing else gives the beat: their playing is drawn along. `again`: they are to be as fast as it is now. */
  function carry(i, again = false) {
    const b = E.beat, g = b.groove();
    if (!fitting || i < 0 || leader() >= 0 || !breathes(i) || !st(i).playing || !b.playing() || carried === i) return;
    const to = g ? sk.tempoFor(sk.GROOVES[g], ownTempo(i), sk.GIVES) : { follows: true, bpm: b.bpm() };
    if (!to.follows) return;
    if (again) b.setBpm(to.bpm);
    if (E.decks[i].sync(b, true)) carried = i;
  }
  /** A groove by name, or true for one that suits side `a`: in the tempo of whatever leads, and in its key. Not started yet. */
  function drumsFor(a, name) {
    const b = E.beat, l = leader(), x = side[a].track, hand = l < 0 && breathes(a), groove = name === true ? b.groove() ?? sk.grooveFor(x) : name;
    b.setGroove(groove, l >= 0 ? st(l).bpm : hand ? ownTempo(a) : undefined, hand ? sk.GIVES : 0);
    b.setMetre(side[l >= 0 ? l : a].heard?.metre === 3 ? 3 : 4);
    // under somebody who plays, or under what is soft, they stay behind it, unless somebody said how loud they are to be
    const usual = [sk.BEAT_LEVEL, BEHIND], soft = st(a).playing && l < 0;
    if (usual.some((v) => Math.abs(v - b.level()) < 1e-3)) b.setLevel(usual[soft ? 1 : 0]);
    b.setKey(sk.keyOfTrack(x), st(a).transpose);
    return l;
  }
  const BEHIND = 0.5 * sk.BEAT_LEVEL; // 6 dB
  /** Beats a minute to count side `i` in: its own, or, where it keeps none, those of the drums that suit it. */
  const tempo = (i) => (beats(i) && st(i).bpm) || (E.beat.playing() && E.beat.bpm()) || sk.tempoFor(sk.GROOVES[E.beat.groove() ?? sk.grooveFor(side[i].track)]).bpm;
  /** A groove by name, true for one that suits, false for none. */
  function drums(name) {
    engine().then((e) => {
      const b = e.beat;
      if (name === false) return b.stop();
      quietOthers();
      const a = Math.max(0, air());
      if (carried >= 0) { e.decks[carried].unsync(); carried = -1; }
      const l = drumsFor(a, name), on = l < 0 && breathes(a) && st(a).playing ? a : l;
      if (on < 0) return b.start();
      // on the next bar of whatever plays
      const at = e.decks[on].positionAt(e.now()), g = e.decks[on].grid();
      b.start(e.now() + (sk.nextBar(g, at, 0.1) - at) / (l < 0 ? st(on).rate : st(on).bpm / g.bpm));
      carry(on);
    }).catch(() => {});
  }
  const KNOBS = ["low", "mid", "high", "filter"], knob = (i, c) => `${i ? "b" : "a"}.${c}`;
  /** How loud a side is, 1 as it comes and up to twice that: past where the fader ends it is turned up before it. */
  const loudness = (i) => (E ? E.desk.value(knob(i, "level")) * E.into[i].value : 1);
  function setLoudness(i, v) {
    if (!E) return;
    E.desk.set(knob(i, "level"), Math.min(1, v)); E.into[i].value = Math.max(1, Math.min(2, v));
    side[i].said.add("level");
    tell();
  }
  /** What was said about one record is not said about the next: the knobs that words turned go back. One that a hand turned stays where the hand left it. */
  function unsaid(i) { for (const c of side[i].said) if (c === "level") setLoudness(i, 1); else E.desk.set(knob(i, c), 0); side[i].said.clear(); }
  /** All about the sound of side `i` that words can change, and what keeps the beat: how it is now, and how it is set. */
  function sound(i) {
    const { desk, decks, beat } = E, s = side[i], o = other(i), beside = side[o].track;
    const all = {
      level: [loudness(i), (v) => setLoudness(i, v)],
      notes: [st(i).transpose, (v) => decks[i].setTranspose(v)],
      lent: [s.lent, (v) => { s.lent = v; }],
      fit: [fit, (v) => { fit = v; }],
      // two in step have one speed, the one of the record that leads
      rate: [st(i).rate, (v) => { if (carried === i) return beat.setBpm((beat.bpm() * v) / st(i).rate); const l = st(i).synced ? o : i; decks[l].setRate((st(l).rate * v) / st(i).rate); }],
      pace: [s.pace, (v) => { s.pace = v; }],
      theirs: [side[o].pace, (v) => { if (side[o].track === beside) side[o].pace = v; }],
      beat: [JSON.stringify([beat.playing(), beat.groove(), beat.bass(), beat.bpm(), beat.level(), beat.pump()]), (v) => {
        const [on, groove, bass, bpm, loud, pump] = JSON.parse(v);
        beat.setLevel(loud); beat.setPump(pump);
        if (!on) beat.stop();
        beat.setGroove(groove); beat.setBass(bass); beat.setBpm(bpm);
        if (on) beat.start();
      }],
    };
    for (const c of ["low", "mid", "high", "filter", "echo", "space", "drive", ...sk.MOTIONS, "music"]) all[c] = [desk.value(knob(i, c)), (v) => desk.set(knob(i, c), v)];
    // what was turned to fit is there again as well: to bring back the drums takes some of it off
    const { made } = desk.state();
    all.drums = [desk.value(knob(i, "drums")), (v) => { desk.set(knob(i, "drums"), v); desk.fit(made); }];
    all.made = [JSON.stringify(made), () => desk.fit(made)];
    for (const p of sk.PADS) all[`pad ${p}`] = [desk.pads.stays(i, p) ? desk.pads.on(i)[p] : 0, (v) => desk.pads.set(i, p, v)];
    return all;
  }
  /** Called before something is changed on side `i`. What it gives, called after, says how just this is taken back, or null where nothing changed. */
  function since(i) {
    if (!E) return () => null;
    const x = side[i].track, was = sound(i);
    return () => {
      const is = sound(i), changed = Object.keys(was).filter((k) => was[k][0] !== is[k][0]);
      return changed.length ? () => { if (side[i].track !== x) return; for (const k of changed) was[k][1](was[k][0]); keepTime(); tell(); tell("beat"); } : null;
    };
  }
  /** What a sentence about side `i` comes to as that record sounds now: "darker" said twice is darker still, "less echo" leaves some. For `change`. */
  async function settled(i, touch) { const e = await engine(); return sk.settled(touch, { desk: e.desk, deck: i, beat: e.beat }); }
  /** A change said in words, or read by a model, on one side. Gives how it is taken back. */
  async function change(i, { level, ...touch }) {
    const e = await engine(), undo = since(i);
    if (touch.reset) setLoudness(i, 1);
    if (level) setLoudness(i, Math.max(0.1, loudness(i) + level));
    const stood = KNOBS.map((c) => e.desk.value(knob(i, c)));
    const x = side[i].track;
    const lead = st(i).synced ? other(i) : i, was = [0, 1].map((k) => st(k).rate);
    const both = sk.applyTouchToDeck(touch, { desk: e.desk, decks: e.decks, deck: i, beat: e.beat, piece: x, drums: !!drumsIn(i) });
    // a new speed is kept; two in step are one to the ear, so it is for both, and stays with the one that is left
    if (both) side.forEach((s) => { s.pace *= st(lead).rate / was[lead]; });
    else if (touch.reset || st(i).rate !== was[i]) side[i].pace = st(i).synced ? 1 : st(i).rate;
    KNOBS.forEach((c, n) => { if (e.desk.value(knob(i, c)) !== stood[n]) side[i].said.add(c); });
    if (touch.reset) { side[i].lent = 0; refit(); } // as it was, but still beside the other one
    keepTime();
    tell("beat");
    return undo();
  }

  // ---- by itself: Klangy chooses the next one, makes it fit and goes over, until somebody takes it back
  const pilot = { on: false, list: null, step: 0 };
  /** What comes after what is on air: the next of a playlist, else what fits, each time of another kind. */
  function following(a) {
    if (pilot.list) return pilot.list.shift() ?? null;
    const x = side[a].track, not = [...gone.slice(0, 24), side[0].track, side[1].track].filter(Boolean).map((y) => y.id);
    const kinds = sk.partnersFor(x, cat.tracks, { cost: rec.matcher.cost, odds: odds(), without: not, rate: st(a).rate, shift: st(a).transpose, each: 4 });
    const of = (kind) => kinds.find((k) => k.kind === kind)?.list ?? [], next = of("next"), plain = next.filter((p) => p.kind === "next");
    // it goes on in step where it can, and every fourth time somewhere nobody would expect
    const list = [pilot.step++ % 4 === 3 ? next.filter((p) => p.kind === "turn") : of("step"), plain, next, ...kinds.map((k) => k.list)].find((l) => l.length) ?? [];
    return list[Math.floor(Math.random() * Math.min(2, list.length))]?.track ?? null;
  }
  function steer() {
    if (!pilot.on || !E || E.desk.state().going) return;
    const a = air();
    if (a < 0) return;
    const o = other(a), s = st(a), x = side[a].track;
    const end = Math.min(s.seconds, x.sound?.to ?? Infinity), left = (end - s.position) / (s.rate || 1);
    // what has a beat is mixed on like in a set, after two minutes; what was composed with an ending is left to end
    const long = beats(a) ? Math.min(left, 125 - (E.now() - side[a].since)) : left;
    if (!side[o].track && !side[o].next) {
      if (long > 34) return;
      const y = following(a);
      if (y) load(o, y); else setPilot(false);
      return;
    }
    if (side[o].next || st(o).playing || hand[a].on) return;
    const both = beats(a) && beats(o), over = both || x.era === "Contemporary";
    if (long > (both ? 1 : over ? 11 : 0.6)) return;
    const f = enters(o);
    E.desk.go(o, { style: over ? "blend" : "cut", bars: 8, ...(f ? { from: over ? f.from : 0, apart: over && fitting && f.comes === "after" } : {}) });
  }
  function setPilot(on, list = null) {
    Object.assign(pilot, { on, list: list ? list.slice() : null });
    if (on && air() < 0) {
      const x = pilot.list ? pilot.list.shift() : P.track() ?? cat.tracks[Math.floor(Math.random() * cat.tracks.length)];
      if (x) pick(x, 0);
    }
    tell();
  }

  // ---- a set kept as a file, as it is heard, with the names of whoever made what is in it
  let taking = null;
  async function record(on) {
    if (!on) { taking?.rec.stop(); return; }
    if (taking || !window.MediaRecorder) return;
    const e = await engine(), out = e.ctx.createMediaStreamDestination(), bits = [], names = new Set();
    e.loud.connect(out);
    const r = new MediaRecorder(out.stream, { audioBitsPerSecond: 256000 });
    taking = { rec: r, names, since: Date.now() };
    [0, 1].forEach((i) => side[i].track && names.add(side[i].track));
    r.ondataavailable = (ev) => { if (ev.data.size) bits.push(ev.data); };
    r.onstop = () => {
      e.loud.disconnect(out); taking = null;
      const at = `Mix ${new Date().toISOString().slice(0, 16).replace("T", " ").replace(":", ".")}`;
      const save = (blob, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
      save(new Blob(bits, { type: r.mimeType }), `${at}.${/ogg/.test(r.mimeType) ? "ogg" : /mp4/.test(r.mimeType) ? "m4a" : "webm"}`);
      const who = [...names].flatMap((x) => x.credits || (byId.has(x.id) ? sk.creditsFor(x) : []));
      if (who.length) save(new Blob([[...new Set(who)].join("\n")], { type: "text/plain" }), `${at} CREDITS.txt`);
      tell();
    };
    r.start(1000);
    tell();
  }
  hears.add((what) => { if (taking && what === "load") [0, 1].forEach((i) => side[i].track && taking.names.add(side[i].track)); });

  let rested = null; // what was heard when all of it was stopped
  function stop() {
    if (!E) return;
    E.desk.build(0, { bars: 0 });
    const on = [0, 1].filter((i) => st(i).playing || hand[i].on?.back);
    on.forEach((i) => still(i));
    if (on.length) rested = { on, fader: E.desk.value("fader"), beat: E.beat.playing(), pilot: pilot.on };
    pilot.on = false; E.beat.stop();
    [0, 1].forEach((i) => { hand[i].on = null; E.nodes[i].hand({ stop: true }); E.decks[i].pause(); });
    tell();
  }
  /** On with what was heard before `stop`, as it was. False where there is nothing to go on with. */
  function goOn() {
    const was = rested;
    if (!was || air() >= 0 || !was.on.every((i) => side[i].track)) return false;
    rested = null;
    was.on.forEach(toggle);
    E.desk.set("fader", was.fader);
    if (was.beat) { E.beat.start(); keepTime(); }
    pilot.on = was.pilot;
    tell();
    return true;
  }
  /** Quieter and quieter for so many seconds, then all of it stands still. Gives what takes that back. */
  function hush(long) {
    const { gain } = E.loud, full = gain.value, loud = () => { gain.cancelScheduledValues(E.now()); gain.setTargetAtTime(full, E.now(), 0.1); };
    gain.setValueAtTime(full, E.now()); gain.linearRampToValueAtTime(0, E.now() + long);
    const id = setTimeout(() => { stop(); setTimeout(loud, 600); }, long * 1000);
    return () => { clearTimeout(id); loud(); };
  }
  signal.addEventListener("abort", () => { stop(); E?.ctx.close().catch(() => {}); });

  return {
    able, engine, load, pick, clear, free, air, beats, takeOver, handing: () => handing, stop, goOn,
    hush,
    subscribe(fn) { hears.add(fn); return () => hears.delete(fn); },
    side: (i) => side[i],
    state: (i) => ({ ...st(i), playing: st(i).playing || !!hand[i].on || side[i].waits, held: !!hand[i].on }),
    sounding: () => air() >= 0,
    gone: () => gone,
    said: () => mind,
    /** By how many notes somebody moved it, beyond what makes it fit; `moveBack` leaves it as it fits. */
    moved: (i) => st(i).transpose - side[i].lent, moveBack: (i) => E?.decks[i].setTranspose(side[i].lent),
    heardOf, near, place, loud: level, level: loudness, setLevel: setLoudness,
    drumsIn, shares, setShare: (i, part, v) => { if (E) E.desk.set(knob(i, part), v); },
    // made to fit
    fit: () => fit, carried: () => carried, fitting: () => fitting, setFitting, refit,
    // hands
    toggle, grab, turn, letGo, backwards, forwards, backward: (i) => !!hand[i].on?.back, setPace, pace: (i) => side[i].pace,
    seek(i, s) {
      if (!E) return;
      if (hand[i].on?.back) return backwards(i, Math.max(2, s));
      E.decks[i].seek(s); side[i].placed = !st(i).playing;
      if (st(0).playing && st(1).playing) { if (st(i).synced && carried !== i) E.decks[i].sync(E.decks[other(i)], true); refit(); }
      tell();
    },
    press: (i, pad, ago) => { if (side[i].track) E.desk.pads.press(i, pad, ago); },
    release: (i, pad, ago) => { if (E) E.desk.pads.release(i, pad, ago); },
    setPad: (i, pad, v) => { if (E) E.desk.pads.set(i, pad, v); },
    pads: (i) => E?.desk.pads.on(i) ?? {},
    stays: (i, pad) => !!E?.desk.pads.stays(i, pad),
    fader: () => E?.desk.value("fader") ?? 0, setFader, glide,
    go, going: () => E?.desk.state().going ?? null, build, building: () => E?.desk.state().building ?? null,
    desk: () => E?.desk ?? null, decks: () => E?.decks ?? null,
    move(m) { engine().then((e) => { if ("down" in m && m.down) quietOthers(); e.desk.move(m); }).catch(() => {}); },
    // drums, words, by itself, kept
    beat: () => E?.beat ?? null, drums, change, settled, since, keepTime,
    pilot: () => pilot.on, setPilot,
    record, recording: () => taking, now: () => E?.now() ?? 0,
  };
};
