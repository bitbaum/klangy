// Who mixes: DJoyride ("auto"), both ("together") or whoever listens ("hand"). For the record that plays there is always a
// plan: what comes next, where this one is left, how to go over, and why (djPlan in @bitbaum/soundkit). By itself DJoyride
// carries it out. Together it proposes, and one press does it; where nobody answers, the next one comes at the end, so that it
// is never silent. By hand it says nothing. js/dj-card.js puts the plan into words.
// `pool` gives all pieces it may choose from. `sound` gives the booth's engine, null until something was pressed; the rest are the booth's own questions and hands.
window.KlangyDj = function dj({ sk, pool, sound, side, st, air, held, over, matcher, odds, gone, load, begin, go, landing, tell }) {
  const MODES = ["auto", "together", "hand"], KEPT = "klangy:dj";
  const LOADS = 34; // so many seconds before it is heard, the next one is put on
  const other = (i) => (i ? 0 : 1);
  let mode = "together";
  try { if (localStorage.getItem(KEPT) === "hand") mode = "hand"; } catch { /* then as it is for everybody */ }
  /** A set that is played from front to back, and at which of its stops it is; without one DJoyride chooses. A stop is
      { track }, and where it was planned (planNight) also how long it stays, what it does and why it follows. */
  let set = null, stop = -1;
  const ahead = () => set?.stops[stop + 1] ?? null;
  /** The plan for the record that plays, what it was made for, and whether somebody said yes to it. */
  let plan = null, key = "", yes = false, aim = null, passed = [];
  /** How playful it is (0 by the book, 1 anything for the fun of it); the level it holds, if any; whether it keeps to the
      kind of music that plays; and the ways over that somebody did not want for this record. */
  const PLAYS = "klangy:dj-play-2"; // -2: by the book became the rule, and what was kept before was never chosen
  let play = 0, level = null, keep = false, refused = [];
  try { const p = localStorage.getItem(PLAYS); if (p !== null && Number(p) >= 0 && Number(p) <= 1) play = Number(p); } catch { /* then as it is for everybody */ }
  /** What DJoyride did by itself, the last first, so that it can say so. */
  const did = [];
  /** The way over that is being gone right now: { why, title, to }. */
  let doing = null;
  const note = (x) => { did.unshift({ ...x, at: Date.now() }); did.splice(5); };
  /** What it means to do to the record that plays, and what of that is done. */
  let tricks = { key: "", list: [], done: new Set() };
  /** The ways that were gone, the last one first; the effect that is still on; the side it was made for. */
  const ways = [];
  let touched = null;
  /** Which piece is on air, at which second of it that began, and which was on before. */
  let came = { id: "", at: 0, after: "" };

  // ---- the plan
  const options = (a) => {
    const s = st(a), before = gone();
    return { matcher: matcher(), odds: odds(), before: before.slice(0, 3), ways, rate: s.rate, shift: s.transpose, from: came.at, now: s.position, stay: set?.stops[stop]?.stays, without: [...before.slice(0, 24), ...passed].map((x) => x.id), play, cannot: refused, ...(aim && { aim }), ...(level !== null && { level }), ...(keep && { keep }) };
  };
  /** One that somebody chose, or that is next in the list. */
  function chosen(a, x) {
    const o = other(a), f = side[o].track === x && side[o].heard ? over(o, x, side[o].heard) : null, p = sk.partnerOf(side[a].track, x);
    return { track: x, partner: f ? { beat: f.beat.is, comes: f.comes } : p ?? { beat: "apart", comes: "after" }, because: [] };
  }
  /** What is on air now, and which stop of the set that is. */
  function follow() {
    const a = air(), x = a < 0 ? null : side[a].track;
    if (!x || came.id === x.id) return;
    came = { id: x.id, at: st(a).position, after: came.id };
    const at = set ? set.stops.findIndex((s) => s.track.id === x.id) : -1;
    if (at >= 0) stop = at;
  }
  function think() {
    const a = air();
    if (a < 0 || !side[a].heard || !side[a].track.sound?.notes) { plan = null; key = ""; return; }
    const o = other(a), x = side[a].track, on = side[o].track ?? side[o].next ?? null;
    if (on && on.id === came.after) { plan = null; key = ""; return; } // the old one is only fading away there
    // the place to leave went by, and nobody had said yes: there will be another one, or the end
    const late = plan?.of === x && !willing() && st(a).position > plan.leave.at ? plan.leave.at : 0;
    const now = [x.id, on?.id, !!side[o].heard, ahead()?.track.id, aim, passed.length, late || (plan?.of === x ? plan.late : 0), play, level, keep, refused.length].join("/");
    if (now === key) return;
    if (!key.startsWith(`${x.id}/`)) { yes = false; aim = null; passed = []; refused = []; }
    const was = plan, opts = options(a);
    key = now;
    const then = ahead(), theirs = on ?? then?.track, mine = !theirs ? null : then?.track === theirs && then.feel ? then : was?.next.track === on ? was.next : null;
    if (theirs) {
      const next = { ...chosen(a, theirs), ...(mine && { feel: mine.feel, because: mine.because }) };
      plan = { next, others: [], ...sk.howOver(x, side[a].heard, next, opts) };
    } else plan = sk.djPlan(x, side[a].heard, pool(), opts);
    if (!plan) return;
    Object.assign(plan, { a, of: x, late: late || (was?.of === x ? was.late : 0), to: o, mine: !on || !!mine, end: sk.leaveAt(x, side[a].heard, { ...opts, from: Infinity, way: plan.way, takes: takes(a, plan.way) }) });
  }
  const takes = (a, { bars, style }) => (style === "cut" || style === "spin" ? 0 : (bars * side[a].heard.metre * 60) / (st(a).bpm || 60));

  // ---- what comes of it
  const willing = () => mode === "auto" || yes;
  /** In how many seconds the plan has it go over, and, where nobody said yes, the end comes. */
  function left(at = (willing() ? plan?.leave : plan?.end)?.at) {
    if (!plan || !st(plan.a).playing) return Infinity;
    const s = st(plan.a);
    return (at - s.position) / (s.rate || 1);
  }
  /**
   * An effect that DJoyride turns on is turned off by DJoyride, whatever happens in between: at the latest after `most`
   * seconds, also where nothing asks any more (a way over began, the plan changed, the page was in the background).
   */
  function touch(i, p, most) {
    sound().desk.pads.set(i, p.pad, p.much);
    const mine = (touched = { i, pad: p.pad });
    setTimeout(() => { if (touched === mine) untouch(); }, 1000 * most);
  }
  function untouch() { if (touched) sound().desk.pads.set(touched.i, touched.pad, 0); touched = null; }
  /** Something for the fun of it, at a place the record gives: only where DJoyride mixes by itself and nobody has a hand on it. */
  function playWith(a) {
    const s = st(a), h = side[a].heard, id = side[a].track.id;
    if (touched?.until && (s.position >= touched.until || s.position < touched.from)) untouch();
    const now = `${id}/${play}/${Math.round(plan.leave.at)}`;
    if (tricks.key !== now) tricks = { key: now, list: sk.tricksFor(h, { from: came.at, to: plan.leave.at - takes(a, plan.way), play }), done: tricks.key.startsWith(`${id}/`) ? tricks.done : new Set() };
    if (mode !== "auto" || touched || held(a)) return;
    const x = tricks.list.find((y) => !tricks.done.has(y.at) && s.position >= y.at - 0.05 && s.position < y.at + 0.4);
    if (!x || sound().desk.pads.on(a)[x.pad]) return;
    tricks.done.add(x.at);
    touch(a, x, (x.beats * 60) / (h.bpm || 120) + 0.1); Object.assign(touched, { from: x.at - 1, until: x.at + (x.beats * 60) / (h.bpm || 120) });
    note({ what: "trick", why: x.why, pad: x.pad, side: a, until: Date.now() + (1000 * x.beats * 60) / (h.bpm || 120) }); tell();
  }
  /** Asked again and again while something plays. */
  function steer() {
    const { desk } = sound(), { going, building } = desk.state();
    if (going || building) return;
    if (touched && air() !== touched.i) untouch();
    follow();
    // its last record is on: DJoyride no longer goes on by itself, it proposes
    // but a set that was only a beginning (`open`) goes on by itself: DJoyride chooses what follows
    if (set && !ahead()) { const { open } = set; set = null; stop = -1; if (mode === "auto" && !open) setMode("together"); else tell(); }
    if (mode === "hand") { plan = null; key = ""; return; }
    think();
    if (!plan) return;
    const { a, to: o, way, touch: effect } = plan, on = side[o], wait = left();
    playWith(a);
    if (!on.track && !on.next) {
      if (wait > LOADS) return;
      load(o, plan.next.track);
      return;
    }
    if (on.next || st(o).playing || held(a)) return;
    // an effect somebody turned on already is theirs
    if (effect && !touched && wait < (effect.beats * 60) / (st(a).bpm || 60) && !desk.pads.on(a)[effect.pad]) touch(a, effect, wait + takes(a, way) + 2);
    // what goes over on the bar is asked for a little before it
    if (wait > (way.why === "breath" ? 0.6 : 1)) return;
    if (way.why === "breath") on.placed = true; // from its first note
    if (!go(way.style, o, { bars: way.bars })) return;
    ways.unshift(way.style); ways.splice(4);
    if (touched?.until) untouch();
    const lands = landing()?.to === o ? landing().now.lands : null;
    note({ what: "over", why: way.why, title: plan.next.track.title, lands });
    doing = { why: way.why, title: plan.next.track.title, to: o, lands };
  }

  // ---- what somebody says to it
  function setMode(to) {
    if (!MODES.includes(to)) return;
    if (to !== mode) { yes = false; untouch(); }
    mode = to; key = "";
    try { localStorage.setItem(KEPT, to === "hand" ? "hand" : "together"); } catch { /* it is only for now, then */ }
    if (to === "auto" && air() < 0) begin(ahead()?.track);
    tell();
  }
  /** A whole set, by whom it is mixed, and what it is called. It begins at once. */
  function playSet(stops, to, name = "", { open = false, about = "" } = {}) {
    set = { stops: stops.slice(), name, rev: 0, open, about }; stop = -1; came = { id: "", at: 0, after: "" };
    setMode(to);
    if (to !== "auto") begin(ahead().track);
  }
  /** "Yes": what is proposed goes on now, and is heard where the plan says. */
  function take() {
    if (!plan) return;
    yes = true;
    if (!side[plan.to].track && !side[plan.to].next) load(plan.to, plan.next.track);
    tell();
  }
  /** "Something else", or somewhere else: livelier, calmer, a surprise. */
  function instead(to = null) {
    if (!plan || side[plan.to].track) return;
    const x = plan.of, then = ahead();
    passed.push(plan.next.track);
    if (then) {
      // in a set the next stop goes, and another takes its place where one was asked for
      const theirs = set.stops.map((s) => s.track.id), p = to && sk.djPlan(x, side[plan.a].heard, pool(), { ...options(plan.a), aim: to, without: [...passed.map((y) => y.id), ...theirs] });
      set.stops.splice(stop + 1, 1, ...(p ? [{ track: p.next.track, feel: p.next.feel, because: p.next.because }] : []));
      set.rev++; // whoever shows the set draws it anew
    }
    aim = to; think(); tell();
  }
  /** The set, changed by hand: what was planned around a stop no longer holds, so the ones to come are only their records again. */
  function edited() {
    set.stops = set.stops.map((s, i) => (i <= stop ? s : { track: s.track, ...(s.stays && { stays: s.stays }) }));
    set.rev++; key = ""; think(); tell();
  }
  /** A stop that is still to come moves up or down by one. */
  function move(i, by) {
    const j = i + by;
    if (!set || i <= stop || j <= stop || j >= set.stops.length) return;
    set.stops.splice(j, 0, ...set.stops.splice(i, 1));
    edited();
  }
  /** A stop that is still to come is taken out. The last one stays: a set of nothing is none. */
  function drop(i) {
    if (!set || i <= stop || set.stops.length - stop <= 2) return;
    set.stops.splice(i, 1);
    edited();
  }
  /** "Another way over": this one is not wanted for this record; when none is left, all of them are back. */
  function another() {
    if (!plan) return;
    refused = plan.ways.length ? [...refused, plan.way.style] : [];
    think(); tell();
  }
  const again = () => { key = ""; think(); tell(); };
  /** How playful it is from now on. */
  function setPlay(v) {
    play = Math.min(1, Math.max(0, Number(v) || 0));
    try { localStorage.setItem(PLAYS, String(play)); } catch { /* it is only for now, then */ }
    again();
  }
  /** Hold the room as awake as the record that plays is, or let the set breathe again. */
  function hold(on) { const a = air(); level = on && a >= 0 && side[a].track ? sk.energyOf(side[a].track) : null; again(); }
  /** Keep to the kind of music that plays, or go wherever it fits. */
  function keepTo(on) {
    keep = !!on;
    // what was proposed left it: that one is passed over
    if (keep && plan?.next.crosses && !side[plan.to].track) passed.push(plan.next.track);
    again();
  }

  return {
    steer, setMode, play: playSet, take, instead, another, move, drop, setPlay, hold, keep: keepTo, mode: () => mode, modes: MODES,
    /** What DJoyride did by itself, the last first: { what: "over" | "trick", why, title?, at }. */
    did: () => did.slice(),
    /** The set that is played: its stops, what it is called, and at which stop it is. */
    set: () => (set ? { ...set, stop } : null),
    /** What DJoyride's hand is on right now: a way over that is being gone, or an effect it holds; else null. */
    doing: () => (sound()?.desk.state().going ? doing && { ...doing, what: "over" } : did[0]?.what === "trick" && did[0].until > Date.now() && mode === "auto" ? did[0] : null),
    /** The plan as it stands, in how many seconds it is carried out, and whether it will be without another word. */
    plan: () => (plan && mode !== "hand" && !sound()?.desk.state().going ? { ...plan, left: left(plan.leave.at), sure: willing(), aim, play, held: level !== null, keep, did: did.slice() } : null),
  };
};
