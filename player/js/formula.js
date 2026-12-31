// The formula of a piece, of a person, or of what somebody loves, as far as it can be counted (soundkit's `habitsOf`): its
// chords as lights on the circle of fifths, the ways from one to the next as trails, and in plain words what is unlike the
// rest of the music here. Home is at the top whatever the key, so one sees at once who stays near it and who wanders. While
// one of the pieces plays, the chord that sounds lights up. The numbers are data/habits.json, counted for every recording when
// the player is put together (scripts/stage.mjs).
window.KlangyFormula = function formula({ signal, sk, P, heardOf }) {
  const C = window.KlangyCover, one = (x, digits = 0) => new Intl.NumberFormat(LANG, { maximumFractionDigits: digits }).format(x);
  let counted = null;
  /** The habits of every recording by its id; asked for once, and again where the network failed. */
  const habits = () => (counted ??= fetch(new URL("data/habits.json", document.baseURI)).then((r) => { if (!r.ok) throw new Error(`data/habits.json: ${r.status}`); return r.json(); }).catch(() => { counted = null; return {}; }));

  // ---- the picture
  const RINGS = [158, 104, 60]; // major chords outside, minor ones under them, diminished ones inside
  const spot = ({ turn, ring }) => { const a = (Math.PI * turn) / 6; return [RINGS[ring] * Math.sin(a), -RINGS[ring] * Math.cos(a)]; };
  const at = (p) => p.map((v) => v.toFixed(1)).join(" ");
  /** From one light to another: thick where it leaves and thin where it arrives, bowed to its own side, so there and back are two. */
  function trail(a, b, wide) {
    const by = [b[0] - a[0], b[1] - a[1]], long = Math.hypot(...by) || 1, in_ = 1 - 0.45 * Math.min(1, long / 200);
    const c = [((a[0] + b[0]) / 2) * in_ - (by[1] / long) * 12, ((a[1] + b[1]) / 2) * in_ + (by[0] / long) * 12];
    const side = (p, q, w) => { const d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...d) || 1; return [(-d[1] / l) * w, (d[0] / l) * w]; };
    const [s, m, e] = [side(a, c, wide / 2), side(a, b, wide / 4 + 0.2), side(c, b, 0.3)], up = (p, d) => at([p[0] + d[0], p[1] + d[1]]), down = (p, d) => at([p[0] - d[0], p[1] - d[1]]);
    return `M${up(a, s)}Q${up(c, m)} ${up(b, e)}L${down(b, e)}Q${down(c, m)} ${down(a, s)}Z`;
  }
  const size = (share) => 5 + 25 * Math.sqrt(Math.min(1, share / 0.45));
  let drawn = 0; // each picture has its own two glows
  function web(w, key) {
    const n = ++drawn, glow = (ring, colour) => `<radialGradient id="fx-${n}-${ring}">${[[0, 0.95], [0.4, 0.5], [1, 0]].map(([at_, much]) => `<stop offset="${at_}" style="stop-color:var(${colour});stop-opacity:${much}"/>`).join("")}</radialGradient>`;
    const place = new Map(w.chords.map((c) => [c.chord, spot(c)])), named = (c) => sk.chordName(c, key);
    const sky = Array.from({ length: 24 }, (_, i) => (i < 12 ? `${i}` : `${i - 12}m`)).filter((c) => !place.has(c)).map((c) => `<circle class="fx-star" data-chord="${c}" r="2.2" transform="translate(${at(spot(sk.onCircle(c)))})"/>`).join("");
    const ways = w.ways.slice(0, 26).filter((x) => x.share > 0.008).reverse().map((x) => `<path class="fx-way r${sk.onCircle(x.from).ring}" data-way="${x.from}-${x.to}" d="${trail(place.get(x.from), place.get(x.to), 1.4 + 26 * x.share)}" style="--much:${Math.min(0.8, 0.2 + 3.2 * x.share).toFixed(2)}"/>`).join("");
    const lights = w.chords.map((c) => {
      // a name stands in its light, or beside it where that is too small: outside the outer ring, inside the others
      const [x, y] = place.get(c.chord), name = named(c.chord), r = size(c.share), big = r > 7.5 + 3.3 * name.length, home = c.chord === (w.minor < 0.5 ? "0" : "9m"), out = (c.ring ? -1 : 1) / (Math.hypot(x, y) || 1);
      return `<g class="fx-light r${c.ring}" data-chord="${c.chord}" transform="translate(${at([x, y])})"><circle class="fx-glow" r="${(r * 2.1 + 6).toFixed(1)}" fill="url(#fx-${n}-${c.ring})"/><circle class="fx-core" r="${r.toFixed(1)}"/><text${big ? ` class="in"` : ` x="${(x * out * (r + 5 + 3.6 * name.length)).toFixed(1)}" y="${(y * out * (r + 10)).toFixed(1)}"`}>${esc(name)}</text>${home ? `<text class="fx-home" y="${(c.ring ? r + 11 : -r - 9).toFixed(1)}">${esc(t("home"))}</text>` : ""}</g>`;
    }).join("");
    const [first] = w.ways, said = [t("The chords: {list}.", { list: w.chords.slice(0, 5).map((c) => named(c.chord)).join(COMMA) }), first ? t("Most often it goes from {a} to {b}.", { a: named(first.from), b: named(first.to) }) : ""].join(" ");
    return `<svg viewBox="-200 -200 400 400" role="img" aria-label="${esc(said)}"><defs>${glow(0, "--c1")}${glow(1, "--c2")}${glow(2, "--color-text-faint")}</defs><g>${sky}</g><g>${ways}</g><g>${lights}</g></svg>`;
  }

  // ---- the words. Each has the same in numbers, and how it is elsewhere: on this page nothing is claimed that cannot be counted.
  const tens = (x) => one(x * 100);
  const SAID = {
    quick: { more: () => t("Quick"), less: () => t("Slow"), in: (own, usual) => t("{own} beats a minute. Elsewhere {usual}.", { own: one(own), usual: one(usual) }) },
    steady: { more: () => t("As steady as a clock"), less: () => t("The beat breathes"), in: (own, usual) => (own > usual ? t("It never waits and never hurries.") : t("It waits and it hurries, as hands do.")) },
    minor: { more: () => t("Mostly in minor"), less: () => t("Mostly in major"), in: (own, usual, n) => t("{n} of {all} are in minor. Elsewhere it is {usual} of 100.", { n: one(own * n), all: one(n), usual: tens(usual) }) },
    chords: { more: () => t("Many different chords"), less: (own) => (own < 1.5 ? t("One chord carries it all") : t("A few chords carry it all")), in: (own, usual) => (own < 1.5 ? t("Four fifths of the music stand on it. Elsewhere it takes {usual}.", { usual: one(usual) }) : t("It takes {own} of them for four fifths of the music. Elsewhere {usual}.", { own: one(own), usual: one(usual) })) },
    changes: { more: () => t("The chords never rest"), less: () => t("It stays on a chord"), in: (own, usual) => t("{own} of 100 bars bring a new one. Elsewhere {usual}.", { own: tens(own), usual: tens(usual) }) },
    rich: { more: () => t("Rich chords"), less: () => t("Plain chords"), in: (own, usual) => t("{own} of 100 have four notes or more. Elsewhere {usual}.", { own: tens(own), usual: tens(usual) }) },
    outside: { more: () => t("Notes from outside the key"), less: () => t("It stays in its key"), in: (own, usual) => t("{own} of 100 notes come from outside. Elsewhere {usual}.", { own: tens(own), usual: tens(usual) }) },
    busy: { more: () => t("Many notes"), less: () => t("Few notes, much air"), in: (own, usual) => t("The tune has {own} of them in ten seconds. Elsewhere {usual}.", { own: one(own * 10), usual: one(usual * 10) }) },
    span: { more: () => t("A tune that goes far up and down"), less: () => t("A tune in a small space"), in: (own, usual) => t("From its lowest note to its highest are {own} piano keys. Elsewhere {usual}.", { own: one(own), usual: one(usual) }) },
    steps: { more: () => t("A tune that walks"), less: () => t("A tune that seldom walks"), in: (own, usual) => t("{own} of 100 notes go to the very next one. Elsewhere {usual}.", { own: tens(own), usual: tens(usual) }) },
    leaps: { more: () => t("A tune that leaps"), less: () => t("A tune that hardly leaps"), in: (own, usual) => t("{own} of 100 notes jump five piano keys or more. Elsewhere {usual}.", { own: tens(own), usual: tens(usual) }) },
    same: { more: () => t("The same note again and again"), less: () => t("Hardly a note twice in a row"), in: (own, usual) => t("{own} of 100 notes repeat the one before. Elsewhere {usual}.", { own: tens(own), usual: tens(usual) }) },
  };
  function claim(x, n) {
    const most = Math.max(x.own, x.usual) * 1.12 || 1, wide = (v) => `${((v / most) * 100).toFixed(1)}%`;
    return `<li><b>${esc(x.more ? SAID[x.trait].more() : SAID[x.trait].less(x.own))}</b><span class="fx-bar" aria-hidden="true"><i style="width:${wide(x.own)}"></i><u style="left:${wide(x.usual)}"></u></span><span>${esc(SAID[x.trait].in(x.own, x.usual, n))}</span></li>`;
  }

  // ---- what sounds now
  let webs = [], waiting = 0;
  const chords = new Map(); // id → its chords as they go by, or null while they are on their way
  function goingBy(id) {
    if (!chords.has(id)) { chords.set(id, null); heardOf(id).then((h) => chords.set(id, sk.chordsHeard(h)), () => chords.delete(id)); }
    return chords.get(id);
  }
  function light(w, chord) {
    if (w.now === chord) return;
    for (const e of $$(".on", w.host)) e.classList.remove("on");
    if (chord) $(`[data-chord="${chord}"]`, w.host)?.classList.add("on");
    if (chord && w.now) $(`[data-way="${w.now}-${chord}"]`, w.host)?.classList.add("on");
    w.now = chord;
  }
  function look() {
    waiting = 0;
    webs = webs.filter((w) => w.host.isConnected);
    const id = P.playing() ? P.track()?.id : null, mine = webs.filter((w) => w.ids.has(id) && w.host.offsetParent), list = mine.length ? goingBy(id) : null;
    for (const w of webs) { const on = mine.includes(w); w.host.classList.toggle("on", on); if (!on) light(w, ""); }
    if (!mine.length || signal.aborted) return;
    const now = P.position() + 0.08; // a light takes a moment to come up
    if (list) for (const w of mine) light(w, list.findLast((x) => x.at <= now)?.chord ?? "");
    waiting = requestAnimationFrame(look);
  }
  const wake = () => { if (webs.length && !waiting) waiting = requestAnimationFrame(look); };
  const unsub = P.subscribe(wake);
  signal.addEventListener("abort", () => { unsub?.(); cancelAnimationFrame(waiting); });

  /**
   * The formula of some recordings, put into `host` once it is counted. `title`: whose it is; `face`: the piece whose colours
   * it has; `play`: what the button in the middle does; `note`, `write`: other words for where it was counted and for the
   * last button. One recording is drawn in its own key, several as if all of them were in C or in A minor.
   */
  async function show(host, { ids, title, face, play, note, write }) {
    const turn = (host.fxTurn = {}), all = await habits(), known = ids.filter((id) => all[id]);
    if (host.fxTurn !== turn || signal.aborted) return;
    host.hidden = !known.length;
    if (!known.length) return;
    const h = known.length === 1 ? await heardOf(known[0]).catch(() => null) : null;
    if (host.fxTurn !== turn || signal.aborted) return;
    const key = h ? { tonic: h.key.root, minor: h.key.minor } : undefined, own = known.map((id) => all[id]), said = sk.standsOut(own, Object.values(all));
    host.style.cssText = C.vars(face);
    host.innerHTML = `<h3>${esc(title)}</h3><div class="fx-web">${web(sk.waysOf(own), key)}<button type="button" class="rec-play" aria-label="${esc(t("Play it and watch the chords"))}">${C.icon}</button></div>
      <p>${esc(t("Every light is a chord, every line a way from one to the next. Home is at the top; the farther round, the stranger. Play it, and they light up."))}</p>
      ${said.length ? `<ul class="fx-said">${said.map((x) => claim(x, known.length)).join("")}</ul>` : `<p>${esc(t("In these numbers nothing stands out: it moves as most of the music here does."))}</p>`}
      <p class="fx-note">${esc(note?.(known.length) ?? (known.length > 1 ? t("Counted in {n} recordings here, against everything else here. It tells how music is made, not why it moves us.", { n: known.length }) : t("Counted in this recording, against everything else here. It tells how music is made, not why it moves us.")))}</p>
      <button type="button" class="btn small" data-write="${esc(known.join(" "))}">${esc(write ?? t("Write new music by this formula"))}</button>`;
    $(".rec-play", host).addEventListener("click", play, { signal });
    webs = [...webs.filter((w) => w.host !== host), { host, ids: new Set(known), now: "" }];
    wake();
  }
  return { habits, show };
};
