// The booth: everything behind the two records of Mix that can be heard, and nothing of how it looks (js/stage.js).
// A record plays decoded through a stretcher (Signalsmith Stretch, MIT, js/vendor/stretch.js), so its speed and its
// notes can be changed apart from each other, it starts on a beat and it keeps in step. What fits over what and what
// has to change for it, where the beats are, what a pad does and how one goes over is decided in @bitbaum/soundkit
// (fitOver, createDeck, createDesk, createPads); this file loads the recordings, joins the sound together and says
// when something has changed.
//
// The one gesture everything here serves is pick(): put a piece beside the one that plays, made to fit, and hear both.
window.KlangyBooth = function booth({ signal, sk, cat, rec, P, odds, quietOthers }) {
  const hears = new Set(), tell = (what = "change") => { if (!signal.aborted) hears.forEach((fn) => fn(what)); };
  const byId = new Map(cat.tracks.map((x) => [x.id, x]));
  const other = (i) => (i ? 0 : 1);
  const able = !!window.AudioWorklet && !!window.WebAssembly;
  /** What lies on each side. `next` is a piece that is on its way there. */
  const side = [0, 1].map(() => ({ track: null, next: null, heard: null, peaks: null, turn: 0, error: "", since: 0 }));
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
      const at = (file) => new URL(file, document.baseURI).href;
      const [{ default: Stretch }] = await Promise.all([import(at("js/vendor/stretch.js")), ctx.audioWorklet.addModule(at("js/platter-worklet.js"))]);
      Stretch.moduleUrl = at("js/vendor/stretch.js"); // the same file is the worklet: this page runs no script made on the fly
      const safe = ctx.createDynamicsCompressor(); // two loud moments at once must not crackle
      safe.threshold.value = -3; safe.knee.value = 0; safe.ratio.value = 20; safe.attack.value = 0.002;
      const loud = ctx.createGain(); loud.gain.value = 0.9; safe.connect(loud).connect(ctx.destination);
      const music = ctx.createGain(); music.connect(safe); // both records together: they make room for each kick of the drums
      const nodes = [await Stretch(ctx), await Stretch(ctx)];
      const ahead = (await nodes[0].latency()) || 0.12;
      const now = () => ctx.currentTime;
      const eyes = [0, 1].map(() => { const a = ctx.createAnalyser(); a.fftSize = 512; a.smoothingTimeConstant = 0.5; return a; });
      const platters = [0, 1].map((i) => {
        const p = new AudioWorkletNode(ctx, "klangy-platter", { numberOfInputs: 0, outputChannelCount: [2] });
        p.port.onmessage = ({ data }) => { hand[i].seen = data.at; hand[i].speed = data.speed; hand[i].told = now(); };
        return p;
      });
      const strips = nodes.map((n, i) => {
        const both = ctx.createGain(), out = ctx.createGain();
        n.connect(both); platters[i].connect(both); out.connect(music); out.connect(eyes[i]);
        return sk.webStrip(ctx, both, out);
      });
      const decks = nodes.map((n) => sk.createDeck({ stretch: n, now, ahead, onChange: () => tell() }));
      const desk = sk.createDesk({ decks, strips, now, onChange: () => tell(), onOver, onSpin });
      const beat = sk.createBeat({ ctx, to: safe, duck: music.gain });
      beat.subscribe((e) => tell(e === "step" ? "step" : "beat"));
      E = { ctx, nodes, decks, desk, beat, safe, loud, eyes, platters, ahead, now };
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

  // ---- getting a recording: its bytes, and what was heard in it
  const heards = new Map();
  /** Every beat, harmony and phrase of a piece: from its file, or, for somebody's own, worked out here. */
  function heardOf(x) {
    if (x.heard) return Promise.resolve(x.heard);
    if (x.mine) return Promise.resolve(null);
    let p = heards.get(x.id);
    if (!p) {
      p = fetch(new URL(`data/heard/${x.id}.json`, document.baseURI)).then((r) => (r.ok ? r.json() : null)).then((h) => h && sk.unpackHeard(h)).catch(() => null);
      heards.set(x.id, p);
      p.then((h) => { if (!h) heards.delete(x.id); });
    }
    return p;
  }
  const urlOf = (x) => new URL(`audio/${x.id}.mp3`, document.baseURI);
  const bytesOf = (x) => (x.file ? x.file.arrayBuffer() : fetch(urlOf(x)).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }));
  /** Fetched before it is asked for, so that a press is answered at once. Not on a connection somebody pays for by the byte. */
  const fetched = new Set();
  function warm(x) {
    if (!x || x.file || x.parts || fetched.has(x.id) || navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType || "")) return;
    fetched.add(x.id);
    fetch(urlOf(x), { priority: "low", signal }).then((r) => r.blob()).catch(() => fetched.delete(x.id));
  }
  // somebody's own file is measured on their own device, away from the page so that nothing stutters
  let ear = null, asks = 0;
  const asked = new Map();
  function listen(mono, rate, told) {
    if (!ear) {
      ear = new Worker(new URL("js/studio-worker.js", document.baseURI), { type: "module" });
      ear.onmessage = ({ data }) => { asked.get(data.n)?.(data.error ? null : data.out ?? true); asked.delete(data.n); };
      signal.addEventListener("abort", () => ear.terminate());
    }
    const ask = (m, move = []) => new Promise((ok) => { const n = ++asks; asked.set(n, ok); ear.postMessage({ n, id: "mine", ...m }, move); });
    return ask({ job: "source", channels: [mono], rate }, [mono.buffer]).then(() => ask({ job: "hear", beside: true, told })).then((h) => { ask({ job: "forget" }); return h; });
  }
  /** What the catalogue says of its own pieces, for a file it does not know. */
  function soundOf(h, wave) {
    return { motion: h.punch, bright: 0.5, range: 0.4, timbre: Array(12).fill(0), from: 0, to: Math.max(1, h.seconds - 4), wave, steady: h.steady, ...(h.steady >= sk.LOCKS ? { bpm: h.bpm } : {}), notes: sk.notesOf(h).map((v) => Math.round(99 * v)), tonal: h.tonal, punch: h.punch, low: h.bass.reduce((s, v) => s + v, 0) / h.bass.length };
  }

  /** A recording as it comes: at once from a file, or part by part while it is still being made (js/studio.js). */
  async function* partsOf(x, e, told) {
    if (x.parts) return void (yield* x.parts(told));
    const buf = await e.ctx.decodeAudioData(await bytesOf(x)), L = new Float32Array(buf.getChannelData(0));
    yield { channels: [L, buf.numberOfChannels > 1 ? new Float32Array(buf.getChannelData(1)) : L.slice()], rate: buf.sampleRate, from: 0, seconds: buf.duration };
  }
  /** What is kept of a recording beside its sound: its outline, a small copy for the hand, and what the ear needs. Filled as far as the recording is there. */
  function sketchOf(rate, seconds, hears, told) {
    const all = Math.ceil(rate * seconds), per = Math.round(rate / 50), by = Math.max(1, Math.round(rate / 11025)), loud = new Float32Array(Math.ceil(all / per)), ears = hears ? new Float32Array(Math.floor(all / by)) : null;
    let there = 0, top = 0.05;
    return {
      /** One more part. Gives the small copy of it (js/platter-worklet.js): one channel, half the samples. */
      take([L, R]) {
        const n = L.length, at = there, first = (step) => Math.ceil(at / step), last = (step) => Math.floor((at + n) / step);
        // the outline: the loudest moment of every fiftieth of a second
        for (let k = first(per); k * per < at + n && k < loud.length; k++) { let m = 0; for (let j = k * per - at; j < Math.min(n, (k + 1) * per - at); j += 6) { const v = Math.abs(L[j]); if (v > m) m = v; } loud[k] = m; if (m > top) top = m; }
        const from = first(2), small = new Int16Array(last(2) - from);
        for (let k = 0; k < small.length; k++) { const j = 2 * (from + k) - at; small[k] = Math.max(-32767, Math.min(32767, (L[j] + L[j + 1] + R[j] + R[j + 1]) * 8191)); }
        if (ears) for (let k = first(by); k < Math.min(ears.length, last(by)); k++) { let q = 0; for (let j = k * by - at; j < (k + 1) * by - at; j++) q += L[j] + R[j]; ears[k] = q / (2 * by); }
        there += n;
        return { small, from };
      },
      peaks: () => loud.map((v) => v / top),
      whole: () => there >= all - rate / 5,
      half: all >> 1,
      hear: () => listen(ears.slice(0, Math.floor(there / by)), rate / by, told),
    };
  }

  /** Puts a piece onto a side, stopped at its beginning. False when it would not load, or something else was asked for meanwhile. */
  async function load(i, x) {
    const s = side[i], mine = ++s.turn;
    Object.assign(s, { next: x, part: null, error: "" }); mind = null;
    tell("load");
    try {
      const e = await engine();
      const parts = partsOf(x, e, (part) => { if (mine === s.turn) { s.part = part; tell("part"); } });
      const [{ value: first }, known] = await Promise.all([parts.next(), heardOf(x)]);
      if (mine !== s.turn) return false;
      // what was made here knows its own tempo (`told`)
      const { rate, seconds } = first, sketch = sketchOf(rate, seconds, !known, x.told), { small } = sketch.take(first.channels), hand2 = new Int16Array(sketch.half);
      hand2.set(small);
      const learnt = (h) => {
        if (!h || signal.aborted) return null;
        const pk = sketch.peaks(), w = Array.from({ length: 96 }, (_, k) => { const a = Math.floor(k * pk.length / 96), z = Math.max(a + 1, Math.floor((k + 1) * pk.length / 96)); let q = 0; for (let j = a; j < z; j++) q += pk[j]; return q / (z - a); }), most = Math.max(...w) || 1;
        return Object.assign(x, { heard: h, seconds: h.seconds, sound: soundOf(h, w.map((v) => String.fromCharCode(97 + Math.round(25 * v / most))).join("")) }).heard;
      };
      const grows = !sketch.whole(), listening = known ? null : sketch.hear();
      // beside one that plays it is to come in on the beat, so it is listened to first
      const heard = known ?? (grows || st(other(i)).playing ? await listening : null);
      if (listening && heard && !grows) learnt(heard);
      if (mine !== s.turn) return false;
      e.decks[i].unload(); hand[i].on = null;
      s.holds = mine; // from here on nothing more of the one before comes in
      await e.nodes[i].dropBuffers();
      await e.nodes[i].addBuffers(first.channels, first.channels.map((c) => c.buffer));
      e.platters[i].port.postMessage({ load: hand2, rate: rate / 2 }, [hand2.buffer]);
      if (mine !== s.turn) return false;
      Object.assign(s, { track: x, next: null, part: null, heard, peaks: sketch.peaks(), since: 0 });
      e.decks[i].loaded(seconds, heard && heard.beats.length > 8 ? sk.gridOf(heard) : null, { cue: 0 });
      e.desk.loaded(i, x.id);
      if (grows) (async () => {
        // it is on and may be heard while the rest of it is made, also while the next one is on its way: it must not run dry
        for await (const part of parts) {
          if (s.holds !== mine) return;
          const more = sketch.take(part.channels);
          await e.nodes[i].addBuffers(part.channels, part.channels.map((c) => c.buffer));
          e.platters[i].port.postMessage({ more: more.small, at: more.from }, [more.small.buffer]);
          s.peaks = sketch.peaks(); tell("part");
        }
        const h = s.holds === mine && learnt(await sketch.hear());
        // where it stands was decided when it came in: only its beats and its harmony are known better now
        if (h && s.holds === mine) { s.heard = h; e.decks[i].regrid(sk.gridOf(h)); tell("load"); }
      })().catch((err) => window.reportError?.(err));
      else if (listening && !heard) listening.then(learnt).then((h) => {
        if (h && s.track === x) { s.heard = h; e.decks[i].regrid(sk.gridOf(h)); refit(); }
        tell("load");
      });
      tell("load");
      return true;
    } catch {
      if (mine !== s.turn) return false;
      s.next = null; if (E) mind = t("“{title}” would not play. Try another one.", { title: x.title });
      tell("load");
      return false;
    }
  }
  function clear(i) {
    const s = side[i];
    s.turn++; s.holds = 0;
    if (s.track) { gone.unshift(s.track); gone.splice(40); }
    Object.assign(s, { track: null, next: null, heard: null, peaks: null, error: "" });
    if (fit) fit = null;
    if (E) { E.desk.fit(null); E.desk.pads.clear(i); E.platters[i].port.postMessage({ stop: true }); E.decks[i].unload(); E.nodes[i].dropBuffers(); }
    tell("load");
  }

  // ---- made to fit
  /** Lays side `i` over the other one: how it would stand there, and, unless it is to stay as recorded, what is done about it. */
  function lay(i, o = {}) {
    const a = side[other(i)], b = side[i], s = st(other(i));
    if (!a.heard || !b.heard || !E) { fit = null; return null; }
    // a piece and a version of it are the same notes already
    if ((a.track.of ?? a.track).id === (b.track.of ?? b.track).id) o = { ...o, most: 0 };
    const now = sk.fitOver(
      { heard: a.heard, at: E.decks[other(i)].positionAt(E.now() + 0.4), rate: s.rate, shift: s.transpose, sings: a.track.vocals === true },
      { heard: b.heard, sings: b.track.vocals === true }, o);
    fit = { to: i, now };
    if (fitting) {
      E.decks[i].setTranspose(now.notes.semitones);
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
  function setFitting(on) {
    fitting = on;
    if (E && fit) {
      const i = fit.to, d = E.decks[i];
      if (on) { refit(); if (st(0).playing && st(1).playing && beats(0) && beats(1)) d.sync(E.decks[other(i)], true); }
      else { E.desk.fit(null); d.unsync(); d.setRate(1); d.setTranspose(0); }
    }
    tell();
  }

  /** The gesture of Mix: this piece, beside what plays, so that both are heard. With nothing playing it simply plays. */
  async function pick(x, i = free()) {
    quietOthers();
    engine().catch(() => {}); // in the press itself
    if (!(await load(i, x))) return false;
    const o = other(i);
    side[i].since = E.now();
    if (st(o).playing) {
      const f = lay(i);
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
    if (!(await load(0, x))) return false;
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
    const s = st(i), e = E;
    if (s.playing) {
      e.platters[i].port.postMessage({ brake: 0.38, from: s.position, speed: s.rate });
      e.decks[i].pause();
      if (!st(other(i)).playing) e.beat.stop();
      return tell();
    }
    quietOthers();
    engine();
    const o = other(i);
    if (st(o).playing) { if (fitting && beats(0) && beats(1) && !s.synced) e.decks[i].sync(e.decks[o], true); }
    else e.desk.set("fader", i);
    e.decks[i].play();
    side[i].since = e.now();
    tell();
  }
  /** A hand is laid on the record; moved by so many seconds of it; taken off. If it was playing, it goes on where it would have been: nobody loses the place. */
  function grab(i) {
    const s = st(i);
    if (!s.loaded || !E) return;
    engine();
    hand[i].on = { was: s.playing, at: s.position, t: E.now(), speed: s.seconds ? s.rate : 1, pos: s.position };
    hand[i].seen = s.position; hand[i].told = E.now();
    E.decks[i].pause();
    E.platters[i].port.postMessage({ hold: s.position });
    tell();
  }
  function turn(i, by) {
    const h = hand[i].on;
    if (!h) return;
    h.pos = Math.max(0, Math.min(st(i).seconds - 0.05, h.pos + by));
    E.platters[i].port.postMessage({ to: h.pos });
  }
  function letGo(i) {
    const h = hand[i].on;
    if (!h) return;
    hand[i].on = null;
    if (h.was) {
      const at = E.now() + E.ahead + 0.05;
      E.platters[i].port.postMessage({ go: h.speed, until: at + 0.02 });
      E.decks[i].start({ at, from: Math.min(st(i).seconds, h.at + (at - h.t) * h.speed) });
    } else { E.platters[i].port.postMessage({ stop: true }); E.decks[i].seek(h.pos); }
    tell();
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
  function onSpin(i, seconds) { E?.platters[i].port.postMessage({ spin: Math.min(1.7, seconds * 0.96), from: E.decks[i].positionAt(E.now()) }); }
  function onOver(to) {
    // its place is free again: that is where the next one goes
    fit = null;
    setTimeout(() => { if (!signal.aborted && !st(other(to)).playing && !side[other(to)].next) clear(other(to)); }, 1500); // its echo rings out first
    side[to].since = E.now();
    tell("over");
  }
  /** Go over to the side that is not on air yet. */
  function go(style, to = E && st(0).playing && st(1).playing ? (E.desk.value("fader") > 0.5 ? 0 : 1) : other(Math.max(0, air()))) {
    if (!E || !side[to].track) return false;
    quietOthers();
    const f = !st(to).playing && st(other(to)).playing ? lay(to) : null;
    const how = { style, bars: beats(other(to)) || beats(to) ? 8 : 6 };
    return E.desk.go(to, f ? { ...how, from: f.from } : how);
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
    const f = was.position < 1 || !fit ? lay(i) : null;
    const v = E.desk.value("fader");
    E.desk.join(i, { seconds: 0.01, ...(f ? { from: f.from } : {}) });
    E.desk.set("fader", v); // the hand has the fader, not the desk
    if (!fitting) { E.decks[i].unsync(); E.decks[i].setRate(1); }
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
    for (const i of [0, 1]) { const s = st(i); if (s.playing && !s.loop && s.position >= s.seconds - 0.03) e.decks[i].pause(); }
    if (now - lately < 0.4) return;
    lately = now;
    const a = air(), o = a >= 0 ? other(a) : -1;
    // one that is left alone goes back to its own speed, too slowly to be heard
    if (a >= 0 && !st(o).playing && !e.desk.state().going) {
      const s = st(a);
      if (!s.synced && Math.abs(s.rate - 1) > 1e-4) e.decks[a].setRate(s.rate + Math.max(-0.002, Math.min(0.002, 1 - s.rate)));
    }
    keepTime();
    steer();
    tell("time");
  }

  // ---- drums under it: in the tempo and on the bar of whichever record has a beat of its own
  function leader() { const a = air(); return a >= 0 && beats(a) ? a : a >= 0 && st(other(a)).playing && beats(other(a)) ? other(a) : -1; }
  function keepTime() {
    const b = E.beat, l = leader();
    if (!b.playing() || l < 0) return;
    const s = st(l), g = E.decks[l].grid(), groove = b.groove();
    const bpm = groove ? sk.tempoFor(sk.GROOVES[groove], s.bpm) : { follows: false };
    if (!bpm.follows) return;
    if (Math.abs(b.bpm() - bpm.bpm) > 0.02) b.setBpm(bpm.bpm);
    const at = E.decks[l].positionAt(E.now());
    b.align(E.now() + (sk.nextBar(g, at) - at) / (s.bpm / g.bpm));
  }
  /** A groove by name, true for one that suits, false for none. */
  function drums(name) {
    engine().then((e) => {
      const b = e.beat;
      if (name === false) return b.stop();
      quietOthers();
      const l = leader(), a = Math.max(0, air()), x = side[a].track;
      b.setGroove(name === true ? b.groove() ?? sk.grooveFor(x) : name, l >= 0 ? st(l).bpm : undefined);
      b.setKey(x?.key ?? x?.sound?.keyIn ?? null, st(a).transpose);
      if (l < 0) return b.start();
      const at = e.decks[l].positionAt(e.now()), g = e.decks[l].grid();
      b.start(e.now() + (sk.nextBar(g, at, 0.1) - at) / (st(l).bpm / g.bpm));
    }).catch(() => {});
  }
  /** A change said in words, or read by a model, on one side. */
  async function change(i, touch) {
    const e = await engine();
    const x = side[i].track;
    if (touch.beat && typeof touch.beat !== "string" && !e.beat.groove()) touch = { ...touch, beat: sk.grooveFor(x) };
    sk.applyTouchToDeck(touch, { desk: e.desk, decks: e.decks, deck: i, beat: e.beat, piece: x });
    if (touch.reset) refit(); // as it was, but still beside the other one
    keepTime();
    tell("beat");
  }

  // ---- by itself: Klangy chooses the next one, makes it fit and goes over, until somebody takes it back
  const pilot = { on: false, list: null, step: 0 };
  /** What comes after what is on air: the next of a playlist, else what fits, each time of another kind. */
  function following(a) {
    if (pilot.list) return pilot.list.shift() ?? null;
    const x = side[a].track, not = [...gone.slice(0, 24), side[0].track, side[1].track].filter(Boolean).map((y) => y.id);
    const kinds = sk.partnersFor(x, cat.tracks, { cost: rec.matcher.cost, odds: odds(), without: not, rate: st(a).rate, shift: st(a).transpose, each: 4 });
    const way = [...kinds.filter((k) => k.kind !== "turn" && k.list.length), ...kinds.filter((k) => k.kind === "turn")];
    const from = way[pilot.step++ % Math.max(1, way.length)] ?? kinds.find((k) => k.list.length);
    return from?.list[Math.floor(Math.random() * Math.min(2, from.list.length))]?.track ?? null;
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
    if (side[o].next || st(o).playing) return;
    const both = beats(a) && beats(o), over = both || x.era === "Contemporary";
    if (long > (both ? 1 : over ? 11 : 0.6)) return;
    const f = lay(o);
    E.desk.go(o, { style: both && f?.beat.is === "step" ? "blend" : over ? "echo" : "cut", bars: 8, ...(f ? { from: over ? f.from : 0 } : {}) });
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
    const on = [0, 1].filter((i) => st(i).playing);
    if (on.length) rested = { on, fader: E.desk.value("fader"), beat: E.beat.playing(), pilot: pilot.on };
    pilot.on = false; E.beat.stop();
    [0, 1].forEach((i) => { hand[i].on = null; E.platters[i].port.postMessage({ stop: true }); E.decks[i].pause(); });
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
  signal.addEventListener("abort", () => { stop(); E?.ctx.close().catch(() => {}); });

  return {
    able, engine, load, pick, clear, free, air, beats, takeOver, stop, goOn,
    subscribe(fn) { hears.add(fn); return () => hears.delete(fn); },
    side: (i) => side[i],
    state: (i) => ({ ...st(i), playing: st(i).playing || !!hand[i].on, held: !!hand[i].on }),
    sounding: () => air() >= 0,
    gone: () => gone,
    said: () => mind,
    heardOf, warm, place, level,
    // made to fit
    fit: () => fit, fitting: () => fitting, setFitting, refit,
    // hands
    toggle, grab, turn, letGo,
    seek(i, s) { if (E) { E.decks[i].seek(s); if (st(0).playing && st(1).playing) { const d = E.decks[i]; if (st(i).synced) d.sync(E.decks[other(i)], true); refit(); } tell(); } },
    press: (i, pad) => { if (side[i].track) E.desk.pads.press(i, pad); },
    release: (i, pad) => { if (E) E.desk.pads.release(i, pad); },
    setPad: (i, pad, v) => { if (E) E.desk.pads.set(i, pad, v); },
    pads: (i) => E?.desk.pads.on(i) ?? {},
    stays: (i, pad) => !!E?.desk.pads.stays(i, pad),
    fader: () => E?.desk.value("fader") ?? 0, setFader, glide,
    go, going: () => E?.desk.state().going ?? null,
    desk: () => E?.desk ?? null, decks: () => E?.decks ?? null,
    move(m) { engine().then((e) => { if ("down" in m && m.down) quietOthers(); e.desk.move(m); }).catch(() => {}); },
    // drums, words, by itself, kept
    beat: () => E?.beat ?? null, drums, change, keepTime,
    pilot: () => pilot.on, setPilot,
    record, recording: () => taking, now: () => E?.now() ?? 0,
  };
};
