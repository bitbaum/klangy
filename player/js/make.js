// Make, as it is seen and touched: one record that is being made (js/studio.js makes it, js/wheel.js draws it). Everything is on
// one screen and lies where one looks for it:
//
//   left    what it is made of, and the manners it can be in: one press, and it is in another
//   middle  the record: press a ring to put a drum or a note there, the rim to go somewhere; below it a sentence for anything,
//           and keys to play along on, which can only sound right
//   right   its parts: tap one out and in, drag how loud, roll the dice for another take; a ball that bends the whole of it;
//           tempo and key; and where a finished piece goes
//
// Before anything is made the record already shows what one press would make. Every clip and knob is in js/timeline.js.
window.KlangyMake = function make({ signal, sk, cat, own, rec, P, S, ends, word, clock, keyName, lexicon, odds, playlists, open, quiet, toDeck, timeline }) {
  const host = $("#make"), view = host.closest("[data-view]"), app = $("#ma"), C = window.KlangyCover, { byId } = own;
  const on = (el, type, fn, o) => el.addEventListener(type, fn, { signal, ...o });
  const icon = (d) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const { st, STYLE, PART, DRUM } = S;
  const middle = (s) => (sk.STYLES[s].bpm[0] + sk.STYLES[s].bpm[1]) / 2;
  // two kinds: a machine's, by tempo, and what hands play, by whose manner it is
  const BEAT = sk.STYLE_NAMES.filter((s) => !sk.byHand(s)).sort((a, b) => middle(a) - middle(b)), HAND = sk.STYLE_NAMES.filter(sk.byHand);
  const ROLES = ["original", "lead", "chords", "bass", "drums", "cloud", "noise", "mine"], CAN_ADD = ["lead", "chords", "bass", "drums", "noise"];
  const NOTE_KEYS = ["KeyA", "KeyS", "KeyD", "KeyF", "KeyG", "KeyH", "KeyJ", "KeyK"], DRUM_KEYS = { KeyZ: "kick", KeyX: "snare", KeyC: "clap", KeyV: "hat" };
  const DICE = "M6 3.5h12A2.5 2.5 0 0 1 20.5 6v12a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 18V6A2.5 2.5 0 0 1 6 3.5zM8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01";

  // ---- the screen
  const disc = (inside) => `<svg class="mn-disc" viewBox="0 0 40 40" aria-hidden="true">${inside}<path class="mn-hand" d="M20 20V3"/></svg>`;
  const spot = (r, turn) => { const a = 2 * Math.PI * turn - Math.PI / 2; return `${(20 + r * Math.cos(a)).toFixed(1)} ${(20 + r * Math.sin(a)).toFixed(1)}`; };
  /** The drums of a manner as a small record: two bars, kicks inside, hats outside. */
  function pattern(style) {
    const g = sk.GROOVES[sk.STYLES[style].grooves[0]], ring = (r, size, drums) => Array.from({ length: sk.STEPS }, (_, s) => { const v = Math.max(...drums.map((d) => sk.grooveHit(g, d, s))), [x, y] = spot(r, s / sk.STEPS).split(" "); return v > 0.25 ? `<circle cx="${x}" cy="${y}" r="${(size * (0.6 + 0.4 * v)).toFixed(2)}"/>` : ""; }).join("");
    return disc(g ? ring(17, 0.95, ["hat", "open", "ride"]) + ring(12, 1.7, ["snare", "clap", "rim"]) + ring(6.6, 2.1, ["kick", "tom"]) : `<circle class="soft" cx="20" cy="20" r="15"/><circle class="soft" cx="20" cy="20" r="9"/>`);
  }
  /** What the hands do, drawn the same way: a bar of it for each half, low notes inside. */
  function fingers(style) {
    const { beats, bass, chords } = sk.handsOf(style), all = [...bass, ...chords].map((n) => n.note), lo = Math.min(...all), hi = Math.max(...all);
    const arcs = (l) => l.map((n) => { const r = 5 + (12.6 * (n.note - lo)) / (hi - lo || 1), long = Math.min(n.beats, beats - n.at) * 0.86; return `M${spot(r, n.at / beats)}A${r.toFixed(1)} ${r.toFixed(1)} 0 ${long / beats > 0.5 ? 1 : 0} 1 ${spot(r, (n.at + Math.max(0.03, long)) / beats)}`; }).join("");
    return disc(`<path class="low" d="${arcs(bass)}"/><path class="high" d="${arcs(chords)}"/>`);
  }
  const tile = (s, picture, name, more) => `<button type="button" class="mn" data-manner-is="${esc(s)}" aria-pressed="false">${picture(s)}<span class="mn-what"><b>${esc(name)}</b><small>${esc(more)}</small></span></button>`;
  const KINDS = [["beat", t("Electronic"), BEAT.map((s) => tile(s, pattern, STYLE[s], Math.round(middle(s))))], ["hand", t("Acoustic"), HAND.map((s) => (sk.STYLES[s].after ? tile(s, fingers, sk.STYLES[s].after, STYLE[s]) : tile(s, fingers, STYLE[s], S.inside(word(sk.STYLES[s].mood)))))]];
  const corner = (id, label, d, more = "") => `<button type="button" class="corner" id="${id}"${more}>${icon(d)}<span>${esc(label)}</span></button>`;
  host.innerHTML = `
    <header class="st-top"><p class="st-coach" id="mk-coach" aria-live="polite"></p>
      <div class="st-acts"><button type="button" class="btn small ends" hidden></button><button type="button" class="btn small quiet" id="mk-more" aria-expanded="false" aria-controls="st-pro">${icon("M5 8h9M18 8h1M5 16h1M10 16h9M16 5.5v5M8 13.5v5")}<span>${esc(t("More controls"))}</span></button></div></header>

    <section class="mk-from" aria-label="${esc(t("What it is made of"))}">
      <div class="mk-music" id="mk-music"></div>
      <div class="mk-choose" id="mk-choose" hidden><div class="mk-find"><input type="search" id="mk-q" autocomplete="off" spellcheck="false" maxlength="80" aria-label="${esc(t("Find a piece"))}" placeholder="${esc(t("A title, a name, a feeling"))}"><button type="button" class="btn small quiet" id="mk-back">${esc(t("Close"))}</button></div><div class="pick" data-slot="0"></div><div class="pick" data-slot="1"></div></div>
      <div class="mk-style" id="mk-manners" role="group" aria-label="${esc(t("In the manner of"))}"><div class="turns mk-kind">${KINDS.map(([id, label]) => `<button type="button" data-kind="${id}">${esc(label)}</button>`).join("")}</div>${KINDS.map(([id, , tiles]) => `<div class="mk-manners" data-of-kind="${id}" hidden>${tiles.join("")}</div>`).join("")}</div>
    </section>

    <section class="mk-rec" aria-label="${esc(t("The record"))}">
      <div class="whl" id="mk-wheel"><i class="sd-light" aria-hidden="true"></i><div class="whl-host"></div><i class="whl-work" aria-hidden="true"></i><span class="rec-label" id="mk-label"></span>
        <button type="button" class="rec-play" id="mk-play" aria-pressed="false"><svg class="ic i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.8v12.4L18.5 12z"/></svg><svg class="ic i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 6v12M15.5 6v12"/></svg></button>
        <div class="corners tl">${corner("mk-undo", t("Undo"), "M8.5 6 4.5 10l4 4M5 10h9a5 5 0 0 1 0 10h-3")}${corner("mk-redo", t("Redo"), "m15.5 6 4 4-4 4M19 10h-9a5 5 0 0 0 0 10h3")}</div>
        <div class="corners tr">${corner("mk-stay", t("Stay here"), "M17 3.5 20 6.5l-3 3M4 12V9.5a3 3 0 0 1 3-3h13M7 20.5l-3-3 3-3M20 12v2.5a3 3 0 0 1-3 3H4", ' aria-pressed="false"')}</div>
        <div class="corners bl">${corner("mk-was", t("As recorded"), "M12 4.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z", ' aria-pressed="false"')}</div>
        <div class="corners br">${corner("mk-again", t("Another version"), DICE)}</div>
        <p class="whl-tip" id="mk-tip" hidden></p></div>
      <form class="sd-say" id="mk-ask"><ol class="mk-talk" id="mk-talk" aria-label="${esc(t("What was said, and what came of it"))}" hidden></ol><input type="text" id="mk-say" autocomplete="off" spellcheck="false" maxlength="200" aria-label="${esc(t("Say what it should be, or what should change"))}"><button type="submit" class="sd-go" aria-label="${esc(t("Do it"))}">${icon("M5 12h13M12.5 6.5 18 12l-5.5 5.5")}</button></form>
      <div class="mf-chips mk-mean" id="mk-mean" hidden></div>
      <div class="mf-chips mk-mean mk-ideas" id="mk-ideas" role="group" aria-label="${esc(t("Things you can say"))}"></div>
      <div class="mk-along" id="mk-along"><div class="keys notes" role="group" aria-label="${esc(t("Notes"))}"></div><div class="keys drums" role="group" aria-label="${esc(t("Drums"))}"></div>
        <div class="keys-more"><button type="button" class="btn small" id="mk-tape" aria-pressed="false"><i class="dot" aria-hidden="true"></i><span>${esc(t("Record what I play"))}</span></button><button type="button" class="btn small quiet" id="mk-sing" aria-pressed="false">${esc(t("Record my voice"))}</button><button type="button" class="btn small quiet" id="mk-midi">${esc(t("Plug in a keyboard"))}</button></div></div>
    </section>

    <section class="mk-parts" aria-label="${esc(t("Its parts"))}">
      <ul class="pts" id="mk-pts"></ul>
      <div class="pt-add" id="mk-add"></div>
      <div class="bend" id="mk-bend" role="group" aria-label="${esc(t("Bend the sound"))}"><b class="up">${esc(t("Dream"))}</b><b class="down">${esc(t("Dirt"))}</b><b class="left">${esc(t("Dark"))}</b><b class="right">${esc(t("Bright"))}</b><i class="ball" aria-hidden="true"></i>
        <input type="range" class="sr" min="-1" max="1" step="0.05" value="0" data-axis="x" aria-label="${esc(t("From dark to bright"))}"><input type="range" class="sr" min="-1" max="1" step="0.05" value="0" data-axis="y" aria-label="${esc(t("From dirt to dream"))}"></div>
      <div class="mk-nums"><span class="num"><button type="button" class="btn small" data-bpm="-2" aria-label="${esc(t("Slower"))}">−</button><span><output id="mk-bpm"></output><small>${esc(t("tempo"))}</small></span><button type="button" class="btn small" data-bpm="2" aria-label="${esc(t("Faster"))}">+</button></span><span class="num"><button type="button" class="btn small" data-key="-1" aria-label="${esc(t("A note down"))}">−</button><span><output id="mk-key"></output><small>${esc(t("key"))}</small></span><button type="button" class="btn small" data-key="1" aria-label="${esc(t("A note up"))}">+</button></span></div>
      <div class="mk-out"><button type="button" class="btn small" id="mk-save">${icon("M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14")}<span>${esc(t("Save"))}</span></button><button type="button" class="btn small" id="mk-share">${icon("M12 15V4M7.5 8 12 3.5 16.5 8M5 12v6.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V12")}<span>${esc(t("Share"))}</span></button><button type="button" class="btn small" id="mk-mix">${icon("M12 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0zM21 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0z")}<span>${esc(t("Into the mix"))}</span></button></div>
      <p class="mk-link" id="mk-link" hidden><span></span> <a href="/"></a></p>
    </section>`;
  const el = (id) => $(`#mk-${id}`);
  const coach = el("coach"), wheelEl = el("wheel"), light = $(".sd-light", wheelEl), box = el("say"), pts = el("pts"), field = el("bend"), ball = $(".ball", field), along = el("along"), tip = el("tip"), acts = $(".st-acts", host);

  // ---- before anything is made: a piece and a manner that suit each other, another pair every day
  const PAIRS = [["beethoven-fur-elise", "jazz trio"], ["satie-gymnopedie-1", "faded tape"], ["beethoven-ode-to-joy", "great bells"], ["bach-wtc-prelude-1", "liquid drum and bass"], ["saint-saens-swan", "evening guitar"], ["chopin-nocturne-c-sharp-minor", "night garage"], ["grieg-mountain-king", "ragtime"], ["debussy-arabesque-1", "melodic electronica"], ["beethoven-moonlight-adagio", "dark choir"], ["chopin-nocturne-op9-2", "lo-fi beats"], ["mozart-rondo-alla-turca", "tango"], ["saint-saens-swan", "deep house"], ["vivaldi-winter-largo", "night piano"], ["beethoven-moonlight-adagio", "dubstep"]].filter(([id]) => byId.has(id));
  const plan = (() => { const [id, style] = PAIRS[sk.dayNumber(siteMoment().date) % PAIRS.length] || [cat.tracks[0].id, "faded tape"]; return { ids: [id], style }; })();
  let touched = false; // somebody chose something: the day's proposal is not put over it any more
  /** What there is, as something with a face: the piece it is made from, or for new music a face of its own. */
  function face(p) {
    const x = p && byId.get(p.from);
    return x || { id: `n${p.seed}`, title: p.name.replace(`, ${STYLE[p.style]}`, ""), composer: p.from ? t("Your file") : t("Written here"), vibes: p.feeling ? [p.feeling] : [], sound: { wave: sk.fullness(p, 72).map((v) => String.fromCharCode(97 + Math.round(v * 25))).join("") } };
  }
  const first = () => { const p = S.now(); return p ? face(p) : byId.get(plan.ids[0]); };
  const second = () => { const p = S.now(), id = p ? S.madeFrom(p)?.[1] : plan.ids[1]; return id ? byId.get(id) || { id, title: S.titleOf(id), composer: t("Your file"), vibes: [] } : null; };
  /** A title as one says it: without its number in the catalogue. */
  const cut = (s, n = 34) => { const x = s.replace(/,? \(.*| ?, (BWV|B\.|op\.|Op\.|K\.|D\.).*/, "").replace(/: (Adagio|Allegro|Andante|Largo|Aria|first|Variation).*$/, "") || s; return x.length > n ? `${x.slice(0, n - 1).trimEnd()}…` : x; };

  // ---- making it: a piece, a manner, or both
  const fresh = { fresh: true };
  function begin() { touched = true; return S.remix(plan.ids, plan.style, S.anySeed(), fresh); }
  /** Which kind of manner the tiles show: that of the one that is on, until somebody looks at the other. */
  let kindFor = "";
  function kindTo(id) { for (const b of $$("[data-kind]", host)) b.setAttribute("aria-pressed", String(b.dataset.kind === id)); for (const d of $$("[data-of-kind]", host)) d.hidden = d.dataset.ofKind !== id; }
  function manner(style) { touched = true; if (S.now()) return S.restyle(style); plan.style = style; return begin(); }
  function put(slot, x) {
    touched = true; choosing = -1; paintLeft();
    const p = S.now(), style = p?.style || plan.style, from = p ? S.madeFrom(p) || [] : plan.ids;
    return S.remix(slot && from[0] ? [from[0], x.id] : slot ? [x.id] : [x.id, from[1]].filter((y, i, l) => y && l.indexOf(y) === i), style, S.anySeed(), fresh);
  }

  // ---- the left: what it is made of
  let choosing = -1; // the slot something is being chosen for
  /** What was heard in the first piece: from it the chooser says exactly what a second one needs, and which manners hardly stretch it. */
  const heardNow = [null, null];
  let listened = "";
  function listen(a) {
    const id = S.now() ? S.now().from || "" : a.id; if (id === listened) return;
    listened = id; heardNow[0] = null;
    const star = (easy) => { if (listened === id) for (const b of $$("[data-manner-is]", host)) b.classList.toggle("easy", easy.has(b.dataset.mannerIs)); };
    if (!id) return star(new Set());
    S.heard(id).then((h) => { if (listened !== id) return; heardNow[0] = h; if (choosing === 1) pick.paint(1); return S.easyFor(id).then(star); }).catch(() => star(new Set()));
  }
  const slots = { side: (i) => ({ track: i ? second() : first()?.sound?.notes ? first() : null, heard: heardNow[i] }), state: () => ({ transpose: 0, rate: 1, position: 0 }), fit: () => null, fitting: () => true, gone: () => [], sounding: () => false, engine: S.wake, near() {}, heardOf: (x) => S.heard(x.id).catch(() => null) };
  const newHtml = () => `<p class="pk-note">${esc(t("DJoyride writes it on this computer, by rules and chance: no AI model makes it, and it is yours, for anything."))}</p><div class="mk-feels"><button type="button" class="pk" data-new=""><i class="feel any" aria-hidden="true"></i><span class="pk-what"><span class="pk-name"><b>${esc(t("Surprise me"))}</b></span><span class="pk-why">${esc(t("any feeling, any manner"))}</span></span></button>${sk.FEELINGS.map((f) => `<button type="button" class="pk" data-new="${esc(f)}" style="--c1:${C.colour(f)};--c2:${C.colour(f)}"><i class="feel" aria-hidden="true"></i><span class="pk-what"><span class="pk-name"><b>${esc(word(f))}</b></span><span class="pk-why">${esc(STYLE[sk.styleFor({ feel: { [f]: 1 } })])}</span></span></button>`).join("")}</div>`;
  let before = [];
  const beforeHtml = () => (before.length ? `<h4 class="pk-kind">${esc(t("Made before"))}</h4><ul class="pk-list">${before.map((x) => `<li><button type="button" class="pk" data-kept-p="${esc(x.id)}">${C.html(face(x.project.feeling || !x.feeling ? x.project : { ...x.project, feeling: x.feeling }))}<span class="pk-what"><span class="pk-name"><b>${esc(x.name)}</b></span><span class="pk-why">${esc([STYLE[x.project.style], clock(sk.projectSeconds(x.project))].filter(Boolean).join(" · "))}</span></span></button></li>`).join("")}</ul>` : "");
  const SHOW = byId.has("chopin-nocturne-op9-2") ? { covers: [byId.get("chopin-nocturne-op9-2")], title: t("Show me how it sounds"), words: t("Chopin's nocturne, as liquid drum and bass"), go: () => { choosing = -1; paintLeft(); touched = true; return S.remix(["chopin-nocturne-op9-2"], "liquid drum and bass", S.anySeed(), fresh); } } : null;
  const pick = window.KlangyPicker({ signal, sk, cat, own, rec, P, B: slots, word, lexicon, odds, playlists, place: (i) => $(`.pick[data-slot="${i}"]`, host), choose: put, show: SHOW,
    // a piece can be taken to the record with the mouse
    dropAt: (x, y, let_) => { const r = wheelEl.getBoundingClientRect(), over = Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2) < r.width / 2; wheelEl.classList.toggle("drop", over && !let_); return over ? Math.max(0, choosing) : -1; },
    more: { tabs: (i) => (i ? [] : [["new", t("Invent"), newHtml]]), mine: (i) => (i ? "" : beforeHtml()), files: ",.json", file: (f) => { if (f && /\.json$/i.test(f.name)) { choosing = -1; touched = true; paintLeft(); void S.openFile(f); } } } });
  const pieceRow = (x, slot, more = "") => `<div class="mu">${C.html(x)}<p class="mu-what">${byId.has(x.id) && !x.mine ? pieceLink(x, cut(x.title, 60)) : `<b>${esc(x.title)}</b>`}<span>${esc(x.composer)}</span></p>${more}</div>`;
  /** What a new piece was written after: the recordings whose habits it has. */
  const learned = (p) => { const l = (p.after || []).map((id) => byId.get(id)).filter(Boolean); return l.length ? `<p>${esc(t("It learned from these which chord follows which and how far a tune steps. No note of theirs is in it:"))}</p><p class="mk-after">${l.map((x) => pieceLink(x, cut(x.title, 40))).join(COMMA)}</p>` : ""; };
  let shownLeft = "";
  function paintLeft() {
    const p = S.now(), a = first(), b = second(), key = `${a?.id}/${b?.id}/${p?.name}/${choosing}/${!!p}`;
    el("choose").hidden = choosing < 0; el("manners").hidden = choosing >= 0; host.dataset.choosing = String(choosing);
    if (key !== shownLeft) {
      shownLeft = key;
      const from = p ? S.allIn(p) : plan.ids, can = !p || p.from;
      el("music").innerHTML = pieceRow(a, 0, `<button type="button" class="btn small" data-choose="0" aria-expanded="${choosing === 0}">${esc(t("Change"))}</button>`)
        + (b ? pieceRow(b, 1, `<button type="button" class="ma-ic" data-off aria-label="${esc(t("Take it off again"))}">${icon("M6 6l12 12M18 6 6 18")}</button>`) : can ? `<button type="button" class="mu mu-add" data-choose="1" aria-expanded="${choosing === 1}"><i aria-hidden="true">+</i><span>${esc(t("Put a second piece on top"))}</span></button>` : "")
        + (p ? `<details class="mk-from-where"><summary>${esc(p.credits.length ? t("Source and licence") : t("It is yours, for anything"))}</summary><p>${from.length ? t("Made from {pieces}.", { pieces: from.map((x) => esc(S.titleOf(x))).join(COMMA) }) + (p.credits.length ? ` ${esc(p.credits.join(" "))}` : "") : esc(t("Written here: no recording in it. It is yours, for anything."))}</p>${learned(p)}</details>` : "");
    }
    for (const i of [0, 1]) { const at = $(`.pick[data-slot="${i}"]`, host), was = at.hidden; at.hidden = choosing !== i; if (was && !at.hidden) pick.paint(i); }
    view.style.cssText = C.vars(a);
    listen(a);
  }
  function choose(slot) {
    choosing = choosing === slot ? -1 : slot; pick.fresh(0); pick.fresh(1); el("q").value = ""; paintLeft(); if (choosing >= 0) { pick.paint(choosing); if (matchMedia("(pointer: fine)").matches) el("q").focus({ preventScroll: true }); if (!choosing) S.kept().then((l) => { before = l; if (choosing === 0) pick.paint(0); }); }
  }
  on($(".mk-from", host), "click", (e) => {
    const at = (s) => e.target.closest(s);
    if (at("[data-choose]")) return choose(Number(at("[data-choose]").dataset.choose));
    if (at("[data-off]")) { const p = S.now(), a = p ? S.madeFrom(p)?.[0] : plan.ids[0]; if (!p) { plan.ids = [a]; return paintLeft(); } return S.remix([a], p.style, p.seed, fresh); }
    if (at("[data-kind]")) return kindTo(at("[data-kind]").dataset.kind);
    if (at("[data-manner-is]")) return manner(at("[data-manner-is]").dataset.mannerIs);
    if (at("[data-new]")) { const f = at("[data-new]").dataset.new; choosing = -1; touched = true; paintLeft(); return f ? S.invent(f, sk.styleFor({ feel: { [f]: 1 } }), S.anySeed(), fresh) : S.surprise(); }
    if (at("[data-kept-p]")) { choosing = -1; touched = true; paintLeft(); return S.openKept(at("[data-kept-p]").dataset.keptP); }
  });
  on(el("back"), "click", () => choose(choosing));
  on(el("q"), "input", () => { if (choosing >= 0) pick.type(choosing, el("q").value); });
  on(el("q"), "keydown", (e) => {
    if (e.key === "Escape") return choose(choosing);
    if (e.key !== "Enter" || !el("q").value.trim()) return;
    e.preventDefault();
    const row = $(`.pick[data-slot="${choosing}"] [data-pick]`, host);
    if (row) return row.click();
    // no title: what it feels like, "dark and dreamy"
    const words = el("q").value.trim(), r = sk.readSay(words, own.all(), { ...sk.saidIn(sk.langOf(words, LANG)), lexicon: lexicon(words), loaded: false });
    if (r.find && pick.answer(choosing, r.find).length) pick.paint(choosing);
  });

  // ---- the middle: the record
  let openRole = "drums";
  const wheel = window.KlangyWheel({ signal, sk, host: $(".whl-host", wheelEl), S, open: () => openRole, changed: hand });
  /** A press on the plate: another ring opens, or something was put there. */
  function hand(u, is) {
    if (is === undefined || is === null) { if (openRole !== u.ring.role) { openRole = u.ring.role; wheel.openTo(); paintParts(); } return; }
    hands++; later();
  }
  let hands = 0;
  const keyOf = () => sk.parseKey(S.now()?.key || "C minor"), nameOfNote = (n) => sk.noteName(n, keyOf());
  on($(".whl-host", wheelEl), "pointermove", (e) => {
    if (e.pointerType !== "mouse" || !S.now()) return;
    const u = wheel.under(e.clientX, e.clientY), r = wheelEl.getBoundingClientRect();
    tip.hidden = !u; if (!u) return;
    tip.textContent = u.e ? (u.off ? t("{what}: press to take it away", { what: u.drum ? DRUM[u.drum] : nameOfNote(u.note) }) : u.drum ? DRUM[u.drum] : nameOfNote(u.note)) : u.ring.role === openRole ? PART[u.ring.role] : t("{part}: press to open it", { part: PART[u.ring.role] });
    tip.style.translate = `${Math.round(e.clientX - r.left)}px ${Math.round(e.clientY - r.top)}px`;
  });
  for (const ev of ["pointerleave", "pointerdown"]) on($(".whl-host", wheelEl), ev, () => { tip.hidden = true; });
  function press() { if (!S.now()) return S.busy() ? undefined : begin(); if (!st.state().playing) quiet(); st.toggle(); }
  on(el("play"), "click", press); on(el("label"), "click", press);
  on(el("undo"), "click", S.undo); on(el("redo"), "click", S.redo); on(el("again"), "click", () => (S.now() ? S.another() : begin()));
  on(el("stay"), "click", () => { const p = S.now(), n = 4 * p.metre, at = Math.floor(st.position() / n) * n; st.loop(st.state().loop ? null : { from: at, to: Math.min(p.beats, at + n) }); });
  on(el("was"), "click", () => { const id = S.now()?.from; if (!id) return; if (P.playing() && P.track().id === id) { P.pause(); quiet(); st.play(); } else { S.pause(); P.pick(id); } });

  // ---- a sentence for anything
  on(el("ask"), "submit", async (e) => {
    e.preventDefault();
    const words = box.value.trim(); if (!words) return;
    if (ends(words)) { box.value = ""; return; }
    touched = true; el("mean").hidden = true;
    const r = await S.sentence(words, { style: plan.style, piece: plan.ids[0] });
    if (!r?.missed) box.value = ""; // what was not understood stays, to be put another way
    suggest(r?.others || [], r?.style);
  });
  function suggest(list, style) {
    el("mean").hidden = !list.length;
    el("mean").innerHTML = list.length ? `<span class="mf-label">${esc(t("Or did you mean"))}</span>${list.slice(0, 3).map((x) => `<button type="button" class="chip" data-mean="${esc(x.id)}" data-as="${esc(style || "")}">${esc(cut(x.title, 30))}</button>`).join("")}` : "";
    ideas();
  }
  // what one can say is there to be pressed: whole wishes first, and beside a record what could become of it
  const WISHES = [t("Für Elise like Burial"), t("Clair de Lune like Boards of Canada, distorted"), t("The Swan as jungle")];
  const BECOMES = [["night garage", t("like Burial")], ["jungle", t("as jungle")], [sk.STYLE_NAMES.find((s) => /strings/.test(s)), t("for strings")], ["faded tape", t("like Boards of Canada")]];
  function ideas() {
    const p = S.now(), say = p ? BECOMES.filter(([s]) => s !== p.style).slice(0, 3).map(([, words]) => words) : WISHES, key = `${el("mean").hidden}/${say}`;
    if (el("ideas").dataset.is === key) return;
    el("ideas").dataset.is = key; el("ideas").hidden = !el("mean").hidden;
    el("ideas").innerHTML = say.map((words) => `<button type="button" class="chip">${esc(words)}</button>`).join("");
  }
  on(el("ideas"), "click", (e) => { const b = e.target.closest("button"); if (!b || S.busy()) return; box.value = b.textContent; el("ask").requestSubmit(); });
  on(el("mean"), "click", (e) => { const b = e.target.closest("[data-mean]"); if (!b) return; el("mean").hidden = true; S.remix([b.dataset.mean], b.dataset.as || S.now()?.style || plan.style, S.anySeed(), fresh); });

  // ---- the right: its parts. A row is one thing to touch: a tap takes the part out or brings it back, a drag is how loud,
  // a hold is this part alone. How loud a part was made is the mark two thirds along.
  const MADE = 0.62, tracksOf = (role) => S.now()?.tracks.filter((x) => x.role === role && x.clips.length) || [];
  const loudOf = (role) => { const l = tracksOf(role); return l.length ? Math.max(...l.map((x) => (x.gain / (x.made || 0.8)) * MADE)) : 0; };
  const isOut = (role) => tracksOf(role).every((x) => x.mute) || (S.now().tracks.some((x) => x.solo) && !tracksOf(role).some((x) => x.solo));
  const withRole = (role, by) => ({ ...S.now(), tracks: S.now().tracks.map((x) => (x.role === role ? by(x) : x)) });
  function setLoud(role, v) {
    const was = loudOf(role), to = Math.min(1, Math.max(0, v));
    S.commit(withRole(role, (x) => ({ ...x, mute: false, gain: Math.min(2, was > 0.001 ? (x.gain * Math.max(0.001, to)) / was : ((x.made || 0.8) * to) / MADE) })), `loud-${role}`);
  }
  const outIn = (role) => { const to = !isOut(role), p = S.now(); S.commit({ ...p, tracks: p.tracks.map((x) => (x.role === role ? { ...x, mute: to, solo: false } : { ...x, solo: false })) }); };
  /** This one alone; again, and all are back. */
  function onlyThis(role) { const p = S.now(), alone = p.tracks.every((x) => x.mute === (x.role !== role)); S.commit({ ...p, tracks: p.tracks.map((x) => ({ ...x, solo: false, mute: alone ? false : x.role !== role })) }); }
  const rolling = new Set();
  async function dice(role) { if (rolling.has(role) || !S.now()) return; rolling.add(role); paintParts(); await S.retake(role); rolling.delete(role); openRole = tracksOf(role).length ? role : openRole; wheel.openTo(); hands++; paintParts(); }
  let rowsFor = "";
  const roleRow = (role, n) => `<li class="pt r-${role}" data-part="${role}"><div class="pt-bar"><i class="pt-fill" aria-hidden="true"></i><i class="pt-lit" aria-hidden="true"></i><button type="button" class="pt-name" aria-pressed="true"><kbd>${n}</kbd><b>${esc(PART[role])}</b><span></span></button><input type="range" class="sr" min="0" max="1" step="0.02" aria-label="${esc(t("Loudness: {part}", { part: PART[role] }))}"></div>${role === "mine" ? "" : `<button type="button" class="pt-dice" aria-label="${esc(t("{part}: another take", { part: PART[role] }))}">${icon(DICE)}</button>`}</li>`;
  function paintParts() {
    const p = S.now(), here = p ? ROLES.filter((r) => tracksOf(r).length) : ["original", "lead", "chords", "bass", "drums"], key = `${here}/${!!p}`;
    if (key !== rowsFor) { rowsFor = key; pts.innerHTML = here.map((r, i) => roleRow(r, i + 1)).join(""); }
    const missing = p ? CAN_ADD.filter((r) => !here.includes(r)) : [];
    if (el("add").dataset.is !== missing.join()) { el("add").dataset.is = missing.join(); el("add").innerHTML = missing.map((r) => `<button type="button" class="chip" data-add-part="${r}">+ ${esc(PART[r])}</button>`).join(""); }
    for (const li of $$(".pt", pts)) {
      const role = li.dataset.part, out = p ? isOut(role) : true, l = p ? loudOf(role) : 0, list = tracksOf(role), as = list.find((x) => x.as && x.as !== p.style)?.as, range = $("input", li);
      li.classList.toggle("out", out); li.classList.toggle("open", !!p && openRole === role); li.classList.toggle("rolling", rolling.has(role));
      li.style.setProperty("--loud", Math.min(1, l).toFixed(3));
      $(".pt-name", li).setAttribute("aria-pressed", String(!out)); $(".pt-name > span", li).textContent = as ? t("as in {style}", { style: STYLE[as] }) : "";
      for (const b of $$("button, input", li)) b.disabled = !p;
      if (document.activeElement !== range) range.value = String(l);
    }
  }
  let bar = null;
  on(pts, "pointerdown", (e) => {
    const at = e.target.closest(".pt-bar"); if (!at || !S.now() || e.button > 0) return;
    const role = at.closest(".pt").dataset.part;
    bar = { at, role, x: e.clientX, y: e.clientY, from: loudOf(role), w: at.clientWidth, moved: false, held: setTimeout(() => { if (bar && !bar.moved) { bar.done = true; onlyThis(role); } }, 480) };
  });
  on(pts, "pointermove", (e) => {
    if (!bar || bar.done) return;
    const dx = e.clientX - bar.x;
    if (!bar.moved) { if (Math.abs(dx) < 6 || Math.abs(e.clientY - bar.y) > Math.abs(dx)) return; bar.moved = true; clearTimeout(bar.held); bar.at.setPointerCapture(e.pointerId); openRole = bar.role; wheel.openTo(); }
    setLoud(bar.role, bar.from + dx / bar.w);
  });
  const letBar = (e) => { const b = bar; bar = null; if (!b) return; clearTimeout(b.held); if (e.type === "pointercancel") return; if (b.moved || b.done) swallow = performance.now(); };
  let swallow = 0; // the click that ends a drag or a hold is no tap
  on(pts, "pointerup", letBar); on(pts, "pointercancel", letBar); on(pts, "contextmenu", (e) => e.preventDefault());
  on(pts, "click", (e) => {
    const li = e.target.closest(".pt"); if (!li || !S.now() || performance.now() - swallow < 80) return;
    if (e.target.closest(".pt-dice")) return dice(li.dataset.part);
    if (e.target.closest(".pt-bar")) { openRole = li.dataset.part; outIn(openRole); wheel.openTo(); }
  });
  on(pts, "input", (e) => setLoud(e.target.closest(".pt").dataset.part, Number(e.target.value)));
  on(el("add"), "click", (e) => { const r = e.target.closest("[data-add-part]")?.dataset.addPart; if (r) dice(r); });

  // ---- the ball: left dark, right bright, up a dream, down dirt. Twice, or near the middle, and the sound is as it was made.
  const bendTo = (x, y) => S.commit(sk.bent(S.now(), { x, y }), "bend");
  let bending = false, tapped = 0;
  const pull = (e) => { const r = field.getBoundingClientRect(), one = (v) => Math.max(-1, Math.min(1, v)); bendTo(one(((e.clientX - r.left) / r.width) * 2.3 - 1.15), one(1.15 - ((e.clientY - r.top) / r.height) * 2.3)); };
  on(field, "pointerdown", (e) => { if (!S.now() || e.button > 0) return; e.preventDefault(); if (performance.now() - tapped < 320) { tapped = 0; return bendTo(0, 0); } tapped = performance.now(); bending = true; field.setPointerCapture(e.pointerId); pull(e); });
  on(field, "pointermove", (e) => { if (bending) { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2) tapped = 0; pull(e); } });
  for (const ev of ["pointerup", "pointercancel"]) on(field, ev, () => { bending = false; });
  on(field, "input", (e) => { const b = sk.bendOf(S.now()), v = Number(e.target.value); bendTo(e.target.dataset.axis === "x" ? v : b.x, e.target.dataset.axis === "y" ? v : b.y); });
  on($(".mk-nums", host), "click", (e) => {
    const b = e.target.closest("button"), p = S.now(); if (!b || !p) return;
    if (b.dataset.bpm) S.commit({ ...p, bpm: Math.min(200, Math.max(45, Math.round(p.bpm) + Number(b.dataset.bpm))) }, "bpm"); else S.commit(sk.transpose(p, Number(b.dataset.key)));
  });

  // ---- where a finished piece goes
  on(el("save"), "click", S.save);
  on(el("mix"), "click", () => { const x = S.asTrack(); if (x) toDeck(x); });
  el("share").hidden = !OWN_PAGES;
  on(el("share"), "click", async () => {
    const line = el("link"); line.hidden = true;
    const to = await S.link(); if (!to) return;
    const sent = navigator.share && matchMedia("(pointer: coarse)").matches ? await navigator.share({ title: S.now().name, url: to }).then(() => true, () => false) : false;
    const copied = sent ? false : await navigator.clipboard?.writeText(to).then(() => true, () => false);
    $("span", line).textContent = copied ? t("The link is copied. Whoever opens it hears this piece and can change it:") : t("Whoever opens this link hears this piece and can change it:");
    Object.assign($("a", line), { href: to, textContent: to }); line.hidden = false;
  });

  // ---- playing along: eight notes of the piece's own key, with the two that can clash left out, and four drums
  const legend = new Map(), says = (c) => legend.get(c) || c.slice(3); // code → what the key says on this keyboard
  navigator.keyboard?.getLayoutMap?.().then((m) => { m.forEach((v, k) => legend.set(k, v.toUpperCase())); paintAlong(true); }).catch(() => {});
  const leadOf = () => { const l = S.now()?.tracks || []; return l.find((y) => y.instrument && y.role === "lead") || l.find((y) => y.instrument && y.role !== "bass") || l.find((y) => y.instrument) || null; };
  const kitOf = () => S.now()?.tracks.find((y) => y.kit) || null;
  const fitting = () => { const k = keyOf(), steps = k.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]; return NOTE_KEYS.map((_, i) => 60 + (k.tonic > 6 ? k.tonic - 12 : k.tonic) + steps[i % 5] + 12 * Math.floor(i / 5)); };
  function paintAlong(again) {
    const p = S.now(), lead = leadOf(), kit = kitOf(), key = `${!!p}${lead?.id}${kit?.id}${p?.key}`;
    if (!again && along.dataset.for === key) return; along.dataset.for = key;
    $(".notes", along).innerHTML = fitting().map((n, i) => `<button type="button" class="key" data-note="${i}"${lead ? "" : " disabled"}><kbd>${esc(says(NOTE_KEYS[i]))}</kbd><span>${esc(nameOfNote(n))}</span></button>`).join("");
    $(".drums", along).innerHTML = Object.entries(DRUM_KEYS).map(([c, d]) => `<button type="button" class="key" data-drum="${d}"${kit ? "" : " disabled"}><kbd>${esc(says(c))}</kbd><span>${esc(DRUM[d])}</span></button>`).join("");
  }
  const down = new Map(), alone = () => { if (!st.state().playing) quiet(); };
  const strikeNote = (i, from, loud) => { const x = leadOf(); if (!x || down.has(from)) return; const n = fitting()[i]; down.set(from, [x.id, n, i]); alone(); st.press(x.id, n, loud); $(`[data-note="${i}"]`, along)?.classList.add("down"); };
  const liftNote = (from) => { const h = down.get(from); if (!h) return; down.delete(from); st.release(h[0], h[1]); $(`[data-note="${h[2]}"]`, along)?.classList.remove("down"); };
  const lit = (b) => { if (!b) return; b.classList.remove("hit"); void b.offsetWidth; b.classList.add("hit"); };
  const strikeDrum = (d, loud) => { const x = kitOf(); if (!x) return; alone(); st.strike(x.id, d, loud); lit($(`[data-drum="${d}"]`, along)); };
  on(along, "pointerdown", (e) => { const b = e.target.closest(".key"); if (!b || b.disabled) return; e.preventDefault(); if (b.dataset.drum) strikeDrum(b.dataset.drum); else strikeNote(Number(b.dataset.note), `p${e.pointerId}`); });
  for (const ev of ["pointerup", "pointercancel"]) on(window, ev, (e) => liftNote(`p${e.pointerId}`));
  on(along, "click", (e) => { const b = e.target.closest(".key"); if (!b || e.detail !== 0) return; if (b.dataset.drum) strikeDrum(b.dataset.drum); else { strikeNote(Number(b.dataset.note), "enter"); setTimeout(() => liftNote("enter"), 300); } });
  on(el("tape"), "click", S.record); on(el("sing"), "click", S.sing);
  // a keyboard or pads on a cable: every key goes to the nearest note that fits the piece; the drum channel (10, with the notes
  // every drum machine agrees on) strikes the drums. Nothing is taught, nothing is set up.
  const GM = { 35: "kick", 36: "kick", 37: "rim", 38: "snare", 40: "snare", 39: "clap", 42: "hat", 44: "hat", 46: "open", 45: "tom", 47: "tom", 51: "ride" };
  const fits = (n) => sk.intoKey(n, keyOf());
  function fromCable(msg) {
    if (!S.now() || app.dataset.now !== "make" || msg?.kind !== "note") return;
    const from = `m${msg.channel}-${msg.number}`, lead = leadOf();
    if (msg.value <= 0) return liftNote(from);
    if (msg.channel === 10 && GM[msg.number]) return strikeDrum(GM[msg.number], msg.value);
    if (!lead || down.has(from)) return;
    const n = fits(msg.number), i = fitting().findIndex((x) => (x - n) % 12 === 0); // the same note on the screen lights up
    down.set(from, [lead.id, n, i]); alone(); st.press(lead.id, n, msg.value); $(`[data-note="${i}"]`, along)?.classList.add("down");
  }
  window.KlangyCable = fromCable; // the browser test plays through this, as a cable would
  on(el("midi"), "click", async () => {
    if (!midiAccess) return S.say(t("This browser cannot hear a keyboard. Chrome, Edge and Firefox can."));
    try {
      const access = await midiAccess(), hear = (port) => { port.onmidimessage = (ev) => fromCable(sk.readMidi(ev.data)); };
      const tell = () => {
        const names = [...access.inputs.values()].map((p) => p.name).filter(Boolean);
        S.say(names.length ? t("Connected: {names}. Play: every key lands on a note that fits.", { names: names.join(COMMA) }) : t("Nothing is plugged in yet. Plug it in: it is heard at once."));
      };
      access.inputs.forEach(hear);
      access.onstatechange = (ev) => { if (ev.port.type === "input" && ev.port.state === "connected") { hear(ev.port); tell(); } };
      tell();
    } catch { S.say(t("The browser did not allow it.")); }
  });

  // ---- one sentence that always says what can be done next: the whole tutorial
  let saidAt = 0, since = 0;
  const HINTS = [t("Press another style: the same music becomes something else."), "ring", t("Tap a part, and it is out. Tap it again, and it is back."), t("Pull the ball. Up it dreams, down it gets dirty."), t("Say it: “no drums, slower”, “as if Bach had written it”."), t("Roll the dice beside a part: it plays something else."), t("Play along on A S D F: no note there can sound wrong.")];
  /** What one press would make of the piece that lies there. */
  function becomes() {
    const title = cut(first().title), { after } = sk.STYLES[plan.style];
    return after ? t("Press play: {title}, as if {name} had written it.", { title, name: after }) : t("Press play: {title} becomes {style}.", { title, style: STYLE[plan.style] });
  }
  function advice() {
    const p = S.now(), s = st.state(), words = S.said();
    if (words && (S.busy() || performance.now() - saidAt < 9000)) return words;
    if (s.recording) return t("Recording: play the pads or keys, turn the knobs. Press again to stop.");
    if (S.busy()) return t("Making its sounds…");
    if (!p) return becomes();
    if (!s.playing) return t("Press the record to play it.");
    const hint = HINTS[Math.floor((performance.now() - since) / 11000) % HINTS.length];
    if (hint !== "ring") return hint;
    return openRole === "drums" ? t("Press the wide ring: a drum comes there, or goes.") : tracksOf(openRole).some((x) => x.instrument) ? t("Press the wide ring: a note comes there, or goes.") : t("Press a ring: it opens, and you can change what is in it.");
  }

  // ---- drawing: what changes seldom when it changes, what moves on every frame while it plays
  let shown = null, wasPlaying = false;
  function paint() {
    if (signal.aborted) return;
    const p = S.now(), s = st.state(), style = p?.style || plan.style, can = S.can(), busy = S.busy();
    host.dataset.is = p ? "on" : "plan"; host.classList.toggle("playing", s.playing); host.classList.toggle("busy", busy);
    paintLeft();
    const a = first();
    if (el("label").dataset.of !== a.id) { el("label").dataset.of = a.id; el("label").innerHTML = C.art(a, true); }
    if (kindFor !== style) { kindFor = style; kindTo(sk.byHand(style) ? "hand" : "beat"); }
    for (const b of $$("[data-manner-is]", host)) { const s = b.dataset.mannerIs, is = s === style; b.setAttribute("aria-pressed", String(is)); if (!sk.byHand(s)) $("small", b).textContent = String(Math.round(is && p ? p.bpm : middle(s))); }
    if (p) { if (p !== shown) { if (!p.tracks.some((x) => x.role === openRole && x.clips.length)) openRole = ["drums", "lead", "chords", "bass", "original"].find((r) => tracksOf(r).length) || "original"; if (!shown) wheel.openTo(); wheel.set(p); shown = p; } }
    else { const wave = [...(a.sound?.wave || "")].map((c) => (c.charCodeAt(0) - 97) / 25); if (wave.length) wheel.promise(wave); }
    paintParts(); paintAlong();
    const b = p ? sk.bendOf(p) : { x: 0, y: 0 };
    field.classList.toggle("bent", !!(b.x || b.y)); field.style.setProperty("--x", b.x.toFixed(3)); field.style.setProperty("--y", b.y.toFixed(3)); wheelEl.style.setProperty("--bx", b.x.toFixed(3)); wheelEl.style.setProperty("--by", b.y.toFixed(3));
    $$("input", field).forEach((i) => { i.disabled = !p; if (document.activeElement !== i) i.value = String(b[i.dataset.axis]); });
    el("bpm").textContent = p ? String(Math.round(p.bpm)) : "–"; el("key").textContent = p ? keyName(p.key).replace(/ (?:sostenido|sustenido|dièse)/, "♯").replace(/ b[eé]mol/, "♭") : "–"; // the signs take less room
    $$(".mk-nums button, .mk-out button, .corner", host).forEach((x) => { x.disabled = !p; });
    el("undo").disabled = !can.undo; el("redo").disabled = !can.redo; el("again").disabled = busy; el("was").disabled = !p?.from || !byId.has(p.from);
    paintState();
  }
  function paintState() {
    const s = st.state(), p = S.now();
    if (s.playing !== wasPlaying) { wasPlaying = s.playing; if (s.playing && !since) since = performance.now(); frame(); }
    host.classList.toggle("playing", s.playing); host.classList.toggle("busy", S.busy());
    el("play").setAttribute("aria-pressed", String(s.playing)); el("play").setAttribute("aria-label", s.playing ? t("Stop the record") : p ? t("Play the record") : t("Make it, and play it"));
    el("stay").setAttribute("aria-pressed", String(!!s.loop)); el("tape").setAttribute("aria-pressed", String(s.recording)); el("sing").setAttribute("aria-pressed", String(S.singing())); $("span", el("tape")).textContent = s.recording ? t("Stop and keep it") : t("Record what I play");
    el("tape").disabled = el("sing").disabled = !p;
    el("was").setAttribute("aria-pressed", String(!!p?.from && P.playing() && P.track().id === p.from));
    wheelEl.style.setProperty("--work", String(S.work() ?? 0)); box.placeholder = p ? t("slower, for strings, drums like jungle…") : t("Für Elise like Satie, something dark…");
    ideas();
    const line = advice(); if (coach.textContent !== line) coach.textContent = line;
    talked();
  }
  /** What was said and what came of it stays above the box: the last few, the newest at the bottom. */
  let talkShown = "";
  function talked() {
    const all = S.talk().slice(-8), now = all.map((x) => `${x.who}:${x.words}`).join("|"), list = el("talk");
    if (now === talkShown) return;
    talkShown = now; list.hidden = !all.length;
    list.innerHTML = all.map((x) => `<li class="${x.who === "you" ? "mine" : "its"}">${esc(x.words)}</li>`).join("");
    list.scrollTop = list.scrollHeight;
  }
  let painted = false;
  const later = () => { if (painted) return; painted = true; requestAnimationFrame(() => { painted = false; paint(); }); };
  const seen = () => !view.hidden && !document.hidden;
  let ticking = false, most = 0.05;
  const meters = () => $$(".pt", pts).map((li) => [li, tracksOf(li.dataset.part).map((x) => x.id)]);
  let meter = [], meterFor = null;
  function frame() {
    if (ticking || signal.aborted || !seen()) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const p = S.now(); if (!p) return;
      const playing = st.state().playing, at = st.position();
      wheel.frame();
      const loud = playing ? st.level("") : 0; most = Math.max(0.05, loud, most * 0.9985);
      light.style.opacity = playing ? (0.25 + 0.6 * (reduceMotion ? 0.4 : (loud / most) ** 1.4)).toFixed(3) : "0.12";
      if (meterFor !== p) { meterFor = p; meter = meters(); }
      for (const [li, ids] of meter) li.style.setProperty("--lit", playing ? Math.min(1, Math.max(0, ...ids.map((id) => st.level(id))) * 2.4).toFixed(3) : "0");
      host.style.setProperty("--turn", `${((at % 8) / 8).toFixed(4)}turn`);
      const line = advice(); if (coach.textContent !== line) coach.textContent = line;
      if (playing) frame();
    });
  }
  S.on((what) => {
    if (what === "say") { saidAt = performance.now(); if (seen()) paintState(); return; }
    if (what === "peaks") return wheel.peaks();
    if (what === "kept") return;
    if (what === "project") { el("link").hidden = true; return later(); }
    if (seen()) paintState();
  });
  P.subscribe((ev) => { if (ev !== "time" && !signal.aborted && seen()) paintState(); });

  // ---- the keyboard, while this is on the screen and nobody is writing
  const typing = (n) => n && (n.isContentEditable || (/^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName) && n.type !== "range" && n.type !== "checkbox"));
  document.addEventListener("keydown", (e) => {
    if (app.dataset.now !== "make" || view.hidden || typing(e.target)) return;
    const mod = e.ctrlKey || e.metaKey, take = () => { e.preventDefault(); e.stopPropagation(); };
    if (mod && /^[zy]$/i.test(e.key)) { take(); if (e.shiftKey || /y/i.test(e.key)) S.redo(); else S.undo(); return; } // the letter, wherever the keyboard has it
    if (mod || e.altKey) return;
    if (e.code === "Space" && !e.target.closest?.("button, a, summary")) { take(); if (!e.repeat) press(); return; }
    if (!S.now() || timeline.isOpen()) return;
    const i = NOTE_KEYS.indexOf(e.code), n = /^Digit([1-8])$/.exec(e.code);
    if (i >= 0) { take(); if (!e.repeat) strikeNote(i, e.code); }
    else if (DRUM_KEYS[e.code]) { take(); if (!e.repeat) strikeDrum(DRUM_KEYS[e.code]); }
    else if (n) { const li = $$(".pt", pts)[Number(n[1]) - 1]; if (li && !e.repeat) { take(); if (e.shiftKey) onlyThis(li.dataset.part); else { openRole = li.dataset.part; outIn(openRole); wheel.openTo(); } } }
  }, { signal, capture: true });
  document.addEventListener("keyup", (e) => liftNote(e.code), { signal });
  on(window, "blur", () => [...down.keys()].forEach(liftNote));

  // ---- a phone has the record on top, and below it one thing at a time
  const turns = document.createElement("div");
  turns.className = "turns"; turns.setAttribute("role", "group"); turns.setAttribute("aria-label", t("What to change"));
  const TURNS = [["style", t("Style")], ["parts", t("Parts")], ["bend", t("Bend")], ["play", t("Play along")]];
  turns.innerHTML = TURNS.map(([id, label]) => `<button type="button" data-turn="${id}">${esc(label)}</button>`).join("");
  $(".mk-rec", host).append(turns);
  const turnTo = (id) => { host.dataset.on = id; $$("button", turns).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.turn === id))); };
  on(turns, "click", (e) => { const b = e.target.closest("[data-turn]"); if (b) turnTo(b.dataset.turn); });
  turnTo("style");

  // ---- more controls: every clip, every note, every knob
  const more = el("more");
  on(more, "click", () => { timeline.open(!timeline.isOpen()); more.setAttribute("aria-expanded", String(timeline.isOpen())); });

  new MutationObserver(() => {
    if (app.dataset.now !== "make") return;
    S.awake();
    // what plays is what one means, as long as nothing has been chosen here
    if (!touched && !S.now() && P.started() && byId.has(P.track()?.id)) plan.ids = [P.track().id];
    paint(); wheel.sized(); frame();
  }).observe(app, { attributes: true, attributeFilter: ["data-now"] });
  on(document, "visibilitychange", () => { if (seen()) { later(); frame(); } });
  setInterval(() => { if (seen() && app.dataset.now === "make" && !st.state().playing) paintState(); }, 2500);
  paint();
  window.KlangySay?.add(box); // on the web a sentence can be spoken

  const shared = new URLSearchParams(location.search).get("made");
  if (OWN_PAGES && /^[a-z0-9]{10}$/.test(shared || "")) { open("make", true); touched = true; S.say(t("Opening the piece somebody sent you…")); void S.openLink(shared); }
  return {
    now: () => ({ left: S.now()?.name ?? "", right: "", next: advice() }),
    /** A sentence said elsewhere. `id`: the piece it is about where it names none. */
    wish(words, id = plan.ids[0]) { open("make"); box.value = words; touched = true; return S.sentence(words, { style: plan.style, piece: id, anew: true }).then((r) => suggest(r?.others || [], r?.style)); },
    change: (words) => S.sentence(words, { style: plan.style, piece: plan.ids[0] }),
    /** New music by the formula of some recordings (js/formula.js). */
    write(ids) { open("make"); touched = true; el("mean").hidden = true; return S.write(ids); },
    remixOf(ids, style) { open("make"); touched = true; el("mean").hidden = true; return S.remix(ids, style || S.now()?.style || plan.style, S.anySeed(), fresh); },
    wheel,
  };
};
