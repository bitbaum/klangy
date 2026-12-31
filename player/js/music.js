// The player: one for the whole app, playing only when asked. The catalogue is data (data/music.json: each piece with its
// licence, source, mood, genres, region, era and whether anyone sings); the queue, the seed of the day and the player are
// @bitbaum/soundkit (js/vendor/soundkit.js). This file owns the odds: the hour, the weather over the visitor's sky and the
// season tilt the draw toward a mood, and what somebody likes tilts it toward that. What is seen is js/music-page.js.
// Licences and sources: audio/CREDITS.txt, written from the catalogue.
// what a mood, a feeling, a genre, a region or an instrument is called on the page (the names in data/music.json are the data's)
const MUSIC_WORD = { Night: t("Night"), Rain: t("Rain"), Morning: t("Morning"), Deep: t("Deep"), Classical: t("Classical"), Ambient: t("Ambient"),
  Piano: t("Piano"), Opera: t("Opera"), Choral: t("Choral"), Electronic: t("Electronic"), "Early music": t("Early music"), World: t("World"),
  Techno: t("Techno"), House: t("House"), "Drum & Bass": t("Drum & Bass"), Dubstep: t("Dubstep"), IDM: t("IDM"),
  Europe: t("Europe"), "Eastern Europe": t("Eastern Europe"), Caucasus: t("Caucasus"), "Middle East": t("Middle East"), "North Africa": t("North Africa"),
  "Sub-Saharan Africa": t("Sub-Saharan Africa"), "Central Asia": t("Central Asia"), "South Asia": t("South Asia"), "East Asia": t("East Asia"),
  "Southeast Asia": t("Southeast Asia"), "North America": t("North America"), "Latin America": t("Latin America"), Caribbean: t("Caribbean"), Oceania: t("Oceania"),
  Passionate: t("Passionate"), Psychedelic: t("Psychedelic"), Dreamlike: t("Dreamlike"), Melancholic: t("Melancholic"), Tender: t("Tender"), Serene: t("Serene"), Sacred: t("Sacred"), Vast: t("Vast"), Dark: t("Dark"), Playful: t("Playful"),
  Medieval: t("Medieval"), Renaissance: t("Renaissance"), Baroque: t("Baroque"), Romantic: t("Romantic"), Modern: t("Modern"), Contemporary: t("Contemporary"), Traditional: t("Traditional"),
  piano: t("piano"), synthesizer: t("synthesizer"), orchestra: t("orchestra"), choir: t("choir"), "string orchestra": t("string orchestra"), "string quartet": t("string quartet"), cello: t("cello"), voice: t("voice"), harp: t("harp"), organ: t("organ"), harpsichord: t("harpsichord"), celesta: t("celesta"), "wind band": t("wind band"), guqin: t("guqin"), erhu: t("erhu"), duduk: t("duduk"), viola: t("viola"), "bamboo flute": t("bamboo flute"), violin: t("violin"), sarod: t("sarod"), sitar: t("sitar"), veena: t("veena"), gamelan: t("gamelan"), "bamboo xylophone": t("bamboo xylophone"), setar: t("setar"), "low whistle": t("low whistle"), qin: t("qin"), shakuhachi: t("shakuhachi"), koto: t("koto"), kora: t("kora") };
/** What somebody named and is not here ("jazz", "Burial"), within a sentence: a German noun has its capital. */
const notHere = (names) => names.map((n) => (LANG === "de" ? n.charAt(0).toUpperCase() + n.slice(1) : n)).join(COMMA);

