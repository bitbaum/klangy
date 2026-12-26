// The ear: what somebody means, however they say it ("crank up the tension", "hol mich zum Refrain", "mach es lautr").
// What it hears is decided in @bitbaum/soundkit (plainly). Its numbers are a hundred kilobytes: they are fetched when
// somebody goes into one of the boxes. Until they are here, and where they cannot be had, the word lists read a sentence alone.
window.KlangyEar = function ear({ signal, sk, cat, lexicon }) {
  const BOXES = ".say-box, #ask, .sd-say, #mk-say";
  let hears = null, coming = null;
  function load() {
    return coming ??= import(new URL("js/vendor/ear.js", document.baseURI).href).then(({ EAR }) => {
      hears = sk.earFrom(EAR);
      wakeUp([() => sk.endingIn("now", LANG), () => sk.stepsIn("loop", LANG), () => sk.aimOf("louder", cat, { lang: LANG, lexicon: lexicon("louder") }), () => plainly("louderr"), () => plainly("backwards,louder")]);
    }).catch(() => { coming = null; });
  }
  /** The first thing said takes twenty times as long as the ones after it: so these are things nobody waits for, one at a time, whenever there is nothing else to do. */
  function wakeUp([first, ...then]) {
    (window.requestIdleCallback || setTimeout)(() => { if (signal.aborted) return; first(); if (then.length) wakeUp(then); });
  }
  for (const type of ["focusin", "pointerdown"]) document.addEventListener(type, (e) => { if (e.target.closest?.(BOXES)) load(); }, { signal, passive: true });
  /** What was said, one thing after the other, in words that every part of the page knows: [{ words, lang, means }]. `means` is missing where it is as it was said. */
  function plainly(words, o = {}) { return sk.plainly(words, cat, { ear: hears, lang: LANG, lexicon: lexicon(words), ...o }); }
  return {
    plainly,
    /** "More", "too much", "the opposite" of a sentence that has changed a piece in Make: what to say to it now. */
    onward: (words, by, lang = LANG) => sk.sayOnward(words, by, { ear: hears, lang }),
    /** The ear, if it is here in a moment: for a sentence that came by another way than a box. */
    ready: () => Promise.race([load(), new Promise((ok) => setTimeout(ok, 1500))]),
  };
};
