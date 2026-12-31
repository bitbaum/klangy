// What the DJ in js/dj.js has in mind, in words: what comes next, why, what it does to whoever listens, and how it goes over.
// `html` is the proposal where the next record is missing; `how` is the line below the ways over, once it lies there.
window.KlangyDjCard = function djCard({ C, clock, cut }) {
  const BECAUSE = {
    together: t("both run in one step"), notes: t("their notes agree"), step: t("they have the same colour of sound"),
    tags: t("the mood is the same"), pace: t("it moves as fast"), enters: t("it begins where this one ends"),
    bar: t("both have the bass drum on every beat"),
  };
  const FEEL = {
    lifts: t("It lifts the room: more happens in it than in this one."), rests: t("It lets everybody breathe, so that the next one can lift again."),
    flows: t("It keeps the mood and carries it on."), turns: t("It turns somewhere new, before it gets dull."),
  };
  const WAY = {
    swap: t("Half way the basses change hands: two at once would be mud."), climb: t("It builds up and breaks loose. The waiting is what makes it big."),
    sink: t("The old one sinks away under a filter, as if a door closed."), hit: t("The new one is there at once, on the first beat: a jolt, on purpose."),
    throw: t("The old one is thrown back, and the new one is there. Nobody expects it."), trail: t("Their beats cannot walk in step, so the old one leaves in its own echo."),
    veil: t("One melts into the other: nothing in it can fall out of time."), breath: t("It was written with an ending, so it may end. Then the next one begins."),
    stems: t("First the drums change hands, then the music: never two drummers and never two tunes at once."),
    chase: t("For two bars it is a beat of this one, a beat of that one, until only the new one is left."),
    brake: t("Their beats cannot walk in step, so the old one runs down like a record whose power is cut. The new one starts in the silence."),
  };
  // what DJoyride did to a record for the fun of it, said after it happened
  const TRICK = {
    into: t("It let the record stumble into the part that breaks loose."), rings: t("It left the last stroke ringing into the quiet part."),
    air: t("Nothing had changed for a while, so it let some air in."),
  };
  const PLAYS = [[0, t("By the book")], [0.55, t("Playful")], [1, t("Wild")]];
  // where the new record was put so that it opens up on the beat the old one is gone
  const LANDS = { drop: t("It was put so that it breaks loose on the beat the other one is gone."), full: t("It was put so that all of it plays on the beat the other one is gone.") };
  const landed = (d) => (LANDS[d.lands] ? ` ${LANDS[d.lands]}` : "");
  const deed = (d) => (d.what === "over" ? `${t("It went over to {title}.", d)} ${WAY[d.why] ?? ""}${landed(d)}` : TRICK[d.why] ?? "");
  const TOUCH = { hangs: t("Its last notes hang in a big room."), trips: t("It stumbles over its last beat.") };
  const where = ({ at, why }) => why === "ending" ? t("At its end.") : why === "thins" ? t("At {at}, where the music thins out and leaves room.", { at: clock(at) }) : t("At {at}, where a new phrase begins.", { at: clock(at) });
  const big = (s) => s.charAt(0).toLocaleUpperCase(LANG) + s.slice(1);
  const reasons = (l) => (l.length > 1 ? t("{one}, and {two}.", { one: big(BECAUSE[l[0]]), two: BECAUSE[l[1]] }) : l.length ? big(BECAUSE[l[0]]) + STOP : "");
  const when = (p) => (!Number.isFinite(p.left) ? "" : p.left > 1 ? t("in {time}", { time: clock(p.left) }) : t("now"));
  const chip = (what, label, p, on = p.aim === what) => `<button type="button" class="chip" data-dj="${what}" aria-pressed="${on}">${esc(label)}</button>`;
  /** How it mixes: how playful, whether it holds the level, and another way over than the one it has in mind. */
  const manner = (p) => `<div class="dj-do dj-manner" role="group" aria-label="${esc(t("How DJoyride mixes"))}">${PLAYS.map(([v, label]) => chip(`play:${v}`, label, p, Math.abs(p.play - v) < 0.18)).join("")}${chip("level", t("Hold this level"), p, p.held)}${p.ways?.length || p.sure ? chip("way", t("Another way over"), p, false) : ""}</div>`;
  /** A change of the kind of music is said before it happens, and can be refused. */
  const cross = (p) => (p.next.crosses ? `<p class="dj-cross">${esc(t("This leaves {from} for {to}.", p.next.crosses))} ${chip("keep", t("Stay with {from}", p.next.crosses), p, false)}</p>` : p.keep ? `<p class="dj-cross">${chip("keep", t("Staying with this kind of music"), p, true)}</p>` : "");
  const deeds = (p) => (p.did?.length ? `<ul class="dj-did" aria-label="${esc(t("What DJoyride just did"))}">${p.did.slice(0, 2).map((d) => `<li>${esc(deed(d))}</li>`).join("")}</ul>` : "");

  /** What somebody can tell DJoyride about what comes next and how it mixes: a tap each. */
  const steer = (p) => `<div class="dj-do">${p.sure ? "" : yes()}${chip("else", t("Something else"), p)}${chip("lifts", t("Livelier"), p)}${chip("rests", t("Calmer"), p)}${chip("turns", t("Surprise me"), p)}</div>${manner(p)}`;
  const yes = () => `<button type="button" class="btn small primary" data-dj="yes">${esc(t("Yes, do that"))}</button>`;

  return {
    when,
    /** The proposal: the piece, why this one, what it does, and how it would go over. */
    html(p) {
      const x = p.next.track, sure = p.sure ? t("DJoyride plays next") : t("DJoyride would play next");
      return `<section class="dj" aria-label="${esc(sure)}"><p class="dj-k"><span>${esc(sure)}</span> <span class="dj-when">${esc(when(p))}</span></p>
        <div class="dj-x">${C.html(x)}<p><b>${esc(x.title)}</b> ${esc(x.composer)}</p></div>
        <p class="dj-why">${esc(`${reasons(p.next.because)} ${FEEL[p.next.feel] ?? ""}`.trim())}</p>${cross(p)}
        <p class="dj-how">${esc([where(p.leave), WAY[p.way.why], p.touch ? TOUCH[p.touch.why] : "", p.sure || p.leave.why === "ending" ? "" : t("If you say nothing, it comes at the end.")].filter(Boolean).join(" "))}</p>
        ${steer(p)}${deeds(p)}</section>`;
    },
    /** Why one follows another, in a line; and how it comes in. */
    reasons, way: (w) => WAY[w.why],
    /** The next one lies there: how it will go over, or how DJoyride would. */
    how: (p) => (p.sure ? t("Goes over {when}. {why}", { when: when(p), why: WAY[p.way.why] }) : WAY[p.way.why]),
    /** What makes one card another: with it, it is drawn anew. */
    key: (p) => (p ? [p.next.track.id, p.sure, p.aim, p.way.why, p.leave.at, p.play, p.held, p.keep, p.did?.[0]?.at].join("/") : ""),
    /** What DJoyride did, in a sentence. */
    deed,
    /** The plan as an answer: what comes next and how, or first of all why. */
    say(p, about) {
      const what = t("Next comes {title} by {composer}.", p.next.track), why = `${reasons(p.next.because)} ${FEEL[p.next.feel] ?? ""}`.trim();
      const cross = p.next.crosses ? t("This leaves {from} for {to}.", p.next.crosses) : "", how = `${where(p.leave)} ${WAY[p.way.why]}`;
      return (about === "why" ? [what, why, cross, how] : [what, how, cross]).filter(Boolean).join(" ");
    },
    title: (p) => cut(p.next.track.title),
    steer,
    /**
     * What DJoyride is doing, what it will do next and what after that, each with its reason: rows of [label, words].
     * `p` the plan, `doing` what its hand is on, `set` the set that is played, `plays` the record that is heard.
     */
    says({ p, doing, set, plays }) {
      const rows = set?.about ? [[t("Set"), `${set.name}. ${set.about}`]] : [], names = (l) => l.map((s) => cut(s.track.title)).join(COMMA);
      if (doing?.what === "over") rows.push([t("Now"), `${t("Going over to {title}.", { title: cut(doing.title) })} ${WAY[doing.why] ?? ""}${landed(doing)}`.trim()]);
      else if (doing) rows.push([t("Now"), TRICK[doing.why] ?? ""]);
      else if (plays) rows.push([t("Now"), p && p.play >= 0.4 ? t("{title} plays. DJoyride may do one thing to it, where the music asks for it.", { title: cut(plays.title) }) : t("{title} plays as it was made. Nothing is done to it.", { title: cut(plays.title) })]);
      if (p) rows.push([t("Next"), [t("{title} comes {when}.", { title: cut(p.next.track.title), when: when(p) }), where(p.leave), WAY[p.way.why], reasons(p.next.because), p.next.crosses ? t("This leaves {from} for {to}.", p.next.crosses) : ""].filter(Boolean).join(" ")]);
      const coming = p?.next.track.title ?? (doing?.what === "over" ? doing.title : ""), ahead = set ? set.stops.slice(set.stop + 1).filter((s, i) => i || s.track.title !== coming) : [];
      rows.push([t("Then"), ahead.length ? `${names(ahead.slice(0, 2))}${ahead.length > 2 ? ` ${t("and {n} more", { n: ahead.length - 2 })}` : ""}. ${t("Change the order under “Your set”.")}` : t("Whatever fits best: the same kind of music, in small steps. Say or tap if it should go elsewhere.")]);
      return rows;
    },
  };
};