// The next piece is drawn by weighted chance with a seed of the day, so the draw is the same for everyone today; nothing
// repeats until everything has played. A piece chosen by hand sticks (then the list goes on in order) until "Surprise me".
// The piece and the second it had reached come back after a reload, from sessionStorage.
(function music() {
  let P = null, sk = null, cat = null, scale = null; // the player, the package, the catalogue and what is little and much in it, once they have arrived

  // ---- the odds (the app's; soundkit only multiplies them)
  function context() {
    const d = siteMoment().date, place = guessPlace(), alt = phaseAt(d, place).sunAlt;
    const time = alt < -6 ? "night" : alt < 14 ? (d.getHours() < 13 ? "morning" : "evening") : "day", m = (d.getMonth() + (place.lat < 0 ? 6 : 0)) % 12;
    return { time, season: m === 11 || m < 2 ? "winter" : m < 5 ? "spring" : m < 8 ? "summer" : "autumn" };
  }
  const weigh = (tk, c) => KlangyOdds(tk.mood, c); // js/odds.js
  // the quiet reason, in a few words, naming only what tilted the odds toward this piece
  function reason(tk, c) {
    if (tk.mood === "Night" && (c.time === "night" || c.time === "evening")) return c.season === "winter" ? t("for a winter night") : c.time === "night" ? t("for the night") : t("for the evening");
    if (tk.mood === "Deep" && c.time === "night") return t("for the deep of the night");
    if (tk.mood === "Morning" && (c.time === "morning" || c.time === "day")) {
      if (c.time === "day") return t("for the day");
      return { spring: t("for a spring morning"), summer: t("for a summer morning"), autumn: t("for an autumn morning"), winter: t("for a winter morning") }[c.season] || t("in the morning");
    }
    return t("by chance");
  }

  const word = (w) => MUSIC_WORD[w] || w;
  const clock = (s) => { s = Math.max(0, Math.round(s || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  const RIGHTS_LABEL = { pd: t("Public domain"), cc0: t("Public domain dedication"), by: t("Free with attribution"), "by-sa": t("Free with share-alike") };
  const licence = (tk) => { const p = sk.parseLicence(tk.licence.id); return `<a href="${esc(sk.licenceUrl(tk.licence))}">${esc(RIGHTS_LABEL[p.family] || p.label)}</a>`; };

  // M plays or pauses, N skips and the arrows move ten seconds, unless somebody is typing. Over the records and in the
  // studio the arrows belong to what is there.
  document.addEventListener("keydown", (e) => {
    if (!P || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.("input, textarea, select, [contenteditable]")) return;
    const k = e.key.toLowerCase(), by = { arrowleft: -10, arrowright: 10 }[k];
    if (k === "m") { e.preventDefault(); P.toggle(); }
    else if (k === "n" && P.started()) { e.preventDefault(); P.next(); }
    else if (by && P.started() && !["decks", "make"].includes($("#ma")?.dataset.now)) { e.preventDefault(); P.seek(P.position() + by); }
  });

  const store = (name) => { try { return window[name]; } catch { return null; } };
  let resolveReady;
  window.KlangySound = { ready: new Promise((r) => { resolveReady = r; }) };
  function start() {
    const session = store("sessionStorage"), local = store("localStorage");
    // the moment is read once per draw, not once per piece weighed
    let ctx = null, ctxAt = 0;
    const now = () => { const n = performance.now(); if (!ctx || n - ctxAt > 1000) { ctx = context(); ctxAt = n; } return ctx; };
    const audio = new Audio();
    audio.crossOrigin = "anonymous";
    const own = window.KlangyOwn({ sk, cat, scale });
    // what this listener likes: learned from what is played, kept in this browser, sent nowhere
    const taste = sk.tasteStore(local, "klangy:taste"), rec = sk.recommender(cat.tracks);
    let odds = null, oddsAt = -1;
    const likes = (tk) => { const n = performance.now(); if (!odds || n - oddsAt > 1000) { const q = P?.queue(); odds = rec.odds(taste.all(), { liked: q?.liked, hidden: q?.hidden }); oddsAt = n; } return odds(tk); };
    P = sk.createPlayer({
      catalogue: cat, audio, key: "klangy", session, local,
      fadeMs: 250, // a press is heard at once; each recording has its own way in and out
      src: (tk) => (tk.own ? own.url(tk) : `audio/${tk.id}.mp3`),
      now: () => siteMoment().date,
      weight: (tk) => weigh(tk, now()) * likes(tk),
      reason: (tk) => reason(tk, now()),
      // after a piece picked by hand comes the next one in the list as it stands on the page (js/library.js sorts it)
      order: () => window.KlangyOrder?.() || cat.tracks.map((x) => x.id),
    });
    // a narrowing kept from the time when the site's small player had filters: nothing here could show it or lift it
    if (sk.isNarrowed(P.selection())) P.setSelection({});
    P.cue(); // what the first press will play has its name on the button before it
    // somebody's own pieces come a moment later: they can be picked and stand in a set, and never come by chance
    own.on((what) => { if (what === "list") P.also(own.tracks()); });
    const aside = { is: () => false }; // the page says when what plays is a set to fall asleep to (js/sleep.js)
    resolveReady({ P, sk, cat, own, audio, word, licence, clock, taste, rec, aside, moment: (tk) => weigh(tk, now()), hour: () => now().time });
    // a piece counts when it is left: how much of it was really heard, jumps not included
    let on = null;
    const listen = (e) => {
      const tk = P.track(), at = P.position();
      if (on && on.id !== tk.id) { if (!on.told) tell(); on = null; }
      on ??= { id: tk.id, of: tk.seconds || P.duration(), heard: 0, at, chosen: P.queue().manual && !P.list().length };
      if (aside.is()) on.aside = true; // at any moment of it: the last piece of such a night ends after the night has
      if (e === "time") { const d = at - on.at; if (d > 0 && d < 1.5) on.heard += d; on.at = at; }
    };
    const tell = () => { taste.played(on.id, { heard: on.heard, of: on.of, chosen: on.chosen && on.heard >= 5, day: sk.dayNumber(siteMoment().date), aside: !!on.aside }); on.told = true; };
    addEventListener("pagehide", () => { if (on && !on.told && on.heard > 0.7 * on.of) tell(); });
    P.subscribe(listen);
    if ("mediaSession" in navigator) {
      const S = navigator.mediaSession, art = ["180", "512"].map((n) => ({ src: new URL(`img/icon-${n}.png`, document.baseURI).href, sizes: `${n}x${n}`, type: "image/png" }));
      const tell2 = () => { const tk = P.track(); S.metadata = new MediaMetadata({ title: tk.title, artist: tk.composer, album: tk.performer || tk.album || "", artwork: tk.cover ? [{ src: tk.big || tk.cover, type: "image/jpeg" }] : art }); };
      P.subscribe((e) => { if (e !== "time") tell2(); }); tell2();
      const keys = { play: () => P.play(), pause: () => audio.pause(), nexttrack: () => P.next(true), previoustrack: () => P.previous(), seekto: (d) => P.seek(d.seekTime) };
      for (const [k, fn] of Object.entries(keys)) try { S.setActionHandler(k, fn); } catch { /* older browsers */ }
    }
    addEventListener("pagehide", () => P.save());
    // a hard load in the middle of a piece: go on from where it was, if the browser lets us without a tap
    if (P.wasPlaying()) P.play();
  }
  // The engine reads a sentence by word lists, and has them for five languages (sk.LANGS). On a page in another one, Russian or
  // Japanese, what the page itself offers to press is read as the English it was written in (sk.writtenBy); whatever else
  // somebody says there, a model reads (js/music-page.js: helping). One place for it: every reading starts with the words.
  function heardHere(kit) {
    if (kit.hasWords(LANG)) return kit;
    const source = kit.writtenBy(self.MSG || {}), here = {};
    for (const [name, value] of Object.entries(kit)) here[name] = typeof value === "function" && !/^[A-Z]/.test(name) ? (first, ...rest) => value(typeof first === "string" ? source(first) : first, ...rest) : value;
    return here;
  }
  Promise.all([
    import(new URL("js/vendor/soundkit.js", document.baseURI).href),
    fetch(new URL("data/music.json", document.baseURI)).then((r) => { if (!r.ok) throw new Error(`data/music.json: ${r.status}`); return r.json(); }),
    // the measurements make sets and likeness better; the music plays without them
    fetch(new URL("data/music-sound.json", document.baseURI)).then((r) => r.ok ? r.json() : null).catch(() => null),
  ]).then(([kit, data, sound]) => { sk = heardHere(kit); cat = sk.defineCatalogue(data); if (sound) cat = sk.withSound(cat, sound.tracks); scale = sound?.scale ?? null; start(); }).catch((e) => window.reportError?.(e));
})();
