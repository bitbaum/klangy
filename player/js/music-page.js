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
  }
  $$("[data-show]", app).forEach((b) => on(b, "click", () => open(b.dataset.show)));
  const icon = `<svg class="ic i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.8v12.4L18.5 12z"/></svg><svg class="ic i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 6v12M15.5 6v12"/></svg>`;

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
    const keyName = (k) => { const m = /^(\S+) (major|minor)$/.exec(k || ""); return m ? (m[2] === "major" ? t("{note} major", { note: m[1] }) : t("{note} minor", { note: m[1] })) : ""; };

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
      $("#ms-love").setAttribute("aria-pressed", String(q.liked.includes(tk.id)));
      $("#ms-sub").innerHTML = [artistLink(tk.composer), tk.performer && tk.performer !== tk.composer ? artistLink(tk.performer) : ""].filter(Boolean).join(" · ");
      $("#ms-why").textContent = at >= 0 ? t("{n} of {all} in this set", { n: at + 1, all: list.length }) : q.manual ? "" : q.why ? t("Chosen {why}", { why: q.why }) : "";
      if (stage.dataset.like !== tk.id) {
        stage.dataset.like = tk.id;
        $("#ms-like").innerHTML = goes(tk, 5).map(({ track: x, why: w }) => `<button type="button" class="chip" data-mpick="${esc(x.id)}" title="${esc(w)}">${esc(x.title)}</button>`).join("");
      }
      bar.paint();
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
    on($("#ms-hide"), "click", () => { P.hide(); lists.paintFor(); });
    on($("#ms-love"), "click", () => { P.like(); lists.paintKept(); lists.paintFor(); });
    on($("#ms-surprise"), "click", () => { P.surprise(); if (!P.playing()) { P.next(true); } });

    // ---- a set: from words, from a feeling, from the list, from a link
    // In another language the word list also knows that language's words for each feeling (the messages below hold them).
    const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    const lexicon = (() => {
      const L = structuredClone(sk.LEXICON);
      const add = (words, v) => words.split(",").map(plain).filter(Boolean).forEach((w) => { L.feel[w] ??= { [v]: 1 }; });
      add(t("passionate, passion, intense, in love"), "Passionate"); add(t("psychedelic, trippy, strange"), "Psychedelic");
      add(t("dreamy, dreamlike, dream, floating"), "Dreamlike"); add(t("melancholic, sad, sadness, longing"), "Melancholic");
      add(t("tender, gentle, soft, warm"), "Tender"); add(t("calm, peaceful, quiet, relaxing, relax"), "Serene");
      add(t("sacred, spiritual, holy, prayer"), "Sacred"); add(t("vast, epic, space, cosmic"), "Vast");
      add(t("dark, gloomy, eerie"), "Dark"); add(t("playful, happy, light, joy"), "Playful");
      add(t("night, evening"), "Night"); add(t("rain, rainy"), "Rain"); add(t("morning, sunrise"), "Morning"); add(t("concentrate, focus, reading, work"), "Deep");
      for (const v of [...used.vibes, ...used.moods]) L.feel[plain(word(v))] ??= { [v]: 1 };
      for (const v of [...used.genres, ...used.instruments, ...used.regions, ...used.eras]) L.must[plain(word(v))] ??= v;
      L.skip.push(...t("something, some, music, for, a, an, the, and, with, to, my, me, very, please").split(",").map(plain));
      return L;
    })();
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
    const lists = window.KlangyLists({ signal, sk, cat, P, taste, rec, day, moment, SITE, byId, word, open, minutes, understood, icon, repaint: () => paintStage() });
    const { show } = lists;
    // words are never put into the address: what somebody feels is theirs
    let asked = 0;
    const helped = new Map(); // a sentence a model has read once is not sent again
    function make(words, take = 0, wish = helped.get(words.trim())) {
      const made = sk.makeSet(cat, words, { minutes: Number($("#ask-min").value), day, take, lexicon, wish, hidden: P.queue().hidden, cost: match.cost, odds: rec.odds(taste.all(), { liked: P.queue().liked, hidden: P.queue().hidden }) });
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
    $("#ask").hidden = false;
    $("#ask-vibes").hidden = false;
    $("#ask-vibes").innerHTML = used.vibes.map((v) => `<button type="button" class="chip" data-vibe="${esc(v)}">${esc(word(v))}</button>`).join("");
    on($("#ask"), "submit", (e) => {
      e.preventDefault();
      // "add house beats" while something plays is about what plays
      const { touch, unknown } = sk.readTouch(askQ.value, touchWords);
      if (touch.beat && !unknown.length && (P.playing() || state(0).playing || state(1).playing)) return alter(askQ.value);
      make(askQ.value);
    });
    on($("#ask-vibes"), "click", (e) => { const b = e.target.closest("[data-vibe]"); if (b) { askQ.value = word(b.dataset.vibe); make(askQ.value); } });
    on($("#mset-again"), "click", () => { const set = lists.now(); make(set.ask, (set.take || 0) + 1); });

    // ---- the catalogue: its filters narrow this list, not what is playing; they are kept in the address
    const filtersEl = $("#ms-filters"), qEl = $("#ms-q"), listEl = $("#ms-list");
    const wide = matchMedia("(min-width: 900px)"); // on a phone the groups stay shut, so the list is near
    let sel = {}, q = "", visible = cat.tracks;
    filtersEl.innerHTML = FIELDS.map(([f, label, values], i) => values.length < 2 ? "" : `<details class="mf-group" data-field="${f}"${i || !wide.matches ? "" : " open"}><summary class="mf-label">${esc(label)}<span class="mf-n"></span></summary><div class="mf-chips">${values.map((v) => `<button type="button" class="chip" data-mf="${f}" data-mv="${esc(v)}" aria-pressed="false">${esc(say(f, v))} <span class="n"></span></button>`).join("")}</div></details>`).join("")
      + `<button type="button" class="chip" data-mf="instrumental" data-mv="1" aria-pressed="false">${esc(t("No singing"))}</button>`;
    listEl.innerHTML = cat.tracks.map((x) => `<li class="mtrack" data-row="${esc(x.id)}"><button type="button" class="mtrack-btn" data-mpick="${esc(x.id)}"><span class="mtrack-state">${icon}</span><span class="mtrack-body"><strong class="mtrack-title">${esc(x.title)}</strong><span class="mtrack-meta">${esc([x.composer, x.performer !== x.composer ? x.performer : ""].filter(Boolean).join(" · "))}</span></span><span class="mtrack-tags">${(x.vibes || []).map((v) => esc(word(v))).join(" · ")}</span><span class="mtrack-right">${clock(x.seconds)}</span></button><button type="button" class="mset-x" data-add="${esc(x.id)}" aria-label="${esc(t("Add {title} to a playlist", x))}">+</button><a class="mtrack-src" href="${pageOf("piece", esc(x.id))}" data-go aria-label="${esc(t("About {title}", x))}">${esc(t("About"))}</a></li>`).join("");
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
    function paintProfile() {
      const x = byId.get(view.piece), a = people.get(view.artist);
      profile.hidden = !x && !a;
      if (x) {
        const s = x.sound, key = keyName(x.key || (s?.keyIn === s?.keyOut ? s?.keyIn : ""));
        profile.innerHTML = `<p class="mstage-eyebrow">${esc(t("Piece"))}</p><h3 class="mset-title" tabindex="-1">${esc(x.title)}</h3><p class="mstage-sub">${artistLink(x.composer)}${x.performer && x.performer !== x.composer ? `, ${t("played by {name}", { name: artistLink(x.performer) })}` : ""}</p>
          <dl class="mfacts">${fact(t("Work"), x.work ? `<span lang="mul">${esc(x.work)}</span>` : "")}${fact(t("Feeling"), (x.vibes || []).map((v) => esc(word(v))).join(", "))}${fact(t("Instrument"), (x.instruments || []).map((v) => esc(word(v))).join(", "))}${fact(t("Era"), esc(word(x.era || "")))}${fact(t("Region"), esc(word(x.region || "")))}${fact(t("Key"), esc(key))}${fact(t("Beat"), s?.bpm ? esc(t("{n} a minute", { n: Math.round(s.bpm) })) : "")}${fact(t("Length"), clock(x.seconds))}${fact(t("You"), esc(heardOf(x)))}${fact(t("Licence"), `${licence(x)} · <a href="${esc(x.source)}">${esc(t("Source record"))}</a>`)}</dl>
          <div class="mstage-actions"><button type="button" class="btn small primary" data-mpick="${esc(x.id)}">${esc(t("Play"))}</button><button type="button" class="btn small" data-mixit="${esc(x.id)}">${esc(t("Mix it"))}</button><button type="button" class="btn small" data-remix="${esc(x.id)}">${esc(t("Remix it"))}</button><button type="button" class="btn small" data-from="${esc(x.id)}">${esc(t("Play a set like this"))}</button><a class="btn small quiet" href="${OWN_PAGES ? HOME : "?"}" data-go>${esc(t("Close"))}</a></div>
          ${numbers([x], true)}${hearAs(x)}
          <p class="mf-label">${esc(t("Goes with"))}</p><ul class="mgoes">${goes(x, 6).map(({ track: y, why: w }) => `<li><a href="${pageOf("piece", esc(y.id))}" data-go>${esc(y.title)}</a> <span>${esc(w)}</span> <button type="button" class="btn small quiet" data-both="${esc(x.id)} ${esc(y.id)}">${esc(t("Both in one track"))}</button></li>`).join("")}</ul>`;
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
      if (!shared && (view.piece || view.artist || [...p.keys()].some((k) => k !== "view"))) open("all");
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
      else if (b.dataset.mixit) { startMix(byId.get(b.dataset.mixit)); open("decks"); }
      else if (b.dataset.as) studio.remixOf([b.dataset.of], b.dataset.as);
      else if (b.dataset.manner) studio.wish(b.dataset.manner);
      else if (b.dataset.remix) studio.remixOf([b.dataset.remix]);
      else if (b.dataset.both) studio.remixOf(b.dataset.both.split(" "), "deep house");
      else if (b.dataset.all != null) P.setList(visible.map((x) => x.id));
      else if (b.dataset.from) {
        const x = byId.get(b.dataset.from), near = [x, ...match.after(x, 9).map((f) => f.track)];
        show({ name: t("Like {title}", x), ids: sk.orderSet(near, { from: x.id, cost: match.cost }).map((y) => y.id) }, true);
      }
    });

    // ---- the decks. Made at the first touch (a browser gives sound only then) and kept for the visit.
    const deckEls = $$(".deck[data-deck]"), fade = $("#mix-x"), mixSay = $("#mix-say"), autoBtn = $("#mix-auto");
    const D = () => window.__klangyDecks;
    let unmix = null, unbeat = null;
    function decks() {
      if (!D()) {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const safe = ctx.createDynamicsCompressor(); // two loud moments at once must not crackle
        safe.threshold.value = -3; safe.knee.value = 0; safe.ratio.value = 20; safe.attack.value = 0.002; safe.connect(ctx.destination);
        const audio = [new Audio(), new Audio()];
        audio.forEach((a) => { a.crossOrigin = "anonymous"; a.preload = "auto"; });
        const music = ctx.createGain(); // both decks together: it makes room for each kick
        music.connect(safe);
        window.__klangyDecks = { ctx, safe, audio, M: sk.createMixer({ audio, out: audio.map((a) => sk.webAudioDeck(ctx, a, music)), src: (x) => x.src || `audio/${x.id}.mp3` }), B: sk.createBeat({ ctx, to: safe, duck: music.gain }) };
      }
      const { ctx, M } = D();
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      unbeat ??= D().B.subscribe((e) => (e === "step" ? paintSteps() : paintBeat()));
      unmix ??= M.subscribe((e) => { if (e === "time") { waves.forEach((w) => w.paint()); } else paintDecks(); if (e === "error") mixSay.textContent = t("That file would not play."); });
      return M;
    }
    const state = (i) => D()?.M.deck(i) || { track: null, playing: false, position: 0, duration: 0, tone: 0, rate: 1, vinyl: false, effects: { drive: 0, echo: 0, space: 0 } };
    const waves = deckEls.map((el, i) => wave($(".deck-wave", el), { track: () => state(i).track, position: () => state(i).position, duration: () => state(i).duration, seek: (s) => decks().seek(i, s) }));
    const wheel = (x, end) => { const k = sk.parseKey(x?.key || x?.sound?.[end] || ""); return k ? sk.camelot(k) : ""; };
    let lastDecks = "";
    function paintDecks() {
      if (signal.aborted) return;
      const M = D()?.M, s = [state(0), state(1)];
      $("#first").hidden = !!(s[0].track || s[1].track);
      deckEls.forEach((el, i) => {
        const x = s[i].track;
        el.classList.toggle("playing", s[i].playing);
        el.classList.toggle("air", !!M && !!x && M.onAir() === i);
        $(".deck-play", el).setAttribute("aria-pressed", String(s[i].playing)); $(".deck-play", el).disabled = !x;
        $(".deck-title", el).textContent = x ? x.title : t("Empty");
        $(".deck-by", el).textContent = x ? x.composer : t("Drop a piece here");
        $(".deck-facts", el).textContent = x ? [keyName(x.key || x.sound?.keyIn), wheel(x, "keyIn"), x.sound?.bpm ? t("{n} beats a minute", { n: Math.round(x.sound.bpm) }) : "", ...(x.vibes || []).map(word)].filter(Boolean).join(" · ") : "";
        if (document.activeElement !== $(".deck-tone", el)) $(".deck-tone", el).value = String(s[i].tone);
        if (document.activeElement !== $(".deck-rate", el)) $(".deck-rate", el).value = String(s[i].rate);
        $$(".deck-fx", el).forEach((f) => { if (document.activeElement !== f) f.value = String(s[i].effects[f.dataset.fx]); });
        waves[i].paint();
      });
      const now = `${s[0].track?.id}/${s[1].track?.id}/${M ? M.onAir() : 0}/${s[0].playing}/${s[1].playing}`;
      if (now !== lastDecks) { lastDecks = now; document.dispatchEvent(new CustomEvent("klangy:decks")); }
      if (!M) return;
      if (!M.blending() ? document.activeElement !== fade : true) fade.value = String(M.fader());
      autoBtn.setAttribute("aria-pressed", String(M.auto()));
      autoBtn.textContent = M.auto() ? t("Mixing by itself") : t("Let it mix");
      const air = M.onAir(), here = s[air].track, next = M.auto() ? (M.upcoming()[0] || null) : s[air ? 0 : 1].track;
      if (M.blending()) mixSay.textContent = t("Changing over…");
      else if (here && next) {
        const how = sk.transition(here, next);
        const why = { ending: t("it is left to end, then a breath"), "two-voices": t("two voices do not go over each other"), "far-keys": t("their keys clash, so better one after the other"), jump: t("they are too far apart to overlap"), "near-keys": t("their keys agree: they can sound together"), "same-air": t("they sound alike: they can overlap"), unmeasured: t("a short overlap is safe") }[how.because];
        mixSay.textContent = t("{here}, then {next}: {why}.", { here: here.title, next: next.title, why });
      } else mixSay.textContent = "";
    }
    /** The decks speak, so the page's player is quiet; and the other way round. */
    const hush = () => { if (P.playing()) P.pause(); studio.pause(); window.KlangyDesk?.stop(); };
    // what the list of pieces (js/crate.js) and the sound field (js/pad.js) need of these decks
    window.KlangyMix = {
      tracks: () => [state(0).track, state(1).track],
      playing: () => [state(0).playing, state(1).playing],
      air: () => D()?.M.onAir() ?? 0,
      load(i, x) { const M = decks(); M.load(i, x); paintDecks(); },
      stop() { if (D()) { D().M.stop(); D().B.stop(); } },
      quietStudio: () => studio.pause(),
      sound: (i) => { const s = state(i); return { tone: s.tone, ...s.effects }; },
      setSound(i, name, v) { const M = decks(); if (name === "tone") M.setTone(i, v); else M.setEffect(i, name, v); },
    };
    deckEls.forEach((el, i) => {
      on($(".deck-play", el), "click", () => { const M = decks(); if (state(i).playing) M.pause(i); else { hush(); M.play(i); } });
      on($(".deck-tone", el), "input", (e) => decks().setTone(i, Number(e.target.value)));
      on($(".deck-rate", el), "input", (e) => { const M = decks(); M.setRate(i, Number(e.target.value)); if (M.onAir() === i) sk.tuneBeat(D().B, M.deck(i)); });
      $$(".deck-fx", el).forEach((f) => on(f, "input", () => decks().setEffect(i, f.dataset.fx, Number(f.value))));
    });
    on(fade, "input", () => {
      const M = decks(), v = Number(fade.value);
      M.setFader(v);
      // the deck somebody slides towards has to sound, or sliding is silence
      const to = v > 0.02 && state(1).track && !state(1).playing ? 1 : v < 0.98 && state(0).track && !state(0).playing ? 0 : -1;
      if (to >= 0 && state(to ? 0 : 1).playing) M.play(to);
    });
    // the first mix: one press puts two pieces that go together on the decks and starts the first
    on($("#first-go"), "click", () => startMix(P.track() || visible[0] || cat.tracks[0]));
    function startMix(a) {
      const M = decks();
      hush();
      const near = cat.tracks.filter((x) => x.id !== a.id).map((x) => [match.cost(a, x), x]).sort((p, q) => p[0] - q[0]).slice(0, 3);
      M.stop(); M.setFader(0); M.load(0, a); M.load(1, near[Math.floor(Math.random() * near.length)][1]); M.play(0);
      paintDecks();
    }
    on($("#mix-now"), "click", () => { const M = decks(); hush(); if (!M.upcoming().length && !(state(0).track && state(1).track)) M.setPool(visible); M.blend(); });
    on($("#mix-stop"), "click", () => { if (D()) { D().M.stop(); D().B.stop(); } });
    on(autoBtn, "click", () => { const M = decks(); if (M.auto()) return M.setAuto(false); hush(); const set = lists.now(); if (set?.ids.length) M.setList(tracksOf(set.ids)); else M.setPool(visible.length ? visible : cat.tracks); M.setAuto(true); });
    on($("#mset-mix"), "click", () => {
      const M = decks(), list = tracksOf(lists.now().ids);
      hush(); M.stop(); M.setFader(0); M.load(0, list[0]); M.setList(list); M.setAuto(true);
      open("decks");
    });

    // ---- drums and effects: by words, by a press, or by hand on the keyboard. The arithmetic is soundkit's.
    const B = () => D()?.B;
    const touchSay = $("#touch-say"), padsEl = $("#pads"), stepsEl = $("#steps");
    const KEYS = { KeyA: "kick", KeyS: "snare", KeyD: "clap", KeyF: "hat", KeyG: "open", KeyH: "tom", KeyJ: "rim", KeyK: "ride" }; // by place, so any layout has them side by side
    const DRUM = { kick: t("Kick"), snare: t("Snare"), clap: t("Clap"), hat: t("Hat"), open: t("Open hat"), tom: t("Tom"), rim: t("Rim"), ride: t("Ride") };
    const EFFECT = { drive: t("distortion"), echo: t("echo"), space: t("space") };
    const touchWords = (() => {
      const out = { ...sk.TOUCHES }, put = (words, to) => words.split(",").forEach((w) => { if (w.trim()) out[w.trim().toLowerCase()] = to; });
      put(t("beat, beats, drums, rhythm"), { beat: true });
      put(t("bass"), { bass: true });
      put(t("distort, distorted, distortion, dirty"), { effects: { drive: 0.6 } });
      put(t("echo, delay"), { effects: { echo: 0.6 } });
      put(t("space, reverb, spacious, church"), { effects: { space: 0.6 } });
      put(t("slower, slowed, slow"), sk.TOUCHES.slowed);
      put(t("faster, sped up"), sk.TOUCHES.faster);
      put(t("underwater, muffled"), sk.TOUCHES.underwater);
      put(t("original, reset, clean"), { reset: true });
      // words that say nothing by themselves; English ones soundkit knows, and some of them mean something there ("no", "with")
      if (LANG !== "en") for (const w of `${t("something, some, music, for, a, an, the, and, with, to, my, me, very, please")}, ${t("add, put, make, more, little, bit, it, song")}`.split(",")) out[w.trim().toLowerCase()] ??= {};
      return out;
    })();
    $("#grooves").innerHTML = Object.keys(sk.GROOVES).map((g) => `<button type="button" class="chip" data-groove="${esc(g)}" aria-pressed="false">${esc(g[0].toUpperCase() + g.slice(1))}</button>`).join("");
    padsEl.innerHTML = Object.entries(KEYS).map(([code, d]) => `<button type="button" class="pad" data-drum="${d}"><kbd>${code.slice(3)}</kbd><span>${esc(DRUM[d])}</span></button>`).join("");
    stepsEl.innerHTML = Array.from({ length: sk.STEPS }, () => "<i></i>").join("");
    const stepEls = [...stepsEl.children];
    navigator.keyboard?.getLayoutMap?.().then((m) => Object.entries(KEYS).forEach(([code, d]) => { const k = m.get(code); if (k) $(`[data-drum="${d}"] kbd`, padsEl).textContent = k.toUpperCase(); })).catch(() => {});
    function paintBeat() {
      if (signal.aborted) return;
      const b = B(), g = b?.groove(), live = !!b?.playing();
      $$("[data-groove]").forEach((c) => c.setAttribute("aria-pressed", String(live && c.dataset.groove === g)));
      $("#beat-on").setAttribute("aria-pressed", String(live)); $("#beat-on").textContent = live ? t("Beat on") : t("Beat");
      $("#beat-bpm").textContent = String(Math.round(b?.bpm() ?? 90));
      $("#beat-bass").setAttribute("aria-pressed", String(b?.bass() ?? true));
      $("#beat-rec").setAttribute("aria-pressed", String(!!b?.recording())); $("#beat-rec").textContent = b?.recording() ? t("Keeping what you play") : t("Keep what I play");
      $("#beat-undo").disabled = $("#beat-clear").disabled = !b?.hasMine();
      if (b && document.activeElement !== $("#beat-level")) $("#beat-level").value = String(b.level());
      const mine = b?.mine() || {}, groove = g ? sk.GROOVES[g] : null;
      stepEls.forEach((el, i) => {
        el.classList.toggle("on", !!groove && sk.DRUMS.some((d) => d !== "hat" && sk.grooveHit(groove, d, i) > 0.5));
        el.classList.toggle("mine", sk.DRUMS.some((d) => mine[d]?.[i]));
      });
      paintSteps();
    }
    let lit = -1;
    function paintSteps() {
      const s = B()?.step() ?? -1;
      if (s === lit) return;
      stepEls[lit]?.classList.remove("now"); stepEls[s]?.classList.add("now"); lit = s;
    }
    /** What is heard comes onto a deck, where it can be changed: the piece on air, else the player's, from the same second. */
    let handing = false;
    function onDeck() {
      studio.pause();
      const M = decks(), air = M.onAir(), here = state(air);
      if (here.playing) return air;
      if (P.started() && (P.playing() || !here.track)) {
        const x = P.track(), at = P.position(), rest = P.list(), i = rest.indexOf(x.id), was = P.playing();
        handing = true; // the player fades out for a second and still counts as playing
        P.pause();
        M.setFader(0); M.load(0, x);
        if (i >= 0) M.setList(tracksOf(rest.slice(i)));
        const a = D().audio[0], go = () => M.seek(0, at);
        if (a.readyState > 0) go(); else a.addEventListener("loadedmetadata", go, { once: true });
        if (was) { M.play(0); if (i >= 0) M.setAuto(true); }
        return 0;
      }
      return air;
    }
    function told(touch, unknown) {
      const said = [];
      if (touch.reset) said.push(t("as it was"));
      if (typeof touch.beat === "string") said.push(touch.beat); else if (touch.beat) said.push(B().groove()); else if (touch.beat === false) said.push(t("no beat"));
      if (touch.bpm) said.push(t("{n} beats a minute", { n: touch.bpm }));
      if (touch.bass !== undefined && touch.beat === undefined) said.push(touch.bass ? t("bass") : t("no bass"));
      for (const [e, v] of Object.entries(touch.effects || {})) said.push(v ? EFFECT[e] : t("no {what}", { what: EFFECT[e] }));
      if (touch.rate) said.push(touch.rate < 1 ? t("slower") : t("faster"));
      if (touch.tone) said.push(touch.tone < 0 ? t("duller") : t("thinner"));
      return [said.length ? t("Done: {what}.", { what: said.join(", ") }) : "", unknown.length ? t("Not understood: {what}.", { what: unknown.join(", ") }) : ""].filter(Boolean).join(" ");
    }
    let altered = 0;
    const helpedTouch = new Map(); // a sentence a model has read once is not sent again
    function alter(words, help = helpedTouch.get(words.trim())) {
      open("decks");
      const own = sk.readTouch(words, touchWords), mine = ++altered;
      // what the player heard itself stays as it heard it; the model's reading fills in the rest
      const touch = help ? { ...help, ...own.touch } : own.touch, unknown = help ? [] : own.unknown;
      if (help?.effects || own.touch.effects) touch.effects = { ...help?.effects, ...own.touch.effects };
      // What the player did not understand by itself, a model reads on the web (any language) into a change the
      // player can make. What it did understand happens at once.
      if (!help && OWN_PAGES && words.trim() && (unknown.length || sk.isEmptyTouch(touch)))
        fetch("/api/touch", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ words: words.trim().slice(0, 300), grooves: Object.keys(sk.GROOVES) }), signal })
          .then((r) => (r.ok ? r.json() : null))
          .then((a) => { if (!a?.touch || mine !== altered) return; helpedTouch.set(words.trim(), a.touch); alter(words); })
          .catch(() => {});
      if (sk.isEmptyTouch(touch)) { touchSay.textContent = words.trim() ? t("Try: add house beats, slower, with echo.") : ""; return; }
      const i = onDeck();
      sk.applyTouch(touch, { mixer: D().M, deck: i, beat: D().B });
      D().M.setTempo(D().B.bpm());
      if (touch.effects?.echo && !D().B.playing()) D().M.setTempo(state(i).track?.sound?.bpm || 90);
      touchSay.textContent = told(touch, unknown);
    }
    on($("#touch"), "submit", (e) => { e.preventDefault(); alter($("#touch-q").value); });
    on($("#grooves"), "click", (e) => {
      const g = e.target.closest("[data-groove]")?.dataset.groove;
      if (!g) return;
      const i = onDeck(), b = B();
      if (b.playing() && b.groove() === g) return b.stop();
      sk.applyTouch({ beat: g }, { mixer: D().M, deck: i, beat: b });
      D().M.setTempo(b.bpm());
    });
    on($("#beat-on"), "click", () => {
      const i = onDeck(), b = B();
      if (b.playing()) b.stop(); else if (!b.groove() && b.hasMine()) b.start(); else sk.applyTouch({ beat: true }, { mixer: D().M, deck: i, beat: b });
    });
    const tempo = (v) => { decks(); B().setBpm(v); D().M.setTempo(B().bpm()); };
    on($("#beat-less"), "click", () => tempo((B()?.bpm() ?? 90) - 1));
    on($("#beat-more"), "click", () => tempo((B()?.bpm() ?? 90) + 1));
    let taps = [];
    on($("#beat-tap"), "click", () => { const now = performance.now() / 1000; if (now - (taps.at(-1) ?? 0) > 2) taps = []; taps.push(now); const bpm = sk.tapTempo(taps); if (bpm) tempo(bpm); });
    on($("#beat-one"), "click", () => { decks(); B().restart(); });
    on($("#beat-bass"), "click", () => { decks(); B().setBass(!B().bass()); });
    on($("#beat-level"), "input", (e) => { decks(); B().setLevel(Number(e.target.value)); });
    on($("#beat-rec"), "click", () => { decks(); B().record(!B().recording()); });
    on($("#beat-undo"), "click", () => B()?.undo());
    on($("#beat-clear"), "click", () => B()?.clear());
    const strike = (d) => {
      decks(); B().hit(d);
      const p = $(`[data-drum="${d}"]`, padsEl);
      p.classList.remove("hit"); void p.offsetWidth; p.classList.add("hit");
    };
    on(padsEl, "pointerdown", (e) => { const d = e.target.closest("[data-drum]")?.dataset.drum; if (d) { e.preventDefault(); strike(d); } });
    on(padsEl, "click", (e) => { const d = e.target.closest("[data-drum]")?.dataset.drum; if (d && e.detail === 0) strike(d); }); // a press of Enter on a pad, which is no pointer
    signal.addEventListener("abort", () => { unbeat?.(); B()?.stop(); });
    document.addEventListener("keydown", (e) => {
      const d = KEYS[e.code];
      if (!d || app.dataset.now !== "decks" || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("input:not([type=range]), textarea, select")) return;
      e.preventDefault(); e.stopPropagation(); // before the page's own shortcuts
      strike(d);
    }, { signal, capture: true });

    // ---- the studio (js/studio.js): new music, remixes, and everything one can do to them
    const studio = window.KlangyStudio({ signal, sk, cat, P, word, clock, lexicon, keyName, open,
      quiet: () => { if (P.playing()) P.pause(); if (D()) { D().M.stop(); D().B.stop(); } window.KlangyDesk?.stop(); },
      // a finished piece goes on a deck like any recording, so it can be mixed into another; the effects of the last one stay behind
      toDeck: (track, sound, bpm) => {
        const d = sound.getChannelData(0), n = Math.floor(d.length / 96);
        const loud = Array.from({ length: 96 }, (_, i) => { let q = 0; for (let j = i * n; j < (i + 1) * n; j += 7) q += d[j] * d[j]; return Math.sqrt(q); }), top = Math.max(...loud) || 1;
        const M = decks(), to = M.onAir();
        hush(); M.setAuto(false); D().B.stop();
        for (const f of ["drive", "echo", "space"]) M.setEffect(to, f, 0);
        M.load(to, { ...track, sound: { bpm: Math.round(bpm), keyIn: track.key, keyOut: track.key, motion: 0.5, bright: 0.5, range: 0.5, timbre: Array(12).fill(0), from: 0, to: sound.duration, wave: loud.map((v) => String.fromCharCode(97 + Math.round((25 * v) / top))).join("") } });
        M.setFader(to); M.play(to); open("decks");
      } });
    on($("#ms-remix"), "click", () => studio.remixOf([P.track().id]));

    // ---- a mix kept as a file: what the decks and the drums play, as it is heard
    let taking = null;
    on($("#mix-rec"), "click", () => {
      const b = $("#mix-rec");
      if (taking) { taking.stop(); return; }
      decks();
      const { ctx, safe } = D(), out = ctx.createMediaStreamDestination(), bits = [], names = new Set();
      safe.connect(out);
      const rec = new MediaRecorder(out.stream, { audioBitsPerSecond: 256000 }), note = () => [0, 1].forEach((i) => { const x = state(i); if (x.playing && x.track) names.add(x.track); });
      const off = D().M.subscribe(note); note();
      rec.ondataavailable = (e) => bits.push(e.data);
      rec.onstop = () => {
        taking = null; off(); safe.disconnect(out); b.setAttribute("aria-pressed", "false"); b.textContent = t("Record this mix");
        const a = document.createElement("a"), at = `Mix ${new Date().toISOString().slice(0, 16).replace("T", " ").replace(":", ".")}`, save = (blob, name) => { a.href = URL.createObjectURL(blob); a.download = name; a.click(); };
        save(new Blob(bits, { type: rec.mimeType }), `${at}.${/ogg/.test(rec.mimeType) ? "ogg" : /mp4/.test(rec.mimeType) ? "m4a" : "webm"}`);
        const who = [...names].flatMap((x) => x.credits || (byId.has(x.id) ? sk.creditsFor(x) : []));
        if (who.length) save(new Blob([[...new Set(who)].join("\n")], { type: "text/plain" }), `${at} CREDITS.txt`);
      };
      taking = rec; rec.start(1000); b.setAttribute("aria-pressed", "true"); b.textContent = t("Stop and save");
    });

    // ---- asked from outside the page: the desktop's command and Virgil (bitbaum/tlonix, music/shell)
    const ASKS = { play: (a) => { askQ.value = a.words; if (D()) { D().M.stop(); D().B.stop(); } make(a.words); }, make: (a) => studio.wish(a.words), change: (a) => { if (studio.has() && (studio.playing() || app.dataset.now === "make")) return studio.change(a.words); $("#touch-q").value = a.words; alter(a.words); }, pause: () => { studio.pause(); if (D()) { D().M.stop(); D().B.stop(); } P.pause(); }, resume: () => { if (!P.playing()) P.toggle(); } };
    const asks = window.roomAsks || [];
    window.roomAsks = { push: (a) => ASKS[a?.do]?.(a) };

    const unsub = P.subscribe((ev) => {
      if (signal.aborted) return;
      if (ev === "time") return bar.paint();
      if (P.playing()) studio.pause();
      if (!P.playing()) handing = false;
      else if (!handing && D() && (state(0).playing || state(1).playing)) { D().M.stop(); D().B.stop(); }
      paintStage();
    });
    signal.addEventListener("abort", () => {
      unsub(); unmix?.();
      // leaving with the decks on: the piece on air goes on in the page's player
      const M = D()?.M;
      if (!M) return;
      const s = M.deck(M.onAir()), rest = M.upcoming().map((x) => x.id);
      M.stop();
      if (s.playing && s.track && byId.has(s.track.id)) {
        P.setList([s.track.id, ...rest]);
        // a file just asked for has no length yet; one that was already loaded will not say so again
        if (audio.readyState > 0) P.seek(s.position); else audio.addEventListener("loadedmetadata", () => P.seek(s.position), { once: true });
      }
    });

    if (!readAddress() && P.list().length) show({ name: t("Your set"), ids: P.list() }, false);
    lists.paintKept(); lists.paintFor(); paintDecks(); paintBeat();
    asks.forEach((a) => window.roomAsks.push(a));
    $("#ma-langs").innerHTML = LOCALES.map(([code, name]) => `<a href="/${code === "en" ? "" : code}" lang="${code}"${code === LANG ? ' aria-current="page"' : ""}>${name}</a>`).join(" · ");
  }).catch((e) => window.reportError?.(e));
});
