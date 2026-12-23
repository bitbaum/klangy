// What every script of the player shares: short names, the words' formatter, and onPage.
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);

// Words a script writes go through t(). On a page in another language, <locale>/messages.js has set self.MSG
// (English -> translation; tools/i18n/build.py writes it from i18n/<locale>.json). t() is @bitbaum/langkit's formatter:
// {name}, plurals, select and numbers, e.g. t("{n, plural, one {# try} other {# tries}}", { n }).
const LANG = document.documentElement.lang || "en";
const t = langkit.createFormatter({ locale: LANG, messages: self.MSG });

// The languages (i18n/locales.json; tools/i18n/build.py --check keeps the two equal). English is the root; every other
// language is a folder one level down whose page carries <base href="/">, so shared files are found from either.
const LOCALES = [["en","English"],["de","Deutsch"],["fr","Français"],["es","Español"],["pt-BR","Português"]];

// onPage(fn) runs fn with an AbortSignal that ends with the page: pass it to listeners on window and document.
const page = { ctl: new AbortController() };
function onPage(fn) {
  try { fn(page.ctl.signal); } catch (e) { window.reportError?.(e); }
}
