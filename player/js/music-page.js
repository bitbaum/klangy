// The player (index.html), an app in one window. The desktop runs this same page in its own window of Tlonix, from its own disk.
// What is heard here is the one player of js/music.js; only the records of Mix and Make are their own. What to play, in which
// order and how one piece gives way to the next is decided in @bitbaum/soundkit; the measurements it uses are
// data/music-sound.json (tools/music/analyse.mjs).
onPage((signal) => {
  const stage = $("#music-stage");
  if (!stage || !window.KlangySound) return;
  const on = (el, type, fn) => el.addEventListener(type, fn, { signal });
  // on the desktop the page comes from this computer; a link for somebody else must lead to the site
  const app = $("#ma"), main = $("#main");

  // ---- where one is. Every page of the app has an address: a link opens it, and "back" goes to the page before, as far down
  // as one had read. A piece, a person and what is chosen in All music have theirs from js/library.js.
  const PLACES = { listen: "", all: "#all", decks: "#mix", make: "#make", you: "#you", about: "#about" };
  const root = OWN_PAGES ? HOME.replace(/(.)\/$/, "$1") : location.pathname;
  const titled = (words) => { document.title = `${words} · DJoyride`; };
  function step(address) {
    history.replaceState({ y: main.scrollTop }, "");
    history.pushState(null, "", address);
  }
  /** The page that the address names. */
  const placeAt = () => Object.keys(PLACES).find((v) => PLACES[v] && PLACES[v] === location.hash) || (new URLSearchParams(location.search).get("made") ? "make" : "listen");
  const order = (name) => Object.keys(PLACES).indexOf(name);
  /** `there`: the address says so already (at the start, "back", a link), so it is no new step. */
  function open(name, there) {
    if (app.dataset.now === name) return;
    if (!there) step(name === "all" && library ? library.address() : root + PLACES[name]);
    titled($(`.ma-tabs [data-show="${name}"]`).textContent.trim());
    app.dataset.way = order(name) > order(app.dataset.now) ? "on" : "back"; // on a phone the page comes from that side
    app.dataset.now = name;
    $$("[data-view]", app).forEach((v) => { v.hidden = v.dataset.view !== name; });
    $$("[data-show]", app).forEach((b) => { if (b.dataset.show === name) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    main.scrollTop = 0;
    opened();
  }
  let opened = () => {};
  /** What nobody sees yet is done when the page has nothing else to do. */
  const later = (fn) => { const go = () => { if (!signal.aborted) fn(); }; if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 2500 }); else setTimeout(go, 600); };
  // the menu leads to the page itself: to the list from a piece in it, and to its beginning from further down
  $$("[data-show]", app).forEach((b) => on(b, "click", () => {
    const name = b.dataset.show, here = app.dataset.now === name;
    if (name === "all" && library) library.list(); else open(name);
    if (here) main.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  }));
  // the name leads home in the same language, and what plays goes on
  $(".ma-home").href = root;
  on($(".ma-home"), "click", (e) => { if (e.button || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); $('.ma-tabs [data-show="listen"]').click(); });
  $$("[data-more]").forEach((x) => { x.href = `${OWN_PAGES ? "" : WEB}/${LANG}/${x.dataset.more}`; });
  const C = window.KlangyCover;
  let library = null; // all the music as a table (js/library.js), further down

  window.KlangySound.ready.then(({ P, sk, cat, own, audio, word, licence, clock, taste, rec, aside, moment, hour }) => {
    if (signal.aborted) return;
    const { byId } = own;
    const people = new Set(sk.artistsOf(cat).map((a) => a.id));
    const day = sk.dayNumber(siteMoment().date);
    const say = (f, v) => f === "instrumental" ? t("No singing") : word(v);
    /** What the catalogue calls something, within a sentence: a German noun stays as it is, and so does IDM. How something feels is no noun. */
    const low = (s) => s.charAt(0).toLowerCase() + s.slice(1), HOW = new Set([...(cat.vibes || []), "Deep", "Electronic", "Traditional"]);
    const inside = (v) => { const s = word(v); return !HOW.has(v) && (LANG === "de" || /^\p{Lu}{2}/u.test(s)) ? s : low(s); };
    const match = rec.matcher, odds = () => rec.odds(taste.all(), { liked: P.queue().liked, hidden: P.queue().hidden });
    const minutes = (list) => Math.round(list.reduce((s, x) => s + x.seconds, 0) / 60);
    const artistLink = (name) => people.has(sk.slug(name)) ? `<a href="${pageOf("by", sk.slug(name))}" data-go>${esc(name)}</a>` : esc(name);
    const pieceLink = (x) => `<a href="${pageOf("piece", esc(x.id))}" data-go>${esc(x.title)}</a>`;
    const keyName = (k, moved = 0) => sk.keyCalled(k || "", LANG, moved); // B minor is h-Moll in German

    // ---- a waveform one can point at: the outline of the whole piece, filled as far as it has played
    function wave(el, o) {
      let shown = null, drag = false;
      const x = (e) => { const r = el.getBoundingClientRect(); return (Math.min(r.width, Math.max(0, e.clientX - r.left)) / (r.width || 1)) * o.duration(); };
      function paint(at = o.position()) {
        const tk = o.track(), dur = o.duration();
        if (tk?.id !== shown) {
          shown = tk?.id;
          const w = tk?.sound ? sk.waveOf(tk.sound) : [], d = w.map((v, i) => `M${i + 0.5} ${(12 - 1 - v * 10).toFixed(1)}V${(12 + 1 + v * 10).toFixed(1)}`).join("");
          el.innerHTML = `<svg viewBox="0 0 ${w.length || 96} 24" preserveAspectRatio="none" aria-hidden="true"><path class="w-all" d="${d || "M0 12H96"}"/><path class="w-done" d="${d || "M0 12H96"}"/></svg>`;
        }
        el.style.setProperty("--p", (dur ? Math.min(1, at / dur) : 0).toFixed(4));
        el.setAttribute("aria-valuemax", String(Math.round(dur))); el.setAttribute("aria-valuenow", String(Math.round(at)));
        el.setAttribute("aria-valuetext", t("{at} of {all}", { at: clock(at), all: clock(dur) }));
        o.time?.(at, dur);
      }
      on(el, "pointerdown", (e) => { if (!o.track()) return; drag = true; el.setPointerCapture(e.pointerId); paint(x(e)); });
      on(el, "pointermove", (e) => { if (drag) paint(x(e)); });
      on(el, "pointerup", (e) => { if (drag) { drag = false; o.seek(x(e)); paint(); } });
      on(el, "pointercancel", () => { drag = false; paint(); });
      on(el, "keydown", (e) => {
        const by = { ArrowRight: 10, ArrowUp: 10, ArrowLeft: -10, ArrowDown: -10 }[e.key];
        const to = by ? o.position() + by : e.key === "Home" ? 0 : e.key === "End" ? o.duration() : null;
        if (to == null) return;
        e.preventDefault(); e.stopPropagation(); o.seek(to); paint();
      });
      return { paint: () => { if (!drag) paint(); } };
    }

    // ---- now playing
    const posEl = $("#ms-pos"), durEl = $("#ms-dur");
    const inHand = window.KlangyPocket({ signal, P, C, app, stage, add: (id, from) => lists.ask(id, from) });
    const bar = wave($("#ms-bar"), { track: () => P.track(), position: () => P.position(), duration: () => P.duration(), seek: (s) => P.seek(s),
      time: (at, dur) => { posEl.textContent = clock(at); durEl.textContent = clock(dur); } });
    function paintStage() {
      const tk = P.track(), play = P.playing(), q = P.queue(), list = P.list(), at = list.indexOf(tk.id);
      stage.classList.toggle("playing", play); stage.classList.toggle("waiting", P.waiting());
      const lost = P.failed() ? t("It did not load. Press play to try again.") : "";
      stage.classList.toggle("lost", !!lost);
      if ($("#ms-status").textContent !== lost) $("#ms-status").textContent = lost;
      $("#ms-play").setAttribute("aria-pressed", String(play));
      $("#ms-play").setAttribute("aria-label", play ? t("Pause (M): {title}", tk) : t("Play (M): {title}", tk));
      $("#ms-title").innerHTML = pieceLink(tk);
      if (stage.dataset.face !== tk.id) { stage.dataset.face = tk.id; inHand.tint(); $("#ms-face").outerHTML = C.html(tk).replace("<span", '<span id="ms-face"'); }
      $("#ms-love").setAttribute("aria-pressed", String(q.liked.includes(tk.id)));
      $("#ms-sub").innerHTML = [artistLink(tk.composer), tk.performer && tk.performer !== tk.composer ? artistLink(tk.performer) : ""].filter(Boolean).join(" · ");
      $("#ms-why").textContent = at >= 0 ? t("{n} of {all} in this set", { n: at + 1, all: list.length }) : q.manual ? "" : q.why ? t("Chosen {why}", { why: q.why }) : "";
      onRecord();
      bar.paint();
      // what is playing needs no second button that plays it
      const set = lists.now(), onNow = !!set && at >= 0 && set.ids.includes(tk.id), toSet = $("#li-set");
      $("#mset-play").hidden = onNow;
      toSet.hidden = !onNow;
      if (onNow) toSet.innerHTML = `<span>${esc([understood(set), t("{n} pieces, {min} minutes.", { n: set.ids.length, min: minutes(tracksOf(set.ids)) }), t("See them")].filter(Boolean).join(" "))}</span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>`;
      $$("[data-row]").forEach((li) => {
        const me = li.dataset.row === tk.id;
        li.classList.toggle("cur", me); li.classList.toggle("on", me && play); li.classList.toggle("away", q.hidden.includes(li.dataset.row));
        const b = $("[data-mpick]", li);
        if (me) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
      });
    }
    function pick(id) {
      if (P.queue().hidden.includes(id)) P.unhide(id);
      if (P.track().id === id && P.started()) P.toggle(); else P.pick(id);
    }
    on($("#ms-play"), "click", () => P.toggle());
    on($("#ms-prev"), "click", () => P.previous());
    on($("#ms-next"), "click", () => P.next());
    const away = () => { P.hide(); lists.paintFor(); };
    on($("#ms-hide"), "click", away);
    on($("#ms-love"), "click", () => { P.like(); lists.paintKept(); lists.paintFor(); });
    on($("#ms-surprise"), "click", () => surprise());

    // ---- a set: from words, from a feeling, from the list, from a link
    // Words for sound, feelings and time are soundkit's, in every language of this page (saidIn); a sentence in another one
    // of them is read in that. The catalogue's own words are added as this page says them.
    const lexicons = new Map();
    function lexicon(words) {
      const lang = sk.langOf(words, LANG);
      if (!lexicons.has(lang)) lexicons.set(lang, sk.lexiconFor(cat, lang, word));
      return lexicons.get(lang);
    }
    const hearing = window.KlangyEar({ signal, sk, cat, lexicon });
    /** "Dunkle Lieder" as the word lists have it: "dunkel lied". */
    const bare = (words) => sk.bare(words, sk.langOf(words, LANG));
    const askQ = $("#ask-q");
    const tracksOf = (ids) => ids.map((id) => byId.get(id)).filter(Boolean);
    const strongest = (weights, least = 0) => Object.entries(weights || {}).filter(([, n]) => n >= least).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([v]) => inside(v.replace(/ era$/, "")));
    /** The people a sentence named, as they are written here: "satie" is Erik Satie. */
    const named = (words) => [...new Set(words.map((w) => cat.tracks.flatMap((x) => [x.composer, x.performer || ""]).find((who) => sk.slug(who).split("-").includes(w))).filter(Boolean))];
    /** How long the pieces are to be, where there are such pieces. */
    const how = (lengths, relaxed) => lengths.some((v) => relaxed.includes(v)) ? [] : [lengths.length > 1 ? (lengths.includes("short") ? t("up to 6 minutes") : t("over 3 minutes")) : lengths[0] === "short" ? t("under 3 minutes") : t("over 6 minutes")];
    /** Where a set goes from what played, "calmer" or "less dark" (soundkit's steer.ts). */
    const towards = ({ feel, awake, pace, bright, low }) => [
      ...strongest(Object.fromEntries(Object.entries(feel).filter(([, n]) => n > 0))),
      ...Object.keys(feel).filter((v) => feel[v] < 0).slice(0, 2).map((v) => t("not {what}", { what: inside(v) })),
      ...(pace ? [pace < 0 ? t("slower") : t("faster")] : awake ? [awake < 0 ? t("calm") : t("lively")] : []),
      ...(bright ? [bright < 0 ? t("darker") : t("brighter")] : []), ...(low ? [low < 0 ? t("less bass") : t("more bass")] : [])];
    /** What the sentence was taken for, as short as it can be said: whoever reads it sees at once whether it was meant so. */
    function understood(s) {
      if (!s.wish) return "";
      if (s.steer) return [t("Heard: {what}.", { what: [...new Set(towards(s.steer))].join(COMMA) }), t("Compared with {title}.", byId.get(s.than))].join(" ");
      const w = s.wish, out = [], feels = strongest(w.feel), who = named(w.like), aName = (w.titles || []).length || w.like.length || w.absent?.length;
      const heard = [...who, ...feels, ...Object.entries(w.must).flatMap(([f, vs]) => (f === "length" ? how(vs, s.relaxed) : vs.map((v) => (f === "region" ? word(v) : f === "instrumental" ? low(say(f, v)) : inside(v)))))];
      if (!heard.length && !aName) heard.push(...strongest(w.kinds, 0.9));
      if (w.bpm) heard.push(t("{n} beats a minute", { n: w.bpm })); else if (w.beat !== undefined && !s.relaxed.includes("beat")) heard.push(w.beat ? t("with a beat") : t("without a beat"));
      const still = w.energy ?? 0.5, plain = !heard.length && !aName;
      if (w.arc && w.arc !== "steady") heard.push({ rise: t("livelier and livelier"), fall: t("calmer and calmer"), wave: t("up and down") }[w.arc]);
      else if (still <= 0.2 || (plain && still < 0.5)) heard.push(t("calm")); else if (still >= 0.8 || (plain && still > 0.5)) heard.push(t("lively"));
      const felt = (v) => (cat.vibes || []).includes(v) || cat.moods.includes(v);
      heard.push(...w.not.map((v) => (felt(v) ? t("not {what}", { what: inside(v) }) : t("without {what}", { what: inside(v) }))));
      if (w.absent) out.push(t("There is no {what} here yet. This comes nearest.", { what: notHere(w.absent) }));
      else if (heard.length) out.push(t("Heard: {what}.", { what: [...new Set(heard)].join(COMMA) }));
      if (w.titles?.includes(s.ids[0]) && !w.titles.includes(s.ids.at(-1))) out.push(t("First {title}, then what sounds like it.", byId.get(s.ids[0])));
      const lost = s.relaxed.filter((v) => v !== "beat" && !sk.LENGTHS.includes(v));
      if (lost.length) out.push(t("There is no {what} here that fits, so that was left out.", { what: lost.map((v) => word(v)).join(COMMA) }));
      if (s.relaxed.includes("short")) out.push(t("Nothing like that here is so short.")); else if (s.relaxed.includes("long")) out.push(t("Nothing like that here is so long."));
      if (s.relaxed.includes("beat")) out.push(w.beat ? t("Nothing like that here has a beat.") : t("Everything like that here has a beat."));
      // a word it did not know matters only where it did not know most of them
      if (w.unknown.length > heard.length && !aName) out.push(t("Not understood: {what}.", { what: w.unknown.join(COMMA) }));
      if (!heard.length && !aName) out.push(t("So it chose for the hour."));
      return out.join(" ");
    }
    const lists = window.KlangyLists({ signal, sk, cat, P, taste, rec, day, moment, byId, clock, open, minutes, understood, repaint: () => { paintStage(); paintNow(); } });
    const { show } = lists;
    const gift = window.KlangyGift({ signal, sk, P, byId, minutes, lists });
    const together = window.KlangyTogether({ signal, sk, P, byId, lists, open, gift, audio, app }); // people in different places, the same piece at the same moment
    // ---- all the music on one record (js/atlas.js)
    const records = [];
    /** `stay`: what is touched is played, and the page stays as it is. `face`: the piece it is about, where that is not what
        plays; it lies in the middle and is the one that begins. `way`: whether the set that is on is drawn. */
    function record(host, { stay, feel, face, way = true }) {
      const about = () => face?.() || P.track();
      const r = window.KlangyAtlas({ signal, sk, cat, host, word, feel, src: (x) => `audio/${x.id}.mp3`, toggle: () => { const x = about(); if (x.id === P.track().id) P.toggle(); else pick(x.id); },
        play: (x, at) => {
          if (x.id === P.track().id && P.started()) return P.toggle();
          // a light of the set that is on: the set stays and goes on from there
          if (P.list().includes(x.id) && (stay || lists.now()?.ids.includes(x.id))) P.pick(x.id); else if (stay) P.setList(near(x)); else around(x);
          if (at) from(at()); // it was being listened in to: it goes on where it was
        },
        quiet: () => { const was = P.playing(), mixing = stage2.sounding(); if (was) P.pause(); if (mixing) stage2.stop(); studio.pause(); return was ? () => P.play() : () => {}; } });
      records.push(() => {
        if (!host.clientWidth) return;
        const x = about(), on = x.id === P.track().id, all = P.duration();
        r.now(x, { playing: on && P.playing(), waiting: on && P.waiting(), share: on && all ? Math.min(1, P.position() / all) : 0, ids: way ? P.list() : [] });
      });
      return r;
    }
    const onRecord = () => records.forEach((paint) => paint());
    opened = () => { onRecord(); paintNow(); if (app.dataset.now === "all") library?.ready(); };
    const map = record($("#atlas"), { feel: (name) => { askQ.value = word(name); hear(""); make(askQ.value); } });
    window.KlangyRecord = (host, o) => { const r = record(host, o); onRecord(); return r; }; // js/you.js
    const near = (x, take = 0) => map.atlas.around(x.id, { minutes: Number($("#ask-min").value), hidden: P.queue().hidden, take, cost: match.cost }).map((y) => y.id);
    /** Goes on from there, as soon as the piece that was just put on is here. */
    function from(seconds) {
      const go = () => P.seek(seconds);
      if (audio.readyState > 0) go(); else audio.addEventListener("loadedmetadata", go, { once: true });
    }
    /** A piece and what lies around it on the record. */
    function around(x, take = 0) {
      show({ name: t("Like {title}", x), ids: near(x, take), near: x.id, take }, true);
    }
    // what is pointed at in a list is pointed at on the record too
    on($(".li-rest"), "pointerover", (e) => { if (e.pointerType === "mouse") map.point(e.target.closest("[data-row]")?.dataset.row ?? $("[data-mpick]", e.target.closest(".moffer") || document.createElement("i"))?.dataset.mpick); });
    on($(".li-rest"), "pointerleave", () => map.point(null));

    // words are never put into the address: what somebody feels is theirs
    let asked = 0;
    const helped = new Map(); // a sentence a model has read once is not sent again
    /** A set is called as somebody said it, "too sad", and is found by what that means: "something happier" (js/ear.js). */
    const meant = new Map();
    function plainOf(words) {
      const said = words.trim();
      if (!meant.has(said)) meant.set(said, sk.degreeIn(said, LANG)?.minds ? hearing.plainly(said, { listening: true })[0].words : words);
      return meant.get(said);
    }
    /**
     * The set for a sentence. Where it says nothing that was understood, the hour decides. "Calmer", "a bit darker" go on
     * from the piece `than`; `steer` says where to, where that is not in the words ("the opposite").
     */
    function built(words, take, than, steer) {
      // "for my friend Anna, she wrote me such a kind letter": whom it is for is not what it should sound like (soundkit's giftIn)
      const plain = plainOf(words), given = sk.giftIn(plain), read = (said) => sk.readWish(bare(said), cat, lexicon(plain));
      const wish = helped.get(words.trim()) || (given ? sk.asGift(read(given.words), plain) : read(plain)), likes = odds();
      const made = sk.makeSet(cat, plain, { minutes: Number($("#ask-min").value), day, take, wish, hidden: P.queue().hidden, cost: match.cost, odds: sk.isEmptyWish(wish) ? (x) => likes(x) * moment(x) : likes, lang: LANG, beside: byId.get(than), steer });
      const ids = made.tracks.map((x) => x.id);
      if (take && ids[0] === onAir()) ids.push(ids.shift()); // a new set does not begin with what plays
      const name = given ? (given.to ? t("For {to}", { to: given.to }) : t("For somebody")) : words.trim() || t("For this hour");
      return { name, ids, ask: words || " ", take, wish, relaxed: made.relaxed, ...(given && { to: given.to }), ...(made.steer && { steer: made.steer, than }) };
    }
    /** The recording that is heard, by its id; of a version, the one it was made from. */
    const onAir = () => { const x = heard(); return x ? byId.get((x.of ?? x).id)?.id : undefined; };
    /** What the player did not understand by itself, a model reads on the web (any language), choosing only among the catalogue's own words. Resolves to whether it added something. */
    async function helping(words, own) {
      const vocabulary = { feel: [...(cat.vibes || []), ...cat.moods], genre: cat.genres, region: cat.regions, era: cat.eras, instrument: [...new Set(cat.tracks.flatMap((x) => x.instruments || []))] };
      const a = await fetch("/api/wish", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ words: words.slice(0, 300), vocabulary }), signal }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
      const read = a?.wish; if (!read) return false;
      // a limit the player heard itself stays as it heard it ("piano" is an instrument before it is a genre)
      const had = new Set(Object.values(own.must).flat()), must = { ...own.must };
      for (const [k, v] of Object.entries(read.must || {})) { const more = v.filter((x) => !had.has(x) || k === "instrumental"); if (more.length) must[k] = [...new Set([...(must[k] || []), ...more])]; }
      helped.set(words, { ...own, feel: { ...read.feel, ...own.feel }, must, not: [...new Set([...own.not, ...read.not])], energy: own.energy ?? read.energy, beat: own.beat ?? read.beat, arc: own.arc ?? read.arc, unknown: [] });
      return true;
    }
    async function make(words, { take = 0, than = onAir(), steer, name } = {}) {
      const mine = ++asked, text = words.trim(), own = built(words, take, than, steer), wait = $("#ask-wait"), go = $("#ask .sd-go");
      const help = OWN_PAGES && text && !own.steer && !helped.has(text) && (own.wish.unknown.length || sk.isEmptyWish(own.wish)) ? helping(text, own.wish) : null;
      wait.textContent = ""; go.removeAttribute("aria-busy");
      if (help && sk.isEmptyWish(own.wish)) {
        // Not one word was understood: the model has a moment, before the wrong music plays. An iPhone lets a page play
        // later only what was loaded in the press itself.
        if (!P.playing()) audio.load();
        wait.textContent = t("One moment…"); go.setAttribute("aria-busy", "true");
        await Promise.race([help, new Promise((r) => setTimeout(r, 2500))]);
        if (mine !== asked || signal.aborted) return;
        wait.textContent = ""; go.removeAttribute("aria-busy");
      }
      puts(helped.has(text) ? built(words, take) : name ? { ...own, name } : own);
      const shown = lists.now();
      // an answer that comes later cuts nothing off: what plays goes on, and what follows it is chosen anew
      sleep.wish(shown?.wish);
      if (help && shown.wish === own.wish && (await help) && mine === asked) lists.renew(shown, built(words, take));
    }
    /** What is heard: the record on the decks, or the player's piece; null while it is quiet. */
    const heard = () => { const B = stage2.booth, i = B.air(); return i >= 0 ? B.side(i).track : P.playing() ? P.track() : null; };
    let last = "player"; // what was heard last; also "mix", the records, and "own", what was made here
    /** After "stop", or a pause on the desktop, the same thing goes on. */
    function goOn() {
      if (heard() || studio.playing() || (last === "mix" && stage2.booth.goOn())) return;
      if (last === "own" && studio.has()) void studio.st.play(); else P.toggle();
    }
    /** Said while a track of one's own plays: it is about that one. */
    const toOwn = (words) => { const own = !heard() && studio.playing(); if (own) { open("make"); making.change(words); } return own; };
    /** What somebody thinks of a piece, or wants to know about it, said here or under a deck (js/stage.js). True where there is an answer; a version counts as the recording it was made from. */
    function about(order, piece, from) {
      const x = piece && byId.get((piece.of ?? piece).id);
      if (!x || !["love", "never", "keep", "save", "what"].includes(order)) return false;
      if (order === "what") library.go(pageOf("piece", x.id));
      else if (order === "keep" || order === "save") lists.ask(x.id, from);
      else {
        if (order === "never") P.hide(x.id); else if (!P.queue().liked.includes(x.id)) P.like(x.id);
        lists.paintKept(); lists.paintFor();
      }
      return true;
    }
    let turned = null; // louder or quieter was said last, and nothing since: which way, and how loud it was before
    let former = null; // what was on before somebody asked for something else: the set, its piece, and where in it
    /** Puts on what somebody asked for. */
    function puts(next) {
      former = P.started() && P.track() ? { set: lists.now(), list: P.list(), id: P.track().id, at: P.position() } : null;
      show(next, true, true);
    }
    /** "It was better before": what was on goes on from where it was left. */
    function putBack() {
      if (!former) return false;
      const { set, list, id, at } = former;
      former = null;
      show(set, false, true);
      P.setList(list, false); P.pick(id);
      from(at);
      return true;
    }
    /** "More", "too much", "no": of what was said last here. More of a set are other pieces for the same words, and of "calmer" even calmer ones. True where there was something. */
    function onward(by, said) {
      const set = lists.now(), x = heard(), was = turned;
      if (typeof by === "number" && by && was) { P.setVolume(P.volume() + 0.15 * was.way * (by <= -1 ? -2 : by)); if (by <= -1) was.way *= -1; return true; }
      if ((by === "no" || by === "back") && was) { P.setVolume(was.from); turned = null; return true; }
      if (by === "back") { if (putBack()) return true; by = "no"; }
      if (typeof by === "number" && by && x && set?.steer) {
        const next = built(set.ask, 0, onAir(), sk.steerOnward(set.steer, by));
        puts({ ...next, name: by > 0 ? set.name : said.trim() });
        return true;
      }
      // "not this one" is a button: the next piece
      if (by === "no" && sk.commandIn(said, LANG)) return false;
      if ((by === "no" || by > 0) && x && (set?.near || set?.ask?.trim())) { again(); return true; }
      if (by === "no" && x) { P.next(true); return true; }
      if (by > 0 && x) { const like = byId.get((x.of ?? x).id); if (like) around(like); return !!like; }
      return by === 0 && !!x;
    }
    /** "Stop", "next", "I love this", "what is this?": a button somebody says instead of pressing it. True where that was all. */
    function pressed(words, lang = LANG) {
      const order = sk.commandIn(words, lang), on = heard(), x = on ?? (P.started() ? P.track() : null);
      if (!order) return false;
      if (order === "stop") {
        // "silence", while it is quiet, wishes for quiet music
        if (!on && !studio.playing()) return sk.isEmptyWish(sk.readWish(bare(words), cat, lexicon(words)));
        quiet();
        return true;
      }
      if (order === "play") { goOn(); return true; }
      if (order === "next") { if (stage2.sounding()) stage2.say(words); else P.next(true); return true; }
      if (toOwn(words)) return true;
      if (order === "help" && !stage2.sounding()) { examples(); return true; }
      // "I do not like this one" of a record in the mix: another one takes its place there
      // "more like this": what lies around it on the record, and it plays on
      if (order === "like") { const like = byId.get((x?.of ?? x)?.id); if (like) around(like); return !!like; }
      // how fast a piece is and in which key stands on its page, with everything else about it
      const asks = !stage2.sounding() && (order === "facts" || order === "why") ? "what" : order;
      if (!(order === "never" && stage2.sounding()) && about(asks, x ?? (asks === "what" ? P.track() : null), $("#ask"))) return true;
      if (stage2.sounding()) { stage2.say(words); return true; } // of the record that is heard
      if (order === "redo") P.next(true);
      else if (order === "undo" && putBack()) return true;
      else if (order === "back" || order === "undo") { P.seek(0); P.previous(); }
      else if (order === "again") { P.seek(0); if (!P.playing()) P.play(); }
      else if (on && (order === "louder" || order === "quieter")) { turned = { way: order === "louder" ? 1 : -1, from: P.volume() }; P.setVolume(turned.from + 0.15 * turned.way); }
      else return false;
      return true;
    }
    /** What a DJ would do with a hand. The plain player can jump to a place and fall silent; all else is done on a record in Mix, where what plays goes on. True where it was such a move. */
    function handled(words, lang = LANG) {
      const steps = sk.stepsIn(words, lang), [{ on: side, move: m }] = steps;
      // "mix by itself", "record the mix": where it is quiet as well
      if (!steps.some((s) => s.move && (heard() || /^(pilot|record)$/.test(s.move.do)))) return false;
      if (stage2.sounding() || steps.length > 1 || side !== undefined || !m) { stage2.say(words); return true; }
      const far = m.by ?? m.long, by = !far ? 10 : far.of === "seconds" ? far.n : 0, x = P.track();
      if (m.do === "only") return false; // "solo" is a wish here
      if ((m.do === "ahead" || m.do === "behind") && by) P.seek(P.position() + (m.do === "ahead" ? by : -by));
      else if (m.do === "place") stage2.booth.heardOf(x).then((h) => { if (P.track().id === x.id) P.seek(typeof m.at === "number" ? m.at : sk.placeOf(m.at, { track: x, heard: h, seconds: P.duration() })); });
      else if (m.do === "fade") P.pause(1000 * (far && by ? by : 6));
      else stage2.say(words);
      return true;
    }
    /** Whatever comes, for somebody who does not know what. */
    function surprise() { P.surprise(); if (!P.playing()) P.next(true); }
    /** What somebody asks for: most of it is a set to be found, "Für Elise as a tango" and "write me a song" have to be made (js/make.js), and "add a beat" goes over what plays (js/stage.js). */
    function answer(said) {
      const by = sk.onwardIn(said, LANG);
      if (helps) { helps = false; paintNow(); }
      if (by !== null && stage2.sounding()) { askQ.value = ""; return void stage2.say(said); }
      if (by !== null && (toOwn(said) || onward(by, said))) { askQ.value = ""; return; }
      turned = null;
      const on = heard(), loaded = !!on || studio.playing(), all = hearing.plainly(said, { loaded, listening: true });
      if (all.length > 1) {
        // "louder, and then the next one": two buttons. Anything else in one breath is for a record in Mix, where it is read again
        const buttons = all.every((p) => sk.endingIn(p.words, p.lang) !== null || sk.commandIn(p.words, p.lang));
        if (buttons || on) { askQ.value = ""; if (buttons) all.forEach((p) => sleep.take(p.words, p.lang) || pressed(p.words, p.lang)); else stage2.say(said); return; }
      }
      const { words, lang } = all.length > 1 ? { words: said, lang: LANG } : all[0];
      if (sleep.take(words, lang) || pressed(words, lang) || handled(words, lang) || window.KlangyActs.begin(said)) { askQ.value = ""; return; }
      const aim = sk.aimOf(words, cat, { lang, styles: studio.styleNames, lexicon: lexicon(words), loaded });
      if (aim === "any") return surprise();
      if (aim === "find") { if (words !== said) meant.set(said.trim(), words); return void make(said); }
      if (aim !== "make" && toOwn(said)) return;
      if (aim === "add") return void stage2.say(said); // laid over what plays, which goes on
      making.wish(words, aim === "remake" ? (on.of ?? on).id : undefined);
    }
    // Words to press: what people do at this hour. Each is a sentence the box understands, in every language (lib/words.test.ts).
    const HOURS = { morning: [t("waking up"), t("breakfast"), t("focus"), t("a run"), t("a walk")], day: [t("focus"), t("a long drive"), t("a walk"), t("the gym"), t("cleaning up")],
      evening: [t("cooking"), t("dinner with friends"), t("dancing"), t("winding down"), t("a rainy night")], night: [t("falling asleep"), t("a rainy night"), t("looking at the stars"), t("a night drive"), t("dancing")] };
    const nowEl = $("#ask-now");
    let helps = false;
    /** "What can I say?": instead of the words for the hour there are the examples, to be pressed, until something was said. */
    function examples() { helps = true; paintNow(); $("button", nowEl)?.focus({ preventScroll: true }); }
    function paintNow() {
      const h = helps ? "help" : hour(), said = lists.now()?.ask?.trim();
      if (nowEl.dataset.hour !== h) { nowEl.dataset.hour = h; nowEl.innerHTML = (helps ? [...(heard() ? DURING : []), ...EXAMPLES, ...MAKES] : HOURS[h]).map((w) => `<button type="button" data-say="${esc(w)}">${esc(w)}</button>`).join(""); nowEl.hidden = false; }
      $$("[data-say]", nowEl).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.say === said)));
    }
    on(nowEl, "click", (e) => { const b = e.target.closest("[data-say]"); if (!b) return; askQ.value = b.dataset.say; askQ.dispatchEvent(new Event("input", { bubbles: true })); shutFinds(); map.only(null); if (helps) { helps = false; paintNow(); answer(askQ.value); } else make(askQ.value); });
    // the words of a menu are not in the page's messages
    $$("option", $("#ask-min")).forEach((o) => { const m = Number(o.value); o.textContent = m > 90 ? t("{n} hours", { n: m / 60 }) : t("{n} minutes", { n: m }); });
    const MENU_WORDS = { Bar: t("Bar"), Beat: t("Beat"), Off: t("Off"), "a part…": t("a part…"), Drums: t("Drums"), Bass: t("Bass"), Chords: t("Chords"), Tune: t("Tune") };
    [$("#pr-snap"), $("#pr-grid-q"), $("#pr-add")].flatMap((el) => [...el.options]).forEach((o) => { const w = MENU_WORDS[o.textContent]; if (w) o.textContent = w; });
    // ---- while one writes: what the words mean lights up on the record, and pieces with that name are offered
    const finds = $("#ask-finds");
    let meaning = 0;
    function hear(words) {
      const plain = plainOf(words), wish = words.trim().length > 2 ? sk.readWish(bare(plain), cat, lexicon(plain)) : null, typed = sk.tracksCalled(cat, words);
      const named = typed.length ? typed : (wish?.titles || []).map((id) => byId.get(id)).filter(Boolean);
      finds.hidden = !named.length;
      finds.innerHTML = named.slice(0, 4).map((x) => `<li><button type="button" data-find="${esc(x.id)}">${C.html(x)}<span class="mtrack-body"><strong class="mtrack-title">${esc(x.title)}</strong><span class="mtrack-meta">${esc(x.composer)} · ${clock(x.seconds)}</span></span></button></li>`).join("");
      map.only(wish && !sk.isEmptyWish(wish) ? sk.answerWish(cat, wish).tracks.slice(0, 40).map((x) => x.id) : named.length ? named.map((x) => x.id) : null);
    }
    const shutFinds = () => { clearTimeout(meaning); finds.hidden = true; };
    on(askQ, "input", () => { clearTimeout(meaning); meaning = setTimeout(() => hear(askQ.value), 140); });
    on($("#ask"), "keydown", (e) => {
      const rows = $$("[data-find]", finds), at = rows.indexOf(document.activeElement);
      if (e.key === "Escape") { shutFinds(); if (at >= 0) askQ.focus(); }
      else if (!finds.hidden && (e.key === "ArrowDown" || (e.key === "ArrowUp" && at >= 0))) { e.preventDefault(); const to = at + (e.key === "ArrowDown" ? 1 : -1); if (to < 0) askQ.focus(); else rows[Math.min(rows.length - 1, to)].focus(); }
    });
    on(finds, "click", (e) => { const b = e.target.closest("[data-find]"); if (!b) return; shutFinds(); map.only(null); around(byId.get(b.dataset.find)); });
    on(document, "pointerdown", (e) => { if (!finds.hidden && !$("#ask").contains(e.target)) shutFinds(); });
    $("#ask").hidden = false;
    // the empty box shows, one after the other, what can be said into it
    const EXAMPLES = [t("a rainy night, no singing"), t("something by Chopin"), t("wide and calm, for thinking"), t("dark techno, faster and faster"), t("like Satie, but stranger")];
    const MAKES = [t("Für Elise as a tango"), t("write a song for my mother")]; // these are made, not found (lib/words.test.ts)
    const DURING = [t("slower, with reverb"), t("add a beat"), t("build it up"), t("stop in 20 minutes"), t("what is this?")]; // these are about what plays
    if (!reduceMotion) {
      let shown = 0;
      const quietly = [...EXAMPLES.slice(0, 3), MAKES[0], ...EXAMPLES.slice(3), MAKES[1]], during = DURING.flatMap((x, i) => [x, quietly[2 * i + 1]]);
      const turn = setInterval(() => { if (askQ.value || document.hidden || app.dataset.now !== "listen" || $("#ask").contains(document.activeElement)) return; const all = heard() ? during : quietly; askQ.placeholder = all[(shown = (shown + 1) % all.length)]; }, 4500);
      signal.addEventListener("abort", () => clearInterval(turn));
    }
    on($("#ask"), "submit", (e) => {
      e.preventDefault();
      shutFinds(); map.only(null);
      answer(askQ.value);
    });
    const again = (more = 1) => { const set = lists.now(), take = (set.take || 0) + more; if (set.near) around(byId.get(set.near), take); else make(set.ask, { take, ...(set.steer && { than: set.than, steer: set.steer, name: set.name }) }); };
    on($("#mset-again"), "click", () => again());
    on($("#ask-min"), "change", () => { const set = lists.now(); $("#mset-more").open = false; if (set?.near || set?.ask) again(0); });

    // ---- a chapter of a record in one word, as DJs say it (soundkit's chaptersOf), for js/library.js and js/stage.js
    const CHAPTERS = { intro: t("Intro"), full: t("Full"), break: t("Break"), outro: t("Outro") };
    const chapter = (c) => (c.drop ? t("Drop") : CHAPTERS[c.kind]);

    // ---- the formula of a piece, a person or what somebody loves (js/formula.js), for js/library.js and js/you.js
    const formula = window.KlangyFormula({ signal, sk, P, heardOf: (id) => studio.heard(id) });
    window.KlangyCounted = formula;

    // ---- all the music as a table, and the page of a piece or a person (js/library.js)
    library = window.KlangyLibrary({ signal, sk, cat, own, P, rec, taste, word, clock, licence, keyName, odds, open, show, record, minutes, byId, bare, lexicon, understood, onShown: () => paintStage(), step, titled, root, placeAt, formula, gift, chapter, soundOf: (id) => studio.heard(id) });
    on(window, "popstate", (e) => { library.readAddress(true); main.scrollTop = e.state?.y ?? 0; });
    on(app, "click", (e) => {
      const a = e.target.closest("a[data-go]");
      if (a && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        return library.go(a.getAttribute("href"));
      }
      const b = e.target.closest("button");
      if (!b || b.closest("#mset-list")) return; // js/playlists.js
      if (b.dataset.mpick) pick(b.dataset.mpick);
      else if (b.dataset.add) lists.ask(b.dataset.add, b);
      else if (b.dataset.mixit) stage2.put(byId.get(b.dataset.mixit));
      else if (b.dataset.hear) stage2.both(...b.dataset.hear.split(" ").map((id) => byId.get(id)));
      else if (b.dataset.as) making.remixOf([b.dataset.of], b.dataset.as);
      else if (b.dataset.write) making.write(b.dataset.write.split(" "));
      else if (b.dataset.remix) making.remixOf([b.dataset.remix]);
      else if (b.dataset.both) making.remixOf(b.dataset.both.split(" "), "deep house");
      else if (b.dataset.all != null) P.setList(library.visible());
      else if (b.dataset.at) { const [id, second] = b.dataset.at.split(" "); if (P.track()?.id === id) void P.play(); else P.pick(id); P.seek(Number(second)); } // a record from where one of its chapters begins
      else if (b.dataset.from) {
        const x = byId.get(b.dataset.from), near = [x, ...match.after(x, 9).map((f) => f.track)];
        show({ name: t("Like {title}", x), ids: sk.orderSet(near, { from: x.id, cost: match.cost }).map((y) => y.id) }, true);
      }
    });

    // ---- Mix: two records and what lies between them (js/stage.js, js/booth.js, js/picker.js)
    const flow = window.KlangyFlow({ signal, sk, own });
    const stage2 = window.KlangyStage({ signal, sk, cat, own, rec, P, flow, word, chapter, clock, keyName, lexicon, hearing, open, odds, about, playlists: () => lists.kept(), studio: () => studio,
      ends: (words, lang) => sleep.take(words, lang), quietOthers: () => { last = "mix"; if (P.playing()) P.pause(); studio.pause(); } });
    on($("#mset-mix"), "click", () => stage2.playSet(tracksOf(lists.now().ids)));

    // ---- Make: a record that is being made (js/studio.js), its screen (js/make.js) and every clip of it (js/timeline.js)
    const hush = () => { last = "own"; if (P.playing()) P.pause(); stage2.stop(); };
    const studio = window.KlangyStudio({ signal, sk, cat, own, flow, word, lexicon, hearing, keyName, quiet: hush, habits: formula.habits });
    const making = window.KlangyMake({ signal, sk, cat, own, rec, P, S: studio, ends: (words) => sleep.take(words), word, clock, keyName, lexicon, odds, playlists: () => lists.kept(), open, quiet: hush,
      timeline: window.KlangyTimeline({ signal, sk, cat, S: studio, quiet: hush }),
      // a finished piece goes on a record like any other, so it can be mixed into another
      toDeck: (track) => stage2.put(track) });
    const sleep = window.KlangySleep({ signal, sk, P, mix: () => stage2, own: () => studio });
    aside.is = sleep.asleep; // what plays while somebody falls asleep is not what they like
    signal.addEventListener("abort", () => { aside.is = () => false; });
    window.KlangyNow = () => (app.dataset.now === "make" ? making.now() : stage2.now()); // js/guide.js tells the model what is on the screen
    const NOW = { remix: () => making.remixOf([P.track().id]), mix: () => open("decks") /* what plays goes on there by itself */, hide: away };
    on($("#ms-remix"), "click", NOW.remix);
    on($("#ms-mix"), "click", NOW.mix);
    on($("#li-set"), "click", () => $("#mset").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }));
    on($(".li-now"), "click", (e) => NOW[e.target.closest("[data-now]")?.dataset.now]?.());

    // ---- asked from outside the page: the desktop's command and Virgil (bitbaum/tlonix, music/shell)
    const quiet = () => { studio.pause(); stage2.stop(); P.pause(); };
    /** This very piece from this second on: another player on this computer hands over what it plays. */
    const take = ({ id, at }) => {
      if (!byId.has(id)) return;
      studio.pause(); stage2.stop(); P.pick(id);
      const go = () => { if (at > 0) P.seek(at); };
      if (P.track().id === id && audio.readyState > 0) go(); else audio.addEventListener("loadedmetadata", go, { once: true });
    };
    const ASKS = { take, play: (a) => { if (sleep.take(a.words) || pressed(a.words)) return; askQ.value = a.words; stage2.stop(); answer(a.words); }, make: (a) => making.wish(a.words), change: (a) => { if (sleep.take(a.words)) return; if (studio.has() && (studio.playing() || app.dataset.now === "make")) return making.change(a.words); if (!pressed(a.words)) stage2.say(a.words); }, pause: quiet, resume: goOn };
    // ---- the chat (js/chat.js); js/guide.js puts it on the page
    window.KlangyActs = window.KlangyChat({ signal, sk, cat, own, rec, lexicon, hearing, odds, day, stage: stage2, asks: ASKS, open, hidden: () => P.queue().hidden, keep: (name, ids) => lists.keep(name, ids),
      now: () => ({ page: app.dataset.now, heard: heard(), mixing: stage2.sounding(), making: studio.has() }) });
    const waiting = window.roomAsks || [];
    window.roomAsks = { push: (a) => { if (a?.words) hearing.ready().then(() => ASKS[a.do]?.(a)); else ASKS[a?.do]?.(a); } };

    const unsub = P.subscribe((ev) => {
      if (signal.aborted) return;
      if (ev === "time") { bar.paint(); return onRecord(); }
      if (P.playing()) { last = "player"; studio.pause(); }
      // only one thing is heard at a time: the player or the records
      if (P.playing() && stage2.sounding()) stage2.stop();
      paintStage();
    });
    signal.addEventListener("abort", () => {
      unsub();
      // leaving with a record on: it goes on in the page's player
      const B = stage2.booth, i = B.air(), x = i < 0 ? null : B.side(i).track, at = i < 0 ? 0 : B.state(i).position;
      if (!x || !byId.has(x.id)) return;
      P.setList([x.id]);
      // a file just asked for has no length yet; one that was already loaded will not say so again
      if (audio.readyState > 0) P.seek(at); else audio.addEventListener("loadedmetadata", () => P.seek(at), { once: true });
    });

    if (P.list().length) show({ name: t("Your set"), ids: P.list() }, false);
    library.readAddress();
    void together.arrive(); // a link into a room: whoever opens it is met, and one press brings them in
    paintNow();
    lists.paintKept();
    later(lists.paintFor); later(library.ready);
    waiting.forEach((a) => window.roomAsks.push(a));
    $("#ma-langs").innerHTML = LOCALES.map(([code, name]) => `<a href="/${code === "en" ? "" : code}" lang="${code}"${code === LANG ? ' aria-current="page"' : ""}>${name}</a>`).join(" · ");
  }).catch((e) => window.reportError?.(e));
});
