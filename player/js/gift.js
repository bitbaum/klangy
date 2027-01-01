// A playlist given to somebody. Whoever sends it says for whom it is, a few words and from whom; these ride in the part of
// the link after "#", which no server is ever sent (soundkit's dedicationToHash), so what one person writes to another is
// in nobody's logs. Whoever opens the link is met by those words and one button before anything else of DJoyride.
// js/music-page.js makes it; js/library.js calls open() when a link brings a set.
window.KlangyGift = function gift({ signal, sk, P, byId, minutes, lists }) {
  const on = (el, type, fn, o) => el.addEventListener(type, fn, { signal, ...o });
  const local = (() => { try { return localStorage; } catch { return null; } })();
  const C = window.KlangyCover, FROM = "klangy:gift-from";
  const form = $("#mgive"), page = $("#gift"), opener = $("#mset-send");
  const mine = (id) => id.startsWith("own:"); // nobody else has somebody's own files

  // ---- sending
  // where the device has a sheet for sending, that is the first button and copying the second; elsewhere copying is all there is
  const sheet = !!navigator.share;
  const copyToo = sheet ? `<button type="button" class="btn small" id="mgive-copy">${esc(t("Copy the link"))}</button>` : "";
  form.innerHTML = `<label for="mgive-to">${esc(t("For"))}</label><input id="mgive-to" type="text" maxlength="40" autocomplete="off" placeholder="${esc(t("a name"))}">
    <label for="mgive-note">${esc(t("A few words"))}</label><textarea id="mgive-note" maxlength="280" rows="3" placeholder="${esc(t("Thank you for what you wrote."))}"></textarea>
    <label for="mgive-from">${esc(t("From"))}</label><input id="mgive-from" type="text" maxlength="40" autocomplete="given-name" placeholder="${esc(t("your name"))}">
    <p class="mset-note">${esc(t("Your words travel in the link itself. DJoyride does not keep them."))}</p>
    <div class="mstage-actions"><button type="submit" class="btn small primary">${esc(sheet ? t("Send") : t("Copy the link"))}</button>${copyToo}<button type="button" class="btn small quiet" id="mgive-not">${esc(t("Not now"))}</button></div>
    <input class="mgive-link" id="mgive-link" type="text" readonly hidden aria-label="${esc(t("The link"))}">
    <p class="mset-note" id="mgive-say" aria-live="polite"></p>`;
  const f = { to: $("#mgive-to"), note: $("#mgive-note"), from: $("#mgive-from"), link: $("#mgive-link"), say: $("#mgive-say") };
  const say = (words) => { f.say.textContent = words; };
  const shut = () => { form.hidden = true; opener.setAttribute("aria-expanded", "false"); };
  /** The link for the set that lies on the table, with the words that are written; null where nothing of it can be sent. */
  function link() {
    const set = lists.now(), ids = set ? set.ids.filter((id) => !mine(id)) : [];
    if (!ids.length) return null;
    const u = new URL(GIVEN, WEB);
    u.search = sk.setToParams({ name: "", ids });
    u.hash = sk.dedicationToHash({ to: f.to.value, note: f.note.value, from: f.from.value });
    return { href: u.href, left: set.ids.length - ids.length };
  }
  const leftOut = (n) => (n ? ` ${n === 1 ? t("One file of your own stays here: nobody else has it.") : t("{n} files of your own stay here: nobody else has them.", { n })}` : "");
  async function copy(l) {
    try { await navigator.clipboard.writeText(l.href); f.link.hidden = true; say(t("The link is copied. Paste it into a message.") + leftOut(l.left)); }
    catch { f.link.hidden = false; f.link.value = l.href; f.link.focus(); f.link.select(); say(t("Copy this link and send it.") + leftOut(l.left)); }
  }
  async function send(byHand) {
    const l = link();
    if (!l) return say(t("There is nothing in it that can be sent."));
    try { local?.setItem(FROM, f.from.value.trim()); } catch { /* a full or closed store: the name is typed again next time */ }
    if (byHand || !sheet) return copy(l);
    const to = f.to.value.trim();
    try { await navigator.share({ title: t("A playlist for you"), text: to ? t("{to}, I made you a playlist.", { to }) : t("I made you a playlist."), url: l.href }); say(t("Sent.") + leftOut(l.left)); }
    catch (e) { if (e?.name !== "AbortError") await copy(l); } // whoever closes the sheet has not sent it, and is told nothing
  }
  on(opener, "click", () => {
    if (!form.hidden) return shut();
    form.hidden = false; opener.setAttribute("aria-expanded", "true"); f.link.hidden = true; say("");
    if (!f.from.value) f.from.value = local?.getItem(FROM) ?? "";
    if (!f.to.value) f.to.value = lists.now()?.to ?? ""; // it was made for somebody: their name is known
    f.to.focus();
  });
  on(form, "submit", (e) => { e.preventDefault(); void send(false); });
  on(form, "click", (e) => { if (e.target.closest("#mgive-copy")) void send(true); else if (e.target.closest("#mgive-not")) { shut(); opener.focus(); } });

  // ---- receiving
  let before = null;
  function close() {
    if (page.hidden) return;
    page.hidden = true; page.innerHTML = ""; document.documentElement.classList.remove("gifted");
    $("#mset").scrollIntoView({ block: "start" });
    (before?.isConnected ? before : $("#mset-play")).focus({ preventScroll: true });
  }
  /** The words that came with the link, each empty where it was not said. */
  const words = () => sk.dedicationFromHash(location.hash) ?? { to: "", from: "", note: "" };
  /** What a set that came by a link is called here. */
  const nameOf = () => { const { from } = words(); return from ? t("From {from}", { from }) : t("A set for you"); };
  let then = null, else_ = null;
  /**
   * A page over everything that meets whoever opened a link: the covers of `list`, a title, words, and one button `go`
   * that does `then`. Also for js/together.js, where the link leads into a room. `see`: a second, quiet way in; none where empty.
   */
  function greet({ list, title, note = "", from = "", line = "", go, see = t("See the pieces"), then: does = null, other = "", or = null }) {
    before = document.activeElement; then = does; else_ = or;
    page.style.cssText = list[0] ? C.vars(list[0]) : "";
    const second = (other ? `<button type="button" class="btn" id="gift-other">${esc(other)}</button>` : "") + (see ? `<button type="button" class="btn quiet" id="gift-see">${esc(see)}</button>` : "");
    page.innerHTML = `<div class="gift-in">
      <div class="gift-covers" aria-hidden="true">${list.slice(0, 4).map((x) => C.html(x)).join("")}</div>
      <h2 class="gift-title" id="gift-title">${esc(title)}</h2>
      ${note ? `<blockquote class="gift-note">${esc(note)}</blockquote>` : ""}
      ${from ? `<p class="gift-from">${esc(from)}</p>` : ""}
      ${line ? `<p class="gift-n">${esc(line)}</p>` : ""}
      <div class="gift-acts"><button type="button" class="btn primary" id="gift-play">${esc(go)}</button>${second}</div>
      <p class="gift-foot">${esc(t("On DJoyride. Nothing to install, no account."))}</p>
    </div>`;
    page.hidden = false; document.documentElement.classList.add("gifted");
    $("#gift-play").focus({ preventScroll: true });
  }
  /** Meets whoever opened a link with the set `ids` in it. False where none of it is here. */
  function open(ids) {
    const list = ids.map((id) => byId.get(id)).filter(Boolean);
    if (!list.length) return false;
    const w = words();
    greet({
      list, title: w.to ? t("For {to}", { to: w.to }) : t("A playlist for you"), note: w.note, from: w.from ? t("from {from}", { from: w.from }) : "",
      line: t("{n} pieces, {min} minutes.", { n: list.length, min: minutes(list) }), go: t("Play it"),
      then: () => { const all = lists.now()?.ids; if (all?.length) P.setList(all); },
    });
    return true;
  }
  on(page, "click", (e) => {
    if (e.target.closest("#gift-play")) { const does = then; close(); does?.(); } // inside the press: a phone starts sound only there
    else if (e.target.closest("#gift-other")) { const does = else_; close(); does?.(); }
    else if (e.target.closest("#gift-see")) close();
  });
  on(document, "keydown", (e) => { if (e.key === "Escape" && !page.hidden) close(); });
  return { open, close, nameOf, greet };
};
