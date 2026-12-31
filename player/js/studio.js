// The studio: a track that is being made, and everything that can happen to it. It is a project (plain data, @bitbaum/soundkit),
// so it can be changed by a sentence, by a hand on the record, or clip by clip. Nothing here draws: the screen is js/make.js, the
// timeline js/timeline.js; both ask `now()` what there is and hear from `on()` when it changed. Everything happens on this
// computer: the sounds are made in js/studio-worker.js, projects and what the microphone heard are kept in this browser's
// IndexedDB (somebody's own files by js/own.js), and nothing is sent.
window.KlangyStudio = function studio({ signal, sk, cat, own, flow, word, lexicon, hearing, keyName, quiet, habits }) {
  const { byId } = own;
  const STYLE = { "faded tape": t("faded tape"), "trip hop": t("trip hop"), "lo-fi beats": t("lo-fi beats"), "night garage": t("night garage"), dubstep: t("dubstep"), "liquid drum and bass": t("liquid drum and bass"), jungle: t("jungle"), "deep house": t("deep house"),
    "dub techno": t("dub techno"), "melodic electronica": t("melodic electronica"), "broken machines": t("broken machines"), synthwave: t("synthwave"), "night drive cinema": t("night drive cinema"), "ambient drift": t("ambient drift"),
    "slow waltz": t("slow waltz"), "running lines": t("running lines"), "night piano": t("night piano"), "slow triplets": t("slow triplets"), sonatina: t("sonatina"), "water and light": t("water and light"), "great bells": t("great bells"), "storm of strings": t("storm of strings"), "evening strings": t("evening strings"), "dark choir": t("dark choir"), "still choir": t("still choir"),
    "music box": t("music box"), circles: t("circles"), "jazz trio": t("jazz trio"), ragtime: t("ragtime"), tango: t("tango"), "evening guitar": t("evening guitar"), "church organ": t("church organ") };
  const PART = { original: t("Recording"), drums: t("Drums"), bass: t("Bass"), chords: t("Chords"), lead: t("Tune"), cloud: t("Held sound"), noise: t("Noise"), mine: t("Mine") };
  const PLAY = { felt: t("felt piano"), keys: t("electric piano"), bell: t("bells"), glass: t("glass"), pluck: t("plucked strings"), reed: t("bowed strings"), "tape pad": t("tape strings"), "warm pad": t("warm pad"), choir: t("choir"), strings: t("strings"), piano: t("piano"), harpsichord: t("harpsichord"), "music box": t("music box"), harp: t("harp"), guitar: t("guitar"), violin: t("violins"), organ: t("organ"), accordion: t("accordion"), "double bass": t("double bass"), stab: t("stab"), lead: t("synth lead"), sub: t("deep bass"), "round bass": t("round bass"), "saw bass": t("sharp bass"), growl: t("growl"), wobble: t("wobble bass") };
  const DRUM = { kick: t("Kick"), snare: t("Snare"), clap: t("Clap"), hat: t("Hat"), open: t("Open hat"), tom: t("Tom"), rim: t("Rim"), ride: t("Ride") };
  const SECTION = { Intro: t("Intro"), Tune: t("Tune"), Beat: t("Beat"), Full: t("Full"), "Other side": t("Other side"), Break: t("Break"), "Cut up": t("Cut up"), Everything: t("Everything"), Outro: t("Outro"), Build: t("Build"), Drop: t("Drop"), Rise: t("Rise"), Flip: t("Flip"), Dawn: t("Dawn"), Low: t("Low"), Wide: t("Wide"), Still: t("Still"), Dusk: t("Dusk") };
  const sectionName = (n) => SECTION[n] || (/^Part \d+$/.test(n) ? t("Part {n}", { n: n.slice(5) }) : n);
  const anySeed = () => 1 + Math.floor(Math.random() * 9999);
  /** Within a sentence: a German noun stays as it is. */
  const inside = (s) => (LANG === "de" ? s : s.toLowerCase());

  // ---- whoever wants to know: "project" it changed, "state" it plays or stops, "say" a line for the person, "work" how far it is, "peaks" its waves are here
  const ears = new Set();
  const tell = (what) => { if (!signal.aborted) for (const f of [...ears]) f(what); };
  let said = "", work = null;
  /** What was said here and what came of it, the oldest first: { who: "you" | "klangy", words }. It stays for as long as the page does. */
  const talk = [];
  const keepSaid = (who, words) => { const last = talk[talk.length - 1]; if (!words || (last?.who === who && last.words === words)) return; talk.push({ who, words }); if (talk.length > 40) talk.shift(); };
  /** What DJoyride says. `passes`: only that it is working ("One moment…"), which is not worth keeping. */
  const say = (words = "", passes = false) => { said = words; if (!passes) keepSaid("klangy", words); tell("say"); };
  const working = (v) => { work = v; tell("work"); };
  function fail(e) {
    // a word of ours is shown, what a browser says to a programmer is not
    say(e?.mine ? e.message : t("That did not work. Try another one.")); working(null);
    if (!e?.mine) window.reportError?.(e);
  }
  const mine = (words) => Object.assign(new Error(words), { mine: true });

  // ---- what is kept on this computer
  const db = new Promise((ok) => {
    try {
      const r = indexedDB.open("klangy-studio", 1);
      r.onupgradeneeded = () => { r.result.createObjectStore("projects", { keyPath: "id" }); r.result.createObjectStore("sources", { keyPath: "id" }); };
      r.onsuccess = () => tracksArrive(r.result).catch(() => {}).then(() => ok(r.result)); r.onerror = () => ok(null);
    } catch { ok(null); }
  });
  const idb = async (store, mode, fn) => { const d = await db; if (!d) return undefined; return new Promise((ok) => { try { const r = fn(d.transaction(store, mode).objectStore(store)); r.onsuccess = () => ok(r.result); r.onerror = () => ok(undefined); } catch { ok(undefined); } }); };

  // ---- the worker, and the recordings it holds
  let worker = null, turnNo = 0;
  const waiting = new Map();
  function ask(job, more = {}, move = []) {
    if (!worker) {
      worker = new Worker(new URL("js/studio-worker.js", document.baseURI), { type: "module" });
      worker.onmessage = ({ data }) => { const w = waiting.get(data.n); waiting.delete(data.n); if (data.error) w?.no(new Error(data.error)); else w?.ok(data.out); };
      worker.onerror = (e) => { for (const w of waiting.values()) w.no(new Error(e.message || "worker")); waiting.clear(); };
    }
    return new Promise((ok, no) => { const n = ++turnNo; waiting.set(n, { ok, no }); worker.postMessage({ n, job, ...more }, move); });
  }
  /** The worker takes a moment to begin: so it begins when somebody comes here, and not with the first press. */
  const awake = () => { if (!worker) ask("forget", { id: "" }).catch(() => {}); };
  async function decoded(bytes) {
    const b = await new OfflineAudioContext(2, 44100, 44100).decodeAudioData(bytes).catch(() => { throw mine(t("That file is no sound this browser can read.")); });
    return { channels: Array.from({ length: Math.min(2, b.numberOfChannels) }, (_, i) => new Float32Array(b.getChannelData(i))), rate: b.sampleRate, seconds: b.duration };
  }
  const held = new Map(); // source id → { all: promise, or null; parts: Map }; the three used last stay
  /** What the microphone heard, or a file from before js/own.js kept them: null for everything else. */
  const spoken = async (id) => { await own.ready; return id.startsWith("own:") && !own.has(id) ? (await idb("sources", "readonly", (s) => s.get(id))) ?? null : null; };
  /** Brings a recording to the worker, all of it. */
  async function whole(id) {
    const said = await spoken(id), not = own.has(id) ? await own.whyNot(id) : "";
    if (not) throw mine(`${titleOf(id)}: ${not}.`);
    if (id.startsWith("own:") && !own.has(id) && !said) throw mine(t("That recording is no longer on this computer."));
    const { channels, rate, seconds } = await decoded(await (said ? said.file.arrayBuffer() : flow.whole(id)));
    await ask("source", { id, channels, rate }, channels.map((c) => c.buffer));
    return { seconds };
  }
  /** Five seconds of a recording: what a sound is not made from need not come (js/flow.js). */
  const LONG = 5 * 44100;
  let decoder = null;
  async function part(id, map, k) {
    const tape = flow.open(id, map), total = Math.round(tape.seconds * 44100), from = k * LONG, to = Math.min(total, from + LONG), span = tape.span(44100, from, to);
    try {
      tape.want([span], 1);
      while (!tape.has(span)) await tape.more();
      const channels = await tape.sound((decoder ??= new OfflineAudioContext(2, 44100, 44100)), from, to);
      await ask("source", { id, at: from, channels, rate: 44100 }, channels.map((c) => c.buffer));
    } finally { tape.close(); }
  }
  /** Sees to it that the worker has a recording, or these seconds of it (`span`). */
  async function source(id, span = null) {
    const h = held.get(id) ?? { all: null, parts: new Map() };
    held.delete(id); held.set(id, h);
    const used = new Set(Object.values(now()?.sounds || {}).map((r) => r.source));
    for (const old of held.keys()) if (held.size > 3 && old !== id && !used.has(old)) { held.delete(old); ask("forget", { id: old }); }
    const map = span && !h.all ? await flow.mapOf(id) : null;
    if (map) {
      const last = Math.ceil((sk.mp3Seconds(map) * 44100) / LONG) - 1, k0 = Math.floor((span[0] * 44100) / LONG), k1 = Math.min(last, Math.floor((span[1] * 44100) / LONG));
      const all = Array.from({ length: Math.max(0, k1 - k0 + 1) }, (_, j) => k0 + j).map((k) => {
        let p = h.parts.get(k);
        if (!p) { h.parts.set(k, (p = part(id, map, k))); p.catch(() => h.parts.delete(k)); }
        return p;
      });
      try { await Promise.all(all); return { seconds: sk.mp3Seconds(map) }; } catch (e) { if (await flow.mapOf(id)) throw e; } // stretches of it will not do
    }
    if (!h.all) { h.all = whole(id); h.all.catch(() => { h.all = null; }); }
    return h.all;
  }
  /** What was heard in a recording: its beats, its harmony, its passages. Measured before for ours, here for one's own. */
  const heards = new Map();
  function heard(id) {
    let p = heards.get(id);
    if (!p) {
      p = (async () => {
        const said = await spoken(id), known = own.has(id) ? await own.heard(id) : (await flow.about(id))?.heard;
        if (known && (known.tune || !own.has(id))) return known;
        if (said?.heard?.a !== undefined) return sk.unpackHeard(said.heard); // measured before tunes were read: once more
        await source(id);
        const h = await ask("hear", { id, known }); // to be mixed it needs no tune, so that is only looked for here
        if (own.has(id)) await own.learnt(id, h); else if (said) await idb("sources", "readwrite", (s) => s.put({ ...said, heard: sk.packHeard(h) }));
        return h;
      })();
      heards.set(id, p); p.catch(() => heards.delete(id));
    }
    return p;
  }
  const names = new Map(); // of recordings made here: id → name
  const titleOf = (id) => byId.get(id)?.title || names.get(id) || t("My recording");
  const sourceOf = (id) => { const x = byId.get(id); return { id, title: titleOf(id), credits: x && !x.mine ? sk.creditsFor(x) : [] }; };
  /** What the microphone heard. It stays on this computer. */
  async function voice(file, name) {
    const sid = `own:${Date.now().toString(36)}`;
    names.set(sid, name);
    await idb("sources", "readwrite", (s) => s.put({ id: sid, name, file }));
    if (!(await idb("sources", "readonly", (s) => s.count(sid)))) { // storage refused: it lives as long as the page
      const { channels, rate, seconds } = await decoded(await file.arrayBuffer());
      held.set(sid, { all: ask("source", { id: sid, channels, rate }, channels.map((c) => c.buffer)).then(() => ({ seconds })), parts: new Map() });
    }
    return sid;
  }

  // ---- the transport, and every step back
  const makes = async (r, bpm) => { if (r.source) await source(r.source, sk.takesFrom(r)); return ask("make", { recipe: r, bpm }); };
  const st = sk.createStudio({ make: makes });
  let hist = null, id = "", lastKey = "", lastAt = 0, saveTimer = 0, tasks = 0;
  const now = () => hist?.now ?? null;
  /** A change: heard at once, and one step to take back. What a hand is still moving (`key`) is one step, not a hundred. */
  function commit(next, key = "") {
    if (!hist || next === hist.now) return Promise.resolve();
    const at = performance.now();
    if (key && key === lastKey && at - lastAt < 900) hist = { ...hist, now: next };
    else hist = sk.did(hist, next);
    lastKey = key; lastAt = at;
    return apply();
  }
  function apply() {
    clearTimeout(saveTimer); saveTimer = setTimeout(keep, 900);
    tell("project");
    return st.set(now(), { from: st.position() }).then(listenIn).catch(fail);
  }
  const undo = () => { if (hist?.past.length) { hist = sk.undone(hist); lastKey = ""; return apply(); } };
  const redo = () => { if (hist?.next.length) { hist = sk.redone(hist); lastKey = ""; return apply(); } };
  const can = () => ({ undo: !!hist?.past.length, redo: !!hist?.next.length });
  function keep() {
    const p = now();
    if (p) allIn(p).forEach(own.use); // a file it is made from is not thrown away under it
    if (p) idb("projects", "readwrite", (s) => s.put({ id, name: p.name, project: p, names: [...names], at: Date.now() })).then(() => tell("kept"));
  }
  /** Everything made before on this computer, the newest first. */
  async function kept() {
    const all = ((await idb("projects", "readonly", (s) => s.getAll())) || []).sort((a, b) => b.at - a.at);
    for (const x of all.slice(40)) idb("projects", "readwrite", (s) => s.delete(x.id));
    return all.filter((x) => x.id !== id).slice(0, 12);
  }
  async function openKept(which) {
    const x = await idb("projects", "readonly", (s) => s.get(which));
    if (!x) return;
    for (const [k, v] of x.names || []) names.set(k, v);
    // a piece from before the feeling was written into it had it beside it
    await opened(x.feeling && !x.project.feeling ? { ...x.project, feeling: x.feeling } : x.project, { id: x.id });
  }

  /** The waves of its sounds, eight points to a beat, for whoever draws them. */
  const peaks = new Map();
  async function listenIn() {
    const p = now(); if (!p) return;
    const s = await st.sounds(); let news = false;
    for (const [k, b] of s) {
      const recipe = p.sounds[k], key = recipe && sk.soundKey(recipe, p.bpm);
      if (!recipe || peaks.get(k)?.key === key) continue;
      const d = b.getChannelData(0), per = (b.sampleRate * 60) / p.bpm / 8, out = [];
      for (let x = 0; x < d.length; x += per) { let top = 0; for (let j = Math.floor(x), z = Math.min(d.length, x + per); j < z; j += 5) top = Math.max(top, Math.abs(d[j])); out.push(top); }
      out.key = key; peaks.set(k, out); news = true;
    }
    if (news && p === now()) tell("peaks");
  }

  // ---- making. The last thing that was asked for is the one that is made.
  let turn = 0;
  /** Where a new piece is heard first: two bars before its drums, or its tune where hands play it, so one hears what it was and what it becomes. */
  const lead = (p) => { const role = sk.byHand(p.style) ? "lead" : "drums", at = Math.min(...p.tracks.filter((x) => x.role === role).flatMap((x) => x.clips.map((c) => c.at))); return Number.isFinite(at) ? Math.max(0, at - 2 * p.metre) : 0; };
  /** Puts a piece on. `fresh`: it is another one and begins at its beginning; otherwise it goes on where the old one is. */
  async function take(p, o = {}) {
    quiet();
    const other = o.fresh || !hist;
    if (other) { st.pause(); id = o.id || `p${Date.now().toString(36)}`; hist = sk.startHistory(p); peaks.clear(); } else hist = sk.did(hist, p);
    lastKey = "";
    const was = st.state().playing;
    tell("project");
    const from = o.play === false ? 0 : lead(p);
    await st.set(p, { from: other ? from : st.position() });
    if (now() !== p) return;
    if (other) st.seek(from);
    if (o.play !== false && !was) await st.play(other ? from : undefined);
    keep(); listenIn().catch(fail); tell("project");
  }
  /** Sound is asked for while a press still counts as one: a browser gives it only then. */
  const wake = async () => { outLoud(); await st.context().resume?.(); };
  async function made(words, fn, o) {
    const me = ++turn;
    void wake();
    say(words, true); tasks++; working(0.08);
    try {
      const p = await fn();
      if (me !== turn) return false;
      working(0.2);
      await take(p, o);
      if (me === turn) { working(null); say(o.said || ""); if (!o.said && p?.name && talk[talk.length - 1]?.who === "you") keepSaid("klangy", t("Made: {name}.", p)); }
      return me === turn;
    } catch (e) { if (me === turn) fail(e); return false; } finally { tasks--; }
  }
  const opened = (p, o = {}) => made("", async () => p, { fresh: true, ...o });
  const named = (p, what) => ({ ...p, name: t("{piece}, {style}", { piece: what, style: STYLE[p.style] || p.style }).slice(0, 80) });
  /** What it is made from: one recording, or two; null for music that was written here. */
  const madeFrom = (p = now()) => (p?.from ? [p.from, p.sounds.second?.source].filter(Boolean) : null);
  const allIn = (p) => [...new Set([p.from, ...p.tracks.flatMap((x) => x.clips.map((c) => p.sounds[c.sound]?.source))].filter(Boolean))];
  const mineIn = (p) => Object.values(p.sounds).some((r) => String(r.source).startsWith("own:"));
  /**
   * New music. It moves as the recordings `after` do (`all`: the habits of every recording, js/formula.js): which chord follows
   * which, how far a tune steps. The same numbers write the same piece again; one from before there were any has none, and is
   * written as it was. `tune`: another tune over the same chords; `minor`: in such a key, where one was asked for.
   */
  function written(all, feel, style, seed, after, { tune, minor } = {}) {
    const g = sk.STYLES[style]?.grooves || [], theirs = (after || []).map((id) => all[id]);
    if (!theirs.length) return sk.compose(feel, { seed, seconds: 150, ...(g.length ? { groove: g[seed % g.length] } : {}) });
    if (!theirs.every(Boolean)) throw new Error(`data/habits.json: ${after.find((id) => !all[id])}?`); // without it another piece would come out
    return sk.compose(feel, { seed, seconds: 150, style, after: theirs, tune, minor });
  }
  /** How a piece was made, to make it again with some of its parts in another take. */
  async function maker(p) {
    const style = p.style || "faded tape", from = madeFrom(p);
    if (!from) { const all = p.after?.length ? await habits() : {}; return (again) => sk.projectFrom(written(all, p.feeling || "Dreamlike", style, p.seed, p.after, { tune: again.turns?.lead, minor: sk.parseKey(p.key)?.minor }), style, p.name, again); }
    const [h, over] = await Promise.all(from.map(heard));
    return (again) => sk.remix({ heard: h, style, seed: p.seed, source: sourceOf(from[0]), ...(over ? { over: { heard: over, source: sourceOf(from[1]) } } : {}), ...again });
  }
  /** What the hand has bent stays bent: a new manner is heard through the same window. */
  const bentAs = (p, was) => (was?.bend ? sk.bent(p, was.bend) : p);
  const remix = ([a, b], style, seed = anySeed(), o = {}) => made(b ? t("Bringing {a} and {b} together…", { a: titleOf(a), b: titleOf(b) }) : t("Listening to {title}…", { title: titleOf(a) }), async () => {
    const [h, over] = await Promise.all([heard(a), b ? heard(b) : null]);
    const p = sk.remix({ heard: h, style, seed, source: sourceOf(a), ...(b ? { over: { heard: over, source: sourceOf(b) } } : {}) });
    return bentAs(named(p, b ? `${titleOf(a)} × ${titleOf(b)}` : titleOf(a)), o.fresh ? null : now());
  }, o);
  /** Whose recordings these are, where all of them are one person's. */
  const theirs = (ids) => { const l = (ids || []).map((id) => byId.get(id)); return l.length && l.every((x) => x && x.composer === l[0].composer) ? l[0] : null; };
  /** `o.after`: the recordings it is to move like. Where nobody named any it is a handful that feel so, another one for every number. */
  const invent = (feel, style, seed = anySeed(), o = {}) => {
    // somebody who is long dead can be written after; who is alive is named where it says what a piece was learned from
    const whom = theirs(o.after), title = whom && whom.era !== "Contemporary" ? t("After {name} no. {n}", { name: whom.composer, n: seed }) : t("{feeling} no. {n}", { feeling: word(feel), n: seed });
    return made(t("Writing {title}…", { title }), async () => {
      const all = await habits(), ids = o.after?.length ? o.after : sk.learnFrom(cat.tracks, { feeling: feel, style, seed }).map((x) => x.id), after = ids.filter((id) => all[id]).slice(0, 32);
      const p = sk.projectFrom(written(all, feel, style, seed, after, { minor: o.minor }), style, title);
      return bentAs(named(after.length ? { ...p, after } : p, title), o.fresh ? null : now());
    }, o);
  };
  /** New music by the formula of some recordings, in the manner that is theirs or comes nearest. */
  const write = (ids) => { const { feeling, style } = sk.mannerAfter(ids.map((id) => byId.get(id)).filter(Boolean)); return invent(feeling, style, anySeed(), { fresh: true, after: ids }); };
  const any = (l) => l[Math.floor(Math.random() * l.length)];
  /** For somebody who wants something and does not know what: any feeling, in one of the manners that have it. */
  const surprise = (o = {}) => {
    const feel = any(sk.FEELINGS), fitting = sk.STYLE_NAMES.filter((s) => sk.STYLES[s].mood === feel);
    return invent(feel, any(fitting.length ? fitting : [sk.styleFor({ feel: { [feel]: 1 } })]), anySeed(), { fresh: true, ...o });
  };
  /** The same music in another manner, or with another seed in another version. */
  function restyle(style, seed = now().seed, o = {}) { const from = madeFrom(); return from ? remix(from, style, seed, o) : invent(now().feeling || "Dreamlike", style, seed, { after: now().after, ...o }); }
  const another = () => (now() ? restyle(now().style || "faded tape", anySeed()) : undefined);
  /** One part in another take; a part that is not there yet comes in. Everything else stays as it is. */
  async function retake(role) {
    const p = now(), me = turn; if (!p) return;
    try {
      const make = await maker(p); // its recording is measured already, so this is a moment
      if (me === turn && now()) await commit(sk.retaken(now(), [role], sk.nextTake(now(), role), make));
    } catch (e) { fail(e); }
  }
  /** The manners in which a recording hardly has to be stretched: how far each would pull it, in halves, whole and double time. */
  async function easyFor(id) {
    const h = await heard(id).catch(() => null);
    if (!h?.bpm) return new Set();
    const pull = ([lo, hi]) => Math.min(...[0.25, 0.5, 1, 2, 4].map((k) => { const b = h.bpm * k; return b < lo ? lo / b - 1 : b > hi ? b / hi - 1 : 0; }));
    return new Set(sk.STYLE_NAMES.filter((s) => !sk.byHand(s) && pull(sk.STYLES[s].bpm) < 0.02));
  }

  // ---- a sentence: a piece and a manner, something new, or what should happen to what is there
  const more = (w) => t("more {what}", { what: w }), less = (w) => t("less {what}", { what: w }), none = (w) => t("no {what}", { what: w });
  const DID = {
    slower: t("slower"), faster: t("faster"), darker: t("darker"), brighter: t("brighter"), dirtier: t("dirtier"), cleaner: t("cleaner"), echo: more(t("echo")), space: more(t("space")), dry: t("drier"), wobble: t("wobbling"), crushed: t("crushed"), pumping: t("pumping"), louder: t("louder"), quieter: t("quieter"),
    "less darker": t("brighter"), "less brighter": t("darker"), "less dirtier": t("cleaner"), "less cleaner": t("dirtier"), "less echo": less(t("echo")), "less space": less(t("space")), "less dry": more(t("space")), "less wobble": t("steadier"), "less crushed": t("cleaner"), "less pumping": t("steadier"),
    ...Object.fromEntries([["dirtier", t("cleaner")], ["echo", none(t("echo"))], ["space", none(t("space"))], ["wobble", t("steadier")], ["crushed", t("cleaner")], ["pumping", none(t("pumping"))]].map(([k, v]) => [`no ${k}`, v])),
    swing: t("more groove"), "less swing": t("straighter"), backwards: t("backwards"), "less backwards": t("forwards again"), break: t("a break in the middle"), drop: t("a drop"), shorter: t("shorter"), longer: t("longer"), all: t("everything back in"), reset: t("as it was made"), other: t("another version"), else: t("another piece"),
  };
  const listed = (l) => { try { return new Intl.ListFormat(LANG, { type: "conjunction" }).format(l); } catch { return l.join(", "); } };
  const partIn = (x) => (x === "original" ? t("the recording") : inside(PART[x] || DRUM[x] || x));
  /** One thing that was done, as a person would say it. */
  function told({ what, parts, words, by, style, key, bpm }) {
    const part = what !== "picture" && words ? words : parts?.length ? listed(parts.map(partIn)) : ""; // "a guitar" is told as a guitar
    switch (what) {
      case "tempo": return t("{n} beats a minute", { n: bpm });
      case "key": return t("now in {key}", { key: keyName(key) });
      case "higher": return t("higher, now in {key}", { key: keyName(key) });
      case "lower": return t("lower, now in {key}", { key: keyName(key) });
      case "only": return t("only {part}", { part });
      case "without": return t("without {part}", { part });
      case "less": return t("{part} quieter", { part });
      case "more": return t("{part} louder", { part });
      case "with": return t("with {part}", { part });
      case "another": return t("{part} played differently", { part });
      case "like": return t("{part} as in {style}", { part, style: STYLE[style] || style });
      case "style": return t("as {style}", { style: STYLE[style] || style });
      case "picture": {
        // in the person's own words, and what it is made of: so one learns what the words do
        const flat = (x) => ` ${wordsOf(x).join(" ")} `, made = [...new Set(by.map((x) => DID[x] || x))], same = made.length === 1 && (flat(made[0]).includes(flat(words)) || flat(words).includes(flat(made[0])));
        const said = same || !words ? made.join(COMMA) : `${words} (${made.slice(0, 3).join(COMMA)})`;
        return part ? `${part}: ${said}` : said;
      }
      default: return part ? `${DID[what] || what} (${part})` : DID[what] || what;
    }
  }
  const doneSay = (did, missed = []) => [did.length ? t("Done: {what}.", { what: [...new Set(did.map(told))].join(COMMA) }) : "", missed.length ? t("Not understood: {what}.", { what: missed.join(COMMA) }) : ""].filter(Boolean).join(" ");

  /**
   * What was understood is done, one step to take back; a part that is to be played differently is made again for it.
   * True where it is what is on now: whoever is quicker than its sounds has done something else by then, and is told of that.
   */
  async function carry(c, words, note = "") {
    if (c.other === "piece") return !!(await somethingElse(c.style));
    const own = c.did.filter((d) => d.what !== "style" && d.what !== "other");
    if (c.style || c.other) {
      const ok = await (c.style ? restyle(c.style, c.other ? anySeed() : undefined) : another());
      if (!ok || !now()) return false;
      // "as jungle, without drums": what else was said is about the new one
      if (own.length) { const next = sk.changeByWords(now(), words, LANG, cat.tracks); if (!(await put({ ...next, did: own }))) return false; }
    } else if (!(await put(c))) return false;
    say(note || doneSay(c.did, c.unknown));
    return true;
  }
  async function put(c) { const next = c.again ? sk.retaken(c.project, c.again.roles, c.again.take, await maker(c.project)) : c.project; await commit(next); return now() === next; }

  /** "Something else": another piece of the same feeling, in the manner that is on; new music where new music was. */
  function somethingElse(style = now().style || "faded tape") {
    const [from] = madeFrom() || [], x = byId.get(from), feel = now().feeling;
    if (!from) return invent(feel || "Dreamlike", style, anySeed(), { fresh: true, after: theirs(now().after) ? now().after : null });
    const near = cat.tracks.filter((y) => y.id !== from && y.vibes.some((v) => x?.vibes.includes(v))), l = near.length ? near : cat.tracks;
    return remix([any(l).id], style, anySeed(), { fresh: true });
  }
  /** What is no wish but a button: "undo that", "stop". */
  /** True where there is such a button here. */
  function pressed(which) {
    if (which === "play" || which === "again") { if (which === "again") st.seek(0); if (!st.state().playing) void st.play(); say(); }
    else if (which === "stop") { st.pause(); say(); }
    else if (which === "undo") say(undo() ? t("Taken back.") : t("There is nothing to take back."));
    else if (which === "redo") { redo(); say(); }
    else if (which === "save") void save();
    else if (which === "facts") say([t("{n} beats a minute", { n: Math.round(now().bpm) }), keyName(now().key)].filter(Boolean).join(COMMA));
    else if (which === "help") say(HINT);
    else return false;
    return true;
  }

  /** What a DJ says of a record, and a track being made can do as well: to go round in a loop, to go on from somewhere. In beats. */
  function handled({ do: what, long, by, at }) {
    const p = now(), { loop } = st.state(), here = st.position();
    const beats = (l, none) => (!l ? none : l.of === "seconds" ? (l.n * p.bpm) / 60 : l.of === "bars" ? l.n * p.metre : l.n);
    const go = (to) => { st.seek(Math.max(0, Math.min(p.beats - 1, to))); if (!st.state().playing) void st.play(); };
    if (what === "loop") { const n = beats(long, 4 * p.metre), from = Math.floor(here / n) * n; st.loop({ from, to: Math.min(p.beats, from + n) }); }
    else if (what === "unloop") { if (loop) st.loop(null); }
    else if ((what === "shorter" || what === "longer") && loop) { const n = (loop.to - loop.from) * (what === "shorter" ? 0.5 : 2); st.loop({ from: loop.from, to: Math.min(p.beats, loop.from + Math.max(1, n)) }); }
    else if (what === "ahead" || what === "behind") go(here + (what === "ahead" ? 1 : -1) * beats(by, 4 * p.metre));
    else if (what === "place" && at !== "best") go(typeof at === "number" ? (at * p.bpm) / 60 : at === "middle" ? p.beats / 2 : at === "end" ? p.beats - 4 * p.metre : 0);
    else return false;
    say();
    return true;
  }

  /** "Add vocals", "let me sing": in the five languages. */
  const SINGS = /\b(vocals?|vocais|vocales|rap|sing|singen|gesang|chanter|cantar)\b/i;
  const wordsOf = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  const styleNames = Object.fromEntries(Object.entries(STYLE).map(([k, v]) => [v, k]));
  /** The sentence that changed the piece last, and how it was then: "more", "too much", "the opposite" and "no" are about that one, as long as nothing else was done. */
  let latest = null;
  async function onward(by, said) {
    if (by === 0) { say(t("It stays as it is.")); return true; }
    const about = latest?.is === now() ? latest : null;
    // "not that one" is a button as well, where nothing was changed: another one
    if (by === "back" || (by === "no" && (about || !sk.commandIn(said, LANG)))) { latest = null; return pressed("undo"); }
    if (!about || typeof by !== "number") return false;
    const before = JSON.stringify(now()), next = hearing.onward(about.words, by, about.lang);
    if (next.back) undo();
    if (!next.words) { latest = null; say(t("Taken back.")); return true; }
    // "a little sadder" is still about "sadder", and "more" of the opposite about the opposite
    await sentence(next.words, { of: by <= -1 ? next : about });
    // of strings there are none or some: "too much" of them is none
    if (next.back && JSON.stringify(now()) === before) { latest = null; return pressed("undo"); }
    if (next.back && by > -1) say(t("Done: {what}.", { what: t("less") }));
    return true;
  }
  const HINT = t("Try: like Satie, for strings, no drums, slower, more echo on the bass, as if under water. Or name another piece.");
  /** Anything anybody writes into the box. Resolves to `{ others, style }` when a name could mean more than one piece, and `missed` when it was not understood. */
  async function sentence(text, o = {}) {
    const words = text.trim(), p = o.anew ? null : now();
    if (!words) return {};
    if (!o.of && !o.heard && !o.read) keepSaid("you", words); // as it was said, not as it was read a second time
    const by = p && !o.of && !o.heard && !o.read ? sk.onwardIn(words, LANG) : null;
    if (by !== null && (await onward(by, words))) return {};
    const button = p && sk.commandIn(words, LANG);
    if (button && pressed(button)) return {};
    const move = p && sk.moveIn(words, LANG);
    if (move && handled(move)) return {};
    // what it asks for: a piece, new music, or a change of the one that is on. "Like Satie", "for strings" is how a piece is played.
    const b = sk.readBrief(words, own.all(), { project: p, lang: LANG, styles: styleNames, lexicon: lexicon(words) });
    // Where the lists are not sure, the ear may know what is meant (js/ear.js): then it is read once more as the ear would put it.
    const sure = b.do === "change" ? !b.changed.unknown.length : b.do === "piece" ? b.sure : b.do === "new" || b.do === "manner";
    if (p && !sure && !o.heard && !o.read) {
      const all = hearing.plainly(words, { studio: true });
      if (all.some((x) => x.means)) { const r = await sentence(all.map((x) => x.words).join(", "), { ...o, heard: true, said: o.of ?? { words, lang: LANG } }); if (!r.missed) return r; }
    }
    const nearest = b.absent ? t("DJoyride cannot play {what} yet. This is the nearest it can do.", { what: notHere(b.absent) }) : "", style = b.style || p?.style || o.style || "faded tape";
    /** "Moonlight as a tango, slower", "something dark, no drums": what was said beside it is about the new one. */
    const beside = async () => {
      const c = b.also && now() ? sk.changeByWords(now(), b.also, LANG, cat.tracks) : null, also = c?.did.filter((d) => !["style", "other", "else", "all", "only"].includes(d.what)) || [];
      if (also.length && (await put(c))) say(doneSay(also));
    };
    if (b.do === "piece") {
      // "add the Swan", "with the Swan", "the Swan over it": the second piece of this one
      const said = b.sure ? "" : t("Not sure which piece you meant: this is {title}.", { title: b.piece.title });
      if (await remix(b.over ? [p.from, b.piece.id] : [b.piece.id, b.second?.id].filter(Boolean), style, anySeed(), { fresh: !b.over, said })) await beside();
      return b.second ? {} : { others: b.others, style: b.style || (b.sure ? style : ""), missed: !b.sure };
    }
    if (b.do === "new") { if (await invent(b.feeling, b.style, anySeed(), { fresh: true, said: nearest, after: b.after?.map((x) => x.id), minor: b.minor })) await beside(); return {}; }
    if (b.do === "any") {
      if (!b.surprise || !p?.from) {
        // "for my uncle Bob" says nothing here: a model may know how that should feel. There is a song either way
        const about = b.unknown && !o.read ? await model(words, null) : null;
        if (about === undefined) return {};
        if (await (about?.feeling ? invent(about.feeling, about.style || sk.styleFor({ feel: { [about.feeling]: 1 } }), anySeed(), { fresh: true, minor: b.minor }) : surprise({ minor: b.minor }))) await beside();
        return {};
      }
      const to = any(sk.STYLE_NAMES.filter((x) => x !== p.style)); // the recording that is on, as nobody would expect it
      if (await restyle(to, anySeed())) say(doneSay([{ what: "style", style: to }]));
      return {};
    }
    if (b.do === "manner") { if (await remix([o.piece || byId.keys().next().value], b.style, anySeed(), { fresh: true })) await beside(); return {}; }
    const keep = (what = { words, lang: LANG }) => { latest = { ...what, ...(o.said ?? o.of), is: now() }; };
    if (b.do === "change") { if (await carry(b.changed, words, nearest)) keep(); return {}; }
    // "normal speed" is as fast as it was made; what stands as it was made already is told so
    if (p && b.changed && !b.changed.did.length && !b.changed.unknown.length) {
      const { bpm } = hist.past[0] ?? p, { touch } = sk.readTouch(words, sk.saidIn(sk.langOf(words, LANG)).touches);
      if (touch.rate !== 1 || bpm === p.bpm) { say(t("That is how it is already.")); return {}; }
      await commit({ ...p, bpm }); say(doneSay([{ what: "tempo", bpm }]));
      return {};
    }
    // "build it up" of what has no beat that could drop
    if (move?.do === "build") { say(t("Nothing in it could drop yet. Say “add a beat” first.")); return { missed: true }; }
    // a voice is not made here, it is yours
    if (p && SINGS.test(words) && navigator.mediaDevices?.getUserMedia) { say(t("Press “Record my voice” and sing over it.")); return {}; }
    // Not understood here: on the web a model reads it, in any language, and says it again in words the studio knows.
    const read = o.read || o.heard ? null : await model(words, p); // once: what a model wrote is not sent to one again
    if (read === undefined) return {}; // something else was asked for meanwhile
    if (read?.piece) return sentence([read.piece, read.style ? STYLE[read.style] : "", ...(read.changes || [])].filter(Boolean).join(", "), { ...o, read: true });
    if (read?.feeling && (!p || !read.changes?.length)) { if (await invent(read.feeling, read.style || sk.styleFor({ feel: { [read.feeling]: 1 } }), anySeed(), { fresh: true }) && read.changes?.length) await put(sk.changeByWords(now(), read.changes.join(", "), "en")); return {}; }
    if (p && read) { const said2 = [read.style, ...(read.changes || [])].filter(Boolean).join(", "), then = sk.changeByWords(p, said2, "en"); if (then.did.length) { if (await carry(then, said2)) keep({ words: said2, lang: "en" }); return {}; } }
    if (!p && read?.style) { await remix([o.piece || byId.keys().next().value], read.style, anySeed(), { fresh: true }); return {}; }
    if (b.changed?.did.length) { if (await carry(b.changed, words)) keep(); return {}; }
    say(p ? HINT : t("Name a piece, a feeling or a manner: Für Elise like Satie, Moonlight as deep house, something dark."));
    return { missed: true };
  }
  /** What a model made of a sentence, once for each; null when it has no answer in time, undefined when nobody waits for it any more. */
  const read = new Map();
  let asked = 0;
  async function model(words, p) {
    if (!OWN_PAGES) return null;
    const me = ++asked, key = `${p ? 1 : 0}/${words.toLowerCase()}`;
    if (!read.has(key)) {
      say(t("One moment…"), true);
      const late = new AbortController(), stop = setTimeout(() => late.abort(), 9500);
      signal.addEventListener("abort", () => late.abort(), { once: true });
      const a = await fetch("/api/idea", { method: "POST", headers: { "content-type": "application/json" }, signal: late.signal, body: JSON.stringify({ words: words.slice(0, 300), choices: { styles: sk.STYLE_NAMES, feelings: sk.FEELINGS }, ...(p ? { parts: [...new Set(p.tracks.map((x) => x.role))] } : {}) }) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
      clearTimeout(stop);
      if (me !== asked) return undefined;
      say();
      if (!a?.idea) return null;
      read.set(key, a.idea);
    }
    return read.get(key);
  }

  // ---- saving: the file, its parts, the project, a link
  let rendering = false;
  const down = (blob, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name.replace(/[\\/:*?"<>|]+/g, " ").trim(); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
  async function render(p, told) { return sk.renderProject(p, await st.sounds(), { progress: told }); }
  /** Something that takes a while, one at a time. */
  async function long(words, fn) {
    if (rendering || !now()) return;
    rendering = true; tasks++; say(words, true); working(0);
    try { await fn(working, now()); say(); } catch (e) { fail(e); } finally { rendering = false; tasks--; working(null); }
  }
  const save = () => long(t("Writing the file…"), async (told, p) => { const b = await render(p, told); down(new Blob([sk.toWav(b, { title: p.name, comment: p.credits.join(" ") })], { type: "audio/" + "wav" }), `${p.name}.wav`); });
  const saveParts = () => long(t("Writing every part…"), async (told, p) => {
    const files = [], list = p.tracks.filter((x) => x.clips.length);
    // three at a time: as many as a small computer has room for
    const part = list.map(() => 0), wait = [...list.entries()], sounds = await st.sounds();
    await Promise.all([0, 1, 2].map(async () => {
      for (let n = wait.shift(); n; n = wait.shift()) {
        const [i, x] = n, b = await sk.renderProject(p, sounds, { tracks: [x.id], level: null, atOnce: 1, progress: (v) => { part[i] = v; told(part.reduce((a, y) => a + y, 0) / list.length); } });
        files[i] = [`${String(i + 1).padStart(2, "0")} ${x.name}.wav`, sk.toWav(b)];
      }
    }));
    files.push(["project.json", new TextEncoder().encode(JSON.stringify(p))], ["CREDITS.txt", new TextEncoder().encode(p.credits.join("\n") || t("Written here: no recording in it. It is yours, for anything."))]);
    down(zip(files), `${p.name}.zip`);
  });
  const saveProject = () => { const p = now(); if (p) down(new Blob([JSON.stringify(p)], { type: "application/json" }), `${p.name}.json`); };
  async function openFile(file) {
    let p = null; try { p = JSON.parse(await file.text()); } catch { /* said below */ }
    if (!p || sk.checkProject(p).length) return fail(mine(t("That is not a project this studio can open.")));
    return opened(p, { play: false });
  }
  /** A zip with nothing compressed: sound hardly gets smaller. */
  function zip(files) {
    const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
    const crc = (d) => { let c = ~0; for (let i = 0; i < d.length; i++) c = crcT[(c ^ d[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
    const parts = [], dir = []; let at = 0;
    const head = (sig, l) => { const v = new DataView(new ArrayBuffer(l)); v.setUint32(0, sig, true); return v; };
    for (const [name, d] of files) {
      const n = new TextEncoder().encode(name.replace(/[\\/]/g, " ")), c = crc(d), h = head(0x04034b50, 30), k = head(0x02014b50, 46);
      h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint32(14, c, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, n.length, true);
      k.setUint16(4, 20, true); k.setUint16(6, 20, true); k.setUint16(8, 0x800, true); k.setUint32(16, c, true); k.setUint32(20, d.length, true); k.setUint32(24, d.length, true); k.setUint16(28, n.length, true); k.setUint32(42, at, true);
      parts.push(h, n, d); dir.push(k, n); at += 30 + n.length + d.length;
    }
    const size = dir.reduce((s, x) => s + x.byteLength, 0), z = head(0x06054b50, 22);
    z.setUint16(8, files.length, true); z.setUint16(10, files.length, true); z.setUint32(12, size, true); z.setUint32(16, at, true);
    return new Blob([...parts, ...dir, z], { type: "application/zip" });
  }
  /** A link for what was made: the server keeps the recipe, and whoever opens the link hears it made again. Resolves to the address. */
  async function link() {
    const p = now();
    if (!p) return "";
    if (mineIn(p)) { say(t("A piece made from your own recording cannot have a link: the recording never left this device.")); return ""; }
    say(t("Making a link…"), true);
    try {
      const r = await fetch(new URL("/api/made", location.origin), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ project: p }), signal });
      if (!r.ok) throw r.status === 429 ? mine(t("That is many links for one hour. Try again later.")) : new Error(`made ${r.status}`);
      const to = `${WEB}${HOME}?made=${(await r.json()).id}`;
      say(); return to;
    } catch (e) { fail(e); return ""; }
  }
  /** The piece behind such a link; false when there is none any more. */
  async function openLink(key) {
    const x = await fetch(new URL(`/api/made?id=${key}`, location.origin), { signal }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (signal.aborted) return false;
    if (!x || sk.checkProject(x.project).length) { say(t("That link does not lead to a piece any more.")); return false; }
    return opened(x.project, { play: false, said: t("Somebody made this and sent you the link. Press play, then change anything: it becomes yours.") });
  }
  /** What a record made here says of itself. A kit in it is drums for certain; without one its recording may still have some. */
  const tells = (p) => ({ credits: p.credits, key: p.key, told: { bpm: p.bpm, metre: p.metre, ...(p.tracks.some((x) => x.kit && x.clips.length) ? { drums: true } : {}) } });
  /** Seconds that are written before a made piece is heard, and at a time after that. A record that runs out of it waits for the rest (js/booth.js). */
  const SOON = { first: 12, each: 24 };
  /** What is open here, as a track like any other: on a record in Mix it is heard after a moment, while the rest of it is written. */
  function asTrack() {
    const p = now(); if (!p) return null;
    const [a, two] = madeFrom(p) || [], sounds = (told) => sk.soundsFor(p, makes, told);
    return {
      id: `made-${id}-${hist.past.length}`, ...(a && !two && byId.has(a) ? { of: byId.get(a), style: p.style } : {}), title: p.name, ...tells(p), composer: t("Made here"), seconds: sk.projectSeconds(p), era: "Contemporary", mood: "Deep", genres: ["Electronic"], region: "Anywhere", vibes: p.feeling ? [p.feeling] : byId.get(p.from)?.vibes || [], vocals: false, mine: true,
      async *parts(told = () => {}) { yield* sk.renderAlong(p, await sounds((n, all) => told((0.35 * n) / all)), { ...SOON, progress: (n) => told(0.35 + 0.6 * n) }); },
      /** All of it at once, for whoever makes something new from it. */
      file: { arrayBuffer: async () => new Blob([sk.toWav(await sk.renderProject(p, await sounds()))]).arrayBuffer() },
    };
  }

  // ---- a version for Mix: the same piece in another manner, made while something plays, away from what is open here
  const guests = new WeakMap(); // what was made here and is on a record: read for this, kept nowhere
  async function recordingOf(x) {
    if (!x.file) return x.id;
    const sid = guests.get(x.file) ?? `own:${Date.now().toString(36)}-guest`;
    guests.set(x.file, sid); names.set(sid, x.title);
    if (!held.has(sid)) { const all = x.file.arrayBuffer().then(decoded).then(({ channels, rate, seconds }) => ask("source", { id: sid, channels, rate }, channels.map((c) => c.buffer)).then(() => ({ seconds }))); held.set(sid, { all, parts: new Map() }); all.catch(() => held.delete(sid)); }
    await held.get(sid).all;
    return sid;
  }
  /** A manner as one says it: "tango", "like Satie". */
  const manner = (s) => (sk.STYLES[s].after ? t("like {name}", { name: sk.STYLES[s].after }) : STYLE[s] || s);
  /**
   * `x`, any piece, what was made here or such a version, in another manner, as a record. It is made when it is put
   * on. `also` is what else was said of it: "slower". Null where there is nothing to make it from.
   */
  function version(x, style, also = "") {
    const of = x?.of ?? (byId.has(x?.id) || x?.file ? x : null), how = sk.STYLES[style], seed = anySeed();
    if (!of || !how) return null;
    return {
      id: `as-${of.id}-${seed}`, of, style, title: of.title, composer: of.composer, performer: manner(style), credits: byId.has(of.id) && !of.mine ? sk.creditsFor(of) : [], seconds: of.seconds, key: of.key,
      era: of.era, mood: of.mood, genres: of.genres || [], region: of.region, vibes: [how.mood, ...(of.vibes || []).filter((f) => f !== how.mood)].slice(0, 3), vocals: !!of.vocals && !sk.byHand(style), mine: true,
      /** Its sound, part by part, the first one as soon as it can be heard. `told` hears how far that one is, 0 to 1. */
      async *parts(told = () => {}) {
        told(0.03);
        const sid = await recordingOf(of), h = await heard(sid);
        told(0.1);
        // in the key of its recording: the two are to be heard together
        const make = (again) => sk.remix({ heard: h, style, seed, source: sourceOf(sid), shift: 0, ...again });
        let p = named(make(), of.title);
        const c = also ? sk.changeByWords(p, also, LANG, cat.tracks) : null;
        if (c?.did.length) p = c.again ? sk.retaken(c.project, c.again.roles, c.again.take, make) : c.project;
        const sounds = await sk.soundsFor(p, makes, (n, all) => told(0.1 + (0.35 * n) / all));
        Object.assign(this, tells(p));
        yield* sk.renderAlong(p, sounds, { ...SOON, progress: (n) => told(0.45 + 0.5 * n) });
      },
    };
  }
  const BEATS = ["liquid drum and bass", "dub techno", "broken machines", "deep house", "dubstep", "jungle", "lo-fi beats", "melodic electronica", "night garage", "trip hop"], HANDS = ["slow waltz", "tango", "still choir", "jazz trio", "running lines", "music box", "evening strings", "evening guitar", "slow triplets", "church organ"];
  /** Manners in which `x` could be had, as [style, what one says]: three with a beat, two by hand, others with every `take`; never its own. */
  function manners(x, take = 0) {
    const of = x?.of ?? x;
    if (!of || !(byId.has(of.id) || of.file)) return [];
    const from = [...of.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7), some = (list, n) => { const l = list.filter((s) => s !== x.style && sk.STYLES[s] && !(sk.STYLES[s].after && of.composer?.includes(sk.STYLES[s].after))); return Array.from({ length: n }, (_, k) => l[(from + take * n + k) % l.length]); };
    return [...some(BEATS, 3), ...some(HANDS, 2)].map((s) => [s, manner(s)]);
  }

  // ---- played by hand, and by the microphone
  let tidy = 0.25, mic = null;
  async function record() {
    if (mic) return mic.stop();
    if (!st.state().recording) { quiet(); say(t("Recording: play the pads or keys, turn the knobs. Press again to stop.")); return st.record(); }
    const got = st.stopRecording(), any = got && [got.hits, got.notes, got.moves].some((x) => Object.keys(x).length);
    say(any ? t("Kept. Take it back with undo.") : "");
    if (any) await commit(sk.layDown(now(), got, { grid: tidy }));
  }
  async function sing() {
    if (mic) return mic.stop();
    let stream;
    outLoud(false);
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch { return say(t("The microphone was not allowed.")); }
    const rec = new MediaRecorder(stream), bits = []; let from = 0;
    mic = rec; quiet();
    rec.ondataavailable = (e) => bits.push(e.data);
    rec.onstart = () => { from = st.position(); };
    rec.onstop = async () => {
      mic = null; stream.getTracks().forEach((x) => x.stop()); st.pause(); say(); tell("state");
      try {
        const sid = await voice(new Blob(bits, { type: rec.mimeType }), t("My recording")), { seconds } = await source(sid);
        const late = (stream.getAudioTracks()[0]?.getSettings().latency ?? 0.02) * (now().bpm / 60);
        await commit(sk.addRecording(now(), { source: sid, name: t("My recording"), seconds, at: Math.max(0, from - late) }));
        say(t("There you are. Take it back with undo.")); await st.play(from); // heard at once, from where it began
      } catch (x) { fail(x); }
    };
    if (!st.state().playing) await st.play();
    rec.start(); tell("state");
    say(t("Recording. Use headphones, or the music is recorded too."));
  }

  st.subscribe(() => { const m = st.state().making; if (m && !rendering) work = 0.2 + (0.8 * m.done) / (m.of || 1); else if (!m && !tasks) work = null; tell("state"); });
  signal.addEventListener("abort", () => { mic?.stop(); clearTimeout(saveTimer); keep(); st.close(); worker?.terminate(); });
  return {
    wake,
    st, STYLE, PART, PLAY, DRUM, sectionName, inside, on: (f) => { ears.add(f); return () => ears.delete(f); },
    now, commit, undo, redo, can, said: () => said, talk: () => talk, say, work: () => work, busy: () => work != null, fail, mine,
    remix, invent, write, surprise, restyle, another, retake, easyFor, sentence, opened, heard, source, titleOf, madeFrom, allIn, peaks,
    awake, kept, openKept, save, saveParts, saveProject, openFile, link, openLink, asTrack, version, manners, styleNames,
    record, sing, singing: () => !!mic, tidy: (v) => { tidy = v; }, anySeed,
    has: () => !!now(), playing: () => st.state().playing, pause: () => { if (st.state().playing) st.pause(); },
  };
};
