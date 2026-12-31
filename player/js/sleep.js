// When the music is to end: "stop in 20 minutes", "play until midnight", "stop after this one". No button asks for it, since
// hardly anybody looks for one: it is said to whatever plays, and where somebody wants to fall asleep it is offered. It is
// written where the music is, on Listen, in Mix and in Make, and a press on it lets the music go on. What a sentence means is
// @bitbaum/soundkit's (endingIn).
window.KlangySleep = function sleep({ signal, sk, P, mix, own }) {
  const SOFT = 20; // seconds it takes to fall silent
  const NIGHT = 45; // minutes music to fall asleep to plays, where nobody says another time
  const LOW = 0.4; // and this much of its loudness is left of it by then
  let at = 0, last = false; // a moment of the clock, or after this one
  let sleepy = false; // somebody asked for music to fall asleep to
  let back = null; // takes back that it is falling silent
  let night = null; // { from, loud }: it gets quieter from then on, and was so loud
  const sounding = () => P.playing() || mix().sounding() || own().playing();
  const time = (ms) => new Intl.DateTimeFormat(LANG, { hour: "numeric", minute: "2-digit" }).format(ms);
  function paint() {
    const on = !!at || last, says = at ? t("Stops at {time}", { time: time(at) }) : last ? t("Stops after this one") : t("Stop in {n} minutes", { n: sk.SLEEPY });
    for (const b of $$(".ends")) {
      b.hidden = !on && !b.dataset.always && !(sleepy && b.dataset.offer && sounding());
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", String(on));
      if (b.dataset.says === says) continue;
      b.dataset.says = says; b.title = says;
      b.innerHTML = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7z"/></svg><span>${esc(says)}</span>${on ? `<b aria-hidden="true">${esc(at ? time(at) : t("Last one"))}</b>` : ""}`;
    }
  }
  /** As loud as it was before the night. */
  function loud() { if (night) P.setVolume(night.loud); night = null; }
  function set(o = {}) {
    back?.(); back = null;
    if (!o.night) loud();
    at = o.at ?? 0; last = !!o.last;
    P.stopAfter(last && P.playing());
    if (last && mix().sounding()) mix().booth.setPilot(false); // the record that is on plays to its end, and none comes after it
    paint();
  }
  /** Softly silent: whatever plays, all of it. */
  function end() {
    at = 0; last = false; sleepy = false;
    const was = P.playing(), hush = mix().sounding() ? mix().booth.hush(SOFT) : null;
    if (was) P.pause(SOFT * 1000);
    own().pause();
    back = () => { hush?.(); if (was) P.play(); };
    setTimeout(() => { back = null; loud(); }, SOFT * 1000);
    paint();
  }
  // so slowly that nobody hears it happen
  const lower = setInterval(() => { if (night && at && P.playing()) P.setVolume(night.loud * (1 - (1 - LOW) * Math.min(1, (Date.now() - night.from) / (at - night.from)))); }, 15000);
  signal.addEventListener("abort", () => { clearInterval(lower); loud(); });
  const look = setInterval(() => { if (at && Date.now() >= at - SOFT * 1000) end(); else if (last && !sounding()) set(); else if (sleepy) paint(); }, 1000);
  signal.addEventListener("abort", () => clearInterval(look));
  document.addEventListener("click", (e) => { if (e.target.closest?.(".ends")) set(at || last ? {} : { at: Date.now() + sk.SLEEPY * 60000 }); }, { signal });
  P.subscribe((e) => { if (e !== "time" && last && P.playing() && !P.stopsAfter()) { last = false; paint(); } }); // another piece was chosen
  paint();
  return {
    /** What plays now is to fall asleep to: nobody listens for it, so it says nothing about their taste. */
    asleep: () => sleepy,
    /** True where the sentence was only about the end. In the quiet "until I fall asleep" is a wish for something to fall asleep to as well. */
    take(words, lang = LANG) {
      const e = sk.endingIn(words, lang);
      if (e === null) return false;
      const on = sounding();
      if (e === "never") { if (!at && !last && !back) return on; set(); return true; }
      if (e === "piece") { if (on) set({ last: true }); return on; }
      set({ at: Date.now() + e * 60000 });
      return on;
    },
    /**
     * A set was asked for. One to fall asleep to gets slowly quieter and stops by itself: where it stops is written beside
     * it, and a press lets it play on. Any other ends that again.
     */
    wish(w) {
      const was = sleepy; sleepy = !!w && sk.isForSleep(w);
      if (sleepy && !at && !last) { night = { from: Date.now(), loud: P.volume() }; set({ at: Date.now() + (w.minutes ?? NIGHT) * 60000, night: true }); }
      else if (was && !sleepy && night) set();
      else paint();
    },
  };
};
