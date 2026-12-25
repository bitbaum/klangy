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

// A piece and a person have an address of their own: /piece/<id>, /by/<name>, in another language /de/piece/<id>. The desktop
// serves these files from the computer itself, and so will the phone apps: where only files have addresses it is ?piece=<id>.
const HOME = LANG === "en" ? "/" : `/${LANG}/`;
const OWN_PAGES = /^https?:$/.test(location.protocol) && !/^(127\.0\.0\.1|localhost)$/.test(location.hostname);
// On the web the address changes while the page stays (/ becomes /piece/<id>): without this, "audio/x.mp3" would
// then be looked for under /piece/. The pages made for a piece or a language already carry it.
if (OWN_PAGES && !document.querySelector("base")) document.head.prepend(Object.assign(document.createElement("base"), { href: "/" }));
// where a link that somebody else opens leads to: from the desktop and the phone apps too, the web
const WEB = OWN_PAGES ? location.origin : "https://klangy.orangecat.ch";
const pageOf = (kind, id) => OWN_PAGES ? `${HOME}${kind}/${id}` : `?${kind === "by" ? "artist" : kind}=${id}`;
function pageAt(href) {
  const u = new URL(href, location.href), m = /\/(piece|by)\/([a-z0-9-]+)\/?$/.exec(u.pathname), at = (kind, name) => m?.[1] === kind ? m[2] : u.searchParams.get(name);
  return { piece: at("piece", "piece"), artist: at("by", "artist") };
}

// onPage(fn) runs fn with an AbortSignal that ends with the page: pass it to listeners on window and document.
/** An iPhone whose switch is on silent mutes sound a page makes itself, though not a file it plays. A mix and a made piece
    are music too. While this is on the phone refuses the microphone, so it is taken back before somebody speaks. */
const outLoud = (yes = true) => { try { if (navigator.audioSession) navigator.audioSession.type = yes ? "playback" : "auto"; } catch { /* an older browser */ } };
document.addEventListener("pointerdown", (e) => { if (e.target.closest?.('[class*="ck-"]')) outLoud(false); }, true);
const page = { ctl: new AbortController() };
function onPage(fn) {
  try { fn(page.ctl.signal); } catch (e) { window.reportError?.(e); }
}
