// Listening together: people in different places hear the same piece at the same moment.
// What a room is and where its music is, soundkit decides (together.ts). The server keeps the newest of it and tells
// everybody who listens (lib/room.ts). Here: starting a room, joining one, and keeping this player where the room is.
// Anybody in a room may pause, skip or put something else on, as in a room with one record player.
// Who is in it may give a name and say a few words to the others: the server passes them on and keeps none of them.
// A room may be opened to everyone, for playing out loud somewhere: its host names the place, it is listed on the
// listening page, and a code on the host's screen brings in whoever stands there. Everybody may wish for a piece;
// a phone beside the speaker takes part without sounding.
window.KlangyTogether = function together({ signal, sk, P, byId, lists, open, gift, audio, app }) {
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
  // ---- a room open to everyone: where it is, what is wished for, and the key by which its host is known (empty: not the host)
  let opened = null, wishes = [], key = "", silent = false, grantedAt = "";
  const hosts = () => !!key;
  const mayChange = () => !opened?.ask || hosts();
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
    if (due(where)) { grant(wishes[0].id); return; }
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
  /** The host's player puts the most wanted wish on after the piece that is ending: one for each piece. */
  const due = (where) => hosts() && !!opened && wishes.length > 0 && !busy && !unsent && (where.over || (where.playing && where.left < 20)) && grantedAt !== where.id;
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
    const before = JSON.stringify([opened, wishes]);
    opened = told.open ?? null; wishes = Array.isArray(told.wishes) ? told.wishes.filter((w) => byId.has(w.id)) : [];
    if (before !== JSON.stringify([opened, wishes])) paintWishes();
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
    if (room && !mayChange()) { say(t("The host chooses the music here. Wish for a piece, and back what others wish for.")); setTimeout(follow, 300); return false; }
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
  /** A wished piece is put on: next, or at once where the room's music has ended. */
  function grant(id) {
    const where = room && sk.whereabouts(room, lengthOf, shared());
    if (!where || !byId.has(id)) return;
    const ids = room.ids.filter((x, i) => i === where.at || x !== id);
    const at = ids.indexOf(where.id);
    if (id !== where.id) ids.splice(at + 1, 0, id);
    room = where.over
      ? { ids, at: ids.indexOf(id), from: 0, since: shared(), playing: true }
      : { ids, at, from: where.position, since: shared(), playing: where.playing };
    grantedAt = where.id;
    wishes = wishes.filter((w) => w.id !== id);
    unsent = true;
    void send().then(() => follow(true));
    void sent({ granted: id }, "POST").catch(() => {});
    paintWishes();
  }
  /** Opens the room to everyone, or closes it. Said again by the host whenever a new seat is theirs. */
  async function publish(value) {
    if (!name || !seat) return false;
    try {
      const r = await sent({ key, open: value }, "POST");
      if (r.ok) { opened = value; paint(); paintWishes(); return true; }
    } catch {}
    return false;
  }
  /** This device takes part without sounding: for whoever stands beside the speaker. */
  function silence(yes) {
    silent = yes;
    if (audio) audio.muted = yes;
    if (f.sound) f.sound.checked = !yes;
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
    stream.addEventListener("seat", (e) => { try { seat = String(JSON.parse(e.data)); named = ""; void hello(); if (hosts() && opened) void publish(opened); } catch {} });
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
    // an open room closes with its host, before their place in it is given up
    const old = stream;
    if (old) { old.onmessage = old.onerror = null; }
    if (hosts() && opened && seat) void fetch(at(name), { method: "POST", keepalive: true, headers: { "content-type": "application/json" }, body: JSON.stringify({ seat, key, open: null }) }).catch(() => {}).finally(() => old?.close());
    else old?.close();
    stream = null;
    opened = null; wishes = []; key = ""; grantedAt = ""; silence(false);
    for (const id of [soon, again, showing]) clearTimeout(id);
    for (const id of [looking, clocking]) clearInterval(id);
    seat = ""; named = ""; names = []; lines = []; unsent = false; held = null; tab.classList.remove("word");
    if (raw) quietly(() => raw.stopAfter(false));
    give();
    name = ""; room = null; set = false;
    document.documentElement.classList.remove("together");
    if (/^#with\b/.test(location.hash)) history.replaceState(history.state, "", location.pathname + location.search);
    panel.hidden = true; opener.setAttribute("aria-expanded", "false");
    paintWishes();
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
      <label class="mwith-check" id="mwith-sound-row"><input type="checkbox" id="mwith-sound" checked> <span>${esc(t("Sound on this device"))}</span></label>
      <div class="mwith-wish"><label for="mwith-find">${esc(t("Wish for a piece"))}</label><input type="search" id="mwith-find" autocomplete="off" placeholder="${esc(t("Title or composer"))}"><ul class="mwith-list" id="mwith-found"></ul><ul class="mwith-list" id="mwith-wishes"></ul></div>
      <div class="mwith-open" id="mwith-open"><p class="mwith-where" id="mwith-where" hidden></p>
        <form id="mwith-publish"><label for="mwith-place">${esc(t("Playing out loud somewhere? Say where, and anyone can join."))}</label><input type="text" id="mwith-place" maxlength="60" autocomplete="off" placeholder="${esc(t("By the stairs at the old laundry"))}">
          <label class="mwith-check"><input type="checkbox" id="mwith-ask"> <span>${esc(t("Only I change the music; others wish"))}</span></label>
          <button type="submit" class="btn small">${esc(t("Open to everyone"))}</button></form>
        <div class="mwith-code" id="mwith-code" hidden></div>
        <button type="button" class="btn small quiet" id="mwith-close" hidden>${esc(t("Close it to others"))}</button></div>
      <label for="mwith-from">${esc(t("Your name, if you like"))}</label><input id="mwith-from" type="text" maxlength="40" autocomplete="off">
      <div class="mstage-actions"><button type="button" class="btn small primary" id="mwith-send">${esc(sheet ? t("Send the link") : t("Copy the link"))}</button>${copyToo}<button type="button" class="btn small quiet" id="mwith-leave">${esc(t("Leave the room"))}</button></div>
      <input type="text" id="mwith-link" readonly hidden aria-label="${esc(t("The link"))}">
      <p class="mset-note" id="mwith-say" role="status"></p>`;
    Object.assign(f, { here: $("#mwith-here"), from: $("#mwith-from"), link: $("#mwith-link"), say: $("#mwith-say"), how: $("#mwith-how"), words: $("#mwith-words"), talk: $("#mwith-talk"), word: $("#mwith-word"),
      sound: $("#mwith-sound"), soundRow: $("#mwith-sound-row"), find: $("#mwith-find"), found: $("#mwith-found"), wishes: $("#mwith-wishes"),
      where: $("#mwith-where"), publish: $("#mwith-publish"), place: $("#mwith-place"), ask: $("#mwith-ask"), code: $("#mwith-code"), close: $("#mwith-close") });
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
    // the host's own device is the speaker: it has no switch for its sound
    f.soundRow.hidden = hosts();
    // somebody else's open room is theirs to close; a room not yet open can be opened by whoever is in it
    f.where.hidden = !opened;
    f.where.textContent = opened ? t("Open to everyone: {place}", { place: opened.place }) : "";
    f.publish.hidden = !!opened;
    f.close.hidden = !(opened && hosts());
    code();
  }
  /** The link as a code that a phone's camera reads, on the screen of an open room. */
  let coded = "";
  function code() {
    const href = opened && window.qrcode ? link() : "";
    f.code.hidden = !href;
    if (href === coded) return;
    coded = href;
    if (!href) { f.code.textContent = ""; return; }
    const q = window.qrcode(0, "M"); q.addData(href); q.make();
    f.code.innerHTML = `${q.createSvgTag({ cellSize: 4, margin: 16, scalable: true, alt: t("A code that opens this room") })}<p class="mset-note">${esc(t("Whoever is near can point a camera at this."))}</p>`;
  }
  const press = (kind, id, words, aria) => `<button type="button" class="btn small quiet" data-${kind}="${esc(id)}" aria-label="${esc(aria)}">${esc(words)}</button>`;
  const row = (x, presses) => `<li><span class="mtrack-body"><strong class="mtrack-title">${esc(x.title)}</strong><span class="mtrack-meta">${esc(x.composer)}</span></span>${presses}</li>`;
  function paintWishes() {
    if (!f.wishes) return;
    f.wishes.innerHTML = wishes.map((w) => {
      const x = byId.get(w.id);
      return row(x, press("wish", x.id, `♥ ${w.votes}`, t("Back the wish for {title}", x)) + (mayChange() ? press("grant", x.id, t("Next"), t("Play {title} next", x)) : ""));
    }).join("");
  }
  const plain = (s) => String(s).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  function find() {
    const words = plain(f.find.value).split(/\s+/).filter(Boolean), out = [];
    if (words.length) for (const x of byId.values()) {
      if (mineOnly(x.id)) continue;
      const all = plain(`${x.title} ${x.composer}`);
      if (words.every((w) => all.includes(w))) out.push(x);
      if (out.length === 5) break;
    }
    f.found.innerHTML = out.map((x) => row(x, press("wish", x.id, t("Wish"), t("Wish for {title}", x)))).join("");
  }
  async function wishFor(id) {
    if (!name || !seat) return;
    let status = 0;
    try { status = (await sent({ wish: id }, "POST")).status; } catch {}
    say(status === 200 ? "" : status === 429 ? t("That is enough wishes for now.") : t("That did not reach the others. Try again in a moment."));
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
    else if (e.target.closest("#mwith-close")) void publish(null);
    else if (e.target.closest("[data-grant]")) grant(e.target.closest("[data-grant]").dataset.grant);
    else if (e.target.closest("[data-wish]")) { const b = e.target.closest("[data-wish]"); if (f.found.contains(b)) { f.find.value = ""; f.found.textContent = ""; } void wishFor(b.dataset.wish); }
  });
  on(f.find, "input", find);
  on(f.sound, "change", () => { silence(!f.sound.checked); if (!silent) follow(true); });
  on(f.publish, "submit", async (e) => {
    e.preventDefault();
    const place = f.place.value.replace(/\s+/g, " ").trim().slice(0, 60);
    if (!place) { f.place.focus(); return; }
    key ||= newName();
    silence(false); // the one who opens it is the one who is heard
    if (!(await publish({ place, ask: f.ask.checked }))) { key = ""; say(t("It could not be opened. Somebody else may be its host.")); paint(); }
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
    // also while the page is behind others, where timers crawl; only a wish that is due is looked at, since moving the player says "time" itself
    if (e === "time" && !quiet && hosts() && wishes.length) { const where = room && sk.whereabouts(room, lengthOf, shared()); if (where && due(where)) grant(wishes[0].id); }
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
    if (told.open) { meet(as, told); return true; }
    const line = where?.over ? t("The music in this room has ended. You can start it again.")
      : who ? t("{from} is listening to {title} right now.", { from: who, title: now.title }) : t("Somebody is listening to {title} right now.", { title: now.title });
    gift.greet({
      list: [now, ...list.filter((x) => x !== now)], title: t("Listen together"), line, go: t("Listen along"), see: "",
      then: () => { join(as, told); unfold(); paint(); },
    });
    return true;
  }
  /** Before an open room: take part beside its speaker, or listen along from somewhere else. */
  function meet(as, told) {
    const list = told.room.ids.map((id) => byId.get(id)).filter(Boolean);
    const where = sk.whereabouts(told.room, lengthOf, told.now), now = byId.get(where?.id) ?? list[0];
    if (!now) return;
    const go = (quietHere) => { if (name) leave(); join(as, told); silence(quietHere); unfold(); paint(); panel.scrollIntoView({ block: "center" }); };
    gift.greet({
      list: [now, ...list.filter((x) => x !== now)], title: told.open.place, see: "",
      line: where?.over ? t("The music in this room has ended. You can start it again.") : t("Out loud right now: {title}.", { title: now.title }),
      go: t("I am there: only take part"), then: () => go(true), other: t("Listen along from here"), or: () => go(false),
    });
  }

  // ---- the open rooms, on the listening page: who is playing out loud right now, and a way to begin
  const live = $("#mlive"), liveList = $("#mlive-list"), liveNote = $("#mlive-note");
  let rooms = [];
  const joinButton = (as) => (as === name ? "" : `<button type="button" class="btn small" data-join="${esc(as)}">${esc(t("Join"))}</button>`);
  const liveRow = (x, now) => `<li><span class="mtrack-body"><strong class="mtrack-title">${esc(x.place)}</strong><span class="mtrack-meta">${esc([now?.title, t("{n} here", { n: x.here })].filter(Boolean).join(" · "))}</span></span>${joinButton(x.name)}</li>`;
  async function look() {
    if (!live || !OWN_PAGES || document.hidden || app.dataset.now !== "listen") return;
    try {
      const r = await fetch("/api/rooms", { cache: "no-store" });
      if (!r.ok) return;
      const told = await r.json();
      rooms = told.rooms.filter((x) => ROOM.test(x.name) && x.room.ids.some((id) => byId.has(id)));
      live.hidden = false;
      liveNote.textContent = rooms.length ? "" : t("Nobody is playing out loud right now. Put something on where you are, and others can join in.");
      liveList.innerHTML = rooms.map((x) => liveRow(x, byId.get(sk.whereabouts(x.room, lengthOf, told.now)?.id))).join("");
    } catch {}
  }
  if (live) {
    on(liveList, "click", async (e) => {
      const as = e.target.closest("[data-join]")?.dataset.join;
      if (!as || !ROOM.test(as)) return;
      try {
        const asked = Date.now(), r = await fetch(at(as), { cache: "no-store" }), told = await r.json();
        if (!r.ok || !told.room || !told.open) return void look();
        apart = sk.clockApart(asked, told.now, Date.now()); set = true;
        meet(as, told);
      } catch {}
    });
    on($("#mlive-start"), "click", async () => {
      if (!name) {
        // what is listed or queued; where there is nothing yet, what is here
        if (!lists.now()?.ids.some((id) => !mineOnly(id))) {
          const ids = P.list().filter((id) => !mineOnly(id));
          lists.show({ name: t("Your set"), ids: ids.length ? ids : [...byId.keys()].filter((id) => !mineOnly(id)).slice(0, 20) }, false, true);
        }
        if (!(await start())) return;
      }
      unfold(); paint(); f.place.focus(); f.publish.scrollIntoView({ block: "center" });
    });
    const often = setInterval(look, 20_000);
    on(document, "visibilitychange", look);
    on(window, "popstate", look);
    $$('[data-show="listen"]').forEach((b) => on(b, "click", () => setTimeout(look, 0)));
    signal.addEventListener("abort", () => clearInterval(often));
    setTimeout(look, 0);
  }
  return { arrive, leave, name: () => name };
};
