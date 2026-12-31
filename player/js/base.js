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
// Words in a row, and the end of a sentence, as the language writes them: ", " and "." here, "、" and "。" in Japanese.
const COMMA = t(", "), STOP = t(".");

// The languages (tools/i18n/locales.json, written from the one list by scripts/languages.mjs; tools/i18n/build.py --check keeps the two equal). English is the root; every other
// language is a folder one level down whose page carries <base href="/">, so shared files are found from either.
const LOCALES = [["en","English"],["de","Deutsch"],["fr","Français"],["es","Español"],["pt","Português"],["ru","Русский"],["ja","日本語"],["zh","中文"]];

// A piece and a person have an address of their own: /piece/<id>, /by/<name>, in another language /de/piece/<id>. The desktop
// serves these files from the computer itself, and so will the phone apps: where only files have addresses it is ?piece=<id>.
const HOME = LANG === "en" ? "/" : `/${LANG}/`;
const OWN_PAGES = /^https?:$/.test(location.protocol) && !/^(127\.0\.0\.1|localhost)$/.test(location.hostname);
// On the web the address changes while the page stays (/ becomes /piece/<id>): without this, "audio/x.mp3" would
// then be looked for under /piece/. The pages made for a piece or a language already carry it.
// whoever has opened the player comes straight to it from then on, and not to the page that says what it is (lib/player.ts)
if (OWN_PAGES) document.cookie = "klangy_in=1; path=/; max-age=31536000; samesite=lax";
if (OWN_PAGES && !document.querySelector("base")) document.head.prepend(Object.assign(document.createElement("base"), { href: "/" }));
// where a link that somebody else opens leads to: from the desktop and the phone apps too, the web
const WEB = OWN_PAGES ? location.origin : "https://klangy.orangecat.ch";
/** Where a playlist that is sent to somebody opens: there the link reads "A playlist for you" where it is shown (lib/player.ts, GIVEN). */
const GIVEN = HOME + (OWN_PAGES ? "for/you" : "");
/** Where a room of people who listen together opens (lib/player.ts, TOGETHER). Which room is after "#": no server is asked for the page of one room. */
const TOGETHER = HOME + (OWN_PAGES ? "with/you" : "");
const pageOf = (kind, id) => HOME + (OWN_PAGES ? `${kind}/${id}` : `?${kind === "by" ? "artist" : kind}=${id}`);
/** The title of a piece, leading to its page. Somebody's own file has none: a page is for everybody. */
const pieceLink = (x, words = x.title) => (x.mine ? esc(words) : `<a href="${pageOf("piece", esc(x.id))}" data-go>${esc(words)}</a>`);
function pageAt(href) {
  const u = new URL(href, location.href), m = /\/(piece|by)\/([a-z0-9-]+)\/?$/.exec(u.pathname), at = (kind, name) => m?.[1] === kind ? m[2] : u.searchParams.get(name);
  return { piece: at("piece", "piece"), artist: at("by", "artist") };
}

// onPage(fn) runs fn with an AbortSignal that ends with the page: pass it to listeners on window and document.
/** An iPhone whose switch is on silent mutes sound a page makes itself, though not a file it plays. A mix and a made piece
    are music too. While this is on the phone refuses the microphone, so it is taken back before somebody speaks. */
const outLoud = (yes = true) => { try { if (navigator.audioSession) navigator.audioSession.type = yes ? "playback" : "auto"; } catch { /* an older browser */ } };
document.addEventListener("pointerdown", (e) => { if (e.target.closest?.('[class*="ck-"]')) outLoud(false); }, true);
/** Keyboards and controllers, as a browser hands them out (requestMIDIAccess), or null where none does. The desktop's window
    gives its page none; its own server hears them (bitbaum/tlonix, music/shell/music_keys.py) and says each message here. */
const midiAccess = OWN_PAGES ? navigator.requestMIDIAccess && (() => navigator.requestMIDIAccess()) : () => new Promise((ok, no) => {
  const wire = new EventSource("/midi"), access = { inputs: new Map(), onstatechange: null };
  wire.addEventListener("ports", (e) => {
    const was = access.inputs;
    access.inputs = new Map(JSON.parse(e.data).map((name) => [name, was.get(name) || { name, type: "input", state: "connected", onmidimessage: null }]));
    for (const [name, port] of access.inputs) if (!was.has(name)) access.onstatechange?.({ port });
    ok(access);
  });
  wire.onmessage = (e) => { const [name, ...data] = JSON.parse(e.data); access.inputs.get(name)?.onmidimessage?.({ data }); };
  wire.onerror = () => { if (wire.readyState === EventSource.CLOSED) navigator.requestMIDIAccess ? navigator.requestMIDIAccess().then(ok, no) : no(); };
});
/**
 * Heavy arithmetic in a thread of its own, so that nothing on the page stutters. Gives how something is asked of it; the answer
 * is null where it could not. After half a minute without a question the thread goes, and its memory with it.
 */
function helper(file) {
  let thread = null, n = 0, idle = 0;
  const waits = new Map(), answer = (k, out) => { waits.get(k)?.(out); waits.delete(k); if (!waits.size) idle = setTimeout(stop, 30000); };
  function stop() { clearTimeout(idle); thread?.terminate(); thread = null; for (const k of [...waits.keys()]) answer(k, null); }
  return (m, move = []) => {
    clearTimeout(idle);
    if (!thread) {
      thread = new Worker(new URL(file, document.baseURI), { type: "module" });
      thread.onmessage = ({ data }) => answer(data.n, data.error ? null : data.out ?? true);
      thread.onerror = stop;
    }
    return new Promise((ok) => { waits.set(++n, ok); thread.postMessage({ ...m, n }, move); });
  };
}
const page = { ctl: new AbortController() };
function onPage(fn) {
  try { fn(page.ctl.signal); } catch (e) { window.reportError?.(e); }
}
/** What of a piece decides whether another one can be heard with it. `drums`: how much of it they are, where they can be taken out of it. */
const asHeard = (sk, x, heard) => { const drums = x.parts ? (x.told?.drums ? x.sound?.drums ?? 0.5 : 0) : sk.beatIn(x.sound); return { heard, sings: x.vocals === true, ...(drums ? { drums } : {}) }; };
