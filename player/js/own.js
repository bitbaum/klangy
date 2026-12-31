// Somebody's own music: files they add once and have from then on. The files stay in this browser's storage and go nowhere.
// A file has its name and its picture at once, from its tags. What it sounds like is heard in it in the background, one file
// after the other, and put on the scale of the catalogue; from then on it is a piece like any other, and what fits what counts
// it in, in Mix, in Make and on All music. Only how it feels is not claimed: nobody has said it. How a file is read, heard and
// measured is @bitbaum/soundkit's (readTags, mapMp3, hear, measure, soundOf).
window.KlangyOwn = function own({ sk, cat, scale }) {
  const RATE = 22050, STRETCH = 30 * RATE; // for the ear half the samples will do; so much is decoded at a time
  const LONGEST = 15 * 60; // seconds: what fits onto a record
  const ears = new Set(), tell = (what, id) => ears.forEach((fn) => fn(what, id)); // "list": pieces came or went; "heard": more is known of one; "says": the line changed

  // ---- what there is
  /** Every piece, the catalogue's and theirs: all of the app looks here. */
  const byId = new Map(cat.tracks.map((x) => [x.id, x]));
  const rows = new Map(), files = new Map(), known = new Map(), urls = new Map(); // by id: what is kept of a file, the file, what was heard in it, its address on this page
  let list = [], all = cat, only = { ...cat, tracks: [] };
  /** What the app sees of a file. It stays the same object, whatever else is found out. */
  function track(r) {
    const x = byId.get(r.id) || { id: r.id, own: true, mine: true, vibes: [], instruments: [] };
    byId.set(r.id, x);
    return Object.assign(x, { title: r.title, composer: r.artist || "", album: r.album || "", genres: r.genres || [], seconds: r.seconds || 0, sound: r.sound, cover: r.cover, tint: r.tint, state: r.state });
  }
  /** The last ones added stand first, and what came together as it was in its folder. */
  function arrange() {
    const here = [...rows.values()].filter((r) => !r.gone).sort((a, b) => b.added - a.added || a.nth - b.nth), ids = new Set(here.map((r) => r.id));
    for (const x of list) if (!ids.has(x.id)) byId.delete(x.id);
    list = here.map(track);
    // the search keeps what it knows by catalogue: a new one only where the pieces are others
    only = { ...cat, tracks: list }; all = list.length ? { ...cat, tracks: [...cat.tracks, ...list] } : cat;
    tell("list");
  }

  // ---- what is kept: in `tracks` what a list needs, in `files` the files, in `heard` what is needed once a piece is on
  const db = new Promise((ok) => {
    try {
      const r = indexedDB.open("klangy-music", 1);
      r.onupgradeneeded = () => { for (const s of ["tracks", "files", "heard"]) r.result.createObjectStore(s, { keyPath: "id" }); };
      r.onsuccess = () => ok(r.result); r.onerror = () => ok(null);
    } catch { ok(null); }
  });
  /** Asks the storage. Undefined where there is none, or no room in it. */
  const ask = async (store, mode, fn) => { const d = await db; if (!d) return undefined; return new Promise((ok) => { try { const tx = d.transaction(store, mode), r = fn(tx.objectStore(store)); tx.oncomplete = () => ok(mode === "readonly" ? r.result : true); tx.onerror = tx.onabort = () => ok(undefined); } catch { ok(undefined); } }); };
  const read = (store, id) => ask(store, "readonly", (s) => (id === undefined ? s.getAll() : s.get(id))), write = (store, what) => ask(store, "readwrite", (s) => s.put(what));
  // another tab adds and takes away as well
  const others = window.BroadcastChannel ? new BroadcastChannel("klangy-music") : null;
  if (others) others.onmessage = async ({ data: id }) => {
    const [r, f] = await Promise.all([read("tracks", id), read("files", id)]);
    if (!r === !rows.has(id) && !!r?.gone === !!rows.get(id)?.gone && r) { rows.set(id, r); known.delete(id); track(r); return tell("heard", id); }
    if (r && f) { rows.set(id, r); files.set(id, f.file); } else if (!rows.get(id)?.fleeting) rows.delete(id);
    arrange();
  };
  /** `fleeting` is one that is not kept, or not yet. */
  const save = async (r) => { if (!r.fleeting && (await write("tracks", r))) others?.postMessage(r.id); };
  async function load() {
    const [had, held] = await Promise.all([read("tracks"), read("files")]);
    for (const { id, file } of held || []) files.set(id, file);
    for (const r of had || []) if (files.has(r.id)) rows.set(r.id, r);
    if (!rows.size) return;
    arrange(); await purge();
    setTimeout(work, 3000); // first the page
  }

  // ---- adding
  const SOUND = /\.(mp3|m4a|aac|ogg|oga|opus|wav|wave|flac|aiff?|weba)$/i, FACE = /^(cover|folder|front)\.(jpe?g|png)$/i;
  const folderOf = (f) => (f.webkitRelativePath || f.name).split("/").slice(0, -1).join("/");
  /** The same file is the same piece, whatever it is called and on whichever device: its size, and what is in the middle of it. */
  async function idOf(file) {
    const a = Math.max(0, Math.floor(file.size / 2) - 32768), some = await file.slice(a, a + 65536).arrayBuffer(), sum = new Uint8Array(await crypto.subtle.digest("SHA-1", some));
    return `own:${file.size.toString(36)}-${[...sum.subarray(0, 8)].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
  }
  /** Two hues of a picture, in degrees: what there is most of, and what there is most of beside that. Null for one without colour. */
  function hues(px) {
    const BINS = 24, all = new Float32Array(BINS);
    let sum = 0;
    for (let k = 0; k < px.length; k += 4) {
      // OKLab: as far apart as the eye sees them
      const [r, g, b] = [0, 1, 2].map((c) => (px[k + c] / 255) ** 2.2), l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0514 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
      const x = 1.978 * l - 2.4286 * m + 0.4506 * s, y = 0.0259 * l + 0.7828 * m - 0.8087 * s, strong = Math.hypot(x, y);
      all[Math.floor((((Math.atan2(y, x) / (2 * Math.PI)) + 1) % 1) * BINS) % BINS] += strong; sum += strong;
    }
    if (sum / (px.length / 4) < 0.02) return null;
    const near = Array.from(all, (v, i) => v + 0.5 * (all[(i + 1) % BINS] + all[(i + BINS - 1) % BINS])), best = near.indexOf(Math.max(...near));
    const beside = near.map((v, i) => (Math.min(Math.abs(i - best), BINS - Math.abs(i - best)) > 3 ? v : 0)), next = beside.indexOf(Math.max(...beside)), deg = (i) => Math.round(((i + 0.5) * 360) / BINS);
    return [deg(best), beside[next] > 0.2 * near[best] ? deg(next) : (deg(best) + 40) % 360];
  }
  /** Its picture, small for a list and larger for a record, and what colours it has. */
  async function pictured(blob) {
    const whole = await createImageBitmap(blob), k = Math.min(whole.width, whole.height);
    const side = (n) => { const c = document.createElement("canvas"); c.width = c.height = n; c.getContext("2d").drawImage(whole, (whole.width - k) / 2, (whole.height - k) / 2, k, k, 0, 0, n, n); return c; };
    return { cover: side(120).toDataURL("image/jpeg", 0.8), tint: hues(side(24).getContext("2d").getImageData(0, 0, 24, 24).data), picture: await new Promise((ok) => side(Math.min(512, k)).toBlob(ok, "image/jpeg", 0.85)) };
  }
  async function take(file, face, added, nth) {
    const id = await idOf(file), was = rows.get(id);
    if (was && !was.gone) return { was: true, x: byId.get(id) };
    if (was) { Object.assign(was, { gone: 0, added, nth }); void save(was); return { x: track(was) }; } // it was taken away a moment ago
    const tags = { ...sk.nameOfFile(file.name), ...(await sk.readTags(file.size, async (a, z) => new Uint8Array(await file.slice(a, z).arrayBuffer()))) };
    const from = tags.picture ? new Blob([tags.picture.bytes], { type: tags.picture.type }) : face, art = from ? await pictured(from).catch(() => null) : null;
    const r = { id, fleeting: true, name: file.name, size: file.size, added, nth, title: tags.title, artist: tags.artist, album: tags.album, genres: tags.genre ? sk.readWish(tags.genre, cat).must.genre || [] : [], key: tags.key, ...(art && { cover: art.cover, tint: art.tint }) };
    rows.set(id, r); files.set(id, file);
    if (art) bigOf(track(r), art.picture);
    // from here on it can be played; that it is kept takes a moment longer
    keeping = keeping.then(async () => {
      if (!(await write("files", { id, file }))) return;
      if (art) await write("heard", { id, picture: art.picture });
      delete r.fleeting;
      await save(r);
      const ours = await read("files", id); // from now on the copy that was made: a stick may be pulled out
      if (ours) files.set(id, ours.file);
    });
    kept.set(id, keeping);
    return { x: track(r) };
  }
  let keeping = Promise.resolve(), reading = 0, lasting = false;
  const kept = new Map(); // by id: done when it is kept
  const bigOf = (x, picture) => { if (picture && !x.big) { x.big = URL.createObjectURL(picture); tell("heard", x.id); } };
  /** Takes files in, a whole folder if need be. Gives their pieces in the order of the files, those that were here already among them. */
  async function add(given) {
    const those = [...given], sounds = those.filter((f) => SOUND.test(f.name) || /^audio\//.test(f.type)).sort((a, b) => (a.webkitRelativePath || a.name).localeCompare(b.webkitRelativePath || b.name, undefined, { numeric: true }));
    // a record bought as a folder has its picture beside the files
    const faces = new Map(those.filter((f) => FACE.test(f.name)).map((f) => [folderOf(f), f])), out = [], added = Date.now();
    if (!sounds.length) { say(those.length ? t("There is no music in that.") : ""); return []; }
    if (!lasting) { lasting = true; navigator.storage?.persist?.().catch(() => {}); } // so that the browser does not clear it when it needs room
    let next = 0, came = 0, shown = 0;
    reading += sounds.length;
    await Promise.all(Array.from({ length: 4 }, async () => {
      for (let nth; (nth = next++) < sounds.length; reading--) {
        const got = await take(sounds[nth], faces.get(folderOf(sounds[nth])), added, nth).catch(() => null);
        if (!got) continue;
        out[nth] = got.x; came += got.was ? 0 : 1;
        if (performance.now() - shown > 300) { shown = performance.now(); arrange(); tell("says"); }
      }
    }));
    arrange();
    const here = out.filter(Boolean), twice = here.length - came;
    say([came ? t("{n, plural, one {# piece is here now.} other {# pieces are here now.}}", { n: came }) : "", twice ? t("{n, plural, one {# was here already.} other {# were here already.}}", { n: twice }) : "", here.length < sounds.length ? t("{n, plural, one {# file could not be read.} other {# files could not be read.}}", { n: sounds.length - here.length }) : ""].filter(Boolean).join(" "));
    void keeping.then(() => { const n = here.filter((x) => rows.get(x.id)?.fleeting).length; if (n) say(t("{n, plural, one {There is no room on this device to keep one of them: it is here until you close the page.} other {There is no room on this device to keep # of them: they are here until you close the page.}}", { n })); });
    void work();
    return here;
  }
  /** The files of a drop, those in folders too. To be asked while the drop happens: afterwards the browser has forgotten them. */
  function dropped(transfer) {
    const roots = [...(transfer?.items || [])].map((i) => i.webkitGetAsEntry?.()).filter(Boolean), flat = [...(transfer?.files || [])];
    if (!roots.some((e) => e.isDirectory)) return Promise.resolve(flat);
    const open = async (e, path) => {
      if (e.isFile) { const f = await new Promise((ok) => e.file(ok, () => ok(null))); if (f && path) Object.defineProperty(f, "webkitRelativePath", { value: path + f.name }); return f ? [f] : []; }
      const reader = e.createReader(), all = [];
      for (let some; (some = await new Promise((ok) => reader.readEntries(ok, () => ok([])))).length; ) all.push(...some); // it gives a hundred at a time
      return (await Promise.all(all.map((x) => open(x, `${path}${e.name}/`)))).flat();
    };
    return Promise.all(roots.map((e) => open(e, ""))).then((l) => l.flat());
  }

  // ---- hearing what is in them, away from the page (js/studio-worker.js, `learn`). One thread goes through all of them; a second one
  // is for the piece somebody has just put on
  const threads = [0, 1].map(() => helper("js/studio-worker.js")), hearing = new Map(), tried = new Set();
  let working = false, done = 0;
  const needs = (r) => r && !r.gone && !r.sound && !r.state && !tried.has(r.id);
  /** How long a file is that has no map, before it is unpacked: three hours would not fit into the memory. */
  const secondsOf = (r) => new Promise((ok) => { const a = new Audio(); a.preload = "metadata"; a.onloadedmetadata = () => ok(a.duration); a.onerror = () => ok(r.size > 200e6 ? Infinity : 0); a.src = urlOf(r.id); });
  /** All of it as one channel for the ear, and the seconds in which its drums are looked for as they are. */
  async function soundIn(bytes, map, seconds) {
    const low = new OfflineAudioContext(1, 1, RATE), high = new OfflineAudioContext(2, 1, 44100), two = (b) => [0, b.numberOfChannels > 1 ? 1 : 0].map((c) => b.getChannelData(c));
    if (!map) {
      const [l, r] = two(await high.decodeAudioData(bytes)), mono = new Float32Array(l.length >> 1);
      for (let k = 0; k < mono.length; k++) mono[k] = (l[2 * k] + l[2 * k + 1] + r[2 * k] + r[2 * k + 1]) / 4;
      return [mono, sk.drumsAt(l.length / 44100).map(([a, z]) => [l, r].map((c) => c.slice(Math.round(a * 44100), Math.round(z * 44100))))];
    }
    const all = new Uint8Array(bytes), total = Math.floor(seconds * RATE), mono = new Float32Array(total), parts = [];
    const stretch = async (ctx, from, to) => { const cut = sk.cutMp3(map, ctx.sampleRate, from, to); return two(await ctx.decodeAudioData(sk.mp3Of(map, cut, all.subarray(...cut.bytes)))).map((c) => c.slice(cut.skip, cut.skip + to - from)); };
    for (let from = 0; from < total; from += STRETCH) { const [l, r] = await stretch(low, from, Math.min(total, from + STRETCH)); for (let k = 0; k < l.length; k++) mono[from + k] = (l[k] + r[k]) / 2; }
    for (const [a, z] of sk.drumsAt(seconds)) parts.push(await stretch(high, Math.round(a * 44100), Math.round(z * 44100)));
    return [mono, parts];
  }
  /** What one channel sounds like. `told`: what is known of it already, because it was made here. Gives { heard, sound, rim }, or null. */
  const learn = async (thread, more, move) => { const out = await threads[thread]({ job: "learn", scale, ...more }, move); return out && { ...out, packed: out.heard, heard: sk.unpackHeard(out.heard) }; };
  async function hearNow(r, thread) {
    const first = r.fleeting ? null : await read("tracks", r.id);
    if (first?.sound) return Object.assign(r, first); // another tab was first
    const bytes = await files.get(r.id).arrayBuffer(), map = sk.mapMp3(new Uint8Array(bytes)), seconds = map ? sk.mp3Seconds(map) : await secondsOf(r);
    if (seconds > LONGEST) return Object.assign(r, { seconds: Number.isFinite(seconds) ? seconds : 0, state: "long" });
    let sound;
    try { sound = await soundIn(bytes, map, seconds); } catch { return Object.assign(r, { seconds, state: "unreadable" }); }
    const [mono, parts] = sound, out = await learn(thread, { channels: [mono], rate: RATE, parts, key: r.key && sk.writtenKey(r.key) }, [mono.buffer, ...parts.flat().map((c) => c.buffer)]);
    if (!out) { tried.add(r.id); return; } // no memory for it now: with the next visit
    Object.assign(r, { seconds: map ? seconds : out.heard.seconds, sound: out.sound, rim: out.rim });
    remember(r.id, Promise.resolve({ heard: out.heard, map, rim: out.rim }));
    await kept.get(r.id);
    if (!r.fleeting) await write("heard", { ...(await read("heard", r.id)), id: r.id, heard: out.packed, ...(map && { map: sk.packMp3(map) }) });
  }
  function listen(id, thread = 0) {
    let p = hearing.get(id);
    if (!p) {
      const r = rows.get(id);
      if (!needs(r)) return Promise.resolve();
      p = hearNow(r, thread).catch(() => { tried.add(id); }).then(async () => {
        hearing.delete(id);
        if (!r.gone) { track(r); await kept.get(id); if (rows.has(id)) await save(r); }
        tell("heard", id);
      });
      hearing.set(id, p); tell("says");
    }
    return p;
  }
  /** Goes through all that nobody has listened to yet. A small device has a rest after every piece. */
  async function work() {
    if (working) return;
    working = true;
    for (let x; (x = list.find((y) => needs(rows.get(y.id)) && !hearing.has(y.id))); done++) {
      const since = performance.now();
      await listen(x.id);
      if ((navigator.hardwareConcurrency || 4) <= 4) await new Promise((ok) => setTimeout(ok, performance.now() - since));
    }
    working = false; done = 0; tell("says");
  }

  // ---- what the rest of the app asks for
  const remember = (id, p) => { known.delete(id); known.set(id, p); for (const k of known.keys()) if (known.size > 24) known.delete(k); return p; };
  /** `{ heard, map, rim }` of one of them, as js/flow.js has it of the catalogue; `heard` is null until somebody listened. Null for what is not here. */
  function about(id) {
    if (known.has(id)) return known.get(id);
    const r = rows.get(id);
    if (!r) return Promise.resolve(null);
    return remember(id, (async () => {
      const h = await read("heard", id);
      if (byId.has(id)) bigOf(byId.get(id), h?.picture);
      if (h?.heard) return { heard: sk.unpackHeard(h.heard), map: h.map ? sk.unpackMp3(h.map) : null, rim: r.rim };
      return { heard: null, map: sk.mapMp3(new Uint8Array(await files.get(id).arrayBuffer())), rim: null };
    })().catch(() => { known.delete(id); return null; }));
  }
  /** Why it cannot go onto a record, or "": three hours of music would not fit into the memory, and nobody may have looked yet. */
  async function whyNot(id) {
    const r = rows.get(id);
    if (!r.state && !r.seconds) {
      const map = (await about(id))?.map, seconds = map ? sk.mp3Seconds(map) : await secondsOf(r);
      if (seconds > LONGEST) { Object.assign(r, { seconds: Number.isFinite(seconds) ? seconds : 0, state: "long" }); track(r); void save(r); }
    }
    return r.state ? why(byId.get(id) || track(r)) : "";
  }
  /** What is heard in it. Nobody has listened to it yet: then now, before all the others. */
  const heard = async (id) => (await about(id))?.heard ?? (await listen(id, 1), (await about(id))?.heard ?? null);
  /** What js/studio.js found out besides, the tune, stays with it. */
  async function learnt(id, h) { const a = await about(id), had = await read("heard", id); remember(id, Promise.resolve({ ...a, heard: h })); if (had?.heard) await write("heard", { ...had, heard: sk.packHeard(h) }); }
  const urlOf = (id) => { if (!urls.has(id)) urls.set(id, URL.createObjectURL(files.get(id))); return urls.get(id); };

  // ---- taking away. At first a piece is only hidden, so that it can come back; its file goes a little later. What something
  // in Make was made from stays, hidden, for as long as that is there
  let last = [];
  function remove(ids) {
    const now = Date.now(), those = ids.map((id) => rows.get(id)).filter((r) => r && !r.gone);
    if (!those.length) return;
    those.forEach((r) => { r.gone = now; void save(r); });
    last = those; arrange();
    say(those.length === 1 ? t("{title} is gone from here.", { title: those[0].title }) : t("{n} pieces are gone from here.", { n: those.length }));
    setTimeout(purge, 21000);
  }
  function undo() { last.forEach((r) => { r.gone = 0; rows.set(r.id, r); void save(r); }); last = []; arrange(); say(t("Taken back.")); void work(); }
  async function purge() {
    for (const r of [...rows.values()]) if (r.gone && !r.used && Date.now() - r.gone > 20000) {
      if (last.includes(r)) last = [];
      for (const s of ["tracks", "files", "heard"]) await ask(s, "readwrite", (o) => o.delete(r.id));
      if (urls.has(r.id)) URL.revokeObjectURL(urls.get(r.id));
      for (const m of [rows, files, known, urls, kept]) m.delete(r.id);
      others?.postMessage(r.id);
    }
  }
  /** Something in Make is made from it. */
  const use = (id) => { const r = rows.get(id); if (r && !r.used) { r.used = true; void save(r); } };

  // ---- how it is told and shown, the same in every place that has it
  let words = "", wordsAt = -1e9;
  function say(s) { words = s; wordsAt = performance.now(); tell("says"); setTimeout(() => tell("says"), 9100); }
  const inBytes = (n) => new Intl.NumberFormat(LANG, { style: "unit", unit: n < 1e9 ? "megabyte" : "gigabyte", maximumFractionDigits: n < 1e9 ? 0 : 1 }).format(n < 1e9 ? Math.max(1, n / 1e6) : n / 1e9);
  /** One line: what has just happened, how far the listening is, or what there is. */
  function says() {
    if (words && performance.now() - wordsAt < 9000) return words;
    if (reading > 0) return t("Reading {n, plural, one {# file} other {# files}}…", { n: reading });
    const left = list.filter((x) => needs(rows.get(x.id))).length;
    if (left) return t("DJoyride is listening to them: {n} of {all}.", { n: done + 1, all: done + left });
    return list.length ? t("{n, plural, one {# piece} other {# pieces}}, {size} on this device.", { n: list.length, size: inBytes([...rows.values()].reduce((n, r) => n + (r.gone ? 0 : r.size), 0)) }) : "";
  }
  /** Why one of them cannot be offered: nobody has listened to it yet, or it cannot be put on. Empty where nothing is in the way. */
  const why = (x) => (!x.own || x.sound ? "" : x.state === "long" ? t("too long for a record, it plays on Listen") : x.state === "unreadable" ? t("this browser cannot read it") : hearing.has(x.id) ? t("DJoyride is listening to it") : t("DJoyride listens to it in a moment"));
  // a phone has no folders to choose from
  const folders = "webkitdirectory" in HTMLInputElement.prototype && matchMedia("(hover: hover)").matches;
  /** What adds music. `more`: other kinds of files that place takes. */
  const picks = (label, how) => `<label class="btn small own-in">${esc(label)}<input type="file" ${how} class="sr" data-own></label>`;
  const addHtml = (more = "") => `<div class="own-add">${picks(t("Add music"), `accept="audio/*,.mp3,.m4a,.flac,.ogg,.opus,.wav${more}" multiple`)}${folders ? picks(t("Add a folder"), "webkitdirectory") : ""}</div>`;
  const PLACES = [["https://bandcamp.com/", "Bandcamp", t("You buy it from the people who made it, and the files are yours.")], ["https://freemusicarchive.org/", "Free Music Archive", t("Free to download, and each piece says what may be done with it.")],
    ["https://dig.ccmixter.org/", "ccMixter", t("Free music made for mixing, and voices without music.")], ["https://archive.org/details/netlabels", "Internet Archive", t("Free records from small electronic labels.")]];
  const whereHtml = () => `<p class="pk-note">${esc(t("Music you bought as files, downloaded or copied from a CD. What Spotify or Apple Music streams is locked and plays only there."))}</p><ul class="own-places">${PLACES.map(([href, name, what]) => `<li><a href="${href}" target="_blank" rel="noopener">${esc(name)}</a> <span>${esc(what)}</span></li>`).join("")}</ul>`;

  const ready = new Promise((ok) => setTimeout(() => load().then(ok, ok), 0));
  return {
    ready, byId, tracks: () => list, all: () => all, only: () => only, has: (id) => rows.has(id), file: (id) => files.get(id),
    add, dropped, remove, undo, undoable: () => last.length > 0 && performance.now() - wordsAt < 9000, use,
    about, heard, learnt, whyNot, listenTo: (mono, rate, told) => learn(1, { channels: [mono], rate, told }, [mono.buffer]), url: (x) => urlOf(x.id),
    says, why, addHtml, whereHtml, on: (fn) => { ears.add(fn); return () => ears.delete(fn); },
  };
};
