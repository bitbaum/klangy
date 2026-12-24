// A track that is being made, drawn as a record (js/make.js puts it in the middle of Make). Its rim is the whole piece from
// beginning to end, with the names of its sections. Its plate is the four bars that sound now, one ring for each part: the
// recording as its own wave, drums as beads, notes as arcs, high ones further out. The plate stands still and a hand of light
// goes round it, so that a thing can be pressed; behind the hand there is already what comes next. One ring is open, wide
// enough for a finger: a press in it puts a drum or a note there, or takes it away; a press on another ring opens that one.
window.KlangyWheel = function wheel({ signal, sk, host, S, open, changed }) {
  const TAU = 2 * Math.PI, BARS = 4;
  // from the outside in, and how wide each is while it is not open
  const RINGS = { drums: 1.5, lead: 1, original: 1.3, mine: 1, chords: 0.9, bass: 0.9, cloud: 0.5, noise: 0.35 };
  const LANES = [["hat", "open", "ride"], ["snare", "clap", "rim"], ["kick", "tom"]], laneOf = (d) => LANES.findIndex((l) => l.includes(d));
  const OUT = 0.985, IN = 0.36, WIDE = 4.4;
  const on = (el, type, fn, o) => el.addEventListener(type, fn, { signal, ...o });
  host.innerHTML = `<svg class="whl-rim" viewBox="0 0 200 200" aria-hidden="true"><defs></defs><g class="rim-all"></g></svg><svg class="whl-rim rim-done" viewBox="0 0 200 200" aria-hidden="true"><g></g></svg><svg class="whl-rim whl-names" viewBox="0 0 200 200" aria-hidden="true"></svg>
    <div class="whl-go" role="slider" tabindex="0" aria-label="${esc(t("Place in the piece"))}" aria-valuemin="0" aria-valuemax="0" aria-valuenow="0"></div>
    <div class="whl-plate"><i class="whl-vinyl" aria-hidden="true"></i><canvas aria-hidden="true"></canvas></div><span class="whl-inks" aria-hidden="true" hidden>${Object.keys(RINGS).map((r) => `<i class="r-${r}"></i>`).join("")}</span>`;
  const canvas = $("canvas", host), g = canvas.getContext("2d"), plate = $(".whl-plate", host), go = $(".whl-go", host), done = $(".rim-done", host);
  const ink = {};
  let p = null, R = 0, scale = 1, rings = [], wide = {}, layers = [], stale = true, hover = null, ghost = null, shake = 0;

  // ---- what is where
  const span = () => BARS * p.metre;
  const windowAt = (at) => Math.floor(Math.min(at, p.beats - 0.01) / span());
  /** What lies behind the hand: the next four bars, or in a loop the same ones again. */
  const after = (w) => { const l = S.st.state().loop; return l && l.to <= (w + 1) * span() + 0.01 ? windowAt(l.from) : w + 1; };
  const angleOf = (beat) => (TAU * beat) / span() - TAU / 4;
  function measure() {
    const there = Object.keys(RINGS).filter((r) => p.tracks.some((x) => x.role === r && x.clips.length));
    const w = (r) => RINGS[r] + (WIDE - RINGS[r]) * (wide[r] || 0), sum = there.reduce((n, r) => n + w(r), 0) || 1;
    let r = OUT;
    rings = there.map((role) => {
      const h = ((OUT - IN) * w(role)) / sum, list = p.tracks.filter((x) => x.role === role && x.clips.length), notes = list.flatMap((x) => x.clips.flatMap((c) => (c.kind === "notes" ? c.notes.map((n) => n.note) : [])));
      const lo = notes.length ? Math.min(...notes) : 0, hi = notes.length ? Math.max(...notes) : 0, room = Math.max(0, (role === "bass" ? 12 : 14) - (hi - lo)) / 2;
      const ring = { role, out: r, in: r - h + 0.014, list, off: list.every((x) => x.mute) || (p.tracks.some((x) => x.solo) && !list.some((x) => x.solo)), lo: Math.floor(lo - room) - 1, hi: Math.ceil(hi + room) + 1 };
      r -= h;
      return ring;
    });
  }
  const height = (ring, note) => ring.in + ((note - ring.lo + 0.5) / (ring.hi - ring.lo + 1)) * (ring.out - ring.in);
  const lane = (ring, n) => ring.out - ((n + 0.5) / 3) * (ring.out - ring.in);
  /** What each ring sounds in one of the windows; kept, because it is asked for on every frame. */
  let heard = new Map();
  function sounding(w) {
    if (!heard.has(w)) heard.set(w, rings.map((ring) => ring.list.flatMap((x) => sk.soundingIn(x, w * span(), (w + 1) * span()).map((e) => ({ ...e, track: x.id, loud: e.loud * Math.min(1, 0.35 + x.gain * 0.65) })))));
    if (heard.size > 6) heard.delete(heard.keys().next().value);
    return heard.get(w);
  }

  // ---- drawing
  const inks = () => { for (const el of $$(".whl-inks i", host)) ink[el.className.slice(2)] = getComputedStyle(el).color; ink.line = getComputedStyle(host).getPropertyValue("--whl-line").trim() || "gray"; ink.hand = getComputedStyle(host).getPropertyValue("--whl-hand").trim() || "white"; };
  const point = (r, a) => [R + r * R * Math.cos(a), R + r * R * Math.sin(a)];
  function arc(c, r, a, z) { c.beginPath(); c.arc(R, R, Math.max(0.1, r * R), a, z); c.stroke(); }
  function bead(c, r, a, size) { const [x, y] = point(r, a); c.beginPath(); c.arc(x, y, size, 0, TAU); c.fill(); }
  /** One thing that sounds. `lit` from 0 to 1 is how much it is being heard at this moment. */
  function mark(c, ring, e, from, lit = 0) {
    const a = angleOf(e.at - from), size = (ring.out - ring.in) * R;
    if (e.drum) {
      const n = laneOf(e.drum), r = lane(ring, n < 0 ? 1 : n), most = Math.min(size / 6.4, R * 0.036), dot = Math.max(1.1, most * (0.5 + 0.5 * e.loud)) * (1 + 0.35 * lit);
      if (n === 0) { const l = dot * (e.drum === "hat" ? 0.95 : 1.5); c.lineWidth = Math.max(1.2, dot * 0.75); c.beginPath(); c.moveTo(...point(r - l / R, a)); c.lineTo(...point(r + l / R, a)); c.stroke(); }
      else if (e.drum === "clap" || e.drum === "rim" || e.drum === "tom") { const [x, y] = point(r, a); c.lineWidth = Math.max(1, dot * 0.5); c.beginPath(); c.arc(x, y, dot * 0.85, 0, TAU); c.stroke(); }
      else bead(c, r, a, n === 2 ? dot * 1.15 : dot);
    } else if (e.note !== undefined) {
      const step = size / (ring.hi - ring.lo + 1), thick = Math.max(1.6, Math.min(R * 0.03, step * 1.5)) * (1 + 0.3 * lit), r = height(ring, e.note), cap = thick / 2 / (r * R);
      c.lineWidth = thick;
      arc(c, r, a + cap, Math.max(a + cap + 0.004, angleOf(Math.min(e.at + e.beats, from + span()) - from) - cap));
    }
  }
  function wave(c, ring, e, from) {
    const pk = S.peaks.get(e.sound), mid = (ring.in + ring.out) / 2, half = (ring.out - ring.in) / 2, top = pk?.top || (pk ? (pk.top = Math.max(0.05, ...pk)) : 1);
    c.lineWidth = Math.max(1, (TAU * mid * R) / span() / 8 / 2.1);
    c.beginPath();
    for (let k = 0; k < e.beats * 8; k++) {
      const at = e.at + k / 8, i = Math.floor(e.reverse ? (e.from + e.beats) * 8 - k - 1 : e.from * 8 + k), v = pk ? Math.min(1, (pk[i] || 0) / top) ** 0.8 * (0.4 + 0.6 * e.loud) : 0.12, a = angleOf(at + 1 / 16 - from), l = Math.max(0.006, half * v * 0.94);
      c.moveTo(...point(mid - l, a)); c.lineTo(...point(mid + l, a));
    }
    c.stroke();
  }
  /** Four bars as they stand, drawn once and then only laid down. */
  function drawn(w) {
    const at = layers.find((l) => l.w === w);
    if (at) return at.canvas;
    const old = layers.length > 2 ? layers.shift() : { canvas: document.createElement("canvas") }, c = old.canvas.getContext("2d");
    old.canvas.width = old.canvas.height = canvas.width; old.w = w; layers.push(old);
    if (w < 0 || w * span() >= p.beats) return old.canvas;
    c.setTransform(scale, 0, 0, scale, 0, 0); c.lineCap = "round";
    const from = w * span(), now = sounding(w);
    rings.forEach((ring, n) => {
      const isOpen = ring.role === open(), size = (ring.out - ring.in) * R, dim = ring.off ? 0.2 : 1;
      c.strokeStyle = ink.line; c.fillStyle = ink.line; c.lineWidth = 1;
      if (isOpen) {
        // the open one shows where a thing can go
        c.globalAlpha = 0.1; c.lineWidth = size; arc(c, (ring.in + ring.out) / 2, 0, TAU); c.lineWidth = 1;
        const drums = ring.role === "drums", steps = drums || ring.list.some((x) => x.instrument) ? span() * (drums ? 4 : 2) : 0;
        c.globalAlpha = 0.55;
        for (let s = 0; s < steps; s++) { const a = angleOf((s * span()) / steps); if (drums) LANES.forEach((_, l) => bead(c, lane(ring, l), a, s % 4 ? 0.8 : 1.5)); else bead(c, ring.in + 0.012, a, s % 2 ? 0.8 : 1.5); }
      } else { c.globalAlpha = 0.16; arc(c, ring.in - 0.007, 0, TAU); }
      c.strokeStyle = ink[ring.role]; c.fillStyle = ink[ring.role];
      for (const e of now[n]) {
        if (e.sound) { if (ring.role === "cloud" || ring.role === "noise") { c.globalAlpha = dim * (ring.role === "cloud" ? 0.38 : 0.3) * (0.5 + 0.5 * e.loud); } else c.globalAlpha = dim * 0.72; c.lineCap = "butt"; wave(c, ring, e, from); c.lineCap = "round"; } else { c.globalAlpha = dim * (isOpen ? 0.94 : 0.72); mark(c, ring, e, from); }
      }
    });
    c.globalAlpha = 0.5; c.strokeStyle = ink.line; c.lineWidth = 1;
    for (let b = 0; b < BARS; b++) { const a = angleOf(b * p.metre); c.beginPath(); c.moveTo(...point(IN, a)); c.lineTo(...point(IN + 0.03, a)); c.moveTo(...point(OUT - 0.02, a)); c.lineTo(...point(1, a)); c.stroke(); }
    return old.canvas;
  }
  const sector = (a, z) => { g.beginPath(); g.moveTo(R, R); g.arc(R, R, R * 1.02, a, z); g.closePath(); g.clip(); };
  const lay = (layer) => {
    g.drawImage(layer, 0, 0, 2 * R, 2 * R);
    // bent down it gets rough, bent up it leaves a second, fainter self behind
    const bend = sk.bendOf(p);
    if (bend.y < -0.05 && shake) { g.globalAlpha = -0.5 * bend.y; g.drawImage(layer, shake * 5 * bend.y, -shake * 3 * bend.y, 2 * R, 2 * R); g.globalAlpha = 1; }
    if (bend.y > 0.05) { const by = R * 0.05 * bend.y; g.globalAlpha = 0.45 * bend.y; g.drawImage(layer, -by, -by, 2 * (R + by), 2 * (R + by)); g.globalAlpha = 1; }
  };
  function draw() {
    if (!p || !R) return;
    if (stale) { layers.forEach((l) => { l.w = -9; }); heard = new Map(); stale = false; }
    const at = S.st.position(), w = windowAt(at), playing = S.st.state().playing, hand = angleOf(at - w * span());
    shake = playing && !reduceMotion ? Math.random() - 0.5 : 0;
    g.setTransform(scale, 0, 0, scale, 0, 0); g.clearRect(0, 0, 2 * R, 2 * R);
    if (playing) {
      const next = drawn(after(w)), now = drawn(w);
      // what sounds on the first beat stands right at the top: it belongs to one of the two, not half to each
      const top = -TAU / 4 - 0.07;
      g.save(); sector(hand, top + TAU); lay(now); g.restore();
      g.save(); sector(top, hand); lay(next); g.restore();
    } else lay(drawn(w));
    g.lineCap = "round";
    if (playing) {
      // what has just been struck still glows while the hand moves on
      const now = sounding(w);
      rings.forEach((ring, n) => {
        if (ring.off) return;
        g.strokeStyle = ink[ring.role]; g.fillStyle = ink[ring.role]; g.shadowColor = ink[ring.role];
        for (const e of now[n]) {
          if (e.sound || at < e.at) continue;
          const held = Math.max(e.drum ? 0.3 : e.beats, 0.2), lit = at < e.at + held ? 1 : 1 - (at - e.at - held) / 0.9;
          if (lit <= 0) continue;
          g.globalAlpha = lit; g.shadowBlur = (reduceMotion ? 6 : 16) * lit;
          mark(g, ring, e, w * span(), reduceMotion ? 0 : e.drum ? 1 - Math.min(1, (at - e.at) / 0.4) : 0.4);
        }
      });
      g.shadowBlur = 0; g.globalAlpha = 1;
      if (g.createConicGradient) {
        const light = g.createConicGradient(hand - 0.62, R, R); light.addColorStop(0, "transparent"); light.addColorStop(0.62 / TAU, ink.hand); light.addColorStop(0.62 / TAU + 0.0005, "transparent");
        g.globalAlpha = 0.2; g.fillStyle = light; g.beginPath(); g.arc(R, R, OUT * R, 0, TAU); g.arc(R, R, IN * R, 0, TAU, true); g.fill();
      }
    }
    g.globalAlpha = playing ? 0.95 : 0.6; g.strokeStyle = ink.hand; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(...point(IN, hand)); g.lineTo(...point(OUT, hand)); g.stroke();
    if (ghost) { const ring = rings.find((x) => x.role === ghost.role); if (ring) { g.globalAlpha = 0.9; g.strokeStyle = g.fillStyle = ghost.off ? ink.line : ink[ring.role]; g.setLineDash(ghost.off ? [3, 3] : []); mark(g, ring, ghost.e, ghost.from, 0.6); g.setLineDash([]); } }
    else if (hover) { const ring = rings.find((x) => x.role === hover); if (ring) { g.globalAlpha = 0.09; g.strokeStyle = ink.hand; g.lineWidth = (ring.out - ring.in) * R; arc(g, (ring.in + ring.out) / 2, 0, TAU); } }
    g.globalAlpha = 1;
  }

  // ---- the rim: how full the piece is, section by section, and where it is now
  function rim() {
    const n = 180, full = sk.fullness(p, n), d = [];
    for (let k = 0; k < n; k++) {
      const at = ((k + 0.5) / n) * p.beats, s = p.sections[sk.sectionAt(p, at)], edge = s ? Math.min(at - s.at, s.at + s.beats - at) / p.beats : 1;
      if (edge < 0.0022) continue; // a gap between two sections
      const a = (TAU * (k + 0.5)) / n - TAU / 4, r2 = 83.4 + 8 * full[k] ** 1.3;
      d.push(`M${(100 + 82.4 * Math.cos(a)).toFixed(1)} ${(100 + 82.4 * Math.sin(a)).toFixed(1)}L${(100 + r2 * Math.cos(a)).toFixed(1)} ${(100 + r2 * Math.sin(a)).toFixed(1)}`);
    }
    for (const el of [$(".rim-all", host), $("g", done)]) el.innerHTML = `<path d="${d.join("")}"/>`;
    // a name lies along its section; in the lower half it runs the other way round, or it would stand on its head
    const size = Math.min(8.5, Math.max(4.4, 2200 / (host.clientWidth || 480)));
    $(".whl-names", host).style.fontSize = `${size.toFixed(2)}px`;
    $(".whl-names", host).innerHTML = p.sections.map((s, i) => {
      const a = (TAU * s.at) / p.beats - TAU / 4, z = (TAU * (s.at + s.beats)) / p.beats - TAU / 4, mid = (a + z) / 2, low = Math.sin(mid) > 0.15, r = low ? 93.7 + size * 0.76 : 93.7, name = S.sectionName(s.name);
      const from = low ? z : a, to = low ? a : z, at = (x) => `${(100 + r * Math.cos(x)).toFixed(2)} ${(100 + r * Math.sin(x)).toFixed(2)}`;
      if ((z - a) * r < name.length * size * 0.55 + 2) return "";
      return `<path id="whl-s${i}" fill="none" d="M${at(from)}A${r} ${r} 0 ${z - a > Math.PI ? 1 : 0} ${low ? 0 : 1} ${at(to)}"/><text data-s="${i}"><textPath href="#whl-s${i}" startOffset="50%" text-anchor="middle">${esc(name)}</textPath></text>`;
    }).join("");
    go.setAttribute("aria-valuemax", String(Math.round(sk.projectSeconds(p))));
  }
  let section = -1;
  function follow() {
    if (!p) return;
    const at = S.st.position(), s = sk.sectionAt(p, at);
    done.style.setProperty("--p", (at / p.beats).toFixed(4));
    if (s !== section) { $$("text", host).forEach((x) => x.classList.toggle("now", Number(x.dataset.s) === s)); section = s; go.setAttribute("aria-valuetext", S.sectionName(p.sections[s]?.name || "")); }
  }

  // ---- opening a ring
  let moving = 0;
  function openTo() {
    cancelAnimationFrame(moving);
    const t0 = performance.now(), from = { ...wide }, to = open();
    const step = (at) => {
      const k = reduceMotion ? 1 : Math.min(1, (at - t0) / 260), e = 1 - (1 - k) ** 3;
      for (const r of Object.keys(RINGS)) wide[r] = (from[r] || 0) + ((r === to ? 1 : 0) - (from[r] || 0)) * e;
      if (p) { measure(); stale = true; draw(); }
      if (k < 1 && !signal.aborted) moving = requestAnimationFrame(step);
    };
    step(reduceMotion ? t0 : performance.now());
  }

  // ---- a hand on the plate
  /** The ring, the beat and the thing under a point; `null` in the middle and outside. */
  function under(x, y, touch) {
    const box = canvas.getBoundingClientRect(), dx = x - box.left - box.width / 2, dy = y - box.top - box.height / 2, r = Math.hypot(dx, dy) / (box.width / 2);
    if (!p || r < IN - 0.015 || r > 1.01) return null;
    const ring = rings.find((k) => r >= k.in - 0.014) || rings.at(-1); if (!ring) return null;
    if (ring.role !== open()) return { ring };
    const turn = (((Math.atan2(dy, dx) + TAU / 4) / TAU) % 1 + 1) % 1, beat = turn * span(), at = S.st.position(), w = windowAt(at);
    // behind the hand lies what comes next
    const from = (S.st.state().playing && beat < at - w * span() ? after(w) : w) * span(), here = from + beat;
    if (here >= p.beats) return { ring };
    const list = sounding(from / span())[rings.indexOf(ring)], arcOf = (TAU * r * (box.width / 2)) / span(); // pixels to a beat
    if (ring.role === "drums") {
      const kit = ring.list.find((k) => k.kit); if (!kit) return { ring };
      const n = Math.max(0, Math.min(2, Math.floor(((ring.out - r) / (ring.out - ring.in)) * 3))), grid = arcOf * 0.25 < (touch ? 15 : 7) ? 0.5 : 0.25, step = Math.round(beat / grid) * grid;
      const there = list.filter((e) => laneOf(e.drum) === n && Math.abs(e.at - from - beat) <= Math.max(0.13, 9 / arcOf)).sort((a, b) => Math.abs(a.at - from - beat) - Math.abs(b.at - from - beat))[0];
      if (there) return { ring, track: kit.id, drum: there.drum, beat: there.at, off: true, e: there, from, grid };
      // the drum of this lane that the piece uses
      const used = LANES[n].map((d) => [list.filter((e) => e.drum === d).length, d]).sort((a, b) => b[0] - a[0])[0], drum = used[0] ? used[1] : LANES[n][0];
      const to = (from + step) % p.beats;
      return { ring, track: kit.id, drum, beat: to, grid, from, e: { at: from + (step % span()), beats: 0.25, loud: 0.85, drum } };
    }
    const player = ring.list.find((k) => k.instrument); if (!player) return { ring };
    const near = list.filter((e) => e.note !== undefined && here > e.at - 0.12 && here < e.at + e.beats + 0.06).map((e) => [Math.abs(height(ring, e.note) - r) * (box.width / 2), e]).sort((a, b) => a[0] - b[0])[0];
    if (near && near[0] < (touch ? 13 : 7)) return { ring, track: near[1].track, note: near[1].note, beat: Math.max(near[1].at, 0), off: true, e: near[1], from };
    const raw = ring.lo + ((r - ring.in) / (ring.out - ring.in)) * (ring.hi - ring.lo + 1) - 0.5, scaleOf = inKey(p.key), note = [0, 1, -1, 2, -2].map((d) => Math.round(raw) + d).find((x) => scaleOf.has(((x % 12) + 12) % 12)), step = Math.round(beat * 2) / 2;
    return { ring, track: player.id, note, beat: (from + step) % p.beats, from, e: { at: from + (step % span()), beats: 0.5, loud: 0.75, note } };
  }
  const inKey = (key) => { const [r, m] = key.split(" "), root = sk.NAMES.indexOf(r); return new Set((m === "minor" ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map((x) => (x + root) % 12)); };
  /** Puts it there or takes it away, and lets it be heard. */
  function put(u, want) {
    const got = u.drum ? sk.withHit(p, u.track, u.beat, u.drum, { grid: u.grid }) : sk.withNote(p, u.track, u.beat, u.note);
    if (!got || (want !== undefined && got.on !== want)) return null;
    if (got.on) { if (u.drum) S.st.strike(u.track, u.drum, 0.8); else { S.st.press(u.track, u.note, 0.75); setTimeout(() => S.st.release(u.track, u.note), 240); } }
    S.commit(got.project, `hand${strokes}`);
    changed(u, got.on);
    return got.on;
  }
  let hand = null, strokes = 0;
  const show = (u) => { const was = hover, had = ghost; hover = u?.ring.role ?? null; ghost = u?.e ? { role: u.ring.role, e: u.e, from: u.from, off: u.off } : null; plate.classList.toggle("can", !!u); if (was !== hover || had?.e !== ghost?.e) draw(); };
  on(plate, "pointerdown", (e) => {
    if (e.button > 0) return;
    const touch = e.pointerType !== "mouse", u = under(e.clientX, e.clientY, touch); if (!u) return;
    if (!touch) e.preventDefault();
    hand = { u, touch, x: e.clientX, y: e.clientY, last: "" };
    if (touch || !u.e) return show(u);
    plate.setPointerCapture(e.pointerId);
    // with a mouse it happens at once, and goes on along the ring: a row of hats is one stroke
    strokes++; hand.want = put(u); hand.last = `${u.drum || u.note} ${u.beat}`; show(null);
  });
  on(plate, "pointermove", (e) => {
    const u = under(e.clientX, e.clientY, e.pointerType !== "mouse");
    if (!hand) { if (e.pointerType === "mouse") show(u); return; }
    if (hand.touch) { hand.u = u; return show(u); }
    if (hand.want == null || !u?.drum || u.drum !== hand.u.drum || !!u.off === hand.want) return;
    const is = `${u.drum} ${u.beat}`; if (is === hand.last) return;
    hand.last = is; put(u, hand.want);
  });
  on(plate, "pointerup", (e) => {
    const h = hand; hand = null; if (!h) return;
    if (h.touch) { const u = h.u; show(null); strokes++; if (u?.e) put(u); else if (u) changed(u); } else if (!h.u.e) changed(h.u);
    if (e.pointerType !== "mouse") show(null);
  });
  on(plate, "pointercancel", () => { hand = null; show(null); });
  on(plate, "pointerleave", () => { if (!hand) show(null); });
  // the rim: to the bar one presses on
  const beatAt = (e) => { const r = go.getBoundingClientRect(), a = Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) + TAU / 4; return ((((a / TAU) % 1) + 1) % 1) * p.beats; };
  on(go, "pointerdown", (e) => { if (!p || e.button > 0) return; S.st.seek(Math.floor(beatAt(e) / p.metre) * p.metre); follow(); draw(); });
  on(go, "keydown", (e) => { const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!by || !p) return; e.preventDefault(); e.stopPropagation(); S.st.seek(Math.max(0, S.st.position() + by * p.metre)); follow(); draw(); });

  function sized() {
    const w = plate.clientWidth; if (!w) return;
    scale = Math.min(2, devicePixelRatio || 1); R = w / 2; canvas.width = canvas.height = Math.round(w * scale); stale = true;
    if (p) { inks(); rim(); section = -1; follow(); draw(); }
  }
  const seen = new ResizeObserver(sized); seen.observe(plate);
  signal.addEventListener("abort", () => { seen.disconnect(); cancelAnimationFrame(moving); });
  return {
    /** The piece as it is now. */
    set(next) { const other = !p || p.sections !== next.sections || p.beats !== next.beats, parts = !p || p.tracks !== next.tracks; p = next; if (parts || other) rim(); if (other) section = -1; inks(); measure(); stale = true; if (ghost) ghost = null; follow(); draw(); },
    clear() { p = null; g.clearRect(0, 0, canvas.width, canvas.height); for (const el of $$(".whl-rim g, .whl-names", host)) el.innerHTML = ""; },
    /** Before there is one: how loud the recording is, all around. */
    promise(levels) { if (p) return; const n = levels.length; $(".rim-all", host).innerHTML = `<path d="${levels.map((v, k) => { const a = (TAU * (k + 0.5)) / n - TAU / 4, r2 = 83.4 + 8 * v; return `M${(100 + 82.4 * Math.cos(a)).toFixed(1)} ${(100 + 82.4 * Math.sin(a)).toFixed(1)}L${(100 + r2 * Math.cos(a)).toFixed(1)} ${(100 + r2 * Math.sin(a)).toFixed(1)}`; }).join("")}"/>`; },
    peaks() { stale = true; draw(); }, frame() { follow(); draw(); }, openTo, sized, under,
    /** For the browser test: where a thing lies on the screen. */
    find: (role, beat, what) => { const ring = rings.find((x) => x.role === role); if (!ring) return null; const b = canvas.getBoundingClientRect(), r = what?.drum ? lane(ring, laneOf(what.drum)) : what?.note ? height(ring, what.note) : (ring.in + ring.out) / 2, a = angleOf(beat); return [b.left + (b.width / 2) * (1 + r * Math.cos(a)), b.top + (b.height / 2) * (1 + r * Math.sin(a))]; },
  };
};
