// The player (index.html), an app in one window: a set from words, the catalogue with its filters, profiles,
// and two decks. The desktop runs this same page in its own window of Tlonix, from its own disk.
// What is heard here is the one player of js/music.js; only the decks are their own. What to play, in which order and how one piece gives way to the next is decided in
// @bitbaum/soundkit; the measurements it uses are data/music-sound.json (tools/music/analyse.mjs).
onPage((signal) => {
  const stage = $("#music-stage");
  if (!stage || !window.KlangySound) return;
  const on = (el, type, fn) => el.addEventListener(type, fn, { signal });
  // on the desktop the page comes from this computer; a link for somebody else must lead to the site
  const SITE = /^(127\.0\.0\.1|localhost)$/.test(location.hostname) ? "https://klangy.orangecat.ch/" : document.baseURI;
  const app = $("#ma");
  function open(name) {
    if (app.dataset.now === name) return;
    app.dataset.now = name;
    $$("[data-view]", app).forEach((v) => { v.hidden = v.dataset.view !== name; });
    $$("[data-show]", app).forEach((b) => { if (b.dataset.show === name) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    $("#main").scrollTop = 0;
    opened();
  }
  let opened = () => {};
  $$("[data-show]", app).forEach((b) => on(b, "click", () => open(b.dataset.show)));
  const feelClass = " feel";
  const C = window.KlangyCover, { icon } = C, mixIcon = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="12" r="4.5"/><circle cx="16" cy="12" r="4.5"/></svg>`;

  window.KlangySound.ready.then(({ P, sk, cat, audio, word, rightsLabel, licence, clock, taste, rec, moment }) => {
    if (signal.aborted) return;
    const byId = new Map(cat.tracks.map((x) => [x.id, x]));
    const used = sk.usedValues(cat), artists = sk.artistsOf(cat), people = new Map(artists.map((a) => [a.id, a]));
    const day = sk.dayNumber(siteMoment().date);
    const FIELDS = [["vibe", t("Feeling"), used.vibes], ["genre", t("Genre"), used.genres], ["instrument", t("Instrument"), used.instruments], ["region", t("Region"), used.regions],
      ["era", t("Era"), used.eras], ["mood", t("Mood"), used.moods], ["length", t("Length"), sk.LENGTHS.slice()]];
    const LENGTH = { short: t("under 3 minutes"), medium: t("3 to 6 minutes"), long: t("over 6 minutes") };
    const say = (f, v) => f === "instrumental" ? t("No singing") : f === "length" ? LENGTH[v] : word(v);
    // what goes well after what, and why: soundkit's matcher, which knows this catalogue
    const match = rec.matcher;
    const why = (x, f) => {
      if (f.different) return t("something different, but it begins with the notes this one ends on");
      const say1 = { notes: () => t("it begins with the notes this one ends on"), step: () => t("a sound close to this one"), tags: () => { const both = (f.track.vibes || []).filter((v) => x.vibes?.includes(v)); return both.length ? t("also {what}", { what: both.map((v) => word(v).toLowerCase()).join(", ") }) : t("of the same kind"); }, pace: () => t("it moves at the same pace"), enters: () => t("it enters as this one leaves") };
      return f.because.map((k) => say1[k]()).join(", ");
    };
    const goes = (x, n) => match.after(x, n).map((f) => ({ ...f, why: why(x, f) }));
    const minutes = (list) => Math.round(list.reduce((s, x) => s + x.seconds, 0) / 60);
    const artistLink = (name) => people.has(sk.slug(name)) ? `<a href="${pageOf("by", sk.slug(name))}" data-go>${esc(name)}</a>` : esc(name);
    const pieceLink = (x) => `<a href="${pageOf("piece", esc(x.id))}" data-go>${esc(x.title)}</a>`;
    const keyName = (k) => { const m = /^(\S+) (major|minor)$/.exec(sk.writtenKey(k || "")); return m ? (m[2] === "major" ? t("{note} major", { note: m[1] }) : t("{note} minor", { note: m[1] })) : ""; };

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
    const bar = wave($("#ms-bar"), { track: () => P.track(), position: () => P.position(), duration: () => P.duration(), seek: (s) => P.seek(s),
      time: (at, dur) => { posEl.textContent = clock(at); durEl.textContent = clock(dur); } });
    function paintStage() {
      const tk = P.track(), play = P.playing(), q = P.queue(), list = P.list(), at = list.indexOf(tk.id);
      stage.classList.toggle("playing", play);
      $("#ms-play").setAttribute("aria-pressed", String(play));
      $("#ms-play").setAttribute("aria-label", play ? t("Pause (M): {title}", tk) : t("Play (M): {title}", tk));
      $("#ms-title").innerHTML = pieceLink(tk);
      if (stage.dataset.face !== tk.id) { stage.dataset.face = tk.id; $("#ms-face").outerHTML = C.html(tk).replace("<span", '<span id="ms-face"'); }
      $("#ms-love").setAttribute("aria-pressed", String(q.liked.includes(tk.id)));
      $("#ms-sub").innerHTML = [artistLink(tk.composer), tk.performer && tk.performer !== tk.composer ? artistLink(tk.performer) : ""].filter(Boolean).join(" · ");
      $("#ms-why").textContent = at >= 0 ? t("{n} of {all} in this set", { n: at + 1, all: list.length }) : q.manual ? "" : q.why ? t("Chosen {why}", { why: q.why }) : "";
      onRecord();
      bar.paint();
      // what is playing needs no second button that plays it
      const set = lists.now(), onNow = !!set && at >= 0 && set.ids.includes(tk.id), toSet = $("#li-set");
      $("#mset-play").hidden = onNow;
      toSet.hidden = !onNow;
      if (onNow) toSet.innerHTML = `<span>${esc(t("{n} pieces, {min} minutes.", { n: set.ids.length, min: minutes(tracksOf(set.ids)) }))} ${esc(t("See them"))}</span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>`;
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
    on($("#ms-surprise"), "click", () => { P.surprise(); if (!P.playing()) { P.next(true); } });

    // ---- a set: from words, from a feeling, from the list, from a link
    // Words for sound, feelings and time are soundkit's, in every language of this page (saidIn); a sentence in another one
    // of them is read in that. The catalogue's own words are added as this page says them.
    const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    const lexicons = new Map();
    function lexicon(words) {
      const lang = sk.langOf(words, LANG);
      if (!lexicons.has(lang)) {
        const L = structuredClone(sk.saidIn(lang).lexicon);
        for (const v of [...used.vibes, ...used.moods]) L.feel[plain(word(v))] ??= { [v]: 1 };
        for (const v of [...used.genres, ...used.instruments, ...used.regions, ...used.eras]) L.must[plain(word(v))] ??= v;
        lexicons.set(lang, L);
      }
      return lexicons.get(lang);
    }
    /** "Dunkle Lieder" as the word lists have it: "dunkel lied". */
    const bare = (words) => sk.bare(words, sk.langOf(words, LANG));
    const askQ = $("#ask-q");
    const tracksOf = (ids) => ids.map((id) => byId.get(id)).filter(Boolean);
    function understood(s) {
      if (!s.wish) return "";
      const w = s.wish, out = [];
      const heard = [...Object.keys(w.feel).map(word), ...Object.entries(w.must).flatMap(([f, vs]) => vs.map((v) => say(f, v))), ...w.not.map((v) => t("not {what}", { what: word(v) }))];
      if (heard.length) out.push(t("Heard: {what}.", { what: heard.join(", ") }));
      if (s.relaxed.length) out.push(t("There is no {what} here that fits, so that was left out.", { what: s.relaxed.map((v) => word(v)).join(", ") }));
      if (w.unknown.length) out.push(t("Not understood: {what}.", { what: w.unknown.join(", ") }));
      if (!heard.length && !w.like.length) out.push(t("So it chose for the hour."));
      return out.join(" ");
    }
    const lists = window.KlangyLists({ signal, sk, cat, P, taste, rec, day, moment, SITE, byId, clock, open, minutes, understood, repaint: () => paintStage() });
    const { show } = lists;
    // ---- all the music on one record (js/atlas.js)
    const records = [];
    /** `stay`: what is touched is played, and the page stays as it is. */
    function record(host, { stay, feel }) {
      const r = window.KlangyAtlas({ signal, sk, cat, host, word, feel, src: (x) => `audio/${x.id}.mp3`, toggle: () => P.toggle(),
        play: (x, at) => {
          if (x.id === P.track().id && P.started()) return P.toggle();
          // a light of the set that is on: the set stays and goes on from there
          if (P.list().includes(x.id) && (stay || lists.now()?.ids.includes(x.id))) P.pick(x.id); else if (stay) P.setList(near(x)); else around(x);
          // it was being listened in to: it goes on where it was
          if (at) { const go = () => P.seek(at()); if (audio.readyState > 0) go(); else audio.addEventListener("loadedmetadata", go, { once: true }); }
        },
        quiet: () => { const was = P.playing(), mixing = stage2.sounding(); if (was) P.pause(); if (mixing) stage2.stop(); studio.pause(); return was ? () => P.play() : () => {}; } });
      records.push(() => { if (host.clientWidth) { const all = P.duration(); r.now(P.track(), { playing: P.playing(), share: all ? Math.min(1, P.position() / all) : 0, ids: P.list() }); } });
      return r;
    }
    const onRecord = () => records.forEach((paint) => paint());
    opened = onRecord;
    const map = record($("#atlas"), { feel: (name) => { askQ.value = word(name); hear(""); make(askQ.value); } });
    window.KlangyRecord = (host, o) => { const r = record(host, o); onRecord(); return r; }; // js/you.js
    const near = (x, take = 0) => map.atlas.around(x.id, { minutes: Number($("#ask-min").value), hidden: P.queue().hidden, take, cost: match.cost }).map((y) => y.id);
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
    function make(words, take = 0, wish = helped.get(words.trim())) {
      const made = sk.makeSet(cat, bare(words), { minutes: Number($("#ask-min").value), day, take, lexicon: lexicon(words), wish, hidden: P.queue().hidden, cost: match.cost, odds: rec.odds(taste.all(), { liked: P.queue().liked, hidden: P.queue().hidden }) });
      show({ name: words.trim() || t("For this hour"), ids: made.tracks.map((x) => x.id), ask: words || " ", take, wish: made.wish, relaxed: made.relaxed }, true);
      const mine = ++asked;
      // What the player did not understand by itself, a model reads on the web (any language), choosing only among
      // the catalogue's own words. The set is there at once; it is made again only if the answer adds something
      // and nobody has asked for anything else meanwhile.
      if (wish || !OWN_PAGES || !words.trim() || !(made.wish.unknown.length || sk.isEmptyWish(made.wish))) return;
      const vocabulary = { feel: [...(cat.vibes || []), ...cat.moods], genre: cat.genres, region: cat.regions, era: cat.eras, instrument: [...new Set(cat.tracks.flatMap((x) => x.instruments || []))] };
      fetch("/api/wish", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ words: words.trim().slice(0, 300), vocabulary }), signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((a) => {
          const read = a?.wish; if (!read || mine !== asked || askQ.value.trim() !== words.trim()) return;
          // a limit the player heard itself stays as it heard it ("piano" is an instrument before it is a genre)
          const own = made.wish, had = new Set(Object.values(own.must).flat()), must = { ...own.must };
          for (const [k, v] of Object.entries(read.must || {})) { const more = v.filter((x) => !had.has(x) || k === "instrumental"); if (more.length) must[k] = [...new Set([...(must[k] || []), ...more])]; }
          helped.set(words.trim(), { ...own, feel: { ...read.feel, ...own.feel }, must, not: [...new Set([...own.not, ...read.not])], energy: own.energy ?? read.energy, arc: own.arc ?? read.arc, unknown: [] });
          make(words, take);
        }).catch(() => {});
    }
    // the words of a menu are not in the page's messages
    $$("option", $("#ask-min")).forEach((o) => { const m = Number(o.value); o.textContent = m > 90 ? t("{n} hours", { n: m / 60 }) : t("{n} minutes", { n: m }); });
    const MENU_WORDS = { Bar: t("Bar"), Beat: t("Beat"), Off: t("Off"), "a part…": t("a part…"), Drums: t("Drums"), Bass: t("Bass"), Chords: t("Chords"), Tune: t("Tune") };
    [$("#pr-snap"), $("#pr-grid-q"), $("#pr-add")].flatMap((el) => [...el.options]).forEach((o) => { const w = MENU_WORDS[o.textContent]; if (w) o.textContent = w; });
    // ---- while one writes: what the words mean lights up on the record, and pieces with that name are offered
    const finds = $("#ask-finds");
    let meaning = 0;
    const called = (words) => {
      const typed = plain(words).split(/[^a-z0-9]+/).filter((w) => w.length > 2);
      if (!typed.length) return [];
      const names = (x) => plain(`${x.title} ${x.composer} ${x.performer || ""}`).split(/[^a-z0-9]+/);
      return sk.findTracks(cat, words).filter((x) => { const n = names(x); return typed.every((w) => n.some((m) => m.startsWith(w))); });
    };
    function hear(words) {
      const named = called(words);
      finds.hidden = !named.length;
      finds.innerHTML = named.slice(0, 4).map((x) => `<li><button type="button" data-find="${esc(x.id)}">${C.html(x)}<span class="mtrack-body"><strong class="mtrack-title">${esc(x.title)}</strong><span class="mtrack-meta">${esc(x.composer)} · ${clock(x.seconds)}</span></span></button></li>`).join("");
      const wish = words.trim().length > 2 ? sk.readWish(bare(words), cat, lexicon(words)) : null;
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
    if (!reduceMotion) {
      let shown = 0;
      const turn = setInterval(() => { if (!askQ.value && !document.hidden && app.dataset.now === "listen" && !$("#ask").contains(document.activeElement)) askQ.placeholder = EXAMPLES[(shown = (shown + 1) % EXAMPLES.length)]; }, 4500);
      signal.addEventListener("abort", () => clearInterval(turn));
    }
    on($("#ask"), "submit", (e) => {
      e.preventDefault();
      shutFinds(); map.only(null);
      // "add house beats" while something plays is about what plays
      const { touch, unknown } = sk.readTouch(bare(askQ.value), sk.saidIn(sk.langOf(askQ.value, LANG)).touches);
      if (touch.beat && !unknown.length && (P.playing() || stage2.sounding())) return stage2.say(askQ.value);
      make(askQ.value);
    });
    const again = (more = 1) => { const set = lists.now(), take = (set.take || 0) + more; if (set.near) around(byId.get(set.near), take); else make(set.ask, take); };
    on($("#mset-again"), "click", () => again());
    on($("#ask-min"), "change", () => { const set = lists.now(); $("#mset-more").open = false; if (set?.near || set?.ask) again(0); });

    // ---- the catalogue: its filters narrow this list, not what is playing; they are kept in the address
    const filtersEl = $("#ms-filters"), qEl = $("#ms-q"), listEl = $("#ms-list");
    const wide = matchMedia("(min-width: 900px)"); // on a phone the groups stay shut, so the list is near
    let sel = {}, q = "", visible = cat.tracks;
    filtersEl.innerHTML = FIELDS.map(([f, label, values], i) => values.length < 2 ? "" : `<details class="mf-group" data-field="${f}"${i || !wide.matches ? "" : " open"}><summary class="mf-label">${esc(label)}<span class="mf-n"></span></summary><div class="mf-chips">${values.map((v) => `<button type="button" class="chip${f === "vibe" ? feelClass : ""}" data-mf="${f}" data-mv="${esc(v)}" aria-pressed="false" style="--c1:${f === "vibe" ? C.colour(v) : "none"}">${esc(say(f, v))} <span class="n"></span></button>`).join("")}</div></details>`).join("")
      + `<button type="button" class="chip" data-mf="instrumental" data-mv="1" aria-pressed="false">${esc(t("No singing"))}</button>`;
    listEl.innerHTML = cat.tracks.map((x) => `<li class="mtrack" data-row="${esc(x.id)}"><button type="button" class="mtrack-btn" data-mpick="${esc(x.id)}"><span class="mtrack-state">${C.html(x)}${icon}</span><span class="mtrack-body"><strong class="mtrack-title">${esc(x.title)}</strong><span class="mtrack-meta">${esc([x.composer, x.performer !== x.composer ? x.performer : ""].filter(Boolean).join(" · "))}</span></span><span class="mtrack-tags">${(x.vibes || []).map((v) => esc(word(v))).join(" · ")}</span><span class="mtrack-right">${clock(x.seconds)}</span></button><button type="button" class="mset-x mtrack-mix" data-mixit="${esc(x.id)}" aria-label="${esc(t("Mix {title}", x))}" title="${esc(t("Mix it"))}">${mixIcon}</button><button type="button" class="mset-x" data-add="${esc(x.id)}" aria-label="${esc(t("Add {title} to a playlist", x))}">+</button><a class="mtrack-src" href="${pageOf("piece", esc(x.id))}" data-go aria-label="${esc(t("About {title}", x))}">${esc(t("About"))}</a></li>`).join("");
    const rows = new Map($$("[data-row]", listEl).map((li) => [li.dataset.row, li]));
    function paintList() {
      const counts = sk.selectionCounts(cat, sel);
      $$("[data-mf]", filtersEl).forEach((b) => {
        const { mf, mv } = b.dataset, pressed = !!sel[mf]?.includes(mv), n = mf === "instrumental" ? sk.selectTracks(cat, { ...sel, instrumental: ["1"] }).length : counts[mf]?.[mv] ?? 0;
        b.setAttribute("aria-pressed", String(pressed)); b.hidden = !pressed && !n;
        const nEl = $(".n", b); if (nEl) nEl.textContent = String(n);
      });
      $$("details", filtersEl).forEach((d) => { const n = sel[d.dataset.field]?.length || 0; $(".mf-n", d).textContent = n ? String(n) : ""; if (n && wide.matches) d.open = true; });
      const who = people.get(view.artist), mine = who && new Set([...who.wrote, ...who.plays].map((x) => x.id));
      visible = sk.findTracks(cat, q, sel).filter((x) => !mine || mine.has(x.id));
      const now = new Set(visible.map((x) => x.id));
      rows.forEach((li, id) => { li.hidden = !now.has(id); });
      $("#ms-clear").hidden = !sk.isNarrowed(sel) && !q && !who;
      $("#ms-none").hidden = visible.length > 0; $("#ms-playall").disabled = !visible.length;
      const vibes = sel.vibe || [];
      $("#ms-read").hidden = !vibes.length; $("#ms-read").href = `https://tlonix.com/library.html${vibes.length ? `?vibe=${vibes.join(",")}` : ""}`;
      $("#ms-count").textContent = t("{n} of {total} recordings", { n: visible.length, total: cat.tracks.length });
    }

    // ---- a piece, a person: their own view above the list, with its own address
    let view = {};
    const profile = $("#mprofile");
    const fact = (k, v) => v ? `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>` : "";
    const heardOf = (x) => { const h = taste.all()[x.id]; return h?.n ? (h.n === 1 ? t("Heard once") : t("Heard {n} times", { n: h.n })) : t("Not heard yet"); };
    // ---- in numbers: what the program that heard every recording measured, said plainly. For a person it is
    // the middle of their recordings here. The same numbers choose the manner for "something new like this".
    const meter = (label, low, high, v) => `<div class="mnum"><span class="mnum-k">${esc(label)}</span><span class="mnum-bar"><i style="left:${Math.round(Math.max(0, Math.min(1, v)) * 100)}%"></i></span><span class="mnum-ends"><small>${esc(low)}</small><small>${esc(high)}</small></span></div>`;
    function measured(list) {
      const heard = list.map((y) => y.sound).filter((y) => y && y.motion != null);
      if (!heard.length) return null;
      const mid = (k) => heard.reduce((sum, y) => sum + (y[k] ?? 0), 0) / heard.length;
      const beats = list.map((y) => y.sound?.bpm).filter(Boolean).map(Math.round), keys = new Map();
      for (const y of list) { const k = keyName(y.key || y.sound?.keyIn); if (k) keys.set(k, (keys.get(k) || 0) + 1); }
      return { n: heard.length, motion: mid("motion"), bright: mid("bright"), range: mid("range"), beats, keys: [...keys].sort((m, k) => k[1] - m[1]).slice(0, 3).map((k) => k[0]) };
    }
    function inWords(m) {
      const said = [m.motion < 0.25 ? t("still") : m.motion > 0.54 ? t("full of movement") : "", m.bright < 0.4 ? t("dark") : m.bright > 0.83 ? t("bright") : "", m.range < 0.22 ? t("even in loudness") : m.range > 0.56 ? t("from very quiet to very loud") : ""].filter(Boolean);
      return said.length ? said.join(", ") : t("in the middle of everything here");
    }
    /** The studio's manner nearest to these numbers: its tempo for the movement, its tone for the brightness. */
    function mannerFor(m) {
      const tempo = 60 + m.motion * 115, tone = (m.bright - 0.5) * 0.3;
      return Object.entries(sk.STYLES).map(([name, st]) => [Math.abs((st.bpm[0] + st.bpm[1]) / 2 - tempo) / 115 + Math.abs(st.master.tone - tone) * 2 + Math.abs(st.master.space - (1 - m.motion)) * 0.3, name]).sort((p, r) => p[0] - r[0])[0][1];
    }
    function numbers(list, one) {
      const m = measured(list);
      if (!m) return "";
      const tempo = m.beats.length ? (Math.min(...m.beats) === Math.max(...m.beats) ? t("{n} beats a minute", { n: m.beats[0] }) : t("{low} to {high} beats a minute", { low: Math.min(...m.beats), high: Math.max(...m.beats) })) : "";
      return `<p class="mf-label">${esc(t("In numbers"))}</p><div class="mnums">${meter(t("Movement"), t("still"), t("always moving"), m.motion)}${meter(t("Colour"), t("dark"), t("bright"), m.bright)}${meter(t("Loudness"), t("even"), t("quiet to loud"), m.range)}</div>
        <p class="mnum-line">${esc(one ? t("Measured in this recording: {words}.", { words: inWords(m) }) : t("Across {n} recordings: {words}.", { n: m.n, words: inWords(m) }))}${m.keys.length && !one ? ` ${esc(t("Most often in {keys}.", { keys: m.keys.join(", ") }))}` : ""}${tempo ? ` ${esc(tempo)}.` : ""}</p>`;
    }
    const asChip = (id, style) => `<button type="button" class="chip" data-as="${esc(style)}" data-of="${esc(id)}">${esc(t(style))}</button>`;
    const hearAs = (x) => `<p class="mf-label">${esc(t("Hear it as"))}</p><div class="mf-chips">${sk.STYLE_NAMES.map((st) => asChip(x.id, st)).join("")}</div>`;
    function newLike(a, all) {
      const m = measured(all);
      if (!m) return "";
      const feel = new Map();
      for (const y of all) for (const v of y.vibes || []) if (sk.FEELINGS.includes(v)) feel.set(v, (feel.get(v) || 0) + 1);
      const feeling = [...feel].sort((p, r) => r[1] - p[1])[0]?.[0] || "Dreamlike", style = mannerFor(m);
      return `<div class="mstage-actions"><button type="button" class="btn small" data-manner="${esc(`${feeling} ${style}`)}">${esc(t("Make something new from these numbers"))}</button><span class="mnum-line">${esc(t("{feeling}, {style}", { feeling: word(feeling), style: t(style) }))}</span></div>`;
    }
    // what goes on top of a piece, or under it, by what each would bring: the same offers as on the empty side in Mix
    const BRINGS = { beat: t("gives it a beat"), tune: t("puts a tune on top"), step: t("stays in step"), alike: t("sounds like it"), turn: t("nobody would expect it") };
    const besideRow = (x, y, why) => `<li>${C.html(y)}<span class="mtrack-body"><a href="${pageOf("piece", esc(y.id))}" data-go>${esc(y.title)}</a> <span>${esc(y.composer)} · ${esc(why)}</span></span><button type="button" class="btn small" data-hear="${esc(x.id)} ${esc(y.id)}">${esc(t("Hear both"))}</button><button type="button" class="btn small quiet" data-both="${esc(x.id)} ${esc(y.id)}">${esc(t("Make one track of them"))}</button></li>`;
    const beside = (x) => `<ul class="mgoes">${sk.partnersFor(x, cat.tracks, { cost: match.cost, odds: odds(), each: 2 }).flatMap((k) => k.list).map((p) => besideRow(x, p.track, BRINGS[p.kind])).join("")}</ul>`;
    function paintProfile() {
      const x = byId.get(view.piece), a = people.get(view.artist);
      profile.hidden = !x && !a;
      if (x) {
        const s = x.sound, key = keyName(x.key || (s?.keyIn === s?.keyOut ? s?.keyIn : ""));
        profile.innerHTML = `<header class="mp-head">${C.html(x, "big")}<div><p class="mstage-eyebrow">${esc(t("Piece"))}</p><h3 class="mset-title" tabindex="-1">${esc(x.title)}</h3><p class="mstage-sub">${artistLink(x.composer)}${x.performer && x.performer !== x.composer ? `, ${t("played by {name}", { name: artistLink(x.performer) })}` : ""}</p></div></header>
          <dl class="mfacts">${fact(t("Work"), x.work ? `<span lang="mul">${esc(x.work)}</span>` : "")}${fact(t("Feeling"), (x.vibes || []).map((v) => esc(word(v))).join(", "))}${fact(t("Instrument"), (x.instruments || []).map((v) => esc(word(v))).join(", "))}${fact(t("Era"), esc(word(x.era || "")))}${fact(t("Region"), esc(word(x.region || "")))}${fact(t("Key"), esc(key))}${fact(t("Beat"), s?.bpm ? esc(t("{n} a minute", { n: Math.round(s.bpm) })) : "")}${fact(t("Length"), clock(x.seconds))}${fact(t("You"), esc(heardOf(x)))}${fact(t("Licence"), `${licence(x)} · <a href="${esc(x.source)}">${esc(t("Source record"))}</a>`)}</dl>
          <div class="mstage-actions"><button type="button" class="btn small primary" data-mpick="${esc(x.id)}">${esc(t("Play"))}</button><button type="button" class="btn small" data-mixit="${esc(x.id)}">${esc(t("Mix it"))}</button><button type="button" class="btn small" data-remix="${esc(x.id)}">${esc(t("Remix it"))}</button><button type="button" class="btn small" data-from="${esc(x.id)}">${esc(t("Play a set like this"))}</button><a class="btn small quiet" href="${OWN_PAGES ? HOME : "?"}" data-go>${esc(t("Close"))}</a></div>
          ${numbers([x], true)}${hearAs(x)}
          <p class="mf-label">${esc(t("Goes with it"))}</p>${beside(x)}`;
      } else if (a) {
        const all = [...a.wrote, ...a.plays], tally = (f) => { const n = new Map(); all.forEach((y) => (y[f] || []).forEach((v) => n.set(v, (n.get(v) || 0) + 1))); return [...n].sort((m, k) => k[1] - m[1]).slice(0, 4).map(([v]) => esc(word(v))).join(", "); };
        const near = new Map();
        for (const y of all) for (const z of sk.similarTracks(cat.tracks, y, 6)) if (z.composer !== a.name && people.has(sk.slug(z.composer))) near.set(z.composer, (near.get(z.composer) || 0) + 1);
        profile.innerHTML = `<p class="mstage-eyebrow">${esc(a.wrote.length ? t("Composer") : t("Performer"))}</p><h3 class="mset-title" tabindex="-1">${esc(a.name)}</h3><p class="mstage-sub">${esc(t("{n} recordings here, {min} minutes", { n: all.length, min: minutes(all) }))} · ${esc(t("you have heard {n} of them", { n: all.filter((y) => taste.all()[y.id]?.n > 0).length }))}</p>
          <dl class="mfacts">${fact(t("Feeling"), tally("vibes"))}${fact(t("Instrument"), tally("instruments"))}${fact(t("Era"), esc([...new Set(all.map((y) => word(y.era || "")))].join(", ")))}</dl>
          <div class="mstage-actions"><button type="button" class="btn small primary" data-all>${esc(t("Play"))}</button><a class="btn small quiet" href="${OWN_PAGES ? HOME : "?"}" data-go>${esc(t("Close"))}</a></div>
          ${numbers(all, false)}${newLike(a, all)}
          ${near.size ? `<p class="mf-label">${esc(t("Close to"))}</p><div class="mf-chips">${[...near].sort((m, k) => k[1] - m[1]).slice(0, 5).map(([n]) => `<a class="chip" href="${pageOf("by", sk.slug(n))}" data-go>${esc(n)}</a>`).join("")}</div>` : ""}`;
      } else profile.innerHTML = "";
    }
    function readAddress() {
      const p = new URLSearchParams(location.search), raw = {};
      for (const f of [...FIELDS.map((x) => x[0]), "instrumental"]) { const v = p.get(f); if (v) raw[f] = v.split(","); }
      sel = sk.cleanSelection(cat, raw); q = p.get("q") || ""; qEl.value = q;
      view = pageAt(location.href);
      const shared = sk.setFromParams(p, cat);
      if (shared) show({ name: shared.name || t("A set for you"), ids: shared.ids }, false);
      if (!shared && (view.piece || view.artist || q || sk.isNarrowed(sel))) open("all");
      paintProfile(); paintList(); paintStage();
      return shared;
    }
    function writeAddress(push) {
      const p = new URLSearchParams();
      for (const [f, v] of Object.entries(sel)) if (v?.length) p.set(f, v.join(","));
      if (q) p.set("q", q);
      const own = view.piece ? pageOf("piece", view.piece) : view.artist ? pageOf("by", view.artist) : "";
      if (!OWN_PAGES) for (const [k, v] of Object.entries(view)) if (v) p.set(k, v);
      history[push ? "pushState" : "replaceState"](history.state, "", `${OWN_PAGES ? own || HOME.replace(/(.)\/$/, "$1") : location.pathname}${p.size ? `?${p}` : ""}`);
    }
    function clear() { sel = {}; q = ""; qEl.value = ""; view = {}; writeAddress(true); paintProfile(); paintList(); }
    on(filtersEl, "click", (e) => { const b = e.target.closest("[data-mf]"); if (b) { sel = sk.toggle(sel, b.dataset.mf, b.dataset.mv); writeAddress(false); paintList(); } });
    on(qEl, "input", () => { q = qEl.value.trim(); writeAddress(false); paintList(); });
    on($("#ms-clear"), "click", clear);
    on($("#ms-playall"), "click", () => { P.setList(visible.map((x) => x.id)); });
    addEventListener("popstate", () => readAddress(), { signal });
    on(app, "click", (e) => {
      const a = e.target.closest("a[data-go]");
      if (a && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        view = pageAt(a.getAttribute("href"));
        if (view.artist) { sel = {}; q = ""; qEl.value = ""; }
        writeAddress(true); paintProfile(); paintList(); paintStage();
        open("all");
        if (!profile.hidden) { $("#main").scrollTop = 0; $("h3", profile).focus({ preventScroll: true }); }
        return;
      }
      const b = e.target.closest("button");
      if (!b || b.closest("#mset-list")) return; // js/playlists.js
      if (b.dataset.mpick) pick(b.dataset.mpick);
      else if (b.dataset.add) lists.ask(b.dataset.add, b);
      else if (b.dataset.mixit) stage2.put(byId.get(b.dataset.mixit));
      else if (b.dataset.hear) stage2.both(...b.dataset.hear.split(" ").map((id) => byId.get(id)));
      else if (b.dataset.as) making.remixOf([b.dataset.of], b.dataset.as);
      else if (b.dataset.manner) making.wish(b.dataset.manner);
      else if (b.dataset.remix) making.remixOf([b.dataset.remix]);
      else if (b.dataset.both) making.remixOf(b.dataset.both.split(" "), "deep house");
      else if (b.dataset.all != null) P.setList(visible.map((x) => x.id));
      else if (b.dataset.from) {
        const x = byId.get(b.dataset.from), near = [x, ...match.after(x, 9).map((f) => f.track)];
        show({ name: t("Like {title}", x), ids: sk.orderSet(near, { from: x.id, cost: match.cost }).map((y) => y.id) }, true);
      }
    });

    // ---- Mix: two records and what lies between them (js/stage.js, js/booth.js, js/picker.js)
    const odds = () => rec.odds(taste.all(), { liked: P.queue().liked, hidden: P.queue().hidden });
    const stage2 = window.KlangyStage({ signal, sk, cat, rec, P, word, clock, lexicon, open, odds, playlists: () => lists.kept(),
      quietOthers: () => { if (P.playing()) P.pause(); studio.pause(); } });
    on($("#mset-mix"), "click", () => stage2.playSet(tracksOf(lists.now().ids)));

    // ---- Make: a record that is being made (js/studio.js), its screen (js/make.js) and every clip of it (js/timeline.js)
    const hush = () => { if (P.playing()) P.pause(); stage2.stop(); };
    const studio = window.KlangyStudio({ signal, sk, cat, word, lexicon, keyName, quiet: hush });
    const making = window.KlangyMake({ signal, sk, cat, rec, P, S: studio, word, clock, keyName, odds, playlists: () => lists.kept(), open, quiet: hush,
      timeline: window.KlangyTimeline({ signal, sk, cat, S: studio, quiet: hush }),
      // a finished piece goes on a record like any other, so it can be mixed into another
      toDeck: (track) => stage2.put(track) });
    window.KlangyNow = () => (app.dataset.now === "make" ? making.now() : stage2.now()); // js/guide.js tells the model what is on the screen
    const NOW = { remix: () => making.remixOf([P.track().id]), mix: () => open("decks") /* what plays goes on there by itself */, hide: away };
    on($("#ms-remix"), "click", NOW.remix);
    on($("#ms-mix"), "click", NOW.mix);
    on($("#li-set"), "click", () => $("#mset").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }));
    on($(".li-now"), "click", (e) => NOW[e.target.closest("[data-now]")?.dataset.now]?.());

    // ---- asked from outside the page: the desktop's command and Virgil (bitbaum/tlonix, music/shell)
    const quiet = () => { studio.pause(); stage2.stop(); P.pause(); };
    const ASKS = { play: (a) => { askQ.value = a.words; stage2.stop(); make(a.words); }, make: (a) => making.wish(a.words), change: (a) => { if (studio.has() && (studio.playing() || app.dataset.now === "make")) return making.change(a.words); stage2.say(a.words); }, pause: quiet, resume: () => { if (!P.playing() && !stage2.sounding()) P.toggle(); } };
    const waiting = window.roomAsks || [];
    window.roomAsks = { push: (a) => ASKS[a?.do]?.(a) };

    const unsub = P.subscribe((ev) => {
      if (signal.aborted) return;
      if (ev === "time") { bar.paint(); return onRecord(); }
      if (P.playing()) studio.pause();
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

    if (!readAddress() && P.list().length) show({ name: t("Your set"), ids: P.list() }, false);
    lists.paintKept(); lists.paintFor();
    waiting.forEach((a) => window.roomAsks.push(a));
    $("#ma-langs").innerHTML = LOCALES.map(([code, name]) => `<a href="/${code === "en" ? "" : code}" lang="${code}"${code === LANG ? ' aria-current="page"' : ""}>${name}</a>`).join(" · ");
  }).catch((e) => window.reportError?.(e));
});
