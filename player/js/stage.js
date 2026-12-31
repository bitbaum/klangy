// Mix, as it is seen and touched: two records, and between them how they fit and how one goes over to the other.
// Everything is on one screen, and everything is where one looks for it: what is missing on a side is chosen on that
// side (js/picker.js), what is done to a record is done on that record. What is heard is the booth's (js/booth.js), and what a
// DJ does with two hands is done by js/moves.js.
//
//   a record    take it in the hand and scratch; press it to stop and start; its rim is the whole piece, press there to go there
//   drums, music  what is in the recording, apart: tap and it is gone, or back, hold and it is so for as long, pull it to the
//               side and there is less of it. A piece without drums gets some there
//   eight pads  tap and it stays, hold and it goes with the hand; the same keys on the keyboard (soundkit's KEYS)
//   a sentence  what should come onto this side, or what should happen to what is on it; what it did and no button shows is
//               written under it and goes at a press
window.KlangyStage = function stage({ signal, sk, cat, own, rec, P, flow, word, chapter, clock, keyName, lexicon, hearing, open, odds, about, ends, playlists, quietOthers, studio }) {
  const host = $("#stage"), view = host.closest("[data-view]"), app = $("#ma"), C = window.KlangyCover;
  const on = (el, type, fn, o) => el.addEventListener(type, fn, { signal, ...o });
  const B = window.KlangyBooth({ signal, sk, cat, own, rec, P, flow, odds, quietOthers });
  const other = (i) => (i ? 0 : 1);
  const icon = (d) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const keys = {}; // what is printed on the key that does a thing
  for (const [code, k] of Object.entries(sk.KEYS)) keys[k.plain] = sk.keyFor(k.plain) ?? code;
  const PAD = {
    echo: [t("Echo"), "M5 7v10M9 8.5v7M13 10v4M17 11v2M20.5 11.7v.6"],
    distort: [t("Distort"), "M3 12l2.5-6 3 13 3-15 3 16 3-12 2 4h1.5"],
    water: [t("Under water"), "M3 8c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 13c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 18c2-2 4-2 6 0s4 2 6 0 4-2 6 0"],
    room: [t("Big room"), "M4 20V11a8 8 0 0 1 16 0v9M8.5 20v-8a3.5 3.5 0 0 1 7 0v8"],
    radio: [t("Old radio"), "M4.5 9.5h15V19h-15zM8 9.5 16 5M8 14.2h.1M12 13h4.5M12 15.8h4.5"],
    chop: [t("Chop"), "M4 6v12M8 6v12M13 6v12M17 6v12M20.5 9v6"],
    stutter: [t("Stutter"), "M4 7v10M7.5 7v10M11 7v10M14.5 7l5.5 5-5.5 5z"],
    slow: [t("Slow down"), "M4 6c7 0 11 3 11 11M11 13.5l4 4 4-4"],
  };
  const MODE = {
    auto: [t("DJoyride mixes"), "M5 12a7 7 0 1 0 7-7M12 1.5V8L8 5z"],
    together: [t("Together"), "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2.5 19c0-3 2.3-5 5.5-5s5.5 2 5.5 5M15.5 14c3.3-.2 6 1.8 6 5"],
    hand: [t("You mix"), "M8 12.5V6a1.5 1.5 0 0 1 3 0v5M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v8c0 4-2 6.5-5.5 6.5S6.5 18.5 5 15l-1.3-2.8c-.5-1.3 1.2-2 2-.9L8 14"],
  };
  const WAY = {
    blend: [t("Blend"), "M3 7c9 0 9 10 18 10M3 17c9 0 9-10 18-10"],
    cut: [t("Drop"), "M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14"],
    echo: [t("Echo out"), "M4 8v8M8.5 9.5v5M13 10.8v2.4M17 11.5v1M20.5 11.8v.4"],
    filter: [t("Sweep"), "M3 18c5 0 6-11 11-11h7"],
    spin: [t("Spin back"), "M5.5 9a7.5 7.5 0 1 1-1 5M5 4v5h5"],
    rise: [t("Build up"), "M3.5 18.5h17V5.5zM8.5 18.5v-3.8M13 18.5v-7.3M17 18.5V8.3"],
  };
  const MORE = [["speed", t("Speed")], ["low", t("Low notes")], ["mid", t("Middle")], ["high", t("High notes")], ["level", t("Loudness")]];
  // what is in a recording: what it is called, its sign, the control that takes it out
  const IN_IT = {
    drums: [t("Drums"), "M4 8c0-1.9 3.6-3.4 8-3.4S20 6.1 20 8s-3.6 3.4-8 3.4S4 9.9 4 8zM4 8v7.5c0 1.9 3.6 3.5 8 3.5s8-1.6 8-3.5V8", "cutDrums"],
    music: [t("Music"), "M9 17.5V6l10-2v11.5M9 17.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 15.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z", "cutMusic"],
  };
  // the drums' own dials: what it is called, how far it is turned (0 to 1), how to turn it, where a press puts it, what to call that
  const cent = (v) => `${Math.round(100 * v)} %`, SPEEDS = [0.5, 1, 2];
  const DRUM = {
    loud: [t("Loud"), "M4 10v4h3.5L12 18V6l-4.5 4zM15 9.5a3.5 3.5 0 0 1 0 5M17.5 7a7 7 0 0 1 0 10", (b) => b.level() / (2 * sk.BEAT_LEVEL), (b, v) => b.setLevel(2 * sk.BEAT_LEVEL * v), () => 0.5, (b, v) => cent(2 * v)],
    full: [t("How many"), "M5 18v-3M9.7 18v-6M14.3 18V9M19 18V6", (b) => b.full(), (b, v) => b.setFull(v), () => 0.5, (b, v) => (v < 0.2 ? t("few") : v < 0.4 ? t("fewer") : v <= 0.6 ? t("as it fits") : v < 0.85 ? t("more of them") : t("all"))],
    speed: [t("Speed"), "M4.5 17a8.5 8.5 0 1 1 15 0M12 13l4-4.5", () => SPEEDS.indexOf(B.under.times()) / 2, (b, v) => B.under.setTimes(SPEEDS[Math.round(2 * v)]), () => 0.5, (b) => String(Math.round(b.bpm()))],
    room: [PAD.room[0], PAD.room[1], (b) => b.room(), (b, v) => b.setRoom(v), (v) => (v ? 0 : 0.5), (b, v) => cent(v)],
    dirt: [PAD.distort[0], PAD.distort[1], (b) => b.dirt(), (b, v) => b.setDirt(v), (v) => (v ? 0 : 0.4), (b, v) => cent(v)],
  };
  const spoken = (label, i) => esc(i ? t("{what}, right record", { what: label }) : t("{what}, left record", { what: label }));
  const padHtml = (i) => sk.PADS.map((p, n) => KlangyDial.html({ of: `data-pad="${p}"`, cls: "p8", face: icon(PAD[p][1]), label: esc(PAD[p][0]), name: spoken(PAD[p][0], i), kbd: `<kbd data-key="${i ? "b" : "a"}.pad${n + 1}"></kbd>` })).join("");
  const inItHtml = (i) => Object.entries(IN_IT).map(([part, [label, d, key]]) => `<button type="button" class="ap" data-part="${part}" aria-pressed="true" aria-label="${spoken(label, i)}" title="${esc(t("Tap to take out, tap again to bring back."))}">${icon(d)}<span>${esc(label)}</span><kbd data-key="${i ? "b" : "a"}.${key}"></kbd></button>`).join("");
  const hotHtml = (n) => `<button type="button" class="btn small" data-hot="${n}" aria-pressed="false">${n}</button>`;
  const moreHtml = (i) => `<div class="sd-more">${MORE.map(([c, label]) => `<label><span>${esc(label)}</span><input type="range" data-knob="${c}" min="${c === "level" ? 0 : -1}" max="1" step="0.01" value="${c === "level" ? 1 : 0}" aria-label="${spoken(label, i)}"></label>`).join("")}
      <div class="sd-notes"><span>${esc(t("Notes"))}</span><div><button type="button" class="btn small" data-act="lower" aria-label="${spoken(t("A note down"), i)}">−</button><output class="sd-moved"></output><button type="button" class="btn small" data-act="higher" aria-label="${spoken(t("A note up"), i)}">+</button></div></div>
      <div class="sd-row"><button type="button" class="btn small" data-act="back" aria-label="${spoken(t("Four beats back"), i)}">◀ 4</button><button type="button" class="btn small" data-act="loop" aria-pressed="false">${esc(t("Loop"))}</button><button type="button" class="btn small" data-act="on" aria-label="${spoken(t("Four beats on"), i)}">4 ▶</button>
        <span class="sd-hots" role="group" aria-label="${spoken(t("Places to come back to"), i)}">${[1, 2, 3, 4].map(hotHtml).join("")}</span></div></div>`;
  const sideHtml = (i) => `
    <article class="sd" data-side="${i}" data-is="empty" aria-label="${esc(i ? t("The right record") : t("The left record"))}">
      <header class="sd-head"><p class="sd-name"><b class="sd-title"></b><span class="sd-by"></span></p><button type="button" class="btn small sd-back">${esc(t("Back to the record"))}</button></header>
      <p class="sd-wait">${esc(i ? t("Put something on the left. Then you see here what goes with it, and why.") : t("What goes with the right record comes here."))}</p>
      <div class="rec">
        <i class="sd-light" aria-hidden="true"></i>
        <div class="rec-rim" role="slider" tabindex="0" aria-label="${spoken(t("Place in the piece"), i)}" aria-valuemin="0" aria-valuemax="0" aria-valuenow="0"><svg viewBox="0 0 200 200" aria-hidden="true"><path class="rim-all"/></svg><svg class="rim-done" viewBox="0 0 200 200" aria-hidden="true"><path/></svg><svg class="rim-marks" viewBox="0 0 200 200" aria-hidden="true"></svg></div>
        <div class="rec-plate"><span class="rec-disc"><span class="rec-label"></span></span><i class="rec-shine" aria-hidden="true"></i></div>
        <i class="rec-ring" aria-hidden="true"></i>
        <button type="button" class="rec-play" aria-pressed="false">${`<svg class="ic i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.8v12.4L18.5 12z"/></svg><svg class="ic i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 6v12M15.5 6v12"/></svg>`}</button>
        <svg class="rec-arm" viewBox="0 0 70 150" aria-hidden="true"><circle cx="54" cy="16" r="11"/><path d="M54 16v78l-26 38"/><path class="arm-head" d="M31 125l-11 15 8 6 11-15z"/></svg>
        <span class="rec-left" aria-hidden="true"></span><span class="rec-part" aria-hidden="true"></span>
        <button type="button" class="corner sd-choose">${icon("M5 7h14M5 12h14M5 17h9")}<span>${esc(t("Choose"))}</span></button>
        <button type="button" class="corner sd-start">${icon("M7 6v12M18 6.5v11L9.5 12z")}<span>${esc(t("To the start"))}</span></button>
        <button type="button" class="corner sd-next">${icon("M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5")}<span>${esc(t("Another"))}</span></button>
      </div>
      <div class="aps" role="group" aria-label="${spoken(t("What is in it"), i)}"><p class="aps-h">${esc(t("Tap to take out, tap again to bring back."))}</p>${inItHtml(i)}</div>
      <div class="p8s" role="group" aria-label="${spoken(t("What to do to the sound"), i)}">${padHtml(i)}</div>
      <div class="hows" role="group" aria-label="${spoken(t("How much of each"), i)}"></div>
      ${moreHtml(i)}
      <div class="pick"></div>
      <form class="sd-say"><input type="text" id="say-${i}" autocomplete="off" spellcheck="false" maxlength="200" aria-label="${esc(i ? t("Say what the right record should be, or do") : t("Say what the left record should be, or do"))}"><button type="submit" class="sd-go" aria-label="${esc(t("Do it"))}">${icon("M5 12h13M12.5 6.5 18 12l-5.5 5.5")}</button><div class="sd-ideas" role="group" aria-label="${spoken(t("What can be said"), i)}" hidden></div></form>
      <div class="sd-now"><div class="sd-on" role="group" aria-label="${spoken(t("What is done to it"), i)}"></div><p class="sd-did" aria-live="polite"></p></div>
    </article>`;
  const fitLine = (name, label, d) => `<li data-f="${name}">${icon(d)}<p><b>${esc(label)}:</b> <span></span></p></li>`;
  const KEYED = { blend: "blend", rise: "buildUp" }; // these have a key of their own
  const wayHtml = Object.entries(WAY).map(([w, [label, d]]) => `<button type="button" class="way" data-way="${w}">${icon(d)}<span>${esc(label)}</span>${KEYED[w] ? `<kbd data-key="${KEYED[w]}" aria-hidden="true"></kbd>` : ""}</button>`).join("");
  const grooveHtml = Object.keys(sk.GROOVES).map((g) => `<button type="button" class="chip" data-groove="${esc(g)}" aria-pressed="false">${esc(g[0].toUpperCase() + g.slice(1))}</button>`).join("");
  host.innerHTML = `
    <header class="st-top"><p class="st-coach" id="st-coach" aria-live="polite"></p>
      <div class="st-acts"><button type="button" class="btn small st-go" data-mix-go aria-pressed="false"><svg class="ic i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.8v12.4L18.5 12z"/></svg><svg class="ic i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 6v12M15.5 6v12"/></svg></button><button type="button" class="btn small st-go" data-mix-end aria-label="${esc(t("Stop, and back to the start"))}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5h11v11h-11z"/></svg></button><button type="button" class="btn small ends" hidden></button><button type="button" class="btn small" id="st-tape" aria-pressed="false"><i class="dot" aria-hidden="true"></i><span>${esc(t("Record"))}</span></button><button type="button" class="btn small quiet" id="st-all" aria-pressed="false">${icon("M5 8h9M18 8h1M5 16h1M10 16h9M16 5.5v5M8 13.5v5")}<span>${esc(t("More controls"))}</span></button></div>
      <div class="modes" role="radiogroup" aria-label="${esc(t("Who mixes?"))}">${Object.entries(MODE).map(([m, [label, d]]) => `<button type="button" role="radio" data-mode="${m}" aria-checked="false">${icon(d)}<span>${esc(label)}</span></button>`).join("")}</div></header>
    <details class="dj-says" id="st-says" open hidden><summary>${esc(t("What DJoyride is doing, and why"))}</summary><dl></dl><div class="dj-steer"></div><div class="dj-ahead"></div></details>
    ${sideHtml(0)}
    <div class="mid">
      <section class="fitbox" aria-labelledby="fit-title"><header><h3 id="fit-title">${esc(t("Do they fit?"))}</h3><label class="sw"><input type="checkbox" id="fit-on" checked><i aria-hidden="true"></i><span>${esc(t("Make them fit"))}</span></label></header>
        <ul class="fit3">${fitLine("notes", t("Notes"), "M9 17.5V6l10-2v11.5M9 17.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 15.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z")}${fitLine("beat", t("Beat"), "M4 9v6M8 6v12M12 9v6M16 6v12M20 9v6")}${fitLine("room", t("Room"), "M4 18h4V9H4zM10 18h4V5h-4zM16 18h4v-6h-4z")}</ul><p class="fit-real" hidden><span></span> <button type="button" class="linkish" data-keylock>${esc(t("Keep the notes"))}</button></p></section>
      <div class="fade"><input type="range" id="st-fade" min="0" max="1" step="0.005" value="0" aria-label="${esc(t("Slide from the left record to the right one"))}"><div class="fade-stops"><button type="button" data-x="0">${esc(t("Left"))}</button><button type="button" data-x="0.5">${esc(t("Both"))}</button><button type="button" data-x="1">${esc(t("Right"))}</button></div></div>
      <section class="ways" aria-labelledby="ways-title"><h3 id="ways-title"></h3><div class="ways-row">${wayHtml}</div><p class="way-why" hidden></p></section>
      <section class="drum" aria-label="${esc(t("Drums under it"))}"><button type="button" class="drum-disc" id="drum-on" aria-pressed="false" aria-label="${esc(t("Drums on or off"))}"><svg viewBox="0 0 100 100" aria-hidden="true">${Array.from({ length: sk.STEPS }, (_, s) => { const a = (2 * Math.PI * s) / sk.STEPS - Math.PI / 2; return `<circle cx="${(50 + 41 * Math.cos(a)).toFixed(1)}" cy="${(50 + 41 * Math.sin(a)).toFixed(1)}" r="2.6"/>`; }).join("")}</svg>${icon("M5 9.5c0-1.7 3.1-3 7-3s7 1.3 7 3-3.1 3-7 3-7-1.3-7-3zM5 9.5v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6")}</button><div class="drum-what"><b></b><button type="button" class="drum-kinds" aria-expanded="false" aria-controls="drum-list">${esc(t("Other drums"))}</button></div><p class="drum-why"></p><div class="drum-dials" role="group" aria-label="${esc(t("How the drums sound"))}">${Object.entries(DRUM).map(([k, [label, d]]) => KlangyDial.html({ of: `data-drum="${k}"`, face: icon(d), label: esc(label) })).join("")}</div><div class="mf-chips" id="drum-list" hidden>${grooveHtml}</div></section>
      <section class="wires" aria-label="${esc(t("A controller"))}"><button type="button" class="btn small" id="st-midi">${esc(t("Connect a controller"))}</button><button type="button" class="btn small" id="st-learn" aria-pressed="false" hidden>${esc(t("Teach it"))}</button><p id="st-wire" aria-live="polite"></p></section>
      <button type="button" class="btn small quiet st-all-below">${esc(t("More controls"))}</button>
    </div>
    ${sideHtml(1)}`;
  const sides = $$(".sd", host), parts = sides.map((el) => ({ el, rim: $(".rec-rim", el), done: $(".rim-done", el), plate: $(".rec-plate", el), disc: $(".rec-disc", el), arm: $(".rec-arm", el), left: $(".rec-left", el), part: $(".rec-part", el), light: $(".sd-light", el), say: $(".sd-say > input", el), did: $(".sd-did", el), laid: $(".sd-on", el), hows: $(".hows", el), ideas: $(".sd-ideas", el), pick: $(".pick", el) }));
  const coach = $("#st-coach"), fade = $("#st-fade"), steps = $$(".drum-disc > svg > circle", host); let stepsNow = sk.STEPS;
  // the letters as this keyboard prints them
  const letters = () => $$("[data-key]", host).forEach((k) => { k.textContent = keys[k.dataset.key] || ""; });
  letters();
  navigator.keyboard?.getLayoutMap?.().then((m) => { for (const [code, k] of Object.entries(sk.KEYS)) { const c = m.get(code); if (c) keys[k.plain] = c.toUpperCase(); } letters(); }).catch(() => {});

  // ---- choosing: a side without a record shows what could go there; one with a record shows it when asked to
  const choosing = [false, false];
  const card = KlangyDjCard({ C, clock, cut: (x) => cut(x) });
  const sets = window.KlangyNightCard({ C, clock, sk, card });
  /** What the DJ proposes for side `i`: nothing where a record lies already, or nobody wants proposals. */
  const proposed = (i) => { const p = B.dj.plan(); return p && p.to === i && !B.side(i).track && !B.side(i).next ? p : null; };
  const pick = window.KlangyPicker({ signal, sk, cat, own, rec, P, B, word, lexicon, odds, playlists, place: (i) => parts[i].pick, choose: put, both, dropAt, top: (i) => { const p = proposed(i); return p ? card.html(p) : ""; },
    more: { tabs: () => (B.dj.set() ? [["set", t("Your set"), () => sets.list(B.dj.set(), { pick: true, edit: true })]] : []), move: (i, by) => B.dj.move(i, by), drop: (i) => B.dj.drop(i) },
    // one tap in an empty Mix: a set of one kind of music, planned, begun and mixed by DJoyride
    startSet: (kind) => window.KlangyActs?.startSet(kind) });
  const arriving = [null, null];
  /** Whether something lies on a side, or is on its way there: what is said there is said about that one. */
  const has = (i) => !!(B.side(i).track || B.side(i).next) && !choosing[i];
  /** When it is there. False where it did not come. */
  async function arrived(i) {
    if (B.side(i).next) await new Promise((ok) => {
      const off = B.subscribe(() => { if (!B.side(i).next) done(); }), late = setTimeout(() => done(), 40000), done = () => { off(); clearTimeout(late); setTimeout(ok); }; // whoever put it on begins it first
    });
    return !!B.side(i).track;
  }
  function put(i, x) {
    choosing[i] = false; parts[i].did.textContent = ""; if (B.pilot()) B.setPilot(false);
    parts[i].say.value = "";
    active = i;
    const on = arriving[i] = B.pick(x, i).then((ok) => { if (ok && !B.side(other(i)).track) { active = other(i); shownFor = ""; later(); requestAnimationFrame(lists); } return ok; });
    document.dispatchEvent(new CustomEvent("klangy:put", { detail: { on: i } }));
    return on;
  }
  /** Two pieces at once: the first plays, the second comes in on it, made to fit. */
  /** A whole set, mixed by DJoyride, together, or by hand: then it lies open beside the record. */
  function playNight(stops, mode = "auto", name = "", how = {}) {
    if (!stops.length) return;
    quietOthers(); open("decks"); B.engine().catch(() => {}); B.stop(); [0, 1].forEach(B.clear);
    B.dj.play(stops, mode, name, how);
    // what is to come lies open at once, wherever it is looked at: it can be moved and taken out there
    [0, 1].forEach((i) => pick.tab(i, "set"));
  }
  async function both(a, b) { quietOthers(); open("decks"); B.engine().catch(() => {}); B.stop(); [0, 1].forEach(B.clear); B.near(1, b, a); if (await B.pick(a, 0)) put(1, b); }
  /** The side under a point, lit up while something is held over it; with `end` the light goes out. */
  function dropAt(x, y, end) {
    const el = document.elementFromPoint(x, y)?.closest(".sd");
    sides.forEach((s) => s.classList.toggle("drop", !end && s === el));
    return el ? Number(el.dataset.side) : -1;
  }
  const isFiles = (e) => [...(e.dataTransfer?.types || [])].includes("Files");
  on(view, "dragover", (e) => { if (isFiles(e)) { e.preventDefault(); dropAt(e.clientX, e.clientY); } });
  on(view, "dragleave", (e) => { if (!view.contains(e.relatedTarget)) dropAt(-1, -1); });
  // files that are dropped are theirs from then on, and the first of them goes onto the record it was dropped on
  on(view, "drop", (e) => {
    if (!isFiles(e)) return;
    e.preventDefault(); e.stopPropagation();
    const to = dropAt(e.clientX, e.clientY, true), side = to >= 0 ? to : B.free();
    B.engine().catch(() => {});
    const says = () => { parts[side].did.textContent = own.says(); };
    void own.dropped(e.dataTransfer).then((files) => { const added = own.add(files); says(); return added; }).then(([x]) => { if (x) { parts[side].did.textContent = ""; put(side, x); } else says(); });
  });

  // ---- a sentence for one side
  const PUMPS = t("pumping"), EFFECT = { distort: t("distortion"), echo: t("echo"), room: t("a big room"), water: t("under water"), radio: t("an old radio") };
  // within a sentence; a German noun stays as it is, and what stands before one is small ("altes Radio")
  const inside = (p) => { const s = PAD[p][0]; return LANG !== "de" ? s.toLowerCase() : s.includes(" ") ? s.charAt(0).toLowerCase() + s.slice(1) : s; };
  /**
   * What a change did, as far as neither a pad nor what is written under the sentence (`laid`) shows it. What was on
   * already (`were`: the pads before) is told with how far it goes now.
   */
  function told(i, touch, { drummed = true, were = {} } = {}) {
    const out = [], own = !!B.drumsIn(i), none = !drummed && !own && (touch.beat === false || touch.drums < 0);
    if (((touch.drums > 0 && !own) || touch.pump > 0) && !drummed) touch = { ...touch, drums: undefined, beat: touch.beat ?? true }; // there were none that could be louder, or push
    if (touch.reset) out.push(t("as it was"));
    if (none) touch = { ...touch, beat: undefined, drums: undefined }; else if (touch.beat === false) out.push(t("no drums"));
    if (touch.beat) out.push(typeof touch.beat === "string" ? touch.beat : (B.beat()?.playing() && B.beat().groove()) || t("drums"));
    if (touch.bpm) out.push(t("{n} beats a minute", { n: touch.bpm }));
    for (const [p, v] of Object.entries(touch.pads || {})) {
      const name = EFFECT[p] ?? inside(p);
      out.push(!v ? t("no {what}", { what: p === "water" ? inside(p) : name }) : were[p] && were[p] !== v ? t("{what} {n}%", { what: name, n: Math.round(100 * v) }) : name);
    }
    if (touch.pump === 0) out.push(t("no {what}", { what: PUMPS }));
    if (touch.rate) out.push(touch.rate < 1 ? t("slower") : touch.rate > 1 ? t("faster") : t("normal speed"));
    if (touch.bass !== undefined && touch.low === undefined && !touch.beat) out.push(touch.bass ? t("a bass line") : t("no bass line"));
    if (touch.level) out.push(touch.level > 0 ? t("louder") : t("quieter"));
    if (touch.drums) out.push(!own && !B.beat()?.playing() ? t("no drums") : touch.drums > 0 ? t("louder drums") : t("quieter drums"));
    return [out.length && t("Done: {what}.", { what: out.join(COMMA) }), none && t("There are no drums in it.")].filter(Boolean).join(" ");
  }
  const BANDS = { low: [t("no bass"), t("less bass"), t("more bass")], mid: [t("no middle"), t("less middle"), t("more middle")], high: [t("no high notes"), t("fewer high notes"), t("more high notes")] };
  const MOVING = { swirl: t("swirling"), sway: t("side to side"), wobble: t("out of tune") };
  /** What is on on side `i` and has no button of its own that would show it: [what it is called, how it goes off, how much of it there is, 0 to 1, and how that is set]. */
  function laid(i) {
    const s = B.state(i), desk = B.desk(), out = [], v = (c) => desk.value(`${i ? "b" : "a"}.${c}`), set = (c) => { const way = Math.sign(v(c)); return (x) => desk.set(`${i ? "b" : "a"}.${c}`, way * x); }, off = (c) => () => set(c)(0);
    if (!desk || !B.side(i).track) return out;
    if (B.backward(i)) out.push([t("backwards"), () => B.forwards(i)]);
    // the last beats of a build-up go round by themselves
    if (s.loop && B.building()?.deck !== i) out.push([B.beats(i) ? t("loop of {n, plural, one {# beat} other {# beats}}", { n: s.loop.beats }) : t("loop of {n, plural, one {# second} other {# seconds}}", { n: Math.max(1, Math.round(s.loop.to - s.loop.from)) }), () => B.decks()[i].loop()]);
    const pace = B.pace(i), up = B.moved(i);
    if (Math.abs(pace - 1) > 0.004) out.push([pace === 0.5 ? t("half speed") : pace === 2 ? t("double speed") : t("speed {n}%", { n: Math.round(100 * pace) }), () => B.change(i, { rate: 1 })]);
    if (up) out.push([up > 0 ? t("{n, plural, one {# note} other {# notes}} up", { n: up }) : t("{n, plural, one {# note} other {# notes}} down", { n: -up }), () => B.moveBack(i)]);
    for (const [c, [none, less, more]] of Object.entries(BANDS)) if (v(c)) out.push([v(c) <= -0.95 ? none : v(c) < 0 ? less : more, off(c), Math.abs(v(c)), set(c)]);
    if (v("filter")) out.push([v("filter") < 0 ? t("darker") : t("brighter"), off("filter"), Math.abs(v("filter")), set("filter")]);
    for (const [c, name] of Object.entries(MOVING)) if (v(c)) out.push([name, off(c), v(c), set(c)]);
    // the kick of the drums pushes all the music back; it is written where one would look for it
    const beat = B.beat();
    if (beat?.playing() && beat.pump() && i === Math.max(0, B.air())) out.push([PUMPS, () => beat.setPump(0), beat.pump(), beat.setPump]);
    const loud = B.level(i);
    if (loud !== 1) out.push(loud ? [loud < 1 ? t("quieter") : t("louder"), () => B.setLevel(i, 1)] : [t("silent"), () => hands.unmute(i)]);
    return out;
  }
  const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  function paintLaid(i) {
    const { laid: el } = parts[i], now = laid(i), n100 = (v) => Math.round(100 * v), is = now.map(([name, , v]) => `${name} ${v === undefined ? "" : n100(v)}`).join("|");
    if (el.dataset.is === is) return;
    el.dataset.is = is;
    // the buttons stay the same ones, so that one that is being pulled is not taken out of the hand
    while (el.children.length > now.length) el.lastChild.remove();
    while (el.children.length < now.length) el.append(Object.assign(document.createElement("button"), { type: "button", className: "chip" }));
    now.forEach(([name, , v], n) => {
      const b = el.children[n], some = v !== undefined;
      b.textContent = capital(name); b.dataset.off = n; b.title = some ? t("Pull it to the side for more or less of it.") : "";
      b.setAttribute("aria-label", t("Take off: {what}", { what: some ? t("{what} {n}%", { what: name, n: n100(v) }) : name }));
      b.toggleAttribute("data-much", some); b.style.setProperty("--much", `${n100(v ?? 0)}%`);
    });
  }
  /**
   * "Make it a tango", "as if Satie had written it", "Für Elise as techno": a piece in another manner, or null. On an empty
   * side it is the one beside it; "like Satie" is something to look for there.
   */
  function versionIn(words, i, loaded) {
    const x = B.side(loaded ? i : other(i)).track, S = studio(), v = sk.readVersion(words, own.all(), { lang: LANG, styles: S.styleNames, loaded: !!x });
    return v && (v.piece || loaded || !v.like) ? S.version(v.piece ?? x, v.style, v.also) : null;
  }
  const read = new Map(); // what a model has read once is not sent again
  // "undo": what was done, one sentence after the other, the last one first, and then the piece itself that was asked for
  const past = [[], []], undone = [null, null];
  /** Keeps what one sentence or one press did, `acts`: which side, the record there, and how it is taken back. */
  function remember(acts) { for (const k of new Set(acts.map(([k]) => k))) { past[k].push(acts); if (past[k].length > 40) past[k].shift(); } }
  const act = (k, back) => (back ? [[k, B.side(k).track, back]] : []);
  /** Takes back the last thing done to side `i`, if it still is about the same record. */
  function takeBack(i) {
    while (past[i].length) {
      const acts = past[i].pop().splice(0).filter(([k, x]) => B.side(k).track === x); // emptied: the other side may know of it too
      if (acts.length) { acts.reverse().forEach(([k, , back]) => { back(); parts[k].did.textContent = ""; }); return true; }
    }
    return false;
  }
  /** Puts on what was asked for under side `i`, and knows how to take it off again. */
  function bring(i, to, x) {
    const was = B.side(to).track;
    put(to, x);
    past[to] = [];
    undone[i] = undone[to] = () => { if ((B.side(to).next ?? B.side(to).track) !== x) return false; if (was) put(to, was); else { B.clear(to); B.glide(other(to)); } return true; };
  }
  /** The record that lay there before the last one was asked for. */
  const putBack = (i) => { const ok = !!undone[i]?.(); if (ok) undone[0] = undone[1] = null; return ok; };
  /** Something that goes with what plays, put onto side `i` since somebody asked for "the next one" and nothing lay there. */
  const nextOn = (i) => { const x = queue[i].shift() ?? pick.another(i); return x ? put(i, x) : Promise.resolve(false); };
  const hands = window.KlangyMoves({ signal, sk, B, clock, bring: nextOn });
  function byHand(k, move, acts) {
    const { say = "", undo = null, both: two } = hands.make(k, move);
    parts[k].did.textContent = say;
    acts.push(...act(k, undo), ...(two ? act(other(k), undo && (() => {})) : []));
  }
  /**
   * What was said last under each side, and did something: to which record, and what: `touch`, a change to its sound; `move`,
   * a move of the hand; `found`, something was put on. "More", "a bit less" and "the opposite" are about that.
   */
  const latest = [null, null], JUST_NOW = 60000;
  const did = (i, k, what) => { latest[i] = { k, x: B.side(k).track, at: Date.now(), ...what }; };
  /** Puts the first of `list` onto side `to`, as what was asked for under side `i` with `find`, and says why this one; the others wait for "another one". */
  function putFound(i, to, list, find) {
    const x = list[0], { absent } = find.wish; // "jazz": what is put on is only the nearest to it
    bring(i, to, x);
    nextOf(to, list.slice(1));
    if (to !== i) parts[i].did.textContent = to ? t("On the right: {title}.", x) : t("On the left: {title}.", x);
    const about = () => { const why = pick.why(to, x); return [absent ? t("There is no {what} here yet. This comes nearest.", { what: notHere(absent) }) : "", why ? t("{title}: {why}.", { title: x.title, why }) : absent ? "" : x.title].filter(Boolean).join(" "); };
    const first = (parts[to].did.textContent = about());
    // what it took to make it fit is known exactly once it is here
    void arriving[to]?.then((ok) => { if (ok && B.side(to).track === x && parts[to].did.textContent === first) parts[to].did.textContent = about(); });
    return true;
  }
  /** Another one of those that were found last, or else whatever goes best. */
  function nextFound(i, { k, found }) {
    const list = queue[k].length ? queue[k] : [pick.another(k)].filter(Boolean);
    if (!list.length) return false;
    did(i, k, { found });
    return putFound(i, k, list, found);
  }
  /** "Even calmer" after "something calm": where to look on. "Slower" is about the record that lies there, unless something slow was asked for. */
  function further({ wish, than, steer }, words) {
    const s = sk.steerIn(words, cat, { lang: LANG, lexicon: lexicon(words) });
    return s && (Object.keys(s.feel).length ? steer || Object.keys(wish.feel).length : steer?.pace || than?.pace) ? s : null;
  }
  /** "More", "too much", "again", "no, the other one": what was done last goes on from there. False where nothing was, or where that is nothing one could have more of. */
  async function onward(i, by, words, { late, patient, acts }) {
    const was = latest[i], el = parts[i].did, done = (say = "") => { el.textContent = say; return true; };
    const now = !!was && Date.now() - was.at < JUST_NOW;
    // "no" to a piece that was put on: another one. "It was better before": the one that lay there. "Not this one" is a button too
    if (by === "no" && now && was.found) return nextFound(i, was);
    if (by === "no" && !now && sk.commandIn(words, LANG)) return false;
    if ((by === "no" || by === "back") && now && (was.found ? putBack(was.k) : takeBack(was.k))) { latest[i] = null; return done(t("Taken back.")); }
    if (by === "enough" || by === "no" || by === "back") {
      if (hands.busy(i)) { byHand(i, { do: "enough" }, acts); return true; }
      if (by === "back" && B.side(i).track) return one(i, "undo", { late, patient, acts, lang: "en" });
      return by !== "enough" && done(t("There is nothing to take back."));
    }
    // too long, or too short: what goes round is, or the echo that was put on
    const round = [i, other(i)].find((k) => B.state(k).loop);
    if (by === "shorter" || by === "longer") {
      if (round !== undefined) { byHand(round, { do: by }, acts); return true; }
      if (!was?.touch?.effects) return false;
      by = by === "longer" ? 1 : -0.5;
    }
    if (by === 0) return done(t("It stays as it is."));
    // "more" and "again" may be about the music itself, where nothing was done to it
    if (!was || (!was.found && B.side(was.k).track !== was.x)) return by !== "again" && !(by > 0) && done(t("Nothing has been changed here yet."));
    const { k, touch, move, found } = was;
    if (by === "other" || by === "both") {
      const o = other(k);
      if (found) return false;
      if (!B.side(o).track) return done(t("There is nothing on the other side yet."));
      if (by === "other") takeBack(k);
      if (move) byHand(o, move, acts); else { const were = B.pads(o); acts.push(...act(o, await B.change(o, touch))); parts[o].did.textContent = told(o, touch, { were }); }
      did(i, o, { touch, move });
      return done(el.textContent);
    }
    if (move) {
      const next = sk.moveOnward(move, by);
      if (!next) return false;
      byHand(k, next, acts);
      if (by <= -1) did(i, k, { move: { ...move, ...next } });
      return true;
    }
    // "again" of a change is from the beginning again, and of a piece that was found the next one like it
    if (found) return by === "again" || by > 0 ? nextFound(i, was) : false;
    if (typeof by !== "number") return false;
    const next = sk.further(touch, by);
    if (!next) return done(t("That is as far as it goes."));
    const were = B.pads(k);
    acts.push(...act(k, await B.change(k, next.touch)));
    if (late()) return true;
    did(i, k, { touch: next.last });
    return done(told(k, next.touch, { were }));
  }
  // What is said is done one sentence after the other, in the order in which it was said, because a record may still be on
  // its way. Stopping and going on cannot wait for that; and a model is given up with the next sentence.
  const AT_ONCE = new Set(["stop", "play", "next"]);
  let line = Promise.resolve(), giveUp = () => {};
  function ask(i, words, known = false) {
    B.engine().catch(() => {}); // in the press itself
    parts[i].ideas.hidden = true;
    giveUp();
    const now = () => carryOut(i, words, known);
    if (AT_ONCE.has(sk.commandIn(words, LANG))) return now();
    return line = line.then(now).catch((e) => window.reportError?.(e));
  }
  /** What was said to side `i`: one thing after the other, on the side each is about, a move of the hand or something for `one`. */
  async function carryOut(i, words, known) {
    let over = false;
    const late = () => over || signal.aborted, acts = [];
    /** While a model is asked, the next sentence calls `stop`. */
    const patient = (stop) => { giveUp = () => { over = true; stop(); }; };
    if (!known) await hearing.ready();
    await B.handing();
    if (late()) return;
    let all = true; // what was not understood stays in the box
    const by = sk.onwardIn(words, LANG);
    if (by !== null && (await onward(i, by, words, { late, patient, acts }))) { remember(acts); if (!late()) { parts[i].say.value = ""; later(); } return; }
    // "no, slower": not what was done just now, but this
    if (latest[i] && Date.now() - latest[i].at < JUST_NOW && sk.insteadIn(words)) takeBack(latest[i].k);
    // in other words, where somebody has said it in some that no list has (js/ear.js)
    said: for (const { words: plain, lang } of hearing.plainly(words, { loaded: has(i) })) {
      if (ends(plain, lang)) { parts[i].did.textContent = ""; continue; }
      const steps = sk.commandIn(plain, lang) ? [{ words: plain }] : sk.stepsIn(plain, lang);
      for (const { on, move, words: rest } of steps) {
        const k = on === "other" ? other(i) : on ?? i, had = has(k), there = had && (!move || (await arrived(k)));
        if (there && move && hands.two(move) && has(other(k))) await arrived(other(k));
        if (late() || (had && !there)) break said; // it did not come, and that is said already
        if (move && (there || hands.alone(move))) { byHand(k, move, acts); did(i, k, { move }); }
        else if (move && (on !== undefined || steps.length > 1)) parts[i].did.textContent = t("There is nothing on this side to change yet. Say what should come first.");
        else all = (await one(k, rest ?? plain, { late, patient, acts, lang, did: (at, what) => did(i, at, what) })) && all;
        if (late()) break said;
        if (k !== i && there) active = k;
      }
    }
    remember(acts);
    if (late()) return;
    if (all) parts[i].say.value = "";
    later();
  }
  /** One thing said to side `i` that is no move: a button, another manner, a change to the sound, or what to put on. True where it was understood. */
  async function one(i, words, { late, patient, acts, lang = LANG, did = () => {} }) {
    const el = parts[i].did, loaded = has(i);
    // a button said instead of pressed: "stop", "from the beginning", "I love this"
    const said = sk.commandIn(words, lang), button = loaded || said === "help" ? said : null, done = (say = "") => { el.textContent = say; return true; };
    // only another piece can be had at once in the place of one that is still on its way
    if (loaded && button !== "next" && button !== "never" && button !== "help" && (button || sk.readVersion(words, own.all(), { lang: LANG, styles: studio().styleNames, loaded })) && (!(await arrived(i)) || late())) return false;
    const goes = B.state(i).playing;
    if ((button === "stop" && goes) || (button === "play" && !goes)) { B.toggle(i); return done(); }
    if (button === "again") { B.forwards(i); B.seek(i, 0); if (!goes) B.toggle(i); return done(); }
    if (button === "undo" && takeBack(i)) { latest[i] = null; return done(t("Taken back.")); }
    if ((button === "back" || button === "undo") && putBack(i)) return done();
    if (button === "undo" && takeBack(other(i))) { latest[i] = null; return done(t("Taken back.")); }
    // what a hand has turned goes back all at once
    if (button === "back" || (button === "undo" && !laid(i).length && !Object.values(B.pads(i)).some(Boolean))) return done(t("There is nothing to take back."));
    if (about(button, B.side(i).track, parts[i].say) && button !== "never") return done();
    if (button === "like") return one(i, "suggest", { late, patient, acts, lang: "en", did });
    if (button === "facts" || button === "why" || button === "help") return done(answers(i, button));
    const LEVEL = { louder: 0.3, quieter: -0.3 }[button], next = button === "next" || button === "never"; // "boring": another one in its place
    let r = button === "undo" ? { change: { reset: true }, unknown: [] } : LEVEL ? { change: { level: LEVEL }, unknown: [] } : sk.readSay(next ? "another" : words, own.all(), { ...sk.saidIn(next ? "en" : sk.langOf(words, lang)), lexicon: lexicon(words), loaded });
    // "even calmer", said of a piece that was just put on: another one, further that way
    const last = latest[i], steer = !button && last?.found && Date.now() - last.at < JUST_NOW ? further(last.found, words) : null;
    if (steer) r = { find: { words, wish: { must: {}, feel: {}, not: [], like: [], unknown: [] }, steer }, change: null, unknown: [] };
    // the same piece once more, in another manner: beside itself while it plays, and in its own place where there is no other
    const anew = button ? null : versionIn(words, i, loaded);
    if (anew) {
      const o = other(i), to = loaded && B.state(i).playing && !B.state(o).playing ? o : i;
      bring(i, to, anew);
      const title = `${cut(anew.title)}, ${anew.performer}`;
      return done(to === i ? "" : to ? t("On the right: {title}.", { title }) : t("On the left: {title}.", { title }));
    }
    if (r.change && loaded && (!(await arrived(i)) || late())) return false;
    // "the original", said of a version: the recording it was made from, which may still be on the other side
    const of = loaded ? B.side(i).track?.of : null;
    if (of && r.change?.reset && /origin/i.test(words)) {
      if (B.side(other(i)).track?.id === of.id) B.go("blend", other(i)); else bring(i, i, of);
      return done();
    }
    // What was understood is done at once. Only when nothing was, or hardly anything, a model reads it on the web, in any
    // language, into the same two things; and nobody waits for it longer than a moment.
    const lost = (!r.find && !r.change) || (r.unknown.length > words.split(/\s+/).length / 2 && !r.find?.wish.like.length);
    if (lost && OWN_PAGES) {
      el.textContent = t("One moment…");
      const key = `${loaded}/${words.toLowerCase()}`;
      if (!read.has(key)) {
        const vocabulary = { feel: [...(cat.vibes || []), ...cat.moods], genre: cat.genres, region: cat.regions, era: cat.eras, instrument: [...new Set(cat.tracks.flatMap((x) => x.instruments || []))] };
        const asked = new AbortController(), stop = setTimeout(() => asked.abort(), 9500);
        patient(() => asked.abort());
        const a = await fetch("/api/deck", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ words: words.slice(0, 300), loaded, vocabulary, grooves: Object.keys(sk.GROOVES) }), signal: asked.signal }).then((x) => (x.ok ? x.json() : null)).catch(() => null);
        clearTimeout(stop);
        giveUp = () => {};
        if (a?.find || a?.change || a?.do) read.set(key, a);
      }
      if (late()) return false;
      const a = read.get(key);
      if (a?.do && loaded) {
        // "let it go crazy": the model has said it again in moves that are known here
        if (a.change) acts.push(...act(i, await B.change(i, await B.settled(i, a.change))));
        el.textContent = "";
        for (const { move, words: rest } of a.do.flatMap((x) => sk.stepsIn(x, "en"))) {
          if (late()) return false;
          if (move) { byHand(i, move, acts); did(i, { move }); } else await one(i, rest, { late, patient, acts, lang: "en", did });
        }
        return true;
      }
      if (a?.change) r = { change: a.change };
      else if (a?.find) r = { find: { words, wish: { must: {}, feel: {}, not: [], like: [], unknown: [], ...a.find }, ...(a.find.beat === undefined ? {} : { beat: a.find.beat }) } };
    }
    if (r.change) {
      if (!loaded) { el.textContent = t("There is nothing on this side to change yet. Say what should come first."); return false; }
      if (!(await arrived(i)) || late()) return false;
      const drummed = !!B.beat()?.playing(), were = B.pads(i), touch = await B.settled(i, r.change), silent = touch.reset ? hands.whole() : null;
      acts.push(...act(i, silent), ...act(i, await B.change(i, touch)));
      did(i, { touch });
      return done(told(i, touch, { drummed, were }));
    }
    if (r.find) {
      // While this record plays, a piece that is asked for goes on the other one; only "something else" takes this one off.
      // Where both are on, "what goes with it?" is for the one that is heard less.
      const o = other(i), full = !!B.side(o).track, { where } = r.find;
      const to = steer ? last.k : !loaded || !B.state(i).playing || where === "instead" ? i : where === "beside" ? (full ? B.free() : o) : full ? i : o;
      const list = pick.answer(to, r.find);
      if (!list.length) { el.textContent = r.find.mine && !own.tracks().length ? t("There is no music of yours here yet. Add some, and it stays.") : t("Nothing here is like that. Try a feeling, a name, or “with a beat”."); if (r.find.mine && !B.side(to).track) pick.paint(to); return false; }
      pick.paint(to);
      did(to, { found: r.find });
      return putFound(i, to, list, r.find);
    }
    el.textContent = loaded ? t("Try: loop this, build it up, under water, add a house beat, as a tango. Or a name, to put something else on.") : t("Try: something with a slow beat, Satie, dark and dreamy.");
    return false;
  }
  /** "How fast is this?", "why don't they fit?", "what can I say?": what is written under side `i`. */
  function answers(i, asks) {
    if (asks === "facts") {
      const x = B.side(i).track, bpm = Math.round(B.state(i).bpm);
      return [B.beats(i) && bpm ? t("{n} beats a minute", { n: bpm }) : t("no steady beat"), keyName(x.key || x.sound?.key, B.state(i).transpose)].filter(Boolean).join(COMMA);
    }
    if (asks === "why") {
      if (!B.fit()) return t("Put something on the other side. Then you see between them how they go together, and why.");
      return $$(".fit3 li p", host).map((p) => p.textContent.replace(/\s+/g, " ").trim()).join(`${STOP} `) + STOP;
    }
    if (!B.side(i).track || choosing[i]) return t("Try: something with a slow beat, Satie, dark and dreamy.");
    offer(i);
    return t("Press one of these, or say it in your own words.");
  }
  const queue = [[], []];
  function nextOf(i, list) { queue[i] = list; }
  // ---- what can be said to a record: shown one after the other in the empty box, and all at once when somebody goes into it
  // (each is understood in every language of the page: lib/words.test.ts)
  const IDEAS = {
    alone: [t("build it up"), t("no drums"), t("loop this"), t("backwards"), t("scratch"), t("go to the best part"), t("no bass"), t("side to side"), t("add a beat"), t("mix in the next one")],
    both: [t("swap the drums"), t("build it up"), t("swap the bass"), t("loop this"), t("backwards"), t("scratch"), t("only this one"), t("no bass"), t("echo out")],
    waits: [t("mix it in"), t("drop it in"), t("go to the best part"), t("slower"), t("as a tango")],
  };
  /** Right after a change these come first: each is about that one. */
  const AFTER = [t("a bit more"), t("less"), t("the opposite"), t("undo")];
  const fresh = (i) => !!latest[i]?.touch && B.side(latest[i].k).track === latest[i].x && Date.now() - latest[i].at < JUST_NOW;
  const ideas = (i) => [...(fresh(i) ? AFTER : []), ...offered(i)];
  // what is about drums is offered where there are some
  const offered = (i) => IDEAS[!B.state(i).playing && B.state(other(i)).playing ? "waits" : B.state(0).playing && B.state(1).playing ? "both" : "alone"].map((x) => (x === t("add a beat") && B.beat()?.playing() ? t("another beat") : x))
    .filter((x) => (x !== t("no drums") || B.drumsIn(i)) && (x !== t("swap the drums") || (B.drumsIn(0) && B.drumsIn(1))));
  /** All of them at once, under the box of side `i`. */
  function offer(i) {
    parts[i].ideas.replaceChildren(...ideas(i).map((x) => Object.assign(document.createElement("button"), { type: "button", className: "chip", textContent: x })));
    parts[i].ideas.hidden = false;
  }
  let hint = 0;
  if (!reduceMotion) { const turn = setInterval(() => { if (seen() && B.sounding()) { hint++; later(); } }, 5000); signal.addEventListener("abort", () => clearInterval(turn)); }
  /**
   * Buttons in `el` that say how much there is of something, and can be pulled to the side, or moved with the arrow keys, for
   * more or less of it. `of(button)` gives how much there is now and how that is set. What comes back says whether one is
   * being pulled just now, so that letting go of it is not a press.
   */
  function pulls(i, el, of) {
    let pull = null, on_ = false;
    const goes = (b) => { const it = of(b); return it && { b, from: it.from, back: B.since(i), to(v) { it.set(Math.min(1, Math.max(0, v))); later(); } }; };
    on(el, "pointerdown", (e) => { const b = e.target.closest("[data-much]"); on_ = false; pull = b && !e.button ? { ...goes(b), x: e.clientX, wide: b.offsetWidth } : null; });
    on(el, "pointermove", (e) => {
      if (!pull?.b || (!on_ && Math.abs(e.clientX - pull.x) < 5)) return;
      if (!on_) { on_ = true; pull.b.setPointerCapture(e.pointerId); pull.b.classList.add("pulled"); }
      pull.to(pull.from + (e.clientX - pull.x) / pull.wide);
    });
    for (const type of ["pointerup", "pointercancel"]) on(el, type, () => { if (on_ && pull) { pull.b.classList.remove("pulled"); remember(act(i, pull.back())); } pull = null; setTimeout(() => { on_ = false; }); });
    on(el, "keydown", (e) => {
      const by = { ArrowLeft: -0.1, ArrowRight: 0.1 }[e.key], b = by && e.target.closest("[data-much]"); if (!b) return;
      e.preventDefault(); e.stopPropagation(); on_ = false;
      const it = goes(b); it?.to(it.from + by); if (it) remember(act(i, it.back()));
    });
    return () => on_;
  }
  sides.forEach((el, i) => {
    const say = $(".sd-say", el), list = parts[i].ideas, shut = () => { list.hidden = true; };
    on(say, "submit", (e) => { e.preventDefault(); const w = parts[i].say.value.trim(); if (w) ask(i, w); });
    on(parts[i].say, "input", () => { if (el.dataset.is !== "on" || choosing[i]) pick.type(i, parts[i].say.value); });
    const typing = (e) => {
      if (!e.target.matches("input,textarea") || e.target.value || el.dataset.is !== "on") return shut();
      active = i;
      offer(i);
    };
    for (const type of ["focusin", "click", "input"]) on(say, type, (e) => { if (!list.contains(e.target)) typing(e); });
    on(say, "focusout", (e) => { if (!say.contains(e.relatedTarget)) shut(); });
    on(say, "keydown", (e) => { if (e.key === "Escape" && !list.hidden) { e.stopPropagation(); shut(); } });
    on(list, "pointerdown", (e) => e.preventDefault()); // the box keeps the cursor
    on(list, "click", (e) => { const b = e.target.closest("button"); if (b) ask(i, b.textContent, true); });
    // what was said is taken off at a press; pulled to the side, or with the arrow keys, there is more or less of it
    const pulled = pulls(i, parts[i].laid, (b) => { const [, , from, set] = laid(i)[Number(b.dataset.off)] ?? []; return set && { from, set: (v) => set(Math.max(0.05, v)) }; });
    on(parts[i].laid, "click", async (e) => {
      const b = e.target.closest("[data-off]"); if (!b || pulled()) return;
      const back = B.since(i);
      await laid(i)[Number(b.dataset.off)]?.[1]();
      remember(act(i, back()));
      later();
    });
    on($(".sd-next", el), "click", () => { const x = queue[i].shift() ?? pick.another(i); if (x) put(i, x); });
    const choose = (yes) => { choosing[i] = yes; active = i; if (yes) pick.fresh(i); shownFor = ""; paint(); if (yes) pick.paint(i); };
    on($(".sd-choose", el), "click", () => choose(true)); on($(".sd-back", el), "click", () => choose(false));
  });

  // ---- a record in the hand
  const TURN = 1.8; // seconds of music to one turn: thirty-three and a third a minute
  sides.forEach((el, i) => {
    const { plate, rim } = parts[i];
    let held = null;
    const angle = (e) => { const r = plate.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)); };
    on(plate, "pointerdown", (e) => {
      if (e.button > 0) return;
      if (!B.side(i).track) { active = i; paint(); requestAnimationFrame(lists); return; } // an empty one, on a phone: its list, please
      e.preventDefault(); plate.setPointerCapture(e.pointerId); active = i;
      held = { a: angle(e), sum: 0, t: performance.now(), x: e.clientX, y: e.clientY, on: false };
    });
    on(plate, "pointermove", (e) => {
      if (!held) return;
      const a = angle(e); let by = a - held.a; by = Math.atan2(Math.sin(by), Math.cos(by));
      held.a = a;
      // a press that has not moved yet is a press: it stops or starts the record
      if (!held.on) { if (Math.hypot(e.clientX - held.x, e.clientY - held.y) < 5) return; held.on = true; plate.classList.add("held"); quietPilot(); B.grab(i); }
      B.turn(i, (by / (2 * Math.PI)) * TURN);
    });
    const end = (e) => { if (!held) return; const h = held; held = null; plate.classList.remove("held"); if (h.on) B.letGo(i); else if (e.type === "pointerup") press(i); };
    on(plate, "pointerup", end); on(plate, "pointercancel", end);
    on($(".rec-play", el), "click", () => press(i));
    on($(".sd-start", el), "click", () => { active = i; B.seek(i, 0); });
    const goTo = (e) => { const r = rim.getBoundingClientRect(), a = Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) + Math.PI / 2; return (((a / (2 * Math.PI)) % 1) + 1) % 1; };
    // a press near where a chapter begins lands on its first beat: that is where a DJ wants to be, and a finger is not that exact
    on(rim, "pointerdown", (e) => { const s = B.state(i); if (!s.loaded) return; e.preventDefault(); active = i; const at = goTo(e) * s.seconds, near = built[i].find((c) => Math.abs(c.from - at) < s.seconds * NEAR); B.seek(i, near ? near.from : at); });
    on(rim, "keydown", (e) => {
      const by = { ArrowRight: 10, ArrowUp: 10, ArrowLeft: -10, ArrowDown: -10 }[e.key], hop = { PageDown: 1, PageUp: -1 }[e.key], s = B.state(i); if ((!by && !hop) || !s.loaded) return;
      e.preventDefault(); e.stopPropagation();
      const to = by ? s.position + by : (hop > 0 ? built[i].find((c) => c.from > s.position + 0.5) : built[i].findLast((c) => c.from < s.position - 2))?.from; // by chapters: the next one, or back to where this one began
      if (to !== undefined) B.seek(i, Math.max(0, Math.min(s.seconds - 1, to)));
    });
  });
  const quietPilot = () => { if (B.pilot()) B.setPilot(false); };
  function press(i) { active = i; if (B.side(i).track) B.toggle(i); }
  /**
   * What is done to a record's sound, each with a slider as wide as the record: how much of it there is can be seen
   * there and moved with one finger. The round ones above put it on and off; these say how far.
   */
  function paintHows(i, pads) {
    const el = parts[i].hows, on2 = sk.PADS.filter((p) => pads[p] > 0), is = on2.join(" ");
    if (el.dataset.is !== is) {
      el.dataset.is = is;
      el.innerHTML = on2.map((p) => `<div class="how" data-how="${p}"><label>${icon(PAD[p][1])}<span>${esc(PAD[p][0])}</span><input type="range" min="0.05" max="1" step="0.01" aria-label="${spoken(PAD[p][0], i)}"></label><output></output><button type="button" class="how-off" aria-label="${spoken(t("Take it off"), i)}">×</button></div>`).join("");
    }
    for (const row of el.children) {
      const v = pads[row.dataset.how] || 0, input = $("input", row), says = `${Math.round(100 * v)} %`;
      if (Math.abs(Number(input.value) - v) > 0.005) input.value = String(v);
      row.style.setProperty("--much", `${Math.round(100 * (v - 0.05) / 0.95)}%`);
      const out = $("output", row); if (out.textContent !== says) out.textContent = says;
    }
  }
  /** Everything at once: what sounds falls silent where it is, and goes on from there. */
  function pressAll() {
    if (B.sounding()) return B.stop();
    if (B.goOn()) return;
    const i = [active, 1 - active].find((k) => B.side(k).track);
    if (i !== undefined) { quietOthers(); press(i); }
  }

  /** How long ago a finger did this: a busy page hears of it late, and a tap is not a hold for that. */
  const ago = (e) => Math.max(0, performance.now() - e.timeStamp) / 1000;

  // ---- the drums in a recording and the rest of it. One that has none gets some from the drums in the middle, at the same place
  const lends = (i, part) => part === "drums" && B.drumsIn(i) === false, drumsHere = () => B.drums(!B.beat()?.playing());
  sides.forEach((el, i) => {
    const box = $(".aps", el), partOf = (e) => e.target.closest("[data-part]")?.dataset.part;
    const cut = (part, down, e) => B.desk()?.move({ control: `${i ? "b" : "a"}.${IN_IT[part][2]}`, down, ago: e && ago(e) });
    // a press works at once, as on the keyboard; when it turns out to be a pull, it goes on from how loud it was
    let on_ = null;
    const pulled = pulls(i, box, (b) => { const { part } = b.dataset, beat = B.beat(); return lends(i, part) ? beat && { from: beat.level(), set: beat.setLevel } : { from: on_?.was ?? B.shares(i)[part], set: (v) => { on_ = null; B.setShare(i, part, v); } }; });
    on(box, "pointerdown", (e) => {
      const part = partOf(e); if (!part || e.button > 0) return;
      B.engine().catch(() => {});
      if (lends(i, part)) return;
      on_ = { part, was: B.shares(i)[part], back: B.since(i) };
      cut(part, true, e);
    });
    const end = (e) => {
      if (!on_) return;
      const { part, was, back } = on_; on_ = null;
      if (e.type === "pointercancel") B.setShare(i, part, was); else cut(part, false, e);
      remember(act(i, back()));
    };
    on(document, "pointerup", end); on(document, "pointercancel", end);
    on(box, "click", (e) => {
      const part = partOf(e); if (!part || pulled()) return;
      if (lends(i, part)) drumsHere();
      else if (e.detail === 0) { const back = B.since(i); cut(part, true); cut(part, false); remember(act(i, back())); } // Enter
    });
    on(box, "contextmenu", (e) => e.preventDefault());
  });

  // ---- the pads: with a finger, the mouse or a key
  sides.forEach((el, i) => {
    // tapped it stays on, held it goes with the hand, pulled it turns: the ring shows how far
    const of = (b) => b.dataset.pad;
    KlangyDial.wire($(".p8s", el), "[data-pad]", {
      signal,
      value: (b) => B.pads(i)[of(b)] || 0,
      turn: (b, v) => { active = i; B.setPad(i, of(b), v); },
      down: (b, e) => { active = i; B.engine(); B.press(i, of(b), ago(e)); },
      up: (b, e) => B.release(i, of(b), ago(e)),
      tap: (b) => B.setPad(i, of(b), B.pads(i)[of(b)] ? 0 : 0.6),
    });
    on(parts[i].hows, "input", (e) => { const pad = e.target.closest(".how")?.dataset.how; if (pad) { active = i; B.setPad(i, pad, Number(e.target.value)); } });
    on(parts[i].hows, "click", (e) => { const pad = e.target.closest(".how-off")?.closest(".how").dataset.how; if (pad) B.setPad(i, pad, 0); });
    // more controls
    on(el, "input", (e) => {
      const k = e.target.dataset.knob; if (!k) return;
      const v = Number(e.target.value), d = B.decks()?.[i]; if (!d) return;
      if (k === "speed") B.setPace(i, 1 + v * 0.16); else if (k === "level") B.setLevel(i, v); else B.desk().set(`${i ? "b" : "a"}.${k}`, v);
    });
    on(el, "dblclick", (e) => { const k = e.target.dataset?.knob; if (k) { e.target.value = k === "level" ? "1" : "0"; e.target.dispatchEvent(new Event("input", { bubbles: true })); } });
    on(el, "click", (e) => {
      const act = e.target.closest("[data-act]")?.dataset.act, hot = e.target.closest("[data-hot]")?.dataset.hot, d = B.decks()?.[i];
      if (!d) return;
      const s = B.state(i);
      if (act === "lower" || act === "higher") d.setTranspose(s.transpose + (act === "lower" ? -1 : 1));
      else if (act === "loop") d.loop(s.loop ? undefined : 4);
      else if (act) d.jump(act === "back" ? -4 : 4);
      else if (hot) { const n = Number(hot) - 1; if (e.shiftKey) d.setHot(n, null); else d.hot(n); }
    });
  });

  // ---- the middle
  on($("#fit-on"), "change", (e) => B.setFitting(e.target.checked));
  on($("[data-keylock]", host), "click", () => B.setReal(false));
  on(fade, "input", () => { quietPilot(); B.setFader(Number(fade.value)); });
  on($(".fade-stops", host), "click", (e) => { const b = e.target.closest("[data-x]"); if (b) { quietPilot(); B.engine().then(() => B.glide(Number(b.dataset.x))).catch(() => {}); } });
  on($(".ways-row", host), "click", (e) => { const b = e.target.closest("[data-way]"); if (!b) return;
    quietPilot();
    // with nothing on the other side it builds up where it is, and a second press calls it off
    if (b.dataset.way !== "rise" || b.dataset.over === "1") B.go(b.dataset.way); else B.build(B.air(), B.building() ? { bars: 0 } : {});
  });
  on($("#drum-on"), "click", () => { const b = B.beat(); B.drums(b?.playing() ? false : true); });
  on($(".drum-kinds", host), "click", (e) => { const l = $("#drum-list"); l.hidden = !l.hidden; e.currentTarget.setAttribute("aria-expanded", String(!l.hidden)); });
  on(document, "pointerdown", (e) => { if (!$("#drum-list").hidden && !e.target.closest(".drum")) { $("#drum-list").hidden = true; $(".drum-kinds", host).setAttribute("aria-expanded", "false"); } });
  on($("#drum-list"), "click", (e) => { const g = e.target.closest("[data-groove]")?.dataset.groove; if (g) B.drums(B.beat()?.playing() && B.beat().groove() === g ? false : g); });
  KlangyDial.wire($(".drum-dials", host), "[data-drum]", {
    signal,
    value: (b) => (B.beat() ? DRUM[b.dataset.drum][2](B.beat()) : 0),
    turn: (b, v) => { if (B.beat()) DRUM[b.dataset.drum][3](B.beat(), v); later(); },
    tap: (b) => { const beat = B.beat(), [, , get, set, press] = DRUM[b.dataset.drum]; if (beat) set(beat, press(get(beat))); later(); },
  });
  on($(".modes", host), "click", (e) => { const b = e.target.closest("[data-mode]"); if (!b) return; B.engine().catch(() => {}); B.dj.setMode(b.dataset.mode); });
  on(host, "click", (e) => {
    const b = e.target.closest("[data-dj]"), what = b?.dataset.dj, off = b?.getAttribute("aria-pressed") === "true";
    const move = e.target.closest(".dj-ahead [data-set-move]"), out = e.target.closest(".dj-ahead [data-set-out]");
    if (move) return B.dj.move(Number(move.dataset.i), Number(move.dataset.setMove));
    if (out) return B.dj.drop(Number(out.dataset.i));
    if (!what) return;
    if (what === "yes") B.dj.take(); else if (what === "way") B.dj.another(); else if (what === "level") B.dj.hold(!off); else if (what === "keep") B.dj.keep(!off);
    else if (what.startsWith("play:")) B.dj.setPlay(what.slice(5)); else B.dj.instead(what === "else" ? null : what);
  });
  on($("#st-tape"), "click", () => B.record(!B.recording()));
  [$("#st-all"), $(".st-all-below", host)].forEach((b, _, both) => on(b, "click", () => { const all = host.classList.toggle("all"); both.forEach((x) => x.setAttribute("aria-pressed", String(all))); later(); }));

  // ---- drawing: what changes seldom when it changes, what moves on every frame while anything moves
  let active = 0; // on a phone, the side whose pads and list are shown
  const rims = [0, 0]; // the outline that is drawn: none yet
  // ---- the chapters of a record (soundkit's chaptersOf): where it comes in, takes itself away, breaks loose and goes
  const built = [[], []], builtOf = [0, 0], NEAR = 0.012, SOON = 20; // NEAR: how far a press may be from a chapter and still mean it, of the whole ring; SOON: from so many seconds before, what comes is said
  function drawMarks(i, seconds) {
    const h = B.side(i).heard; if (builtOf[i] === h) return; builtOf[i] = h;
    built[i] = h && seconds ? sk.chaptersOf(h) : [];
    const at = (c, r) => { const a = (2 * Math.PI * c.from) / seconds - Math.PI / 2; return [(100 + r * Math.cos(a)).toFixed(1), (100 + r * Math.sin(a)).toFixed(1)]; };
    $(".rim-marks", parts[i].rim).innerHTML = built[i].slice(1).map((c) => { const [x1, y1] = at(c, 84), [x2, y2] = at(c, 98), [cx, cy] = at(c, 91); return c.drop ? `<circle cx="${cx}" cy="${cy}" r="4.4"/>` : `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`; }).join("");
    parts[i].part.textContent = "";
  }
  /** What a record is doing at `at`, or what it is about to do: "Break", "Drop in 0:12". Nothing while it simply plays. */
  function partNow(i, at) {
    const list = built[i]; if (!list.length) return "";
    const next = list.find((c) => c.from > at), now = sk.chapterAt(list, at);
    if (next && (next.drop || next.kind !== "full") && next.from - at <= SOON) return t("{what} in {when}", { what: chapter(next), when: clock(next.from - at) });
    return now && now.kind !== "full" ? chapter(now) : "";
  }
  function drawRim(i) {
    const s = B.side(i); if (rims[i] === s.peaks) return; rims[i] = s.peaks;
    const n = 168, pk = s.peaks; let d = "";
    for (let k = 0; k < n; k++) {
      let m = 0.04; if (pk) for (let j = Math.floor((k * pk.length) / n); j < ((k + 1) * pk.length) / n; j++) if (pk[j] > m) m = pk[j];
      const a = (2 * Math.PI * (k + 0.5)) / n - Math.PI / 2, r1 = 83, r2 = 84.5 + 14 * m ** 1.4;
      d += `M${(100 + r1 * Math.cos(a)).toFixed(1)} ${(100 + r1 * Math.sin(a)).toFixed(1)}L${(100 + r2 * Math.cos(a)).toFixed(1)} ${(100 + r2 * Math.sin(a)).toFixed(1)}`;
    }
    $$("path", parts[i].rim).forEach((p) => p.setAttribute("d", d));
  }
  /** A title as one says it: without its number in the catalogue. */
  const cut = (s, n = 34) => { const x = s.replace(/,? \(.*| ?, (BWV|B\.|op\.|Op\.|K\.|D\.).*/, "").replace(/: (Adagio|Allegro|Andante|Largo|Aria|first|Variation).*$/, "") || s; return x.length > n ? `${x.slice(0, n - 1).trimEnd()}…` : x; };
  // what DJoyride does, will do and why, in words; and its own hand on the control it moves
  const says = $("#st-says"), saysRows = $("dl", says), saysDo = $(".dj-steer", says), saysAhead = $(".dj-ahead", says), hand = window.KlangyHand(); let saysNow = "", saysKey = "", saysSet = "";
  function paintSays() {
    const p = B.dj.plan(), doing = B.dj.doing(), at = B.air(), on = B.dj.mode() !== "hand" && !!(p || doing || (B.dj.set() && at >= 0));
    says.hidden = !on;
    if (!on) return hand.away();
    const html = card.says({ p, doing, set: B.dj.set(), plays: at >= 0 ? B.side(at).track : null }).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("");
    if (html !== saysNow) saysRows.innerHTML = saysNow = html;
    // what can be said about it with a tap, where the card with the same buttons is not on the page already
    const steer = p && (B.pilot() || (!proposed(0) && !proposed(1))) ? card.key(p) : "";
    if (steer !== saysKey) { saysKey = steer; saysDo.innerHTML = steer ? card.steer(p) : ""; }
    // the set itself, where the page is a player (a phone, while DJoyride mixes): what is to come can be moved and taken out here
    const set = B.dj.set(), ahead = set ? `${set.rev}/${set.stop}/${set.stops.length}` : "";
    if (ahead !== saysSet) { saysSet = ahead; saysAhead.innerHTML = set ? sets.list(set, { edit: true }) : ""; }
    // the slider while it goes over; the effect it holds, or the record itself where the effects are put away
    if (doing?.what === "over") return hand.at(fade, { x: B.fader() });
    if (doing) { const pad = $$(`[data-pad="${doing.pad}"]`, host)[doing.side]; return hand.at(pad?.offsetParent ? pad : $$(".rec", host)[doing.side]); }
    hand.away();
  }
  /** One sentence that always says what can be done next: the whole tutorial. */
  function advice() {
    const [a, b] = [B.side(0), B.side(1)], going = B.going(), at = B.air(), said = B.said();
    if (!B.able) return t("This browser cannot mix. Chrome, Edge, Firefox and Safari can, in a recent version.");
    if (said) return said;
    const coming = [a, b].findIndex((s) => s.next);
    if (coming >= 0 && B.side(coming).part != null) { const { next: x, part } = B.side(coming); return t("One moment: {style}. {n}%", { style: x.performer || cut(x.title), n: Math.round(100 * part) }); }
    if (coming >= 0) return at >= 0 ? t("{title} is on its way, made to fit.", { title: cut(B.side(coming).next.title) }) : t("{title} is on its way.", { title: cut(B.side(coming).next.title) });
    if (B.building()) return t("It builds up. Hold your breath…");
    if (going?.style === "join") return going.startsIn > 0.25 ? t("{title} comes in on the next bar.", { title: cut(B.side(going.to).track.title) }) : t("Now you hear both.");
    if (going && B.fitting() && B.fit()?.now.comes === "after") return t("{title} takes over: both at once would be noise.", { title: cut(B.side(going.to).track?.title || "") });
    if (going) return t("Going over to {title}.", { title: cut(B.side(going.to).track?.title || "") });
    if (B.pilot()) { const p = B.dj.plan(); return p && p.left < 90 ? t("{title} comes {when}.", { title: card.title(p), when: card.when(p) }) : t("DJoyride is mixing. Touch anything and it is yours again."); }
    if (at < 0) return a.track || b.track ? t("Press a record to play it.") : t("Put something on: tap a piece, or say what it should be.");
    const free = other(at), x = B.side(at).track;
    if (!B.side(free).track) return B.gone().length ? t("{title} has the floor. What comes next?", { title: cut(x.title) }) : free ? t("Now tap something on the right, and hear both.") : t("Now tap something on the left, and hear both.");
    const drummer = [0, 1].find((i) => B.drumsIn(i) && B.shares(i).drums && B.shares(i).music);
    if (B.state(0).playing && B.state(1).playing) return [t("Both play. Hold a pad, slide, or go over."), ...(drummer === undefined ? [] : [drummer ? t("Press “Music” on the right: only its drums stay, under the left record.") : t("Press “Music” on the left: only its drums stay, under the right record.")]), t("Say “build it up”, and wait for the drop."), t("Take a record in your hand and pull it back."), t("Or say it: “add a beat”, “as a tango”.")].map((x, n, all) => all[(n + Math.floor(Math.max(0, B.now() - Math.max(a.since, b.since)) / 14)) % all.length])[0];
    return free ? t("The right record is ready. Slide over, or choose a way to go.") : t("The left record is ready. Slide over, or choose a way to go.");
  }
  function paintFit() {
    const f = B.fit(), box = $(".fitbox", host), li = (n) => $(`[data-f="${n}"]`, box), set = (n, is, words) => { li(n).dataset.is = is; $("span", li(n)).textContent = words; };
    box.classList.toggle("off", !B.fitting()); $("#fit-on").checked = B.fitting();
    // records that run as real ones do: said where it is so, and why
    const realEl = $(".fit-real", box); realEl.hidden = !B.real();
    if (B.real()) $("span", realEl).textContent = B.broke() ? t("This device has much to do, and the sound was breaking. Now a record that is made faster also sounds a little higher, as a real one does, and the sound stays whole.") : t("A record that is made faster also sounds a little higher, as a real one does.");
    if (!f) {
      set("notes", "", t("two pieces agree when their notes do not rub; a few notes up or down is often enough"));
      set("beat", "", t("two beats must walk in step; where they cannot, one comes after the other"));
      set("room", "", t("only one of them stands in front; the other lies below, or gives its drums"));
      return;
    }
    const n = f.now, on = B.fitting(), up = n.notes.semitones - B.state(other(f.to)).transpose, who = f.to ? t("the right one") : t("the left one"), whom = f.to ? t("the left one") : t("the right one");
    const rubs = n.notes.before > sk.AGREE * 1.25, comes = on ? n.comes : "whole", b = n.beat, by = Math.round((b.rate - 1) * 100);
    if (comes === "after") {
      set("notes", "", t("not heard together, so nothing can rub"));
      set("beat", "bad", t("two beats that cannot be brought together"));
      set("room", "made", t("one after the other: both at once would be noise"));
      return;
    }
    set("notes", !on ? (rubs ? "bad" : "good") : comes === "drums" ? "good" : n.notes.is === "rub" ? "soso" : up ? "made" : "good",
      !on ? (rubs ? t("they rub") : t("they agree")) : comes === "drums" ? t("drums have none, so nothing can rub") : n.notes.is === "rub" ? t("they rub a little here; {who} steps back", { who }) : up ? t("{who} is {moved}: now they agree", { who, moved: up > 0 ? t("{n, plural, one {# note} other {# notes}} up", { n: up }) : t("{n, plural, one {# note} other {# notes}} down", { n: -up }) }) : t("they agree as they are"));
    const follows = b.leads === 1 ? whom : who;
    if (b.is === "apart") set("beat", "bad", t("not in step"));
    else if (b.is === "floats") set("beat", "good", t("one of them is soft and floats: nothing can fall out of step"));
    else if (!on) set("beat", by || b.is === "drawn" ? "bad" : "good", by || b.is === "drawn" ? t("not in step") : t("in step"));
    else if (b.is === "drawn") set("beat", "made", t("{who} is drawn along, beat by beat", { who: follows }));
    else set("beat", by ? "made" : "good", by ? t("{who} runs {n}% {way}: now in step", { who, n: Math.abs(by), way: by > 0 ? t("faster") : t("slower") }) : t("in step"));
    const r = n.room.is;
    if (comes === "drums") set("room", "made", t("only the drums of the new one are heard until you go over"));
    else if (comes === "under") set("room", "made", t("{who} lies quietly below", { who }));
    else if (comes === "over") set("room", "made", t("{who} stands in front", { who }));
    else set("room", r === "voices" ? "bad" : r === "clear" ? "good" : on ? "made" : "soso",
      r === "voices" ? t("two voices at once: better one after the other") : r === "basses" ? (on ? t("both have a bass; one waits until you go over") : t("both have a bass")) : t("each has its own place"));
  }
  function paint() {
    if (signal.aborted) return;
    const at = B.air(), going = B.going(), building = B.building();
    host.dataset.on = String(active);
    sides.forEach((el, i) => {
      const s = B.side(i), st = B.state(i), x = s.track, p = parts[i], is = x && !choosing[i] ? "on" : s.next && !x ? "coming" : "empty";
      const was = el.dataset.is;
      el.dataset.is = is; el.classList.toggle("playing", st.playing); el.classList.toggle("loading", !!s.next); el.classList.toggle("choosing", choosing[i] && !!x);
      const show = x || s.next;
      if (el.dataset.piece !== `${show?.id || ""}${show?.big ? "+" : ""}`) { // the larger picture of somebody's own file comes a moment later
        el.dataset.piece = `${show?.id || ""}${show?.big ? "+" : ""}`; el.style.cssText = show ? C.vars(show) : "";
        $(".sd-title", el).textContent = show?.title || "";
        // of a version its manner comes first: that is what tells it from the other record
        const by = show ? [show.composer, show.performer && show.performer !== show.composer ? show.performer : ""] : [];
        $(".sd-by", el).textContent = (show?.of ? by.reverse() : by).filter(Boolean).join(" · ");
        $(".rec-label", el).innerHTML = show ? C.art(show, true) : ""; queue[i] = queue[i].filter((y) => y !== show);
      }
      drawRim(i); drawMarks(i, st.seconds);
      if (is === "coming") p.done.style.setProperty("--p", String(s.part ?? 0)); // what is still being made: its rim fills
      const btn = $(".rec-play", el); btn.setAttribute("aria-pressed", String(st.playing)); btn.disabled = !x; btn.setAttribute("aria-label", st.playing ? (i ? t("Stop the right record") : t("Stop the left record")) : i ? t("Play the right record") : t("Play the left record"));
      p.rim.setAttribute("aria-valuemax", String(Math.round(st.seconds)));
      const pads = B.pads(i);
      $$("[data-pad]", el).forEach((b) => { const v = pads[b.dataset.pad] || 0; KlangyDial.paint(b, v); b.classList.toggle("stays", B.stays(i, b.dataset.pad)); b.disabled = !x; });
      paintHows(i, pads);
      const beat = B.beat(), loud = B.shares(i);
      $$("[data-part]", el).forEach((b) => {
        const { part } = b.dataset, lent = lends(i, part), v = lent ? (beat?.playing() ? beat.level() : 0) : loud[part];
        b.disabled = !x; b.classList.toggle("lent", lent); b.classList.toggle("out", !v);
        b.setAttribute("aria-pressed", String(v > 0)); b.toggleAttribute("data-much", !lent || v > 0); b.style.setProperty("--much", `${Math.round(100 * v)}%`);
      });
      // with nothing on at all, only one side asks: the other one says what will be there
      const waits = is === "empty" && !choosing[i] && !B.side(other(i)).track && (i !== active || !!B.side(other(i)).next);
      el.classList.toggle("waits", waits);
      p.pick.hidden = (is !== "empty" && !choosing[i]) || waits;
      if (is === "empty" && was !== "empty") pick.fresh(i);
      el.classList.toggle("rising", building?.deck === i);
      paintLaid(i);
      const can = ideas(i), n = hint + 4 * i; // the two sides show different ones
      p.say.placeholder = is === "on" ? (n % 2 ? can[((n - 1) / 2) % can.length] : t("slower, add a beat, as a tango…")) : B.side(other(i)).track ? t("a slow beat, Satie…") : t("something dreamy, Satie…");
      if (host.classList.contains("all")) {
        const v = B.desk(), d = i ? "b" : "a";
        for (const k of ["low", "mid", "high", "level"]) { const inp = $(`[data-knob="${k}"]`, el); if (v && document.activeElement !== inp) inp.value = String(v.value(`${d}.${k}`)); }
        const sp = $('[data-knob="speed"]', el); if (document.activeElement !== sp) sp.value = String((st.rate - 1) / 0.16);
        $(".sd-moved", el).textContent = st.transpose ? `${st.transpose > 0 ? "+" : "−"}${Math.abs(st.transpose)}` : "0";
        $('[data-act="loop"]', el).setAttribute("aria-pressed", String(!!st.loop));
        $$("[data-hot]", el).forEach((b, k) => b.setAttribute("aria-pressed", String(st.hot[k] != null)));
        $$("button,input", $(".sd-more", el)).forEach((b) => { b.disabled = !x; });
      }
    });
    coach.textContent = advice();
    paintSays();
    paintFit();
    const to = at < 0 ? -1 : B.state(0).playing && B.state(1).playing ? (B.fader() > 0.5 ? 0 : 1) : other(at), ready = to >= 0 && !!B.side(to).track;
    $("#ways-title").textContent = !ready ? t("Go over") : to ? t("Go over to the right") : t("Go over to the left");
    $$("[data-way]", host).forEach((b) => {
      const { way } = b.dataset;
      b.disabled = way === "rise" ? at < 0 || (!!going && going.style !== "join") : !ready || !!going;
      if (way === "rise") b.dataset.over = ready ? "1" : "0";
      b.classList.toggle("now", way === "rise" && building ? true : !!going && way === buttonOf(going.style));
    });
    $(".ways", host).dataset.to = String(to);
    paintDj();
    const b = B.beat(), live = !!b?.playing();
    $("#drum-on").setAttribute("aria-pressed", String(live)); host.classList.toggle("drums", live);
    $(".drum-what b", host).textContent = live && b.groove() ? `${b.groove()[0].toUpperCase()}${b.groove().slice(1)} · ${Math.round(b.bpm())}` : t("Drums under it");
    if (live) $$("[data-drum]", host).forEach((d) => { const [, , get, , , says] = DRUM[d.dataset.drum], v = get(b); KlangyDial.paint(d, v, says(b, v)); });
    paintWhy();
    $$("[data-groove]", host).forEach((c) => c.setAttribute("aria-pressed", String(live && b.groove() === c.dataset.groove)));
    // in three the loop is a quarter shorter, and its steps stand wider apart
    const three = b?.metre() === 3, many = three ? 24 : sk.STEPS, own = b?.groove() ? sk.GROOVES[b.groove()] : null, g = own && three ? sk.inThree(own) : own;
    if (stepsNow !== many) { stepsNow = many; steps.forEach((c, s) => { const a = (2 * Math.PI * s) / many - Math.PI / 2; c.setAttribute("cx", (50 + 41 * Math.cos(a)).toFixed(1)); c.setAttribute("cy", (50 + 41 * Math.sin(a)).toFixed(1)); c.style.display = s < many ? "" : "none"; }); }
    steps.forEach((c, s) => c.classList.toggle("hit", !!g && live && (sk.grooveHit(g, "kick", s) > 0.5 || sk.grooveHit(g, "snare", s) > 0.5 || sk.grooveHit(g, "clap", s) > 0.5)));
    $$("[data-mode]", host).forEach((b) => b.setAttribute("aria-checked", String(b.dataset.mode === B.dj.mode()))); $("#st-tape").setAttribute("aria-pressed", String(!!B.recording())); $("#st-tape > span").textContent = B.recording() ? t("Stop and keep it") : t("Record");
    if (document.activeElement !== fade || going) fade.value = String(B.fader());
    host.dataset.air = String(at); host.dataset.who = B.dj.mode();
    host.dataset.both = B.side(0).track && B.side(1).track ? "1" : "0"; host.dataset.any = [0, 1].some((i) => B.side(i).track || B.side(i).next) ? "1" : "0"; // one on its way has its place already
    [0, 1].forEach((i) => host.style.setProperty(i ? "--r" : "--l", B.side(i).track ? C.colour(C.feels(B.side(i).track)[0]) : "rgba(255, 255, 255, 0.22)"));
    frame();
    document.dispatchEvent(new CustomEvent("klangy:decks"));
  }
  /** Which of the buttons a way over belongs to. */
  const buttonOf = (style) => (/^(bass|fade)$/.test(style) ? "blend" : style);
  /** Once the next record lies there: how the DJ goes over, or would, and why. And how long it is until then. */
  function paintDj() {
    const p = B.dj.plan(), ready = p && B.side(p.to).track && !B.state(p.to).playing, line = $(".way-why", host), text = ready ? card.how(p) : "";
    line.hidden = !ready; if (line.textContent !== text) line.textContent = text;
    $$("[data-way]", host).forEach((b) => b.classList.toggle("tip", !!ready && b.dataset.way === buttonOf(p.way.style)));
    lists();
    const when = $(".dj-when", host); if (p && when) when.textContent = card.when(p);
  }
  /** What the drums do just now and why, in a line that counts down until all of them are there. */
  function paintWhy() {
    const a = B.under.about(), el = $(".drum-why", host);
    const bars = a && Math.ceil(a.waits / (B.beat().metre() || 4) - 0.05), bpm = a && Math.round(a.bpm);
    const text = !a ? "" : bars > 0 ? (bars > 1 ? t("Softly at first. All of them come in {bars} bars, where the music turns.", { bars }) : t("All of them come on the next bar."))
      : a.why === "lost" ? t("Nobody can count this piece surely, so no drums fit it well.")
      : a.why === "floats" ? t("It floats without a beat, so the drums give it one: {bpm} a minute.", { bpm })
      : a.full === 0 ? t("They wait: here nobody can say where the beat is.")
      : a.full < 0.5 ? t("The music is soft here, so few of them play.")
      : a.why === "drawn" ? t("The playing is drawn along with them, at {bpm} a minute.", { bpm })
      : t("In step with it, at {bpm} a minute.", { bpm });
    if (el.textContent !== text) el.textContent = text;
  }
  let painted = false;
  const later = () => { if (painted) return; painted = true; requestAnimationFrame(() => { painted = false; paint(); }); };
  const seen = () => !view.hidden && !document.hidden;

  let ticking = false, litStep = -1, slow = 0, rose = null;
  /** The moment it breaks loose: a ring flies off that record, and the light of both goes over the desk once. */
  function burst(i) {
    const { el } = parts[i] ?? {};
    if (!el) return;
    el.classList.remove("dropped"); void el.offsetWidth; el.classList.add("dropped");
    setTimeout(() => el.classList.remove("dropped"), 1200);
  }
  function frame() {
    if (ticking || signal.aborted || !seen()) return;
    ticking = true;
    requestAnimationFrame((now) => {
      ticking = false;
      const going = B.going(), building = B.building(), x = B.fader(), gains = sk.equalPower(x), often = now - slow > 200;
      if (often) slow = now;
      let moving = !!going || !!building;
      // it breaks loose: the one that is heard then lights up
      if (rose && !building && B.now() > rose.at - 0.12 && B.sounding()) burst(rose.to);
      rose = building && { at: building.at, to: going?.style === "rise" ? going.to : building.deck };
      const rise = building?.progress ?? 0;
      parts.forEach((p, i) => {
        const st = B.state(i), at = B.place(i);
        if (!st.loaded) { p.light.style.opacity = "0"; return; }
        if (st.playing || at !== p.at) moving = true;
        p.at = at;
        p.done.style.setProperty("--p", (at / st.seconds).toFixed(4));
        if (!reduceMotion || st.held) p.disc.style.transform = `rotate(${(((at / TURN) * 360) % 360).toFixed(2)}deg)`;
        p.arm.style.transform = `rotate(${st.playing || st.held ? (4 + 17 * (at / st.seconds)).toFixed(2) : -14}deg)`;
        const heard = st.playing ? B.loud(i) : 0;
        // a quiet piece lights its side as well as a loud one: measured against its own loudest moments
        p.most = Math.max(0.05, heard, (p.most || 0) * 0.9985);
        const loud = heard / p.most;
        p.light.style.opacity = (st.playing ? Math.min(1, (0.28 + 0.72 * (reduceMotion ? 0.4 : loud ** 1.4)) * (0.3 + 0.7 * gains[i]) + (building?.deck === i ? 0.5 * rise : 0)) : 0.12).toFixed(3);
        if (often) { const doing = partNow(i, at); if (p.part.textContent !== doing) p.part.textContent = doing; }
        if (often) { p.left.textContent = `−${clock(Math.max(0, st.seconds - at))}`; p.rim.setAttribute("aria-valuenow", String(Math.round(at))); p.rim.setAttribute("aria-valuetext", t("{at} of {all}", { at: clock(at), all: clock(st.seconds) })); }
      });
      if (going || document.activeElement !== fade) fade.value = String(x);
      host.style.setProperty("--x", x.toFixed(3));
      host.style.setProperty("--going", building ? rise.toFixed(3) : going ? (going.startsIn > 0 ? 0 : going.progress).toFixed(3) : "0");
      host.style.setProperty("--rise", rise.toFixed(3));
      const b = B.beat(), step = b?.playing() ? b.step() : -1;
      if (step !== litStep) { steps[litStep]?.classList.remove("now"); steps[step]?.classList.add("now"); litStep = step; }
      if (step >= 0) moving = true;
      if (often && step >= 0) paintWhy();
      if (often) paintDj();
      if (moving) frame();
    });
  }
  /** The lists change when a record changes or the sound begins, not with every turn of it. */
  let shownFor = "";
  function lists() {
    const now = [0, 1].map((i) => `${B.side(i).track?.id}/${!!B.side(i).track?.sound}/${B.side(i).next?.id}/${choosing[i]}/${card.key(proposed(i))}/${B.dj.set()?.stop}/${B.dj.set()?.rev}`).join("|");
    if (now === shownFor || !seen()) return;
    shownFor = now;
    [0, 1].forEach((i) => { if (!parts[i].pick.hidden) pick.paint(i); });
  }
  B.subscribe((what) => { if (what === "step") return frame(); if (what === "time" && !seen()) return; later(); if (what === "load" || what === "over") { const free = [0, 1].find((i) => !B.side(i).track && !B.side(i).next); if (what === "over" || (B.sounding() && free !== undefined)) active = free ?? active; requestAnimationFrame(() => requestAnimationFrame(lists)); } });

  // on a phone the pads and the list belong to one side at a time
  const turns = document.createElement("div");
  turns.className = "turns"; turns.setAttribute("role", "group"); turns.setAttribute("aria-label", t("Which record"));
  turns.innerHTML = [t("Left"), t("Right")].map((label, i) => `<button type="button" data-turn="${i}">${esc(label)}</button>`).join("");
  $(".mid", host).append(turns);
  on(turns, "click", (e) => { const b = e.target.closest("[data-turn]"); if (b) { active = Number(b.dataset.turn); paint(); } });

  // ---- the keyboard is the desk's while the desk is on the screen and nobody is writing
  const typing = (el) => el && (el.isContentEditable || (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && el.type !== "range" && el.type !== "checkbox"));
  const mine = () => !view.hidden && app.dataset.now === view.dataset.view;
  for (const type of ["keydown", "keyup"]) window.addEventListener(type, (e) => {
    if (!mine() || e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
    const down = type === "keydown";
    if (e.code === "Space") { if (e.target.closest?.("button,a,summary,label")) return; e.preventDefault(); e.stopImmediatePropagation(); if (down && !e.repeat) pressAll(); return; }
    if (e.code === "Enter" && e.target.closest?.("button,a,summary,label,[role=slider]")) return;
    const m = sk.keyMove(e.code, down, e.shiftKey);
    if (!m || (e.target.type === "range" && /^Arrow/.test(e.code))) return;
    e.preventDefault(); e.stopImmediatePropagation();
    move({ ...m, ago: ago(e) }, e.repeat);
  }, { signal, capture: true });
  /** Anything a key or a controller does. */
  function move(m, again) {
    const d = m.control[1] === "." ? (m.control[0] === "b" ? 1 : 0) : -1, name = m.control.split(".")[1] || m.control, down = "down" in m ? m.down : true;
    if ((name === "stepA" || name === "stepB") && down) { quietPilot(); return B.setFader(Math.max(0, Math.min(1, B.fader() + (name === "stepA" ? -0.04 : 0.04)))); }
    if (again) return;
    if (d >= 0) { active = d; if (!B.side(d).track && !("value" in m)) return; }
    const pad = /^pad([1-8])$/.exec(name);
    if (pad) last[d] = sk.PADS[Number(pad[1]) - 1];
    if (name === "play") { if (down) press(d); return; }
    if (name === "cutDrums" && lends(d, "drums")) { if (down) drumsHere(); return; }
    const WAYS = { toA: "blend", toB: "blend", blend: "blend", drop: "cut", echoOut: "echo", sweep: "filter", spinBack: "spin" };
    if (name === "buildUp") { if (down) $('[data-way="rise"]', host).click(); return; }
    if (WAYS[name]) { if (down) { quietPilot(); B.go(WAYS[name], name === "toA" ? 0 : name === "toB" ? 1 : undefined); } return; }
    if (name === "auto") { if (down) B.setPilot(!B.pilot()); return; }
    if (name === "record") { if (down) B.record(!B.recording()); return; }
    if (m.control === "fader" && "value" in m) return B.setFader(m.value);
    B.move(m);
  }

  // ---- a controller on a cable: any one, taught by touching it
  let midi = null, learning = false;
  const wire = (words) => { $("#st-wire").textContent = words; };
  on($("#st-midi"), "click", async () => {
    if (!midiAccess) return wire(t("This browser cannot hear a controller. Chrome, Edge and Firefox can."));
    try {
      const access = await midiAccess();
      midi ??= sk.midiMap(localStorage, "klangy:midi");
      const hear = (port) => { port.onmidimessage = (ev) => { const msg = sk.readMidi(ev.data); if (!msg) return; const was = midi.learning(), m = midi.take(msg); if (was && !midi.learning()) { teach(false); wire(t("Learned. It is kept on this device.")); } if (m) move(m); }; };
      const tell = () => {
        const names = [...access.inputs.values()].map((p) => p.name).filter(Boolean);
        wire(names.length ? t("Connected: {names}. Press “Teach it”, then something here, then touch the controller.", { names: names.join(COMMA) }) : t("No controller is plugged in yet. Plug one in: it is heard at once."));
      };
      access.inputs.forEach(hear);
      access.onstatechange = (ev) => { if (ev.port.type === "input" && ev.port.state === "connected") { hear(ev.port); tell(); } };
      tell();
      $("#st-learn").hidden = false;
    } catch { wire(t("The browser did not allow the controller.")); }
  });
  function teach(yes) { learning = yes; host.classList.toggle("learning", yes); $("#st-learn").setAttribute("aria-pressed", String(yes)); if (!yes) midi?.learn(null); }
  on($("#st-learn"), "click", () => { teach(!learning); wire(learning ? t("Press what the controller should move: a pad, a way over, the slider.") : ""); });
  on(host, "pointerdown", (e) => {
    if (!learning) return;
    const at = (s) => e.target.closest(s), d = at(".sd") ? `${at(".sd").dataset.side === "1" ? "b" : "a"}.` : "";
    const WAYS = { blend: "blend", cut: "drop", echo: "echoOut", filter: "sweep", spin: "spinBack", rise: "buildUp" };
    const control = at("[data-part]") ? `${d}${IN_IT[at("[data-part]").dataset.part][2]}` : at("[data-pad]") ? `${d}pad${sk.PADS.indexOf(at("[data-pad]").dataset.pad) + 1}` : at("[data-way]") ? WAYS[at("[data-way]").dataset.way] : at("#st-fade") ? "fader" : at(".rec") ? `${d}play` : at("[data-knob]") ? `${d}${at("[data-knob]").dataset.knob}` : at("[data-hot]") ? `${d}hot${at("[data-hot]").dataset.hot}` : at('[data-act="loop"]') ? `${d}loop` : "";
    if (!sk.isControl(control)) return;
    e.preventDefault(); e.stopPropagation();
    midi.learn(control); wire(t("Now touch the pad, knob or fader that should move it."));
  }, { capture: true });

  // ---- coming in: what was playing goes on on the left record
  new MutationObserver(() => {
    if (app.dataset.now !== view.dataset.view) return;
    if (P.playing() && !B.sounding()) { active = 1; B.takeOver().then(() => { if (!B.side(0).track) active = 0; shownFor = ""; later(); requestAnimationFrame(lists); }); }
    shownFor = ""; paint(); requestAnimationFrame(lists);
  }).observe(app, { attributes: true, attributeFilter: ["data-now"] });
  on(window, "resize", () => { shownFor = ""; later(); requestAnimationFrame(lists); });
  on(document, "visibilitychange", later);
  paint();
  letters();
  parts.forEach((p) => window.KlangySay?.add(p.say)); // on the web each sentence can be spoken

  // The bar below is where all of it is paused, gone on with and ended: in the mix, and while one looks around
  // elsewhere in the app, where the mix goes on.
  const bar = document.createElement("section");
  bar.className = "mixing-bar"; bar.setAttribute("aria-label", t("The mix that is playing"));
  bar.innerHTML = `<button type="button" class="mstage-play" data-mix-go aria-pressed="false"><svg class="ic i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.8v12.4L18.5 12z"/></svg><svg class="ic i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 6v12M15.5 6v12"/></svg></button>
    <button type="button" class="mstage-play bar-end" data-mix-end aria-label="${esc(t("Stop, and back to the start"))}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5h11v11h-11z"/></svg></button>
    <span class="covers"></span><p></p><output class="bar-left" aria-hidden="true"></output>
    <button type="button" class="btn small" data-back>${esc(t("Back to the mix"))}</button>`;
  app.append(bar);
  // on a computer the two stand at the top of the mix, where they are always in sight; a phone has them in the bar
  const alls = $$("[data-mix-go]", app), barLeft = $(".bar-left", bar);
  [bar, $(".st-acts", host)].forEach((el) => on(el, "click", (e) => { if (e.target.closest("[data-mix-go]")) pressAll(); else if (e.target.closest("[data-mix-end]")) B.end(); else if (e.target.closest("[data-back]")) open("decks"); }));
  B.subscribe((what) => {
    const a = B.air();
    if (what === "time" || what === "step") { const left = a >= 0 ? parts[a].left.textContent : ""; if (barLeft.textContent !== left) barLeft.textContent = left; return; }
    const lying = [0, 1].filter((i) => B.side(i).track), on2 = lying.filter((i) => B.state(i).playing);
    app.classList.toggle("mixing", on2.length > 0); app.classList.toggle("mix-laid", lying.length > 0);
    alls.forEach((all) => { all.setAttribute("aria-pressed", String(a >= 0)); all.setAttribute("aria-label", a >= 0 ? t("Pause everything") : t("Play")); });
    if (a < 0) barLeft.textContent = "";
    // what sounds; where nothing does, what lies there and would
    const shown = (on2.length ? on2 : lying).map((i) => B.side(i).track), is = shown.map((x) => x.id).join("+");
    if (bar.dataset.is === is) return;
    bar.dataset.is = is; $(".covers", bar).innerHTML = shown.map((x) => C.html(x)).join(""); $("p", bar).textContent = shown.map((x) => x.title).join(" + ");
  });
  return {
    booth: B,
    /** What is on the screen, for whoever helps (js/guide.js). */
    // what a model is told about the two records (js/guide.js), in English whatever the page speaks
    // the help on the web is told what is on, but not what somebody has at home
    now: () => { const on = (i) => { const p = B.side(i).track; return p ? `${(p.of ?? p).own ? "a file of their own" : `${p.title} (${p.composer})`}, ${B.state(i).playing ? "playing" : "stopped"}`.slice(0, 200) : ""; }; return { left: on(0), right: on(1), next: advice() }; },
    sounding: () => B.sounding(),
    stop: () => B.stop(),
    /** A piece from elsewhere in the app: beside what plays, or as the first one. */
    async put(x) {
      const on = P.playing() && !B.sounding() ? P.track() : null;
      open("decks");
      // what the page's player is playing goes on, on the left record, and this one comes in beside it
      if (on) {
        if (on.id !== x.id) B.near(1, x, on);
        if ((await B.takeOver()) && on.id === x.id) return;
      }
      put(B.free(), x);
    },
    /** Two pieces from elsewhere, the second laid over the first. */
    both,
    /** A set from elsewhere: DJoyride mixes it, in its order. */
    playSet: (list) => playNight(list.map((track) => ({ track }))),
    playNight, sets,
    /** What the DJ answers about its own work: why this, what it just did ("did"), what comes next. "" where it has nothing in mind. */
    told(about) {
      const p = B.dj.plan(), did = B.dj.did();
      if (about === "did" && did.length) return did.slice(0, 2).map(card.deed).join(" ");
      return p ? card.say(p, about) : did.length ? card.deed(did[0]) : "";
    },
    styles: () => studio().styleNames,
    /** Said somewhere else in the app about what plays now. Gives what is to be said about it. */
    async say(words) {
      const was = B.air();
      open("decks");
      if (was < 0 && P.started()) { if (P.playing()) await B.takeOver(); else await B.pick(P.track(), 0); }
      active = Math.max(0, B.air()); // a phone shows one side: this one, where what was said is answered
      const at = active;
      await ask(at, words);
      return parts[at].did.textContent;
    },
  };
};
