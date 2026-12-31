// All the music as one table to search, narrow and sort, with the tempo and the key a DJ looks for, and the page of a piece or
// a person with the record of js/atlas.js beside it. js/music-page.js calls it with what it knows. What fits what, what a
// search finds and what a recording measures is @bitbaum/soundkit's; here it only gets a face and an address.
window.KlangyLibrary = function library({ signal, sk, cat, own, P, rec, taste, word, clock, licence, keyName, odds, open, show, record, minutes, byId, bare, lexicon, understood, onShown, step, titled, root, placeAt, formula, gift, chapter, soundOf }) {
  const on = (el, type, fn) => el.addEventListener(type, fn, { signal });
  const C = window.KlangyCover, match = rec.matcher, used = sk.usedValues(cat);
  const people = new Map(sk.artistsOf(cat).map((a) => [a.id, a]));
  const LENGTH = { short: t("under 3 minutes"), medium: t("3 to 6 minutes"), long: t("over 6 minutes") };
  const FIELDS = [["vibe", t("Feeling"), used.vibes], ["genre", t("Genre"), used.genres], ["instrument", t("Instrument"), used.instruments], ["region", t("Region"), used.regions],
    ["era", t("Era"), used.eras], ["mood", t("Mood"), used.moods], ["length", t("Length"), sk.LENGTHS.slice()]];
  const say = (f, v) => f === "length" ? LENGTH[v] : word(v);
  const artistLink = (name) => people.has(sk.slug(name)) ? `<a href="${pageOf("by", sk.slug(name))}" data-go>${esc(name)}</a>` : esc(name);
  /** The feelings of a piece with their colours, as on the record. */
  const feels = (list, n = 9) => `<span class="feels">${(list || []).slice(0, n).map((v) => `<span><i style="--c:${C.colour(v)}"></i>${esc(word(v))}</span>`).join("")}</span>`;
  const keyOf = (x) => x.key || x.sound?.key || ""; // of all of it; where that is not clear, none
  const wheel = (x) => { const k = sk.parseKey(keyOf(x)); return k ? sk.camelot(k) : ""; };
  const bpm = (x) => (x.sound?.bpm ? Math.round(x.sound.bpm) : 0);

  // ---- the table
  const lib = $("#lib"), filtersEl = $("#ms-filters"), qEl = $("#ms-q"), listEl = $("#ms-list"), headEl = $("#ms-head"), sortEl = $("#ms-sort");
  let sel = {}, q = "", ours = false, visible = cat.tracks, view = {}, sort = "", down = false;
  // where a piece lies on the record is the order of the feelings
  const ring = () => new Map(sk.atlasOf(cat).places.map((p) => [p.track.id, ((Math.atan2(p.x, -p.y) / (2 * Math.PI)) + 1) % 1]));
  let turns = null;
  const text = (a, b) => a.localeCompare(b, LANG, { sensitivity: "base", numeric: true });
  const SORTS = {
    piece: [t("Piece"), (x, y) => text(x.title, y.title)],
    person: [t("Person"), (x, y) => text(x.composer.split(" ").at(-1), y.composer.split(" ").at(-1)) || text(x.title, y.title)],
    feeling: [t("Feeling"), (x, y) => { turns ??= ring(); return turns.get(x.id) - turns.get(y.id); }],
    tempo: [t("Tempo"), (x, y) => bpm(x) - bpm(y), bpm],
    key: [t("Key"), (x, y) => parseInt(wheel(x)) - parseInt(wheel(y)) || text(wheel(x), wheel(y)), wheel],
    length: [t("Length"), (x, y) => x.seconds - y.seconds],
  };
  /** What the table is of: everything, or only what somebody added (js/own.js). */
  const among = () => (ours ? own.only() : own.all());
  function sorted(list) {
    const by = SORTS[sort];
    if (!by) return list;
    const has = by[2] || (() => true), known = list.filter(has).sort(by[1]);
    return [...(down ? known.reverse() : known), ...list.filter((x) => !has(x))]; // what has none stands at the end either way
  }
  headEl.innerHTML = `<span class="lh-piece">${["piece", "person"].map(headBtn).join("")}</span>${["feeling", "tempo", "key", "length"].map(headBtn).join("")}`;
  function headBtn(k) { return `<button type="button" data-sort="${k}" aria-label="${esc(t("Sort by {what}", { what: SORTS[k][0] }))}">${esc(SORTS[k][0])}<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m8 10 4 4 4-4"/></svg></button>`; }
  sortEl.innerHTML = `<option value="">${esc(t("Our order"))}</option>${Object.entries(SORTS).map(([k, [name]]) => `<option value="${k}">${esc(name)}</option>`).join("")}`;
  const sortBy = (k) => { if (sort === k && k) { if (down) { sort = ""; down = false; } else down = true; } else { sort = k; down = false; } paintList(); };
  on(headEl, "click", (e) => { const b = e.target.closest("[data-sort]"); if (b) sortBy(b.dataset.sort); });
  on(sortEl, "change", () => { sort = sortEl.value; down = false; paintList(); });

  filtersEl.innerHTML = `<button type="button" class="lib-f" data-ours aria-pressed="false">${esc(t("Your music"))}</button>` + FIELDS.map(([f, label, values]) => values.length < 2 ? "" : `<details class="lib-f" data-field="${f}"><summary><span class="lib-f-is">${esc(label)}</span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m8 10 4 4 4-4"/></svg></summary><div class="lib-pop" role="group" aria-label="${esc(label)}">${values.map((v) => `<button type="button" class="lib-opt" data-mf="${f}" data-mv="${esc(v)}" aria-pressed="false">${f === "vibe" ? `<i style="--c:${C.colour(v)}"></i>` : ""}<span>${esc(say(f, v))}</span><span class="n"></span></button>`).join("")}</div></details>`).join("")
    + `<button type="button" class="lib-f" data-mf="instrumental" data-mv="1" aria-pressed="false">${esc(t("No singing"))}</button>`;
  const groups = $$("details", filtersEl), shut = (but) => groups.forEach((d) => { if (d !== but) d.open = false; });
  groups.forEach((d) => on(d, "toggle", () => { if (d.open) shut(d); }));
  on(document, "pointerdown", (e) => { if (!e.target.closest?.(".lib-f")) shut(); });
  on(filtersEl, "keydown", (e) => { const d = e.key === "Escape" && e.target.closest("details[open]"); if (d) { e.stopPropagation(); d.open = false; $("summary", d).focus(); } });

  const ICON = {
    mix: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="12" r="4.5"/><circle cx="16" cy="12" r="4.5"/></svg>`,
    remix: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.5c.7 4.3 3.2 6.8 7.5 7.5-4.3.7-6.8 3.2-7.5 7.5-.7-4.3-3.2-6.8-7.5-7.5 4.3-.7 6.8-3.2 7.5-7.5z"/></svg>`,
    add: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg>`,
    about: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5"/><path d="M12 11.5v4M12 8.4v.1"/></svg>`,
    away: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg>`,
  };
  const act = (kind, attr, x, long, short) => `<button type="button" class="mset-x lib-${kind}" ${attr}="${esc(x.id)}" aria-label="${esc(long)}" title="${esc(short)}">${ICON[kind]}</button>`;
  let rows = null; // the rows nobody sees yet can wait until there is nothing else to do
  const build = () => { listEl.innerHTML = own.all().tracks.map((x) => {
    const a = keyName(x.sound?.keyIn), b = keyName(x.sound?.keyOut);
    return `<li class="mtrack" data-row="${esc(x.id)}"><button type="button" class="mtrack-btn" data-mpick="${esc(x.id)}"><span class="mtrack-state">${C.html(x)}${C.icon}</span><span class="mtrack-body"><strong class="mtrack-title">${esc(x.title)}</strong><span class="mtrack-meta">${esc([x.composer, x.performer !== x.composer ? x.performer : ""].filter(Boolean).join(" · "))}</span></span>${feels(x.vibes, 2)}<span class="mtrack-n mtrack-bpm">${bpm(x) || ""}</span><span class="mtrack-n mtrack-key"${a && b && a !== b ? ` title="${esc(t("begins in {a}, ends in {b}", { a, b }))}"` : ""}>${esc(keyName(keyOf(x)))}${wheel(x) ? `<small>${wheel(x)}</small>` : ""}</span><span class="mtrack-n mtrack-right">${x.seconds ? clock(x.seconds) : ""}</span></button>${act("mix", "data-mixit", x, t("Mix {title}", x), t("Mix it"))}${act("remix", "data-remix", x, t("Remix {title}", x), t("Remix it"))}${act("add", "data-add", x, t("Add {title} to a playlist", x), t("Put into"))}${x.own ? act("away", "data-away", x, t("Take {title} away", x), t("Take away")) : `<a class="mset-x mtrack-src" href="${pageOf("piece", esc(x.id))}" data-go aria-label="${esc(t("About {title}", x))}" title="${esc(t("About"))}">${ICON.about}</a>`}</li>`;
  }).join("");
  rows = new Map($$("[data-row]", listEl).map((li) => [li.dataset.row, li])); };
  let standing = "", meant = "";
  /** What was typed: what is called so, an instrument, a genre. Where nothing is, what the words ask for ("dinner", "dark and slow"), the best first. */
  function searched() {
    const here = among(), found = sk.findTracks(here, q, sel);
    meant = "";
    if (q.trim().length < 3 || sk.tracksCalled(here, q).length) return found;
    const wish = sk.readWish(bare(q), cat, lexicon(q));
    if (sk.isEmptyWish(wish)) return found;
    const { tracks, relaxed } = sk.answerWish(here, wish), left = new Set(sk.selectTracks(here, sel).map((x) => x.id)), list = tracks.filter((x) => left.has(x.id));
    meant = understood({ wish, relaxed, ids: list.map((x) => x.id) });
    return list;
  }
  function paintList() {
    const who = people.get(view.artist), mine = who && new Set([...who.wrote, ...who.plays].map((x) => x.id));
    visible = sorted(searched().filter((x) => !mine || mine.has(x.id)));
    if (!rows) { if (lib.closest("[hidden]")) return; build(); }
    const here = among(), counts = sk.selectionCounts(here, sel);
    paintOwn();
    $$("[data-mf]", filtersEl).forEach((b) => {
      const { mf, mv } = b.dataset, pressed = !!sel[mf]?.includes(mv), n = mf === "instrumental" ? sk.selectTracks(here, { ...sel, instrumental: ["1"] }).length : counts[mf]?.[mv] ?? 0;
      b.setAttribute("aria-pressed", String(pressed)); b.hidden = !pressed && !n;
      const nEl = $(".n", b); if (nEl) nEl.textContent = String(n);
    });
    // a filter that is on says what it lets through, in place of its name; one with nothing to choose is not there
    lib.classList.toggle("empty", !here.tracks.length);
    groups.forEach((d) => { const mine = sel[d.dataset.field] || []; d.classList.toggle("has", !!mine.length); d.hidden = !$("[data-mf]:not([hidden])", d); $(".lib-f-is", d).textContent = mine.length ? mine.map((v) => say(d.dataset.field, v)).join(COMMA) : FIELDS.find((f) => f[0] === d.dataset.field)[1]; });
    const now = new Set(visible.map((x) => x.id)), order = visible.map((x) => x.id).join();
    rows.forEach((li, id) => { li.hidden = !now.has(id); });
    if (order !== standing) { standing = order; listEl.append(...visible.map((x) => rows.get(x.id))); }
    $$("[data-sort]", headEl).forEach((b) => { const me = b.dataset.sort === sort; b.classList.toggle("by", me); b.classList.toggle("down", me && down); b.setAttribute("aria-pressed", String(me)); });
    sortEl.value = sort;
    $("#ms-clear").hidden = !sk.isNarrowed(sel) && !q;
    $("#ms-none").hidden = visible.length > 0 || !here.tracks.length; $("#ms-playall").disabled = !visible.length;
    const vibes = sel.vibe || [];
    $("#ms-read").hidden = !vibes.length; $("#ms-read").href = `https://tlonix.com${LANG === "en" ? "/" : HOME}library.html${vibes.length ? `?vibe=${vibes.join(",")}` : ""}`;
    $("#ms-count").textContent = visible.length === here.tracks.length ? (ours ? "" : t("{n} recordings, free to hear", { n: visible.length })) : [t("{n} of {total} recordings", { n: visible.length, total: here.tracks.length }), meant].filter(Boolean).join(". ");
  }

  // ---- somebody's own music (js/own.js): added here, listened to here, and taken away here
  const ownEl = $("#ms-own");
  let shownAs = "";
  function paintOwn() {
    $("[data-ours]", filtersEl).setAttribute("aria-pressed", String(ours));
    ownEl.hidden = !ours;
    const as = `${ours}/${!own.tracks().length}`;
    if (ours && as !== shownAs) ownEl.innerHTML = `${own.addHtml()}<p class="pk-note"><span data-own-says aria-live="polite"></span> <button type="button" class="btn small" data-own-undo hidden>${esc(t("Undo"))}</button></p>${own.tracks().length ? "" : `<h3>${esc(t("Where do I find music?"))}</h3>${own.whereHtml()}`}`;
    shownAs = as;
    ownSays();
  }
  function ownSays() {
    if (!ours || !ownEl.firstChild) return;
    $("[data-own-says]", ownEl).textContent = own.says() || t("It stays on this device and is sent nowhere. DJoyride listens to it here, so it can say what fits.");
    $("[data-own-undo]", ownEl).hidden = !own.undoable();
  }
  /** Shows only what is somebody's own. */
  function showOurs() {
    view = {}; sel = {}; q = qEl.value = ""; ours = true;
    writeAddress(true); open("all", true); paintList(); paintProfile(); onShown();
    $("#main").scrollTop = 0;
  }
  const adds = (files) => { if (!ours || !prof.hidden || $("#ma").dataset.now !== "all") showOurs(); void own.add(files); };
  on(ownEl, "change", (e) => { if (!e.target.matches("[data-own]")) return; const given = [...e.target.files]; e.target.value = ""; if (given.length) adds(given); });
  on(ownEl, "click", (e) => { if (e.target.closest("[data-own-undo]")) own.undo(); });
  on(listEl, "click", (e) => { const b = e.target.closest("[data-away]"); if (b) own.remove([b.dataset.away]); });
  on(document, "klangy:own", showOurs);
  // files from a folder can be let go anywhere on the pages without records; the records take their own (js/stage.js, js/make.js)
  const brings = (e) => [...(e.dataTransfer?.types || [])].includes("Files") && !["decks", "make"].includes($("#ma").dataset.now), over = (yes) => $("#ma").classList.toggle("own-over", yes);
  on(document, "dragover", (e) => { if (brings(e)) { e.preventDefault(); over(true); } });
  on(document, "dragleave", (e) => { if (!e.relatedTarget) over(false); });
  on(document, "drop", (e) => { over(false); if (brings(e)) { e.preventDefault(); void own.dropped(e.dataTransfer).then((files) => { if (files.length) adds(files); }); } });
  // many files say many things at once: the table follows a few times a second
  let soon = 0;
  signal.addEventListener("abort", own.on((what) => {
    ownSays();
    if (what === "says" || soon) return;
    soon = setTimeout(() => { soon = 0; rows = null; standing = ""; paintList(); }, 300);
  }));

  // ---- in numbers: what the program that heard every recording measured, said plainly. For a person it is
  // the middle of their recordings here.
  const meter = (label, low, high, v) => `<div class="mnum"><span class="mnum-k">${esc(label)}</span><span class="mnum-bar"><i style="left:${Math.round(Math.max(0, Math.min(1, v)) * 100)}%"></i></span><span class="mnum-ends"><small>${esc(low)}</small><small>${esc(high)}</small></span></div>`;
  function measured(list) {
    const heard = list.map((y) => y.sound).filter((y) => y && y.motion != null);
    if (!heard.length) return null;
    const mid = (k) => heard.reduce((sum, y) => sum + (y[k] ?? 0), 0) / heard.length, keys = new Map();
    for (const y of list) { const k = keyName(keyOf(y)); if (k) keys.set(k, (keys.get(k) || 0) + 1); }
    return { n: heard.length, motion: mid("motion"), bright: mid("bright"), range: mid("range"), beats: list.map(bpm).filter(Boolean), keys: [...keys].sort((m, k) => k[1] - m[1]).slice(0, 3).map((k) => k[0]) };
  }
  function inWords(m) {
    const said = [m.motion < 0.25 ? t("still") : m.motion > 0.54 ? t("full of movement") : "", m.bright < 0.4 ? t("dark") : m.bright > 0.83 ? t("bright") : "", m.range < 0.22 ? t("even in loudness") : m.range > 0.56 ? t("from very quiet to very loud") : ""].filter(Boolean);
    return said.length ? said.join(COMMA) : t("in the middle of everything here");
  }
  /** How the studio would play like somebody: "like Satie" as anybody could say it; null where it cannot. */
  const mannerOf = (name) => sk.readIdea(`like ${name}`, cat.tracks).style;
  const asButton = (id, style, words) => `<button type="button" data-as="${esc(style)}" data-of="${esc(id)}">${esc(words)}</button>`;
  const inManners = (x) => [sk.STYLE_NAMES.filter(sk.byHand), sk.STYLE_NAMES.filter((st) => !sk.byHand(st))].map((l) => `<p class="prof-words">${l.map((st) => asButton(x.id, st, sk.STYLES[st].after || t(st))).join(" ")}</p>`).join("");
  /** Pieces that everybody knows, for "as if somebody else had written it". */
  const KNOWN = ["beethoven-fur-elise", "beethoven-ode-to-joy", "saint-saens-swan", "grieg-mountain-king", "vivaldi-winter-allegro", "satie-gymnopedie-1", "mozart-rondo-alla-turca", "bach-air-usaf", "beethoven-moonlight-adagio", "pachelbel-canon"].map((id) => byId.get(id)).filter(Boolean);
  const part = (title, inside, id = "") => inside ? `<section class="you-part"${id ? ` id="${id}"` : ""}><h3>${esc(title)}</h3>${inside}</section>` : "";
  function numbers(m, one) {
    if (!m) return "";
    const [low, high] = [Math.min(...m.beats), Math.max(...m.beats)];
    const tempo = m.beats.length && !one ? (low === high ? t("{n} beats a minute", { n: low }) : t("{low} to {high} beats a minute", { low, high })) : "";
    return part(t("In numbers"), `<div class="mnums">${meter(t("Movement"), t("still"), t("always moving"), m.motion)}${meter(t("Colour"), t("dark"), t("bright"), m.bright)}${meter(t("Loudness"), t("even"), t("quiet to loud"), m.range)}</div>
      <p>${esc(one ? t("Measured in this recording: {words}.", { words: inWords(m) }) : t("Across {n} recordings: {words}.", { n: m.n, words: inWords(m) }))}${m.keys.length && !one ? ` ${esc(t("Most often in {keys}.", { keys: m.keys.join(COMMA) }))}` : ""}${tempo ? ` ${esc(tempo)}.` : ""}</p>`);
  }
  // The drums of its bar, where they were measured (soundkit's barBeatOf): three rows of sixteen steps, the stronger the stroke
  // the fuller. Each row on its own scale, so a quiet hi-hat is as readable as a loud bass drum; a row with no drum stays empty.
  const BARS = {
    four: t("The bass drum is on every beat, as in house and techno."), back: t("The snare is on two beats of the bar and the bass drum moves around it: a breakbeat."),
    half: t("One snare to a bar: it moves at half its speed, as dubstep does."), free: t("Its drums keep to no usual pattern."),
  };
  function barPart(x) {
    const b = sk.unpackBarBeat(x.sound?.bar);
    if (!b) return "";
    const row = (name, l) => {
      const most = Math.max(...l), step = (v) => `<i style="--v:${most < 0.1 ? 0 : (v / most).toFixed(2)}"></i>`;
      return `<div class="mbar-row"><span>${esc(name)}</span>${[0, 4, 8, 12].map((s) => `<b>${l.slice(s, s + 4).map(step).join("")}</b>`).join("")}</div>`; // a beat is four steps
    };
    const says = BARS[sk.barKind(b)];
    return part(t("The drums of its bar"), `<div class="mbar" role="img" aria-label="${esc(says)}">${row(t("Bass drum"), b.low)}${row(t("Snare"), b.snare)}${row(t("Hi-hat"), b.high)}</div>
      <p>${esc(says)}</p><p class="fx-note">${esc(t("Measured in this recording, as the average of all its bars."))}</p>`);
  }
  /** How a record is built, into the part of its page that waits for it: nothing where it has no steady beat. */
  async function builtPart(x, host) {
    const h = await soundOf(x.id).catch(() => null), list = h ? sk.chaptersOf(h) : [], all = h?.seconds || 0;
    if (!list.length || !all || !host.isConnected || host.dataset.of !== x.id) return;
    const strip = list.map((c) => `<i class="${c.drop ? "drop" : c.kind}" style="--w:${((c.to - c.from) / all).toFixed(4)};--v:${c.level.toFixed(2)}"></i>`).join("");
    const steps = list.map((c) => `<li><button type="button" class="btn small" data-at="${esc(x.id)} ${c.from.toFixed(2)}"><span>${clock(c.from)}</span> ${esc(chapter(c))}</button></li>`).join("");
    host.innerHTML = `<h3>${esc(t("How it is built"))}</h3><div class="mbuilt" aria-hidden="true">${strip}</div><ol class="mbuilt-steps">${steps}</ol>
      <p>${esc(t("Intro: it is still coming in. Break: most of it is taken away. Drop: it breaks loose. Outro: it is going. Press one to hear it from there."))}</p>
      <p class="fx-note">${esc(t("Measured in this recording: how loud and how low each beat is, eight bars at a time."))}</p>`;
    host.hidden = false;
  }
  // what goes on top of a piece, or under it, by what each would bring: the same offers as on the empty side in Mix
  const BRINGS = { beat: t("gives it a beat"), ground: t("lies quietly under it"), tune: t("puts a tune on top"), step: t("stays in step"), next: t("comes well after it"), turn: t("nobody would expect it") };
  const besideRow = (x, y, why) => `<li data-piece="${esc(y.id)}"><button type="button" class="moffer-play" data-mpick="${esc(y.id)}" aria-label="${esc(t("Play {title}", y))}">${C.html(y)}${C.icon}</button><span class="mtrack-body"><a class="mtrack-title" href="${pageOf("piece", esc(y.id))}" data-go>${esc(y.title)}</a><span class="mtrack-meta">${esc(why)} · ${esc(y.composer)}</span></span><button type="button" class="btn small" data-hear="${esc(x.id)} ${esc(y.id)}">${esc(t("Hear both"))}</button><button type="button" class="mset-x" data-both="${esc(x.id)} ${esc(y.id)}" aria-label="${esc(t("Make one track of them"))}" title="${esc(t("Make one track of them"))}">${ICON.remix}</button></li>`;

  const FORMULA = `<section class="you-part fx" hidden></section>`; // js/formula.js fills it

  // ---- the page of a piece or of a person: words on the left, on the right the record with what they are about
  const prof = $("#mprofile"), head = $("#prof-head"), rest = $("#prof-rest");
  let map = null, face = null;
  const back = `<a class="prof-back" href="${root}#all" data-go="all"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m13.5 7-5 5 5 5"/></svg>${esc(t("All music"))}</a>`;
  const heardOf = (x) => { const h = taste.all()[x.id]; return h?.n ? (h.n === 1 ? t("Heard once") : t("Heard {n} times", { n: h.n })) : t("Not heard yet"); };
  const facts = (list) => `<p class="prof-facts">${list.filter(Boolean).map(esc).join(" · ")}</p>`;
  function paintProfile() {
    const x = byId.get(view.piece), a = x ? null : people.get(view.artist);
    prof.hidden = !x && !a;
    lib.hidden = !!x; lib.classList.toggle("of-one", !!a);
    if ($("#ma").dataset.now === "all") titled(x ? `${x.title} – ${x.composer}` : a ? a.name : t("All music"));
    if (prof.hidden) return;
    map ??= record($("#prof-atlas"), { stay: true, way: false, face: () => face, feel: (name) => { view = {}; sel = { vibe: [name] }; q = qEl.value = ""; writeAddress(true); paintProfile(); paintList(); } });
    if (x) {
      const partners = sk.partnersFor(x, cat.tracks, { cost: match.cost, odds: odds(), each: 2 }).flatMap((k) => k.list), known = keyName(keyOf(x)), more = [["Work", x.work && `<span lang="mul">${esc(x.work)}</span>`, t("Work")], ["You", esc(heardOf(x)), t("You")], ["Licence", `${licence(x)} · <a href="${esc(x.source)}">${esc(t("Source record"))}</a>`, t("Licence")]];
      face = x;
      head.innerHTML = `${back}<h3 class="prof-title" tabindex="-1">${esc(x.title)}</h3><p class="prof-by">${artistLink(x.composer)}${x.performer && x.performer !== x.composer ? `, ${t("played by {name}", { name: artistLink(x.performer) })}` : ""}</p>
        ${feels(x.vibes)}${facts([...(x.instruments || []).map(word), word(x.era || ""), word(x.region || ""), known, bpm(x) && t("{n} beats a minute", { n: bpm(x) }), clock(x.seconds)])}
        <div class="mstage-actions"><button type="button" class="btn small primary" data-mpick="${esc(x.id)}">${esc(t("Play"))}</button><button type="button" class="btn small" data-mixit="${esc(x.id)}">${esc(t("Mix it"))}</button><button type="button" class="btn small" data-remix="${esc(x.id)}">${esc(t("Remix it"))}</button><button type="button" class="mset-x" data-add="${esc(x.id)}" aria-label="${esc(t("Add {title} to a playlist", x))}" title="${esc(t("Put into"))}">${ICON.add}</button><button type="button" class="btn small" data-from="${esc(x.id)}">${esc(t("Play a set like this"))}</button></div>`;
      rest.innerHTML = part(t("Goes with it"), partners.length ? `<ul class="mgoes">${partners.map((p) => besideRow(x, p.track, BRINGS[p.kind])).join("")}</ul>` : "")
        + part(t("Hear it as"), inManners(x)) + FORMULA
        + numbers(measured([x]), true) + barPart(x) + `<section class="you-part" id="prof-built" data-of="${esc(x.id)}" hidden></section>` + part(t("This recording"), `<dl class="mfacts">${more.filter((m) => m[1]).map(([, v, k]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join("")}</dl>`);
      map.only([x.id, ...partners.map((p) => p.track.id)]); map.star(x.id, partners.map((p) => p.track.id));
      void builtPart(x, $("#prof-built", rest));
      void formula.show($(".fx", rest), { ids: [x.id], title: t("The formula"), face: x, play: () => (P.track()?.id === x.id ? P.toggle() : P.pick(x.id)) });
    } else {
      const all = [...a.wrote, ...a.plays], m = measured(all), near = new Map(), heard = all.filter((y) => taste.all()[y.id]?.n > 0).length;
      const tally = (f, n = 4) => { const c = new Map(); all.forEach((y) => (y[f] || []).forEach((v) => c.set(v, (c.get(v) || 0) + 1))); return [...c].sort((p, r) => r[1] - p[1]).slice(0, n).map((e) => e[0]); };
      for (const y of all) for (const z of sk.similarTracks(cat.tracks, y, 6)) if (z.composer !== a.name && people.has(sk.slug(z.composer))) near.set(z.composer, (near.get(z.composer) || 0) + 1);
      const own = mannerOf(a.name);
      face = all.includes(face) ? face : all[0];
      head.innerHTML = `${back}<h3 class="prof-title" tabindex="-1">${esc(a.name)}</h3><p class="prof-by">${esc(a.wrote.length ? t("Composer") : t("Performer"))} · ${esc(t("{n} recordings here, {min} minutes", { n: all.length, min: minutes(all) }))} · ${esc(t("you have heard {n} of them", { n: heard }))}</p>
        ${feels(tally("vibes"))}${facts([...tally("instruments").map(word), ...new Set(all.map((y) => word(y.era || "")))])}
        <div class="mstage-actions"><button type="button" class="btn small primary" data-all>${esc(t("Play"))}</button></div>`;
      rest.innerHTML = FORMULA + numbers(m, false) + (own && all.every((y) => y.era !== "Contemporary") ? part(t("As if {name} had written it", { name: a.name }), `<p class="prof-words">${KNOWN.filter((y) => y.composer !== a.name).slice(0, 6).map((y) => asButton(y.id, own, y.title.replace("The Four Seasons, ", "").replace(/( \(.*|: .*|, .*)$/, ""))).join(" ")}</p>`) : "") + part(t("Close to"), near.size ? `<p class="prof-words">${[...near].sort((p, r) => r[1] - p[1]).slice(0, 6).map(([n]) => `<a href="${pageOf("by", sk.slug(n))}" data-go>${esc(n)}</a>`).join(" ")}</p>` : "");
      map.only(all.map((y) => y.id)); map.star(null, []);
      void formula.show($(".fx", rest), { ids: all.map((y) => y.id), title: t("The formula"), face, play: () => (P.playing() && all.includes(P.track()) ? P.toggle() : P.setList(visible.map((y) => y.id))) });
    }
    onShown();
  }

  // ---- the address: a piece and a person have their own, the filters are kept in it
  /** `again`: one has gone back or forward, so the set that lies on the table stays there as it is. */
  function readAddress(again) {
    const p = new URLSearchParams(location.search), raw = {};
    for (const f of [...FIELDS.map((x) => x[0]), "instrumental"]) { const v = p.get(f); if (v) raw[f] = v.split(","); }
    sel = sk.cleanSelection(cat, raw); q = p.get("q") || ""; qEl.value = q; ours = p.get("yours") === "1";
    view = pageAt(location.href);
    const shared = !again && sk.setFromParams(p, cat);
    if (shared) { show({ name: shared.name || gift.nameOf(), ids: shared.ids }, false); gift.open(shared.ids); } // whoever was sent it is met by it
    else open(view.piece || view.artist || q || ours || sk.isNarrowed(sel) ? "all" : placeAt(), true);
    paintList(); paintProfile(); onShown();
  }
  function address() {
    const p = new URLSearchParams();
    for (const [f, v] of Object.entries(sel)) if (v?.length) p.set(f, v.join(","));
    if (q) p.set("q", q);
    if (ours) p.set("yours", "1");
    const own = !OWN_PAGES ? "" : view.piece ? pageOf("piece", view.piece) : view.artist ? pageOf("by", view.artist) : "";
    if (!OWN_PAGES) for (const [k, v] of Object.entries(view)) if (v) p.set(k, v);
    return `${own || root}${p.size ? `?${p}` : own ? "" : "#all"}`;
  }
  const writeAddress = (push) => (push ? step(address()) : history.replaceState(history.state, "", address()));
  on(filtersEl, "click", (e) => { if (e.target.closest("[data-ours]")) { ours = !ours; sel = {}; writeAddress(true); return paintList(); } const b = e.target.closest("[data-mf]"); if (b) { sel = sk.toggle(sel, b.dataset.mf, b.dataset.mv); writeAddress(false); paintList(); } });
  on(qEl, "input", () => { q = qEl.value.trim(); writeAddress(false); paintList(); });
  on($("#ms-clear"), "click", () => { sel = {}; q = qEl.value = ""; writeAddress(true); paintList(); });
  /** A link to a piece, a person or the table, followed without loading the page. */
  function go(href) {
    view = pageAt(href); face = null;
    if (view.artist) { sel = {}; q = qEl.value = ""; }
    writeAddress(true); open("all", true); paintList(); paintProfile(); onShown();
    $("#main").scrollTop = 0;
    if (!prof.hidden) $("h3", prof).focus({ preventScroll: true });
  }
  window.KlangyOrder = () => visible.map((x) => x.id); // js/music.js: what comes after a piece that was picked
  return {
    readAddress,
    /** The table is about to be seen. */
    ready() { if (!rows) { build(); paintList(); } },
    visible: () => visible.map((x) => x.id),
    address,
    /** The table itself, also from the page of a piece or a person; what was chosen in it stays. */
    list() { if (view.piece || view.artist) go(root); else open("all"); },
    go,
  };
};
