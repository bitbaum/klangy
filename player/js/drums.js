// The drums under a mix. Which ones, how fast, how loud, where they come in, how many of them play and on what note
// their bass stands is planned from what was heard in the record (planUnder in @bitbaum/soundkit); this file keeps
// them on the bar of whatever plays, asks the plan at every step, and says what goes on, so that the page can.
// `sound` gives the booth's engine, null until something was pressed; the rest are the booth's own questions.
window.KlangyDrums = function drums({ sk, engine, sound, side, st, air, beats, breathes, fitting, quietOthers }) {
  const other = (i) => (i ? 0 : 1);
  /** The side whose player is drawn along the drums, or -1. */
  let carried = -1;
  /** Half or twice as fast as they would go by themselves, when somebody turned them there. */
  let times = 1;
  /** What they go by: the side, its piece, the plan for it, and the beat they were begun on. */
  let by = null;

  const leads = (i) => i >= 0 && st(i).playing && beats(i); // one in a hand, or running backwards, leads nobody
  function leader() { const a = air(); return leads(a) ? a : a >= 0 && leads(other(a)) ? other(a) : -1; }
  /** How fast somebody plays on side `i`, in beats a minute: their usual tempo there. */
  const ownTempo = (i) => side[i].heard.bpm * side[i].pace;
  const beatOf = (i, when) => sk.beatAt(sound().decks[i].grid(), sound().decks[i].positionAt(when));

  // ---- the plan
  /** The drums go by the record on side `i` from now on. `begun`: the beat of it they came in on; long ago, and all of them are there. */
  function goBy(i, begun = -Infinity) {
    const { beat } = sound(), { track, heard } = side[i], name = beat.groove();
    by = track && heard && name ? { i, track, name, begun, plan: sk.planUnder(track, heard, name) } : null;
    beat.setThirds(!!by?.plan.thirds);
    beat.setGuide(by && ((when) => (by && side[by.i].track === by.track && st(by.i).playing ? by.plan.at(beatOf(by.i, when), by.begun) : null)));
  }
  /** Another record leads, another one lies there, or other drums were chosen: another plan. */
  function goOn() {
    const { beat } = sound(), i = leader() >= 0 ? leader() : air();
    if (i < 0 || (by && by.i === i && by.track === side[i].track && by.name === beat.groove())) return;
    goBy(i, by ? -Infinity : beatOf(i, sound().now()));
  }

  // ---- their time
  function keepTime() {
    const { beat, desk, decks, now } = sound();
    if (!beat.playing()) { by = null; return; }
    if (desk.state().building) return;
    goOn();
    const l = leader(), groove = beat.groove();
    if (l < 0) return;
    const s = st(l), g = decks[l].grid(), to = groove ? sk.tempoFor(sk.GROOVES[groove], s.bpm) : { follows: false };
    if (!to.follows) return;
    if (Math.abs(beat.bpm() - to.bpm * times) > 0.02) beat.setBpm(to.bpm * times);
    const at = decks[l].positionAt(now());
    beat.align(now() + (sk.nextBar(g, at) - at) / (s.bpm / g.bpm));
  }
  /** Nothing else gives the beat, and the beats of whoever plays are known: their playing is drawn along. `again`: the drums are to be as fast as it is now. */
  function carry(i, again = false) {
    const { beat, decks } = sound(), g = beat.groove();
    if (!fitting() || i < 0 || leader() >= 0 || !breathes(i) || !st(i).playing || !beat.playing() || carried === i) return;
    const to = g ? sk.tempoFor(sk.GROOVES[g], ownTempo(i), sk.GIVES) : { follows: true, bpm: beat.bpm() };
    if (!to.follows) return;
    if (again) beat.setBpm(to.bpm * times);
    if (decks[i].sync(beat, true)) carried = i;
  }
  /** Nobody is drawn along any more. */
  function letGo() { if (carried >= 0) sound().decks[carried]?.unsync(); carried = -1; }

  // ---- on and off
  /** A groove by name, or true for one that suits side `a`: in the tempo of whatever leads, and in its key. Not started yet. Gives the side that leads. */
  function choose(a, name) {
    const { beat } = sound(), l = leader(), { track, heard } = side[a], hand = l < 0 && breathes(a);
    const groove = name === true ? beat.groove() ?? (heard ? sk.planUnder(track, heard).groove : sk.grooveFor(track)) : name;
    beat.setGroove(groove, l >= 0 ? st(l).bpm : hand ? ownTempo(a) : undefined, hand ? sk.GIVES : 0);
    if (times !== 1) beat.setBpm(beat.bpm() * times);
    beat.setMetre(side[l >= 0 ? l : a].heard?.metre === 3 ? 3 : 4);
    beat.setKey(sk.keyOfTrack(track), st(a).transpose);
    return l;
  }
  /** They break loose at a moment of the clock, all of them, under side `a`. */
  function drop(a, at) { choose(a, true); goBy(a); sound().beat.start(at); carry(a); }
  /** A groove by name, true for one that suits, false for none. */
  function play(name) {
    engine().then(({ beat, decks, now }) => {
      if (name === false) return beat.stop();
      quietOthers();
      const a = Math.max(0, air()), was = beat.playing() ? by?.begun : undefined;
      letGo();
      const l = choose(a, name), on = l < 0 && st(a).playing && side[a].heard ? a : l;
      if (on < 0) { by = null; beat.setGuide(null); return beat.start(); }
      // on the next bar of whatever plays: what ticks at once, the rest where the next part of the music begins
      const at = decks[on].positionAt(now()), g = decks[on].grid(), bar = sk.nextBar(g, at, 0.1);
      goBy(on, was ?? sk.beatAt(g, bar));
      beat.start(now() + (bar - at) / (l < 0 ? st(on).rate : st(on).bpm / g.bpm));
      carry(on);
    }).catch(() => {});
  }
  /** Beats a minute to count side `i` in: its own, or, where it keeps none, those of the drums that suit it. */
  function tempo(i) {
    const { beat } = sound();
    return (beats(i) && st(i).bpm) || (beat.playing() && beat.bpm()) || sk.tempoFor(sk.GROOVES[beat.groove() ?? sk.grooveFor(side[i].track)]).bpm;
  }
  /** Half as fast (0.5), as they go by themselves (1), or twice as fast (2). */
  function setTimes(v) {
    if (v === times) return;
    const { beat } = sound(), c = carried;
    beat.setBpm((beat.bpm() / times) * v); times = v;
    if (c >= 0) { letGo(); carry(c); }
    keepTime();
  }

  return {
    keepTime, carry, letGo, drop, play, tempo, leader,
    carried: () => carried, forget: (i) => { if (carried === i) carried = -1; },
    times: () => times, setTimes,
    /** What goes on, for whoever wants to say it: why these fit or do not, and in how many beats all of them are there. Null while they are still. */
    about() {
      const e = sound();
      if (!e?.beat.playing() || !by) return null;
      const { plan, begun, i } = by, at = st(i).playing ? beatOf(i, e.now()) : 0, { full } = plan.at(at, begun);
      return { why: plan.why, bpm: e.beat.bpm(), ownBass: plan.ownBass, full, waits: Math.max(0, plan.allIn(begun) - at) };
    },
  };
};
