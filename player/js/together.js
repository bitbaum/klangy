// Listening together: people in different places hear the same piece at the same moment.
// What a room is and where its music is, soundkit decides (together.ts). The server keeps the newest of it and tells
// everybody who listens (lib/room.ts). Here: starting a room, joining one, and keeping this player where the room is.
// Anybody in a room may pause, skip or put something else on, as in a room with one record player.
// Who is in it may give a name and say a few words to the others: the server passes them on and keeps none of them.
window.KlangyTogether = function together({ signal, sk, P, byId, lists, open, gift }) {
  const on = (el, ev, fn) => el.addEventListener(ev, fn, { signal });
  const opener = $("#mset-with"), panel = $("#mwith"), tab = $("#with-tab");
  if (!opener || !panel || !tab) return { arrive: async () => false, name: () => "" };
  let local = null; try { local = window.localStorage; } catch {}
  const ME = "klangy:gift-from"; // the name somebody signs with: the same as under a playlist they send
  const ROOM = /^[a-z0-9]{16,32}$/, WITHIN = 0.6, LOOK = 4000, CLOCK = 5 * 60_000, LINES = 8, SHOWN = 6000, NAMED = 3;
  // A name comes out of a link, so it is looked at where the address is made: nothing but a room's name ever gets into one.
  const at = (name) => (ROOM.test(name) ? `/api/room/${encodeURIComponent(name)}` : "/api/room/none");
  /** A new room's name: 16 bytes by chance, written as 32 letters and digits. Nobody can guess it. */
  const newName = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
  const mineOnly = (id) => id.startsWith("own:"); // somebody's own files: nobody else has them
  const lengthOf = (id) => byId.get(id)?.seconds ?? 0;
  const timeOf = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s)) % 60).padStart(2, "0")}`;

  // ---- the room this player is in: its name (empty: none), what it agrees on, and how far this clock is from the shared one
  // (set: that has been measured; before it has, nobody is moved by a clock that may be wrong)
  let name = "", room = null, rev = 0, fresh = true, apart = 0, set = false, here = 1, stream = null, raw = null, quiet = false, soon = 0, looking = 0, clocking = 0, again = 0;
  // ---- the people in it: this listener's seat (known to the server and here only), the name the server has for it,
  // the names of all who gave one, the last few things said or done, and whether something this listener did is on its way
  let seat = "", named = "", names = [], lines = [], busy = false, unsent = false, held = null, showing = 0;
  const shared = () => Date.now() + apart;
  const mine = () => ({ id: P.track()?.id ?? "", position: P.position(), playing: P.playing() });
  /** Does to this player what the room asks, without that counting as something this listener did. */
  const quietly = (fn) => { quiet = true; try { fn(); } finally { quiet = false; } };

  /** The pieces of the room are this player's list, and the list that is shown. */
  function lined() {
    if (P.list().join() !== room.ids.join()) quietly(() => raw.setList(room.ids, false));
    if (lists.now()?.ids.join() !== room.ids.join()) lists.show({ name: t("Together"), ids: [...room.ids] }, false, true);
  }
  /** Brings this player to where the room is. `sure`: also while it is still fetching. */
  function follow(sure = false) {
    if (!name || !room || !set) return;
    const where = sk.whereabouts(room, lengthOf, shared());
    if (!where) return;
    if (where.over) { if (P.playing()) quietly(() => raw.pause()); return; }
    if (P.waiting() && !sure) return; // nothing to measure yet
    const todo = sk.catchUp(where, mine(), WITHIN);
    quietly(() => {
      if (todo?.pick) raw.pick(todo.pick); // it starts by itself
      if (todo?.seek !== undefined) raw.seek(todo.seek);
      if (todo && (todo.play ?? (todo.pick ? where.playing : undefined)) === false) raw.pause();
      else if (todo?.play) void raw.play();
      raw.stopAfter(where.next === null); // after the room's last piece it is quiet here as well, not something by chance
    });
  }
  /** What somebody else did to the music, in a sentence: "Anna put on Candlepower." Nothing where nothing was done that is heard. */
  function did(was, next, by, at) {
    const a = sk.whereabouts(was, lengthOf, at), b = sk.whereabouts(next, lengthOf, at);
    if (!b || b.over) return "";
    const who = by || t("Somebody"), title = byId.get(b.id)?.title ?? "";
    if (!a || a.over || a.id !== b.id) return title ? t("{who} put on {title}.", { who, title }) : "";
    if (a.playing !== b.playing) return b.playing ? t("{who} pressed play.", { who }) : t("{who} paused.", { who });
    return Math.abs(a.position - b.position) > 3 ? t("{who} jumped to {time}.", { who, time: timeOf(b.position) }) : "";
  }
  /** What the server tells: the room as it is now, who made it so, and who listens. */
  function hear(told) {
    here = Math.max(1, told.here); names = Array.isArray(told.names) ? told.names.filter((n) => typeof n === "string") : [];
    // while something this listener did is on its way, what the room says waits: it may be older than that, and must not undo it
    if ((busy || unsent) && told.room) { held = told; paint(); return; }
    if (told.room && (fresh || told.rev > rev)) {
      if (!fresh && !busy && room) note({ did: did(room, told.room, typeof told.by === "string" ? told.by : "", told.now) });
      fresh = false; rev = told.rev; room = told.room; lined(); follow(true);
    }
    else if (!told.room && room) { fresh = true; if (settle()) void send(); } // the server forgot the room (it was started anew): this listener still knows it
    paint();
  }
  const sent = (body, method = "PUT") => fetch(at(name), { method, headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, seat }) });
  /**
   * This listener did something: what they hear now is the room from now. For them it is so in the same moment, before
   * anything is sent, so that nothing brings their player back to where the room was. False where it is nothing for the room.
   */
  function settle() {
    if (!name) return false;
    const m = mine();
    if (!m.id) return false;
    if (mineOnly(m.id)) { say(t("Your own files stay with you: the others do not hear this one.")); return false; }
    const list = P.list().filter((id) => !mineOnly(id));
    room = sk.roomOf(list.includes(m.id) ? list : (room?.ids ?? []), m, shared(), room?.at ?? -1);
    unsent = true;
    return true;
  }
  /** Tells the room what was settled. */
  async function send() {
    if (!name || !unsent) return;
    lined();
    if (busy) return; // one at a time, in the order it was done: a press that is held up on its way must not arrive after the one that followed it
    busy = true;
    const into = name;
    try {
      while (unsent && name === into) {
        unsent = false;
        // with the moment it was done: it may have waited for the one before, and it takes its time on the way
        const going = room;
        const r = await sent({ ids: going.ids, at: going.at, from: going.from, since: going.since, playing: going.playing });
        if (!r.ok) throw new Error(String(r.status));
        const told = await r.json();
        if (name !== into) break; // this listener left meanwhile: the answer is about a room they are no longer in
        here = Math.max(1, told.here); fresh = false;
        // the answer is the newest there is: what the room said meanwhile was held back. Its number counts whatever it is: a server started anew counts from one again
        if (!unsent && told.room) { rev = told.rev; room = told.room; }
        say("");
      }
    } catch { unsent = false; say(t("The room could not be reached. What you do is not heard by the others for now.")); }
    busy = false;
    // what the room said meanwhile: it counts where it is newer than what this listener did
    const waited = held; held = null;
    if (name !== into) { if (unsent && name) void send(); return; }
    if (waited) hear(waited); else paint();
  }
  /** Tells the room what this listener is called (or that they have no name any more). */
  async function hello() {
    const who = f.from.value.trim().slice(0, 40);
    if (!name || !seat || who === named) return;
    try { if (who) local?.setItem(ME, who); } catch {}
    try { if ((await sent({ name: who }, "POST")).ok) { named = who; paint(); } } catch {}
  }
  /** Says a few words to the others. */
  async function speak(words) {
    if (!name || !seat || !words) return;
    note({ from: t("You"), words });
    let ok = false;
    try { ok = (await sent({ words }, "POST")).ok; } catch {}
    say(ok ? "" : t("That did not reach the others. Try again in a moment."));
  }
  const said = () => { if (quiet || !settle()) return; clearTimeout(soon); soon = setTimeout(() => void send(), 120); };

  // ---- this player, while it is in a room: whatever is done to it is said to the room
  const ACTS = ["play", "pause", "toggle", "next", "previous", "pick", "seek", "setList", "surprise"];
  function take() {
    raw = { stopAfter: P.stopAfter };
    for (const k of ACTS) { const was = P[k]; raw[k] = was; P[k] = (...a) => { const r = was(...a); said(); return r; }; }
  }
  function give() { if (!raw) return; for (const k of ACTS) P[k] = raw[k]; raw = null; }

  /** Sets this clock by the server's: of three answers, the one that came back quickest. */
  async function setClock() {
    let best = Infinity;
    for (let k = 0; k < 3 && name; k++) {
      try {
        const asked = Date.now(), r = await fetch(at(name), { cache: "no-store" }), told = await r.json(), back = Date.now();
        if (r.ok && back - asked < best) { best = back - asked; apart = sk.clockApart(asked, told.now, back); set = true; }
      } catch {}
    }
    return set;
  }
  function listen() {
    stream?.close();
    stream = new EventSource(`${at(name)}?live=1`);
    stream.onopen = () => { fresh = true; };
    stream.onmessage = (e) => { try { hear(JSON.parse(e.data)); } catch {} };
    // each connection has a seat of its own: with it this listener is named, and speaks
    stream.addEventListener("seat", (e) => { try { seat = String(JSON.parse(e.data)); named = ""; void hello(); } catch {} });
    stream.addEventListener("said", (e) => { try { const { from, words } = JSON.parse(e.data).said; if (typeof words === "string" && words) note({ from: (typeof from === "string" && from) || t("Somebody"), words }); } catch {} });
    // a connection that broke comes back by itself; one that was refused does not, so it is asked for again later
    stream.onerror = () => { if (stream?.readyState === 2 && name) { clearTimeout(again); again = setTimeout(listen, 15_000); } };
  }
  function enter(as) {
    name = as; rev = 0; fresh = true; here = 1;
    take();
    looking = setInterval(follow, LOOK);
    clocking = setInterval(() => void setClock(), CLOCK);
    document.documentElement.classList.add("together");
  }
  function leave() {
    stream?.close(); stream = null;
    for (const id of [soon, again, showing]) clearTimeout(id);
    for (const id of [looking, clocking]) clearInterval(id);
    seat = ""; named = ""; names = []; lines = []; unsent = false; held = null; tab.classList.remove("word");
    if (raw) quietly(() => raw.stopAfter(false));
    give();
    name = ""; room = null; set = false;
    document.documentElement.classList.remove("together");
    if (/^#with\b/.test(location.hash)) history.replaceState(history.state, "", location.pathname + location.search);
    panel.hidden = true; opener.setAttribute("aria-expanded", "false");
    paint();
  }
  /** A room of what is in the list that is shown, from where this player is. */
  async function start() {
    const ids = (lists.now()?.ids ?? []).filter((id) => !mineOnly(id));
    if (!ids.length) return false;
    if (!ids.includes(P.track()?.id) || !P.playing()) P.setList(ids); // the room begins with its music playing
    enter(newName());
    await setClock();
    if (settle()) await send();
    listen();
    return true;
  }
  /** Into a room that is there, as it was `told` a moment ago. All of it at once: a phone starts sound only inside the press that asked for it. */
  function join(as, told) {
    enter(as);
    room = told.room; lined(); follow(true);
    listen();
    void setClock();
  }

  // ---- what is seen of it: the button under a playlist, the panel with the link, and a sign on the player while it lasts
  const f = {};
  /** Who else is here: by name where they gave one, by their number where not. */
  function HERE() {
    if (here <= 1) return t("Nobody else is here yet.");
    const others = [...names], me = named ? others.indexOf(named) : -1;
    if (me >= 0) others.splice(me, 1);
    const shown = others.slice(0, NAMED), rest = here - 1 - shown.length;
    if (!shown.length) return here === 2 ? t("One other is listening.") : t("{n} others are listening.", { n: here - 1 });
    return rest > 0 ? t("Here with you: {names} and {n} more.", { names: shown.join(COMMA), n: rest }) : t("Here with you: {names}.", { names: shown.join(COMMA) });
  }
  /** One more line of what was said or done: in the panel, and for a moment on the sign over the player. */
  function note(line) {
    const text = line.did ?? `${line.from}: ${line.words}`;
    if (!text) return;
    lines = [...lines, line].slice(-LINES);
    // what others wrote is put in as text, never as markup
    f.words.replaceChildren(...lines.map((l) => {
      const li = document.createElement("li"), who = document.createElement("b");
      if (l.did) { li.className = "did"; li.textContent = l.did; } else { who.textContent = l.from; li.append(who, ` ${l.words}`); }
      return li;
    }));
    f.words.hidden = false; f.words.scrollTop = f.words.scrollHeight;
    if (line.from === t("You")) return; // what this listener said themselves is not news to them
    tab.textContent = text; tab.classList.add("word");
    clearTimeout(showing); showing = setTimeout(() => { tab.classList.remove("word"); paint(); }, SHOWN);
  }
  function build() {
    const sheet = !!navigator.share;
    const copyToo = sheet ? `<button type="button" class="btn small" id="mwith-copy">${esc(t("Copy the link"))}</button>` : "";
    panel.innerHTML = `<p class="mwith-title">${esc(t("You are listening together."))}</p>
      <p class="mwith-here" id="mwith-here" role="status"></p>
      <p class="mset-note" id="mwith-how">${esc(t("Whoever opens the link hears what you hear, at the same moment. Anyone in the room can pause, skip or put something else on."))}</p>
      <ul class="mwith-words" id="mwith-words" role="log" aria-live="polite" hidden></ul>
      <form class="mwith-talk" id="mwith-talk" hidden><input type="text" id="mwith-word" maxlength="200" autocomplete="off" enterkeyhint="send" aria-label="${esc(t("Say something to the room"))}" placeholder="${esc(t("Say something to the room"))}"><button type="submit" class="btn small">${esc(t("Say"))}</button></form>
      <label for="mwith-from">${esc(t("Your name, if you like"))}</label><input id="mwith-from" type="text" maxlength="40" autocomplete="off">
      <div class="mstage-actions"><button type="button" class="btn small primary" id="mwith-send">${esc(sheet ? t("Send the link") : t("Copy the link"))}</button>${copyToo}<button type="button" class="btn small quiet" id="mwith-leave">${esc(t("Leave the room"))}</button></div>
      <input type="text" id="mwith-link" readonly hidden aria-label="${esc(t("The link"))}">
      <p class="mset-note" id="mwith-say" role="status"></p>`;
    Object.assign(f, { here: $("#mwith-here"), from: $("#mwith-from"), link: $("#mwith-link"), say: $("#mwith-say"), how: $("#mwith-how"), words: $("#mwith-words"), talk: $("#mwith-talk"), word: $("#mwith-word") });
    f.from.value = local?.getItem(ME) ?? "";
    window.KlangySay?.add(f.word); // on the web it can be spoken
  }
  build();
  function say(text) { if (f.say) f.say.textContent = text; }
  function paint() {
    const inside = !!name;
    opener.textContent = inside ? t("Together") : t("Listen together");
    opener.classList.toggle("on", inside);
    tab.hidden = !inside;
    if (!inside) { f.words.hidden = true; f.words.textContent = ""; return; }
    if (!tab.classList.contains("word")) tab.textContent = t("Together · {n}", { n: here });
    f.here.textContent = HERE();
    // alone, what matters is how others come in; with others here, what is said
    f.how.hidden = here > 1; f.talk.hidden = here <= 1;
  }
  function link() {
    const u = new URL(TOGETHER, WEB), from = f.from.value.trim().slice(0, 40), p = new URLSearchParams({ room: name });
    if (from) p.set("from", from);
    void hello();
    u.hash = `with&${p}`;
    return u.href;
  }
  async function copy(href) {
    try { await navigator.clipboard.writeText(href); f.link.hidden = true; say(t("Copied. Send it to whoever should listen with you.")); }
    catch { f.link.hidden = false; f.link.value = href; f.link.focus(); f.link.select(); say(t("Copy this link and send it.")); }
  }
  async function hand(byHand) {
    const href = link();
    if (byHand || !navigator.share) return copy(href);
    try { await navigator.share({ title: t("Listen together"), text: t("Listen with me, right now."), url: href }); say(t("Sent.")); }
    catch (e) { if (e?.name !== "AbortError") await copy(href); }
  }
  const unfold = () => { panel.hidden = false; opener.setAttribute("aria-expanded", "true"); };
  on(opener, "click", async () => {
    if (name) { panel.hidden = !panel.hidden; opener.setAttribute("aria-expanded", String(!panel.hidden)); return; }
    opener.disabled = true;
    const begun = await start();
    opener.disabled = false;
    paint();
    if (begun) { unfold(); say(""); $("#mwith-send").focus({ preventScroll: true }); }
  });
  on(panel, "click", (e) => {
    if (e.target.closest("#mwith-send")) void hand(false);
    else if (e.target.closest("#mwith-copy")) void hand(true);
    else if (e.target.closest("#mwith-leave")) { leave(); opener.focus(); }
  });
  on(tab, "click", () => { open("listen"); unfold(); panel.scrollIntoView({ block: "center" }); });
  on(f.from, "change", () => void hello());
  on(f.talk, "submit", (e) => {
    e.preventDefault();
    const words = f.word.value.replace(/\s+/g, " ").trim().slice(0, 200);
    f.word.value = "";
    void speak(words);
  });
  P.subscribe((e) => {
    if (!name) { if (e === "change") paint(); return; }
    if (e === "ready") setTimeout(follow, 250); // it has what it fetched: now it can be put exactly
  });
  signal.addEventListener("abort", () => { if (name) leave(); });
  paint();

  /** Somebody opened a link into a room: they are met, and one press brings them in. True where the address was such a link. */
  async function arrive() {
    if (!/^#with&/.test(location.hash)) return false;
    const p = new URLSearchParams(location.hash.slice(6)), as = p.get("room") ?? "", from = (p.get("from") ?? "").trim().slice(0, 40);
    if (!ROOM.test(as)) return false;
    let told = null;
    try { const asked = Date.now(), r = await fetch(at(as), { cache: "no-store" }); if (r.ok) { told = await r.json(); apart = sk.clockApart(asked, told.now, Date.now()); set = true; } } catch {}
    const list = (told?.room?.ids ?? []).map((id) => byId.get(id)).filter(Boolean);
    if (!list.length) {
      gift.greet({ list: [], title: t("Listen together"), line: t("Nobody is in this room any more."), go: t("Listen by yourself"), then: () => leave(), see: "" });
      return true;
    }
    const where = sk.whereabouts(told.room, lengthOf, told.now), now = byId.get(where?.id) ?? list[0];
    const who = from || (Array.isArray(told.names) && typeof told.names[0] === "string" ? told.names[0] : "");
    const line = where?.over ? t("The music in this room has ended. You can start it again.")
      : who ? t("{from} is listening to {title} right now.", { from: who, title: now.title }) : t("Somebody is listening to {title} right now.", { title: now.title });
    gift.greet({
      list: [now, ...list.filter((x) => x !== now)], title: t("Listen together"), line, go: t("Listen along"), see: "",
      then: () => { join(as, told); unfold(); paint(); },
    });
    return true;
  }
  return { arrive, leave, name: () => name };
};
