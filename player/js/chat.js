// The chat: one place to say anything to, on every page, and DJoyride does it. What a sentence means is decided in
// @bitbaum/soundkit; here it is handed to whatever carries it out: a set for a club (js/dj.js), who mixes, the records in
// Mix, Make, the player. What nobody here understands, and every question, a model reads on the web (/api/guide): it
// answers in words and may give orders, in the few kinds there are (ORDERS). The thread itself is @bitbaum/chatkit's (web/guide.tsx).
window.KlangyChat = function chat({ signal, sk, cat, own, rec, lexicon, hearing, odds, hidden, day, stage, asks, keep, open, now }) {
  const DONE = { auto: t("I mix. Touch anything, and it is yours again."), together: t("We mix together: I propose, you decide."), hand: t("You mix. I keep quiet until you ask.") };
  const length = (min) => (min >= 90 && min % 60 === 0 ? t("{n} hours", { n: min / 60 }) : t("{n} minutes", { n: min }));

  // ---- a set for a place and an hour
  /** Plans it. `take` counts "another one". Null where there is nothing. */
  function planned(words, { shape, minutes, take = 0 } = {}) {
    const brief = sk.nightIn(words, LANG) ?? { words }, form = shape ?? brief.shape;
    const night = sk.planNight(own.all(), brief.words, { matcher: rec.matcher, lexicon: lexicon(brief.words), odds: odds(), hidden: hidden(), day, take, ...(form && { shape: form }), ...(minutes && { minutes }) });
    return night && { ...night, asked: { words, shape: form, minutes }, take, name: words.trim().slice(0, 60) };
  }
  /** What there is to say about it: how long, how it goes, and where it is not quite what was asked for. */
  function about(night) {
    const own = night.stops.filter((s) => s.own).length, all = night.stops.length, min = Math.round(night.seconds / 300) * 5;
    return [
      t("{n} records, {time}.", { n: all, time: length(min) }), stage.sets.shape(night),
      own < all * 0.6 ? t("There is not enough here yet of exactly that: {n} of them are, the others come nearest and fit.", { n: own }) : "",
      t("Who mixes?"),
    ].filter(Boolean).join(" ");
  }
  const offered = (words, o) => { const night = planned(words, o); return night ? { answer: about(night), night } : null; };

  // ---- what a sentence is about
  /** Whether the pages know what to do with it, as far as can be told before it is done. */
  function known(words) {
    if (sk.commandIn(words, LANG) || sk.endingIn(words, LANG) !== null || sk.onwardIn(words, LANG) !== null) return true;
    if (sk.stepsIn(words, LANG).some((s) => s.move)) return true;
    const said = sk.readWish(words, cat, lexicon(words));
    if (!sk.isEmptyWish(said) && !said.unknown.length) return true;
    if (sk.readVersion(words, own.all(), { lang: LANG, styles: stage.styles(), loaded: !!now().heard })) return true;
    const change = now().page !== "listen" && sk.readSay(words, own.all(), { ...sk.saidIn(sk.langOf(words, LANG)), lexicon: lexicon(words), loaded: true });
    return !!change?.change && !change.unknown.length;
  }
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  /** What is heard now is the answer to most of what is said; it is told once it has changed, or after a moment. */
  async function heardAfter(was, more = "") {
    for (let i = 0; i < 12 && !signal.aborted; i++) { const x = now().heard; if (x && x !== was) return [more, t("Now playing: {title}, {composer}.", x)].filter(Boolean).join(" "); await wait(250); }
    return more || t("Done.");
  }
  /** Lets the page do it that is open, as if it had been written there. */
  async function onPage(words) {
    const { heard, page, mixing, making } = now();
    if (page === "make" && making) { asks.change({ words }); return t("Done."); }
    const { absent, minutes } = sk.readWish(words, cat, lexicon(words)), none = absent?.length ? t("There is no {what} here yet. This comes nearest.", { what: absent.join(COMMA) }) : "";
    if (page === "decks" || (mixing && !minutes)) return heardAfter(heard, await stage.say(words));
    asks.play({ words });
    return heardAfter(heard, none);
  }

  // ---- orders, from a model: each has words the rest of DJoyride knows, in plain English
  const ORDERS = {
    set: ({ words, minutes, shape }) => offered(words, { minutes, shape }),
    play: async ({ words }) => { const was = now().heard; asks.play({ words }); return { answer: await heardAfter(was) }; },
    mix: async ({ words }) => { const was = now().heard; return { answer: await heardAfter(was, await stage.say(words)) }; },
    make: ({ words }) => { asks.make({ words }); return {}; },
    change: ({ words }) => { asks.change({ words }); return {}; },
    who: ({ to }) => { mode(to); return {}; },
    stop: () => { asks.pause(); return {}; },
    open: ({ to }) => { open(to); return {}; },
  };
  function mode(to) { if (now().page !== "decks") open("decks"); stage.booth.engine().catch(() => {}); stage.booth.dj.setMode(to); }

  return {
    /** The words the music is sorted by. */
    words: [...cat.genres, ...(cat.vibes || []), ...cat.moods],
    /** Does what was said, and says what it did: { answer, night? }. Null where a model has to read it. */
    async say(said) {
      const words = sk.plainlyPut(said, LANG), dj = stage.booth.dj;
      // "let DJoyride mix": the word lists in @bitbaum/soundkit know the app by its former name
      const who = sk.whoMixes(words.replace(/\bdj ?oyride\b/gi, "klangy"), LANG);
      if (who) { mode(who); return { answer: DONE[who] }; }
      if (sk.isYes(words, LANG) && dj.plan()) { const { next } = dj.plan(); dj.take(); return { answer: t("{title} comes next.", next.track) }; }
      // everything, not only the record it would be said to
      if (sk.commandIn(words, LANG) === "stop") { asks.pause(); return { answer: t("Done.") }; }
      // about its own mixing it answers from the plan itself: that is what really happens, and no model has to guess
      const about = sk.asksDj(said, LANG), told = about && stage.told(about);
      if (told) return { answer: told };
      if (sk.isQuestion(said, LANG) && !sk.commandIn(words, LANG)) return null;
      if (sk.nightIn(words, LANG)) return offered(words);
      await hearing.ready();
      return known(words) ? { answer: await onPage(words) } : null;
    },
    /** A set of one kind of music, begun at once and mixed by DJoyride: what one tap in an empty Mix asks for. */
    startSet(kind, minutes = 45) {
      const night = planned(kind, { minutes });
      if (!night) return false;
      // only what is of that kind: a techno set that is filled up with dubstep is not what was asked for. When it is
      // through, DJoyride goes on by itself and says where it goes. Where there is too little of exactly that, the
      // nearest is played, and it is said.
      const exact = night.stops.filter((s) => s.own !== false).map(({ at, ...s }) => s), enough = exact.length >= 4;
      // and one kind of music it is: where what was found is of many kinds (a word that nothing here answers to),
      // the largest group that belongs together is played, and that is said too
      const found = enough ? exact : night.stops, kinds = new Set(found.map((x) => (x.track.genres || [])[0])).size;
      const first = (x) => (x.track.genres || [])[0], most = [...new Set(found.map(first))].map((g) => found.filter((x) => first(x) === g)).sort((a, b) => b.length - a.length)[0] ?? [];
      const group = kinds > 2 ? found.filter((x) => most.includes(x) || most.every((m) => !sk.crossing(m.track, x.track))) : found;
      const narrowed = group.length >= 4 && group.length < found.length, stops = narrowed ? group : found, seconds = stops.reduce((n, s) => n + (s.stays ?? s.track.seconds), 0);
      const about = [t("{n} records, {time}.", { n: stops.length, time: length(Math.max(5, Math.round(seconds / 300) * 5)) }), narrowed ? t("Nothing here is exactly that. This is the nearest that stays one kind of music.") : enough ? "" : t("There is not enough here yet of exactly that: {n} of them are, the others come nearest and fit.", { n: exact.length })].filter(Boolean).join(" ");
      stage.playNight(stops, "auto", night.name, { open: true, about });
      return true;
    },
    /** "An hour-long DJ set for a club", said in the box on Listen: it begins at once. True where that was it. */
    begin(words) {
      const night = sk.nightIn(words, LANG) && planned(words);
      if (night) stage.playNight(night.stops, "auto", night.name);
      return !!night;
    },
    /** No model answered: what was said is done as well as it is understood here, or null. */
    async anyway(said) {
      const words = sk.plainlyPut(said, LANG);
      return sk.isQuestion(said, LANG) || sk.isEmptyWish(sk.readWish(words, cat, lexicon(words))) ? null : { answer: await onPage(words) };
    },
    /** What a model ordered, one after the other. What it said stands before what came of it. */
    async carryOut(orders, answer) {
      let night;
      for (const order of orders) {
        const came = await ORDERS[order.act]?.(order);
        if (came?.night) { night = came.night; answer = [answer, came.answer].filter(Boolean).join(" "); }
      }
      return { answer, ...(night && { night }) };
    },
    /** A set in its place under an answer; what is pressed on it is done. `act` gives the thread another answer. */
    draw(host, night, act) {
      host.innerHTML = stage.sets.html(night, night.open ? { open: true } : {});
      host.onclick = (e) => {
        const what = e.target.closest("[data-night]")?.dataset.night;
        if (!what) return;
        if (what === "all") { night.open = true; host.innerHTML = stage.sets.html(night, { open: true }); }
        else if (what === "another") { const next = offered(night.asked.words, { ...night.asked, take: night.take + 1 }); if (next) act(next); }
        else if (what === "keep") { keep(night.name, night.stops.map((s) => s.track.id)); e.target.closest("button").disabled = true; }
        else { stage.playNight(night.stops, what, night.name); act(null); }
      };
    },
  };
};
