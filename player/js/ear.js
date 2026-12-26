// The ear: what somebody means, however they say it ("crank up the tension", "hol mich zum Refrain", "mach es lautr").
// What it hears is decided in @bitbaum/soundkit (plainly). Its numbers are a hundred kilobytes: they are fetched when
// somebody goes into one of the boxes. Until they are here, and where they cannot be had, the word lists read a sentence alone.
window.KlangyEar = function ear({ signal, sk, cat, lexicon }) {
  const BOXES = ".say-box, #ask, .sd-say, #mk-say";
  let hears = null, coming = null;
  function load() {
    return coming ??= import(new URL("js/vendor/ear.js", document.baseURI).href).then(({ EAR }) => {
      hears = sk.earFrom(EAR);
      // the first thing said takes three times as long as the ones after it: so it is one nobody waits for, with a slip in it
      (window.requestIdleCallback || setTimeout)(() => plainly("louderr"));
    }).catch(() => { coming = null; });
  }
  for (const type of ["focusin", "pointerdown"]) document.addEventListener(type, (e) => { if (e.target.closest?.(BOXES)) load(); }, { signal, passive: true });
  /** What was said, one thing after the other, in words that every part of the page knows: [{ words, lang, means }]. `means` is missing where it is as it was said. */
  function plainly(words, o = {}) {
    return hears ? sk.plainly(words, cat, { ear: hears, lang: LANG, lexicon: lexicon(words), ...o }) : [{ words, lang: LANG }];
  }
  return {
    plainly,
    /** The ear, if it is here in a moment: for a sentence that came by another way than a box. */
    ready: () => Promise.race([load(), new Promise((ok) => setTimeout(ok, 1500))]),
  };
};
