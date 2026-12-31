// What a DJ does with two hands, done here when somebody says it: a loop, the record backwards, a scratch, more and more
// and then the drop, the good part, the bass handed over, this one alone, another beat. What a sentence means is decided in
// @bitbaum/soundkit (stepsIn); a move is made on the records of js/booth.js. Each gives back what is to be said about it,
// where the page does not show it by itself, and how it is taken back.
window.KlangyMoves = function moves({ signal, sk, B, clock, bring }) {
  const other = (i) => (i ? 0 : 1), deck = (i) => B.decks()[i], plays = (i) => B.state(i).playing;
  /** A record that keeps no beat is counted in half seconds, as its loops are. */
  const pulse = (i) => B.state(i).bpm || 120, bar = (i) => { const g = deck(i).grid(); return g ? sk.barOf(g) : 4; };
  const beats = (i, { n, of }) => (of === "beats" ? n : of === "bars" ? n * bar(i) : Math.max(1, Math.round((n * pulse(i)) / 60)));
  const seconds = (i, long) => (long.of === "seconds" ? long.n : (60 * beats(i, long)) / pulse(i));
  /** Something that goes on for a while, called about fifty times a second with the seconds since it began, until it gives false. */
  function run(fn) {
    const t0 = B.now(), id = setInterval(() => { if (signal.aborted || fn(B.now() - t0) === false) stop(); }, 20), stop = () => clearInterval(id);
    return stop;
  }

  // there and back in quarters of a beat, twice as quick, there and back again, and one long pull: beats, and seconds of the record
  const SCRATCH = [[0, 0], [0.25, 0.22], [0.5, 0], [0.75, 0.22], [1, 0], [1.13, 0.14], [1.25, 0], [1.38, 0.14], [1.5, 0], [1.75, 0.24], [2, -0.04], [2.25, 0.24], [2.5, 0], [2.63, 0.14], [2.75, 0], [2.88, 0.14], [3, 0], [3.9, -0.5]];
  /** A hand scratches for four beats; then the record goes on where it would have been. */
  let scratching = null;
  function scratch(i) {
    if (B.state(i).held) return;
    const beat = Math.max(0.36, Math.min(0.62, 60 / pulse(i))), letGo = () => { scratching = null; B.letGo(i); };
    let was = 0;
    B.grab(i);
    const stop = run((s) => {
      const p = s / beat, k = SCRATCH.findIndex(([at]) => at > p);
      if (k < 0) { letGo(); return false; }
      const [a, from] = SCRATCH[k - 1], [z, to] = SCRATCH[k], q = (p - a) / (z - a), at = from + (to - from) * q * q * (3 - 2 * q);
      B.turn(i, at - was);
      was = at;
    });
    scratching = () => { stop(); letGo(); };
  }

  const muted = [null, null]; // how loud it was
  function mute(i) { if (B.level(i)) { muted[i] = B.level(i); B.setLevel(i, 0); } }
  function unmute(i) {
    const was = [0, 1].filter((k) => muted[k] !== null && !B.level(k));
    was.forEach((k) => B.setLevel(k, muted[k]));
    if (!was.length && !B.level(i)) B.setLevel(i, 1);
    // it may be there, only with the slider on the other side
    if (!was.length && plays(0) && plays(1)) B.glide(0.5);
    muted.fill(null); lent = false;
  }
  let lent = false; // the drums under them began for that wish alone
  /** As it was before "only the drums": whatever fell silent for them is heard again, and drums that began for it go. Gives how that is taken back, or null. */
  function whole() {
    const was = [0, 1].filter((k) => muted[k] !== null && !B.level(k)); if (!was.length) return null;
    const groove = lent && B.beat().playing() ? B.beat().groove() : null;
    was.forEach((k) => B.setLevel(k, muted[k]));
    muted.fill(null); lent = false;
    if (groove) B.drums(false);
    return () => { was.forEach(mute); if (groove) { B.drums(groove); lent = true; } };
  }
  let fading = null;
  /** Quieter and quieter, and then it stands still. The drums go with the last record. */
  function fadeOut(i, long) {
    fading?.();
    const from = B.level(i), beat = B.beat(), alone = !plays(other(i)), loud = beat.level();
    const back = () => { B.setLevel(i, from); if (alone) beat.setLevel(loud); };
    const stop = run((s) => {
      const left = Math.max(0, 1 - s / long) ** 1.5;
      if (left > 0 && plays(i)) { B.setLevel(i, from * left); if (alone) beat.setLevel(loud * left); return true; }
      fading = null;
      if (plays(i)) B.toggle(i);
      setTimeout(back, 700); // it runs down unheard
      return false;
    });
    fading = () => { fading = null; stop(); back(); };
  }

  /** Where a sentence that names no side goes over to: to the one that is heard less; where both are heard alike, away from the one it was said to. */
  function over(i) {
    const a = B.air();
    return a < 0 || (plays(0) && plays(1) && Math.abs(B.fader() - 0.5) < 0.2) ? other(i) : other(a);
  }
  function shift(i, by, sign) {
    const steady = B.beats(i), long = by ?? (steady ? { n: 16, of: "beats" } : { n: 10, of: "seconds" });
    const at = B.state(i).position, to = Math.max(0, Math.min(B.state(i).seconds - 1, at + sign * seconds(i, long) * (long.of === "seconds" ? 1 : B.state(i).rate)));
    if (long.of === "seconds") B.seek(i, to); else deck(i).jump(sign * beats(i, long));
    return { say: t("From {at} on.", { at: clock(to) }), undo: () => B.seek(i, at) };
  }

  /** Something that changes hands between the two, the bass (`low`) or the drums: who has it now, and how both are again as they were. */
  function handed(part, swap) {
    const desk = B.desk(), was = desk?.state(), to = desk ? swap(desk) : null;
    return { to, undo: () => { for (const d of ["a", "b"]) desk.set(`${d}.${part}`, was.values[`${d}.${part}`]); desk.fit(was.made); } };
  }
  /** Something that is turned on a record, and how it goes back. */
  function changed(i, turn) { const back = B.since(i); turn(); return { undo: back() }; }

  const DO = {
    loop(i, { long, last }) {
      const n = long ? beats(i, long) : 4, d = deck(i);
      if (B.state(i).loop) d.loop();
      if (last) d.jump(-n);
      d.loop(n);
      return { undo: () => DO.unloop(i) };
    },
    unloop(i) { if (B.state(i).loop) deck(i).loop(); },
    shorter(i) { deck(i).loopScale(0.5); return { undo: () => deck(i).loopScale(2) }; },
    longer(i) { deck(i).loopScale(2); return { undo: () => deck(i).loopScale(0.5) }; },
    go(i, { way = "blend", to = over(i), long }) {
      if (B.air() === to && !plays(other(to))) return { say: t("That one is on already.") };
      const o = other(to), from = B.side(o).track ? o : to, was = plays(to) ? B.fader() : o;
      const how = !long ? {} : long.of === "seconds" && way !== "rise" ? { seconds: long.n } : { bars: Math.max(1, Math.round(beats(from, long) / bar(from))) };
      if (B.side(to).track) B.go(way, to, how); else bring(to).then((ok) => ok && B.go(way, to, how));
      return { undo: B.side(o).track ? () => B.glide(was) : null, both: true };
    },
    both(i) {
      const o = other(i);
      if (!B.side(o).track) return void bring(o);
      if (B.air() < 0) B.toggle(i);
      B.glide(0.5);
    },
    ahead: (i, { by }) => shift(i, by, 1),
    behind: (i, { by }) => shift(i, by, -1),
    place(i, { at }) {
      const was = B.state(i).position, { track, heard } = B.side(i), all = B.state(i).seconds;
      const to = Math.max(0, Math.min(all - 1, typeof at === "number" ? at : sk.placeOf(at, { track, heard, seconds: all })));
      B.seek(i, to);
      if (B.air() < 0) B.toggle(i);
      return { say: t("From {at} on.", { at: clock(to) }), undo: () => B.seek(i, was) };
    },
    backwards(i) { B.backwards(i); return { undo: () => B.forwards(i) }; },
    forwards(i) { if (!B.forwards(i) && !plays(i)) B.toggle(i); },
    scratch(i) { scratch(i); },
    build(i, { long }) {
      const drums = B.beat().playing();
      B.build(i, long ? { bars: Math.max(1, Math.round(beats(i, long) / bar(i))) } : {});
      return { undo: () => { if (B.building()) B.build(i, { bars: 0 }); else if (!drums) B.drums(false); } };
    },
    /** The one that waits drops in; without one, this one holds its breath for a bar. */
    drop(i) {
      const o = other(i);
      if (B.side(o).track && plays(i) !== plays(o)) B.go("cut", plays(i) ? o : i); else B.build(i, { bars: 1 });
    },
    fit(i) { B.setFitting(true); if (!B.side(0).track || !B.side(1).track) return { say: t("Whatever comes beside it is made to fit.") }; },
    swap() {
      const { to, undo } = handed("low", (desk) => desk.swapBass());
      return to === null ? { say: t("That takes two records that play.") } : { say: to ? t("The bass is on the right now.") : t("The bass is on the left now."), undo };
    },
    fade(i, { long }) {
      const o = other(i), took = long && seconds(i, long);
      if (plays(o) || !plays(i)) B.go("fade", plays(o) ? o : i, took ? { seconds: took } : {});
      else { fadeOut(i, took || 6); return { undo: () => fading?.() }; }
    },
    mute(i) { mute(i); return { undo: () => unmute(i) }; },
    unmute(i) { unmute(i); },
    only(i) { const x = B.fader(); B.setFader(i); return { undo: () => B.glide(x) }; },
    /** Only the drums: of a record that has some its own, else those that are played under it. */
    drums(i) {
      if (B.drumsIn(i)) return changed(i, () => { B.setShare(i, "drums", 1); B.setShare(i, "music", 0); });
      const under = B.beat().playing();
      if (!under) B.drums(true);
      [0, 1].filter(plays).forEach(mute);
      lent = !under;
      return { say: under ? "" : t("There are no drums in this recording, so these come from DJoyride."), undo: whole };
    },
    /** Other drums, in the place of its own, and never the same twice in a row; without any, those that suit. */
    groove(i) {
      const beat = B.beat(), on = beat.playing(), was = beat.groove(), own = B.shares(i).drums, name = sk.anotherGroove(on ? was : null, B.side(i).track);
      B.drums(name);
      if (B.drumsIn(i)) B.setShare(i, "drums", 0);
      return { say: t("Done: {what}.", { what: name }), undo: () => { B.drums(on ? was : false); if (B.drumsIn(i)) B.setShare(i, "drums", own); } };
    },
    /** The drums of one record under the music of the other. Where only one has some, or none, other drums are what can be had. */
    swapDrums(i) {
      if (!B.drumsIn(0) || !B.drumsIn(1)) return DO.groove(i);
      const { to, undo } = handed("drums", (desk) => desk.swapDrums());
      return to === null ? { say: t("That takes two records that play.") } : { say: to ? t("The drums are on the right now.") : t("The drums are on the left now."), undo };
    },
    pilot() { B.setPilot(true); return { undo: () => B.setPilot(false) }; },
    hands() { B.dj.setMode("hand"); return { say: t("Your turn. DJoyride no longer mixes by itself.") }; },
    record() { B.record(true); return { say: t("Recording what you hear. Say “stop recording” to keep it.") }; },
    unrecord() { const on = !!B.recording(); B.record(false); return { say: on ? "" : t("Nothing is being recorded.") }; },
    /** Whatever goes on by itself comes to its end. */
    enough(i) {
      const up = B.building();
      if (up) B.build(up.deck, { bars: 0 });
      scratching?.(); fading?.();
      DO.unloop(i);
      B.forwards(i); // one that runs backwards turns round again
      if (B.going()) B.setFader(B.fader()); // a hand on the slider: it stays where it is
    },
    apart: (i) => ({ say: B.drumsIn(i) ? t("A finished recording cannot be taken apart into its voices. Its drums can be taken out: say “no drums”.") : t("A finished recording cannot be taken apart into its voices. Its low, middle and high notes can: try “no bass”.") }),
  };
  const AS_IT_RUNS = new Set(["backwards", "forwards", "scratch", "mute", "unmute", "only", "fit", "both", "apart", "groove", "drums", "swapDrums", "pilot", "hands", "record", "unrecord", "enough"]);
  return {
    /** Which moves can be made with nothing on that side. */
    alone: (move) => /^(go|both|fit|swap|swapDrums|apart|groove|pilot|hands|record|unrecord)$/.test(move.do),
    /** Which are about both records: one that is still on its way belongs to them. */
    two: (move) => /^(go|both|swap|swapDrums|drop|fade)$/.test(move.do),
    /** Makes a move on side `i`. */
    make(i, move) {
      if (B.side(i).track && !AS_IT_RUNS.has(move.do)) B.forwards(i);
      if (move.do !== "fade") fading?.();
      return DO[move.do](i, move) ?? {};
    },
    muted: (i) => !B.level(i),
    /** Does something go on by itself there that somebody may have enough of? */
    busy: (i) => !!(B.building() || scratching || fading || B.going() || B.state(i).loop || B.backward(i)),
    unmute, whole,
  };
};
