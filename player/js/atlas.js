// All the music on one record. Every recording is a light on it: its place says what it feels like and how lively it is
// (soundkit's atlasOf decides that; here it gets a face). A touch plays a piece and goes on with its neighbours. Whoever
// holds one and slides over the others listens in, as one turns through the stations of a radio, and what one lets go of
// goes on. A finger that moves at once wants to scroll the page, so there holding comes first.
window.KlangyAtlas = function atlas({ signal, sk, cat, host, word, src, play, feel, toggle, quiet }) {
  const TAU = 2 * Math.PI, C = window.KlangyCover, id = `atl${document.querySelectorAll(".atl").length}`;
  const on = (el, type, fn, o) => el.addEventListener(type, fn, { signal, ...o });
  const A = (cat.atlas ??= sk.atlasOf(cat, { inner: 0.36, outer: 0.865 })), places = A.places, index = new Map(places.map((p, i) => [p.track.id, i]));
  const px = (v) => (100 + 100 * v).toFixed(2), slug = (f) => f.toLowerCase(), colour = (f) => C.colour(f);
  // a light is one circle: white where it burns, then its first feeling, and around it a breath of its second
  const pair = (p) => `${slug(p.feel)}-${slug((p.track.vibes || []).find((v) => v !== p.feel && sk.FEELING_RING.includes(v)) || p.feel)}`;
  const glow = (two) => { const [a, b] = two.split("-").map(colour); return `<radialGradient id="${id}-${two}"><stop offset="0" stop-color="#fff"/><stop offset=".13" style="stop-color:color-mix(in oklab, ${a} 45%, white)"/><stop offset=".27" style="stop-color:${a}" stop-opacity=".95"/><stop offset=".37" style="stop-color:${b}" stop-opacity=".34"/><stop offset="1" style="stop-color:${b}" stop-opacity="0"/></radialGradient>`; };
  // the colours of the feelings run into each other around the plate; the first comes again at the end, so there is no seam
  const mids = A.sectors.map((s) => [colour(s.feel), ((s.from + s.to) / 2) * 100]), last = mids.at(-1);
  const cone = [[last[0], last[1] - 100], ...mids, [mids[0][0], mids[0][1] + 100]].map(([c, at]) => `${c} ${at.toFixed(1)}%`).join(",");
  host.innerHTML = `<div class="atl fresh">
    <i class="atl-disc" aria-hidden="true"></i><i class="atl-sheen" aria-hidden="true" style="background-image:conic-gradient(${cone})"></i>
    <svg class="atl-svg" viewBox="0 0 200 200" aria-hidden="true"><defs>${[...new Set(places.map(pair))].map(glow).join("")}</defs><g class="atl-star"></g><g class="atl-way"></g>
      <g class="atl-lights">${places.map((p, i) => `<circle class="light" data-i="${i}" cx="${px(p.x)}" cy="${px(p.y)}" r="${(4.1 + 1.5 * sk.energyOf(p.track)).toFixed(2)}" fill="url(#${id}-${pair(p)})" style="--turn:${(((Math.atan2(p.x, -p.y) / TAU) % 1 + 1) % 1).toFixed(3)}"/>`).join("")}</g>
      <g class="atl-now" hidden><circle class="halo" r="5.4"/><circle class="halo two" r="5.4"/><circle class="core" r="2.3"/></g></svg>
    <svg class="atl-names" viewBox="0 0 200 200" role="group" aria-label="${esc(t("Pick a feeling"))}"></svg>
    <button type="button" class="atl-cursor"></button>
    <i class="atl-done" aria-hidden="true"></i><span class="atl-label" aria-hidden="true"></span>
    <button type="button" class="rec-play" aria-pressed="false">${C.icon}</button>
    <p class="atl-say" hidden></p></div>`;
  const el = $(".atl", host), lights = $$(".light", el), say = $(".atl-say", el), names = $(".atl-names", el), cursor = $(".atl-cursor", el), label = $(".atl-label", el), button = $(".rec-play", el), nowEl = $(".atl-now", el), wayEl = $(".atl-way", el);
  setTimeout(() => el.classList.remove("fresh"), 1800);

  // ---- the feelings round the rim; in the lower half a name runs the other way, or it would stand on its head
  function drawNames() {
    const wide = el.clientWidth || 600, unit = wide / 200, arc = (r, a, z, back) => { const at = (x) => `${(100 + r * Math.sin(TAU * x)).toFixed(2)} ${(100 - r * Math.cos(TAU * x)).toFixed(2)}`; return `M${at(back ? z : a)}A${r} ${r} 0 ${z - a > 0.5 ? 1 : 0} ${back ? 0 : 1} ${at(back ? a : z)}`; };
    names.innerHTML = A.sectors.map((s, i) => {
      const name = word(s.feel), mid = (s.from + s.to) / 2, low = mid > 0.27 && mid < 0.73;
      // as large as it may be: 14 px on a computer, 12 on a phone, smaller only where the name is longer than its part of the rim
      const size = Math.min((wide > 480 ? 14 : 12.5) / unit, Math.max(10.5 / unit, ((s.to - s.from) * TAU * 93 + 5) / (name.length * 0.56))), r = low ? 92.4 + size * 0.72 : 92.4;
      return `<g class="feeling" role="button" tabindex="0" data-feel="${esc(s.feel)}" aria-label="${esc(name)}" style="--c:${colour(s.feel)}"><path class="hit" d="${arc(94, s.from + 0.004, s.to - 0.004)}"/><path id="${id}-n${i}" class="line" d="${arc(r, mid - 0.09, mid + 0.09, low)}"/><text font-size="${size.toFixed(2)}"><textPath href="#${id}-n${i}" startOffset="50%" text-anchor="middle">${esc(name)}</textPath></text></g>`;
    }).join("");
  }
  const sized = new ResizeObserver(() => { if (el.clientWidth) drawNames(); });
  sized.observe(el); signal.addEventListener("abort", () => sized.disconnect());
  const feeling = (e) => { const g = e.target.closest?.("[data-feel]"); if (g) feel(g.dataset.feel); return !!g; };
  on(names, "click", feeling);
  on(names, "keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && feeling(e)) e.preventDefault(); });

  // ---- which light is meant: its name stands beside it
  let meant = -1, hideSay = 0, touch = false;
  function mean(i, spoken) {
    clearTimeout(hideSay);
    if (i === meant && !say.hidden) return;
    lights[meant]?.classList.remove("meant");
    meant = i;
    const p = places[i];
    say.hidden = !p;
    if (!p) return;
    lights[i].classList.add("meant");
    say.innerHTML = `<b>${esc(p.track.title)}</b><span>${esc(p.track.composer)}</span><small>${(p.track.vibes || []).map((v) => esc(word(v))).join(" · ")}</small>`;
    say.setAttribute("aria-live", spoken ? "polite" : "off");
    // above the light, under it near the top, and never over the edge
    const box = el.clientWidth, half = say.offsetWidth / 2 / box, x = Math.max(half - 0.02, Math.min(1.02 - half, (1 + p.x) / 2)), y = (1 + p.y) / 2, above = touch || y * box > say.offsetHeight + 34;
    say.style.left = `${(x * 100).toFixed(2)}%`; say.style.top = `${(y * 100).toFixed(2)}%`; say.classList.toggle("under", !above);
    put(i);
  }
  const unmean = (after = 0) => { clearTimeout(hideSay); hideSay = setTimeout(() => mean(-1), after); };
  /** The one tab stop on the plate moves from light to light with the arrow keys. */
  function put(i) { const p = places[i]; cursor.style.left = `${50 + 50 * p.x}%`; cursor.style.top = `${50 + 50 * p.y}%`; cursor.dataset.i = i; cursor.setAttribute("aria-label", t("{title}, {composer}", p.track)); }
  put(0);
  on(cursor, "focus", () => { if (cursor.matches(":focus-visible")) mean(Number(cursor.dataset.i), true); });
  on(cursor, "blur", () => unmean());
  on(cursor, "click", (e) => { if (!e.detail) play(places[Number(cursor.dataset.i)].track); }); // a mouse is heard below
  on(cursor, "keydown", (e) => {
    const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key] || [];
    if (dx === undefined) return;
    e.preventDefault(); e.stopPropagation();
    const here = places[Number(cursor.dataset.i)];
    let best = -1, far = Infinity;
    places.forEach((p, i) => { const x = p.x - here.x, y = p.y - here.y, l = Math.hypot(x, y), along = l && (x * dx + y * dy) / l; if (along > 0.6 && l / along ** 2 < far) { far = l / along ** 2; best = i; } });
    if (best >= 0) mean(best, true);
  });

  // ---- listening in: two players take turns, so that one is heard until the next one is there
  const ears = [0, 1].map(() => { const a = new Audio(); a.preload = "none"; a.crossOrigin = "anonymous"; return a; });
  let ear = 0, heard = null, soon = 0, back = null;
  function fade(a, to, ms, then) {
    const from = a.volume, t0 = performance.now(), mine = (a.fading = (a.fading || 0) + 1);
    const step = () => { if (mine !== a.fading) return; const k = Math.min(1, (performance.now() - t0) / ms); a.volume = Math.max(0, Math.min(1, from + (to - from) * k)); if (k < 1) requestAnimationFrame(step); else then?.(); };
    step();
  }
  function listenIn(track) {
    if (heard?.id === track.id) return;
    clearTimeout(soon);
    // only where somebody stays for a moment: whoever crosses twenty lights does not load twenty pieces
    soon = setTimeout(() => {
      const before = ears[ear], a = ears[(ear = 1 - ear)], mine = { id: track.id, a, on: false };
      heard = mine;
      a.src = `${src(track)}#t=${sk.listenInAt(track)}`; a.volume = 0;
      Promise.resolve(a.play()).then(() => {
        if (heard !== mine) return;
        mine.on = true;
        back ??= quiet();
        fade(a, 0.7, 180); fade(before, 0, 180, () => before.pause());
      }).catch(() => { if (heard === mine) heard = null; }); // before the first press a phone allows no sound
    }, 130);
  }
  function stopListening(keep) {
    clearTimeout(soon);
    const was = heard;
    heard = null;
    for (const a of ears) if (!a.paused) fade(a, 0, keep ? 700 : 220, () => a.pause());
    return was?.on ? was : null;
  }
  signal.addEventListener("abort", () => { clearTimeout(soon); ears.forEach((a) => { a.pause(); a.removeAttribute("src"); }); });

  // ---- the hand
  let held = null;
  const spot = (e) => { const r = el.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1]; };
  const lightAt = (e, anywhere) => { const [x, y] = spot(e), far = Math.hypot(x, y); return !anywhere && (far < 0.29 || far > 0.915) ? -1 : index.get(A.near(x, y)[0]?.track.id) ?? -1; };
  const other = (e) => e.target.closest?.(".rec-play, [data-feel]");
  on(el, "pointerdown", (e) => {
    if (e.button || held || other(e)) return;
    const i = lightAt(e);
    if (i < 0) return;
    held = { id: e.pointerId, x: e.clientX, y: e.clientY, slid: false, soon: setTimeout(slide, e.pointerType === "mouse" ? 420 : 240) };
    touch = e.pointerType !== "mouse"; el.classList.toggle("touch", touch);
    if (!touch) { el.setPointerCapture(e.pointerId); e.preventDefault(); }
    mean(i);
  });
  function slide() {
    if (!held || held.slid) return;
    clearTimeout(held.soon);
    held.slid = true; el.classList.add("sliding");
    if (touch) navigator.vibrate?.(8);
    if (places[meant]) listenIn(places[meant].track);
  }
  // once it listens in, the page must not scroll away under the finger
  on(el, "touchmove", (e) => { if (held?.slid && e.cancelable) e.preventDefault(); }, { passive: false });
  on(el, "contextmenu", (e) => { if (held) e.preventDefault(); });
  // a phone lets a page play only what was once started, or loaded, by a touch
  on(document, "pointerup", () => ears.forEach((a) => a.load()), { once: true, capture: true });
  on(el, "pointermove", (e) => {
    if (held && e.pointerId === held.id) {
      const dx = Math.abs(e.clientX - held.x), dy = Math.abs(e.clientY - held.y);
      if (!held.slid && Math.hypot(dx, dy) > 9) { if (touch && dy > dx) return letGo(e, false); slide(); }
      if (held.slid) { const i = lightAt(e, true); mean(i); listenIn(places[i].track); }
      return;
    }
    if (e.pointerType !== "mouse" || held) return;
    if (touch) { touch = false; el.classList.remove("touch"); }
    const i = other(e) ? -1 : lightAt(e);
    if (i < 0) unmean(); else mean(i);
    el.classList.toggle("over", i >= 0);
  });
  function letGo(e, yes) {
    if (!held || e.pointerId !== held.id) return;
    const p = places[meant], slid = held.slid;
    clearTimeout(held.soon);
    held = null; el.classList.remove("sliding");
    const was = stopListening(yes), again = back;
    back = null;
    if (e.pointerType !== "mouse") unmean(yes ? 2600 : 0);
    // where it was heard last is asked when the player has the piece, so that it goes on without a step back
    if (yes && p) play(p.track, slid && was?.id === p.track.id ? () => was.a.currentTime : null);
    else again?.();
  }
  on(el, "pointerup", (e) => letGo(e, true));
  on(el, "pointercancel", (e) => letGo(e, false));
  on(el, "pointerleave", (e) => { if (!held && e.pointerType === "mouse") { unmean(); el.classList.remove("over"); } });
  on(document, "keydown", (e) => { if (held && e.key === "Escape") { e.preventDefault(); letGo({ pointerId: held.id, pointerType: "mouse" }, false); mean(-1); } });
  on(el, "dragstart", (e) => e.preventDefault());
  if (toggle) on(button, "click", toggle); else { button.hidden = true; label.hidden = true; }

  // ---- what plays, where it goes from there, and what is meant by words
  /** From one light to another along the grooves, so that no line runs under the label. */
  function groove(a, b) {
    const ra = Math.hypot(a.x, a.y), rb = Math.hypot(b.x, b.y), from = Math.atan2(a.y, a.x);
    let turn = Math.atan2(b.y, b.x) - from; turn -= TAU * Math.round(turn / TAU);
    const n = Math.max(1, Math.round(Math.abs(turn) / 0.2)), at = (k) => { const r = ra + (rb - ra) * k, w = from + turn * k; return [r * Math.cos(w), r * Math.sin(w)]; };
    const dots = Array.from({ length: n + 1 }, (_, i) => at(i / n)), say = ([x, y]) => `${px(x)} ${px(y)}`;
    // through the middle of every two points, bending towards the points: round, however few there are
    return `M${say(dots[0])}${dots.slice(1, -1).map((p, i) => `Q${say(p)} ${say([(p[0] + dots[i + 2][0]) / 2, (p[1] + dots[i + 2][1]) / 2])}`).join("")}L${say(dots[n])}`;
  }
  let now = null, way = "", wayOf = "";
  function drawWay(ids) {
    const at = now ? ids.indexOf(now.id) : -1, set = ids.join(), key = `${at} ${set}`;
    if (key === way) return;
    const same = wayOf === set;
    way = key; wayOf = set;
    // of a long list only the next hour or so: more lines than that are a tangle
    const from = ids.length > 16 ? Math.max(0, at - 2) : 0, dots = ids.slice(from, from + 16).map((x) => places[index.get(x)]).filter(Boolean);
    wayEl.innerHTML = dots.slice(1).map((p, i) => { const q = dots[i]; return `<path class="${from + i < at ? "past" : ""}${same ? "" : " new"}" style="--n:${i}" pathLength="1" d="${groove(q, p)}"/>`; }).join("");
    const inSet = new Set(ids);
    lights.forEach((l, i) => l.classList.toggle("inset", inSet.has(places[i].track.id)));
    el.classList.toggle("set", ids.length > 1 && ids.length < places.length / 2);
  }
  return {
    atlas: A,
    /** What is on: `share` of it has been heard, `ids` is the set it is in. */
    now(track, { playing = false, waiting = false, share = 0, ids = [] } = {}) {
      const p = places[index.get(track?.id)];
      if (now?.id !== track?.id) {
        now = track;
        lights.forEach((l, i) => l.classList.toggle("now", places[i] === p));
        nowEl.toggleAttribute("hidden", !p);
        if (p) { nowEl.setAttribute("transform", `translate(${px(p.x)} ${px(p.y)})`); nowEl.style.setProperty("--c", colour(p.feel)); put(index.get(track.id)); }
        // it breathes in the piece's own tempo, slowly where nobody counts
        const bpm = track?.sound?.bpm; let beat = bpm ? 60 / bpm : 1.6; while (beat < 0.75) beat *= 2;
        el.style.setProperty("--beat", `${(beat * 2).toFixed(3)}s`);
        if (track) { label.innerHTML = C.art(track, true); el.style.cssText = `${el.style.cssText};${C.vars(track)}`; }
      }
      el.classList.toggle("on", playing); el.classList.toggle("waiting", waiting);
      button.setAttribute("aria-pressed", String(playing));
      if (track) button.setAttribute("aria-label", playing ? t("Pause (M): {title}", track) : t("Play (M): {title}", track));
      el.style.setProperty("--p", share.toFixed(4));
      drawWay(ids);
    },
    /** Only these are lit; null lights them all. */
    only(ids) { const yes = ids && new Set(ids); el.classList.toggle("some", !!yes); lights.forEach((l, i) => l.classList.toggle("lit", !!yes?.has(places[i].track.id))); },
    /** One that is meant elsewhere on the page. */
    point(x) { if (!held) { const i = index.get(x); if (i === undefined) unmean(); else mean(i); } },
    /** Lines from one piece to those that go with it. */
    star(x, ids) {
      const a = places[index.get(x)];
      $(".atl-star", el).innerHTML = a ? ids.map((y) => places[index.get(y)]).filter(Boolean).map((b, i) => `<path class="new" style="--n:${i}" pathLength="1" d="${groove(a, b)}"/>`).join("") : "";
    },
    mark(name, ids) { const yes = new Set(ids); lights.forEach((l, i) => l.classList.toggle(name, yes.has(places[i].track.id))); },
  };
};
