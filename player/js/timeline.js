// Every clip, every note, every knob of what is being made (js/studio.js): the part of Make that "More controls" opens below the
// record. A row for each part along the whole piece; a clip can be cut, doubled, moved and stretched, drums are steps, notes a
// roll, a part has its nine knobs, and pads or a keyboard to play it by hand. It changes the same project as the record does.
window.KlangyTimeline = function timeline({ signal, sk, cat, S, quiet }) {
  const on = (el, type, fn, o) => el.addEventListener(type, fn, { signal, ...o });
  const { st, now, commit, PART, DRUM, sectionName, peaks } = S, app = $("#ma"), pro = $("#st-pro");
  const KNOB = { cut: t("Thin out"), tone: t("Tone"), drive: t("Distort"), crush: t("Crush"), wow: t("Wobble"), chorus: t("Widen"), echo: t("Echo"), space: t("Space"), duck: t("Bow to the kick") };
  const PLAY = { felt: t("felt piano"), keys: t("electric piano"), bell: t("bells"), glass: t("glass"), pluck: t("plucked strings"), reed: t("bowed strings"), "tape pad": t("tape strings"), "warm pad": t("warm pad"), choir: t("choir"), strings: t("strings"), stab: t("stab"), lead: t("synth lead"), sub: t("deep bass"), "round bass": t("round bass"), "saw bass": t("sharp bass"), growl: t("growl"), wobble: t("wobble bass") };
  const NAMED = { Recording: t("Recording"), "Recording, far away": t("Recording, far away"), "Second recording": t("Second recording"), "Held sound": t("Held sound"), Chords: t("Chords"), Tune: t("Tune"), Bass: t("Bass"), Drums: t("Drums"), Crackle: t("Crackle"), "Tape hiss": t("Tape hiss"), Rain: t("Rain") };
  const trackName = (x) => NAMED[x.name] || x.name;
  const beatAt = (el, e) => { const r = el.getBoundingClientRect(); return (Math.min(r.width, Math.max(0, e.clientX - r.left)) / (r.width || 1)) * now().beats; };
  let sel = { track: null, clip: null };

  // ---- the rows and their clips
  const scroller = $("#pr-scroll"), lanes = $("#pr-lanes"), meters = new Map();
  let zoom = 14, snap = 1;
  const headWidth = () => $(".pr-hd", lanes)?.offsetWidth || 150;
  const snapTo = (b) => (snap ? Math.round(b / snap) * snap : b);
  function clipArt(c, p) {
    if (c.kind === "sound") {
      const pk = peaks.get(c.sound); if (!pk) return "";
      const a = Math.floor(c.from * 8), n = Math.max(1, Math.ceil(c.beats * 8)), l = pk.slice(a, a + n); if (c.reverse) l.reverse();
      return `<svg viewBox="0 0 ${n} 20" preserveAspectRatio="none" aria-hidden="true"><path d="${l.map((v, i) => `M${i + 0.5} ${(10 - v * 9).toFixed(1)}V${(10 + v * 9).toFixed(1)}`).join("")}"/></svg>`;
    }
    const list = c.kind === "notes" ? c.notes : c.hits, lo = c.kind === "notes" ? Math.min(...c.notes.map((x) => x.note)) : 0, span = c.kind === "notes" ? Math.max(6, Math.max(...c.notes.map((x) => x.note)) - lo) : 7;
    let d = "";
    for (let r = 0; r * c.loop < c.beats && r < 64; r++) for (const x of list) { const at = r * c.loop + x.at; if (at >= c.beats) continue; const y = c.kind === "notes" ? 18 - (16 * (x.note - lo)) / span : 3 + 2 * sk.DRUMS.indexOf(x.drum); d += `M${at.toFixed(2)} ${y.toFixed(1)}h${Math.min(x.beats || 0.18, c.beats - at).toFixed(2)}`; }
    return `<svg class="art-n" viewBox="0 0 ${c.beats} 20" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>`;
  }
  function paintPro() { paintLanes(); paintStrip(); paintEdit(); paintHands(); }
  function paintLanes() {
    const p = now(), l = st.state().loop;
    lanes.style.setProperty("--bw", `${zoom}px`); lanes.style.setProperty("--beats", p.beats); lanes.style.setProperty("--m", p.metre);
    lanes.innerHTML = `<div class="pr-row pr-ruler"><div class="pr-hd"></div><div class="pr-lane" id="pr-rule">${p.sections.map((s, i) => `<button type="button" class="pr-sec" data-sec="${i}" style="--x:${s.at};--w:${s.beats}">${esc(sectionName(s.name))}</button>`).join("")}${l ? `<i class="pr-loop" style="--x:${l.from};--w:${l.to - l.from}"></i>` : ""}</div></div>`
      + p.tracks.map((x) => `<div class="pr-row${sel.track === x.id ? " on" : ""}" data-track="${esc(x.id)}"><div class="pr-hd"><button type="button" class="pr-name" data-sel="${esc(x.id)}" aria-pressed="${sel.track === x.id}">${esc(trackName(x))}</button><i class="pr-meter" data-m="${esc(x.id)}"></i><span class="pr-ms"><button type="button" data-mute="${esc(x.id)}" aria-pressed="${x.mute}" aria-label="${esc(t("Mute {part}", { part: trackName(x) }))}">M</button><button type="button" data-solo="${esc(x.id)}" aria-pressed="${x.solo}" aria-label="${esc(t("Only {part}", { part: trackName(x) }))}">S</button></span></div><div class="pr-lane" data-lane="${esc(x.id)}">${x.clips.map((c) => `<button type="button" class="pr-clip r-${x.role}${sel.clip === c.id ? " on" : ""}" data-clip="${esc(c.id)}" style="--x:${+c.at.toFixed(4)};--w:${+c.beats.toFixed(4)}" aria-label="${esc(t("{part}, bar {n}", { part: trackName(x), n: Math.floor(c.at / p.metre) + 1 }))}">${clipArt(c, p)}<i class="pr-grip" data-grip></i></button>`).join("")}</div></div>`).join("") + `<i class="pr-now"></i>`;
    meters.clear(); $$("[data-m]", lanes).forEach((el) => meters.set(el.dataset.m, el));
    $("#pr-cut").disabled = $("#pr-double").disabled = $("#pr-del").disabled = !sel.clip;
  }
  on(lanes, "click", (e) => {
    const b = e.target.closest("button"), p = now(); if (!b) return;
    if (b.dataset.sel) { sel = { track: b.dataset.sel, clip: null }; paintPro(); }
    else if (b.dataset.mute) commit(sk.withTrack(p, b.dataset.mute, (x) => ({ ...x, mute: !x.mute })));
    else if (b.dataset.solo) commit(sk.withTrack(p, b.dataset.solo, (x) => ({ ...x, solo: !x.solo })));
    else if (b.dataset.clip && e.detail === 0) choose(b.dataset.clip);
  });
  const choose = (cid) => { sel = { track: sk.clipOf(now(), cid)?.track.id ?? null, clip: cid }; paintPro(); $(`[data-clip="${CSS.escape(cid)}"]`, lanes)?.focus({ preventScroll: true }); };
  let drag = null;
  on(lanes, "pointerdown", (e) => {
    if (e.button) return;
    const c = e.target.closest("[data-clip]"), rule = e.target.closest("#pr-rule");
    if (c) { const f = sk.clipOf(now(), c.dataset.clip); drag = { el: c, clip: f.clip, track: f.track.id, x: e.clientX, y: e.clientY, grip: !!e.target.closest("[data-grip]"), moved: false }; }
    else if (rule) drag = { rule, a: beatAt(rule, e), x: e.clientX, moved: false };
    else { const lane = e.target.closest("[data-lane]"); if (lane) { sel = { track: lane.dataset.lane, clip: null }; st.seek(snapTo(beatAt(lane, e))); paintPro(); } return; }
    if (e.pointerType !== "touch" || drag.clip?.id === sel.clip) lanes.setPointerCapture(e.pointerId); // a finger scrolls, unless the clip was chosen first
  });
  on(lanes, "pointermove", (e) => {
    if (!drag) return;
    const by = (e.clientX - drag.x) / zoom;
    if (!drag.moved && Math.abs(e.clientX - drag.x) < 5 && Math.abs(e.clientY - (drag.y ?? e.clientY)) < 8) return;
    drag.moved = true;
    if (drag.rule) { const b = snapTo(beatAt(drag.rule, e)), a = snapTo(drag.a); drag.loop = { from: Math.min(a, b), to: Math.max(a, b) }; return; }
    if (drag.grip) { drag.beats = Math.max(0.25, snapTo(drag.clip.at + drag.clip.beats + by) - drag.clip.at); drag.el.style.setProperty("--w", drag.beats); }
    else { drag.at = Math.max(0, snapTo(drag.clip.at + by)); drag.el.style.setProperty("--x", drag.at); drag.to = document.elementsFromPoint(e.clientX, e.clientY).map((x) => x.closest?.("[data-track]")?.dataset.track).find(Boolean); }
  });
  on(lanes, "pointerup", (e) => {
    const d = drag; drag = null; if (!d) return;
    if (d.rule) { if (d.loop && d.loop.to - d.loop.from >= 0.5) { st.loop(d.loop); paintLanes(); } else { st.seek(snapTo(d.a)); const s = e.target.closest?.("[data-sec]"); if (s) $("#pr-pos").focus?.(); } return; }
    if (!d.moved) return choose(d.clip.id);
    sel = { track: d.track, clip: d.clip.id };
    if (d.grip) commit(sk.sizeClip(now(), d.clip.id, d.beats)); else commit(sk.moveClip(now(), d.clip.id, d.at, d.to));
  });
  on(lanes, "pointercancel", () => { if (drag) { drag = null; paintLanes(); } });
  const cutClip = () => { const c = sel.clip && sk.clipOf(now(), sel.clip)?.clip; if (!c) return; const at = st.position(); commit(sk.splitClip(now(), c.id, at > c.at && at < c.at + c.beats ? (snap ? Math.round(at * 4) / 4 : at) : c.at + c.beats / 2)); };
  const doubled = () => sel.clip && commit(sk.doubleClip(now(), sel.clip));
  const gone = () => { if (sel.clip) commit(sk.withClip(now(), sel.clip, () => null)); };
  on($("#pr-cut"), "click", cutClip); on($("#pr-double"), "click", doubled); on($("#pr-del"), "click", gone);
  on($("#pr-snap"), "change", (e) => { snap = Number(e.target.value); });
  on($("#pr-in-z"), "click", () => { zoom = Math.min(80, zoom * 1.4); paintLanes(); }); on($("#pr-out-z"), "click", () => { zoom = Math.max(2, zoom / 1.4); paintLanes(); });
  on($("#pr-play"), "click", () => { quiet(); st.toggle(); });
  on($("#pr-click"), "click", () => st.metronome(!st.state().metronome));
  const here = () => now().sections.find((s) => st.position() >= s.at && st.position() < s.at + s.beats) ?? now().sections[0];
  on($("#pr-loop"), "click", () => { const s = here(); st.loop(st.state().loop || !s ? null : { from: s.at, to: s.at + s.beats }); paintLanes(); });
  on($("#pr-twice"), "click", () => { const s = here(); if (s) commit(sk.repeatBeats(now(), s.at, s.at + s.beats)); });
  on($("#pr-less"), "click", () => { const s = here(); if (s && now().sections.length > 1) commit(sk.cutBeats(now(), s.at, s.at + s.beats)); });
  on($("#pr-add"), "change", async (e) => {
    const v = e.target.value, p = now(); e.target.value = "";
    const NEW = { drums: { name: "Drums", role: "drums", kit: "round" }, bass: { name: "Bass", role: "bass", instrument: "round bass" }, chords: { name: "Chords", role: "chords", instrument: "warm pad" }, lead: { name: "Tune", role: "lead", instrument: "felt" } }[v];
    if (!NEW) return;
    const next = sk.addTrack(p, NEW), x = next.tracks.at(-1); if (next === p) return;
    // an empty clip where it stands, so there is something to draw in
    const at = Math.floor(st.position() / p.metre) * p.metre, len = Math.min(p.metre * 4, Math.max(p.metre, p.beats - at)), cid = sk.freshId("c");
    sel = { track: x.id, clip: cid };
    commit(sk.withTrack(next, x.id, (y) => ({ ...y, clips: [{ id: cid, at, beats: len, loop: len, ...(v === "drums" ? { kind: "drums", hits: [] } : { kind: "notes", notes: [] }) }] })));
  });
  // a second recording, fitted by its harmony, from the bar where it stands
  $("#pr-pieces").innerHTML = cat.tracks.map((x) => `<option value="${esc(`${x.title} · ${x.composer}`)}"></option>`).join("");
  on($("#pr-piece"), "change", async (e) => {
    const v = e.target.value, x = cat.tracks.find((y) => `${y.title} · ${y.composer}` === v) || sk.findTracks(cat, v)[0], p = now(); if (!x) return;
    e.target.value = ""; S.say(t("Fitting {title}…", { title: x.title }));
    try {
      const b = await S.heard(x.id), first = Object.values(p.sounds).find((r) => r.make === "loop"), a = first && p.from ? await S.heard(p.from) : null;
      let l = { from: b.phrases[0]?.from ?? 0, beats: b.phrases[0]?.beats ?? 16, semitones: 0 };
      if (a) { const at = a.beats.findIndex((s) => s >= first.marks[0] - 0.02); l = sk.layerOver(a, { from: Math.max(0, at), beats: first.marks.length - 1 }, b, { shift: first.semitones }); }
      else { const root = sk.NAMES.indexOf(p.key.split(" ")[0]), up = (((root - b.key.root) % 12) + 12) % 12; l.semitones = up > 6 ? up - 12 : up; }
      const per = [0.5, 1, 2, 4].reduce((m, k) => (Math.abs(Math.log2(p.bpm / (b.bpm * k))) < Math.abs(Math.log2(p.bpm / (b.bpm * m))) ? k : m), 1), sid = sk.freshId("s"), at = Math.floor(st.position() / p.metre) * p.metre;
      const marks = b.beats.slice(l.from, l.from + l.beats + 1), beats = (marks.length - 1) * per;
      const next = sk.addTrack({ ...p, sounds: { ...p.sounds, [sid]: { name: x.title, source: x.id, semitones: l.semitones, make: "loop", marks, per } }, credits: [...new Set([...p.credits, ...sk.creditsFor(x)])] },
        { name: x.title, role: "original", gain: 0.8, fx: { cut: 0.4, space: 0.3 }, clips: [{ id: sk.freshId("c"), kind: "sound", sound: sid, at, beats, from: 0, gain: 1, in: 0.02, out: 0.06 }] });
      sel = { track: next.tracks.at(-1).id, clip: next.tracks.at(-1).clips[0]?.id }; S.say();
      await commit(next);
    } catch (y) { S.fail(y); }
  });

  // ---- one part's strip: what plays it, how loud, and nine knobs
  const strip = $("#pr-strip");
  const track = () => now()?.tracks.find((x) => x.id === sel.track);
  function paintStrip() {
    const x = track(); strip.hidden = !x; if (!x) return;
    if (strip.contains(document.activeElement) && strip.dataset.for === x.id && document.activeElement.type === "range") return;
    strip.dataset.for = x.id;
    const opt = (list, v, name) => list.map((k) => `<option value="${esc(k)}"${k === v ? " selected" : ""}>${esc(name(k))}</option>`).join("");
    const slide = (k, label, v, lo, hi) => `<label${x.moves?.[k]?.length ? ' class="moves"' : ""}>${esc(label)}<input type="range" min="${lo}" max="${hi}" step="0.01" value="${v}" data-k="${k}"></label>`;
    strip.innerHTML = `<div class="pr-strip-head"><b>${esc(trackName(x))}</b>${x.instrument ? `<select data-play aria-label="${esc(t("Instrument"))}">${opt(sk.INSTRUMENTS, x.instrument, (k) => PLAY[k])}</select>` : ""}${x.kit ? `<select data-kit aria-label="${esc(t("Drums"))}">${opt(sk.KITS, x.kit, (k) => k)}</select>` : ""}<button type="button" class="btn small quiet" data-still ${Object.values(x.moves || {}).some((l) => l?.length) ? "" : "hidden"}>${esc(t("Stop its knobs moving"))}</button><button type="button" class="btn small quiet" data-away>${esc(t("Remove this part"))}</button></div>
      <div class="deck-knobs">${slide("gain", t("Loudness"), x.gain, 0, 1.6)}${slide("pan", t("Side"), x.pan, -1, 1)}${sk.KNOBS.map((k) => slide(k, KNOB[k], x.fx[k], k === "tone" ? -1 : 0, 1)).join("")}</div>`;
  }
  on(strip, "input", (e) => {
    const k = e.target.dataset.k, x = track(); if (!k || !x) return;
    const v = Number(e.target.value);
    if (k !== "pan") st.turn(x.id, k, v);
    // moved by hand, a knob that ran by itself stops; while recording its new way is kept instead
    commit(sk.withTrack(now(), x.id, (y) => { const moves = { ...y.moves }; if (!st.state().recording) delete moves[k]; return k === "gain" || k === "pan" ? { ...y, [k]: v, moves } : { ...y, fx: { ...y.fx, [k]: v }, moves }; }), `${x.id}${k}`);
  });
  on(strip, "change", (e) => { const x = track(); if (e.target.matches("[data-play]")) commit(sk.withTrack(now(), x.id, (y) => ({ ...y, instrument: e.target.value }))); else if (e.target.matches("[data-kit]")) commit(sk.withTrack(now(), x.id, (y) => ({ ...y, kit: e.target.value }))); });
  on(strip, "click", (e) => { const x = track(); if (e.target.closest("[data-still]")) commit(sk.withTrack(now(), x.id, (y) => ({ ...y, moves: {} }))); else if (e.target.closest("[data-away]")) commit({ ...now(), tracks: now().tracks.filter((y) => y.id !== x.id) }); });

  // ---- one clip: steps for drums, a roll for notes, how a slice of sound is played
  const edit = $("#pr-edit");
  const clip = () => (sel.clip ? sk.clipOf(now(), sel.clip)?.clip : null);
  const withNotes = (key, by) => commit(sk.withClip(now(), sel.clip, (c) => ({ ...c, [key]: by(c[key]) })));
  let roll = null;
  function paintEdit() {
    const c = clip(), p = now(); edit.hidden = !c; if (!c) { edit.innerHTML = ""; return; }
    const x = edit.firstElementChild?.scrollLeft || 0;
    if (c.kind === "drums") {
      const n = Math.min(128, Math.ceil(c.loop * 4)), at = new Map(c.hits.map((h) => [`${h.drum} ${Math.round(h.at * 4) % n}`, h.loud]));
      edit.innerHTML = `<div class="pr-steps" style="--n:${n};--m:${p.metre * 4}">${sk.DRUMS.map((d) => `<div class="pr-steprow"><span>${esc(DRUM[d])}</span>${Array.from({ length: n }, (_, i) => { const v = at.get(`${d} ${i}`); return `<button type="button" data-step="${i}" data-d="${d}" aria-pressed="${v !== undefined}" aria-label="${esc(`${DRUM[d]} ${i + 1}`)}"${v !== undefined ? ` style="--v:${v.toFixed(2)}"` : ""}${i % 4 ? "" : ' class="b"'}></button>`; }).join("")}</div>`).join("")}<i class="pr-in"></i></div><p class="beats-hint">${esc(t("Press a step to put a drum there, again to take it away."))}</p>`;
    } else if (c.kind === "notes") {
      const ns = c.notes.map((y) => y.note), mid = track()?.role === "bass" ? 38 : 62, lo = Math.min(...(ns.length ? ns : [mid - 5])) - 4, hi = Math.max(...(ns.length ? ns : [mid + 7])) + 4;
      roll = { lo, hi, loop: c.loop };
      const scale = inKey(p.key);
      edit.innerHTML = `<div class="pr-roll" style="--n:${hi - lo + 1};--beats:${c.loop};--m:${p.metre}"><div class="pr-keys">${Array.from({ length: hi - lo + 1 }, (_, i) => `<span class="${scale.has((hi - i) % 12) ? "in" : ""}">${(hi - i) % 12 === 0 || i === hi - lo ? sk.NAMES[(hi - i) % 12] + (Math.floor((hi - i) / 12) - 1) : ""}</span>`).join("")}</div><div class="pr-grid" id="pr-grid">${c.notes.map((y, i) => `<i class="pr-note" data-note="${i}" style="--x:${y.at};--w:${Math.min(y.beats, c.loop - y.at)};--y:${hi - y.note};--v:${y.loud}"><i data-long></i></i>`).join("")}<i class="pr-in"></i></div></div><p class="beats-hint">${esc(t("Press in the grid for a note, press a note to take it away; drag it, or its end."))}</p>`;
    } else edit.innerHTML = `<div class="beats-row"><button type="button" class="chip" data-back aria-pressed="${!!c.reverse}">${esc(t("Backwards"))}</button><label class="beats-level">${esc(t("Loudness"))} <input type="range" min="0" max="2" step="0.02" value="${c.gain}" data-c="gain"></label><label class="beats-level">${esc(t("Fade in"))} <input type="range" min="0" max="${Math.min(16, c.beats)}" step="0.05" value="${c.in}" data-c="in"></label><label class="beats-level">${esc(t("Fade out"))} <input type="range" min="0" max="${Math.min(16, c.beats)}" step="0.05" value="${c.out}" data-c="out"></label></div>`;
    if (edit.firstElementChild) edit.firstElementChild.scrollLeft = x;
  }
  const inKey = (key) => { const [r, m] = key.split(" "), root = sk.NAMES.indexOf(r); return new Set((m === "minor" ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map((x) => (x + root) % 12)); };
  on(edit, "click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.step !== undefined) {
      const i = Number(b.dataset.step), d = b.dataset.d, had = b.getAttribute("aria-pressed") === "true";
      if (!had && sel.track) st.strike(sel.track, d, 0.8);
      withNotes("hits", (l) => had ? l.filter((h) => h.drum !== d || Math.round(h.at * 4) % Math.ceil(clip().loop * 4) !== i) : [...l, { drum: d, at: i / 4, loud: 0.85 }].sort((x, y) => x.at - y.at)).then(() => $(`[data-step="${i}"][data-d="${d}"]`, edit)?.focus({ preventScroll: true }));
    } else if (b.hasAttribute("data-back")) commit(sk.withClip(now(), sel.clip, (c) => ({ ...c, reverse: !c.reverse })));
  });
  on(edit, "input", (e) => { const k = e.target.dataset.c; if (k) commit(sk.withClip(now(), sel.clip, (c) => ({ ...c, [k]: Number(e.target.value) })), `${sel.clip}${k}`); });
  let pull = null;
  on(edit, "pointerdown", (e) => {
    const g = e.target.closest("#pr-grid"); if (!g || e.button) return;
    const n = e.target.closest("[data-note]"), r = g.getBoundingClientRect(), beat = r.width / roll.loop, row = r.height / (roll.hi - roll.lo + 1);
    const note = roll.hi - Math.floor((e.clientY - r.top) / row), at = Math.floor(((e.clientX - r.left) / beat) * 4) / 4;
    pull = { n, i: n ? Number(n.dataset.note) : -1, long: e.target.hasAttribute("data-long"), x: e.clientX, y: e.clientY, beat, row, note, at, was: n ? clip().notes[Number(n.dataset.note)] : null };
    if (n) edit.setPointerCapture(e.pointerId);
    st.press(sel.track, pull.was?.note ?? note); setTimeout(() => st.release(sel.track, pull?.was?.note ?? note), 220);
  });
  on(edit, "pointermove", (e) => {
    if (!pull?.n) return;
    const dx = Math.round(((e.clientX - pull.x) / pull.beat) * 4) / 4, dy = pull.long ? 0 : Math.round((pull.y - e.clientY) / pull.row);
    if (!dx && !dy && !pull.next) return;
    const w = pull.was, top = roll.loop;
    pull.next = pull.long ? { ...w, beats: Math.max(0.125, Math.min(top - w.at, w.beats + dx)) } : { ...w, at: Math.max(0, Math.min(top - 0.25, w.at + dx)), note: Math.max(12, Math.min(120, w.note + dy)) };
    pull.n.style.setProperty("--x", pull.next.at); pull.n.style.setProperty("--w", pull.next.beats); pull.n.style.setProperty("--y", roll.hi - pull.next.note);
  });
  on(edit, "pointerup", () => {
    const d = pull; pull = null; if (!d) return;
    if (d.was) { st.release(sel.track, d.was.note); withNotes("notes", (l) => d.next ? l.map((x, i) => (i === d.i ? d.next : x)) : l.filter((_, i) => i !== d.i)); }
    else withNotes("notes", (l) => [...l, { at: d.at, beats: 0.5, note: d.note, loud: 0.75 }].sort((a, b) => a.at - b.at));
  });

  // ---- by hand: pads for drums, a keyboard for everything with notes; what is played while recording goes into the piece
  const hands = $("#pr-hands"), PADS = { KeyA: "kick", KeyS: "snare", KeyD: "clap", KeyF: "hat", KeyG: "open", KeyH: "tom", KeyJ: "rim", KeyK: "ride" };
  const KEYS = ["KeyA", "KeyW", "KeyS", "KeyE", "KeyD", "KeyF", "KeyT", "KeyG", "KeyY", "KeyH", "KeyU", "KeyJ", "KeyK", "KeyO", "KeyL"];
  let octave = 0; const legend = new Map(); // code → what the key says on this keyboard
  navigator.keyboard?.getLayoutMap?.().then((m) => { m.forEach((v, k) => legend.set(k, v.toUpperCase())); hands.dataset.for = ""; if (now() && !pro.hidden) paintHands(); }).catch(() => {});
  const says = (c) => legend.get(c) || c.slice(3);
  const player = () => { const x = track(); return x && (x.kit || x.instrument) ? x : now()?.tracks.find((y) => y.kit) || now()?.tracks.find((y) => y.instrument) || null; };
  const base = (x) => (x.role === "bass" ? 36 : 60) + octave * 12;
  function paintHands() {
    const x = player(), key = x ? `${x.id}${x.kit || ""}${x.instrument ? octave : ""}${now().key}` : "none";
    if (hands.dataset.for === key) return; hands.dataset.for = key;
    if (!x) { hands.innerHTML = ""; return; }
    const scale = inKey(now().key);
    hands.innerHTML = `<p class="mf-label">${esc(t("Play it: {part}", { part: trackName(x) }))}</p>` + (x.kit ? `<div class="pads">${Object.entries(PADS).map(([c, d]) => `<button type="button" class="pad" data-pad="${d}"><kbd>${esc(says(c))}</kbd><span>${esc(DRUM[d])}</span></button>`).join("")}</div>`
      : `<div class="pr-piano">${KEYS.map((c, i) => { const n = base(x) + i; return `<button type="button" class="${[1, 3, 6, 8, 10].includes(n % 12) ? "black" : "white"}${scale.has(n % 12) ? " in" : ""}" data-key="${n}" aria-label="${sk.NAMES[n % 12]}"><kbd>${esc(says(c))}</kbd></button>`; }).join("")}</div><div class="beats-row"><button type="button" class="btn small quiet" data-oct="-1">${esc(t("Lower"))}</button><button type="button" class="btn small quiet" data-oct="1">${esc(t("Higher"))}</button><p class="beats-hint">${esc(t("The marked keys belong to the key of the piece."))}</p></div>`);
  }
  const lit = (el) => { if (!el) return; el.classList.remove("hit"); void el.offsetWidth; el.classList.add("hit"); };
  const beatPad = (d) => { const x = player(); if (x?.kit) { st.strike(x.id, d); lit($(`[data-pad="${d}"]`, hands)); } };
  const downKeys = new Map();
  const press = (n, from) => { const x = player(); if (!x?.instrument || downKeys.has(from)) return; downKeys.set(from, [x.id, n]); st.press(x.id, n); $(`[data-key="${n}"]`, hands)?.classList.add("down"); };
  const lift = (from) => { const h = downKeys.get(from); if (!h) return; downKeys.delete(from); st.release(...h); $(`[data-key="${h[1]}"]`, hands)?.classList.remove("down"); };
  on(hands, "pointerdown", (e) => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.pad) { e.preventDefault(); beatPad(b.dataset.pad); } else if (b.dataset.key) { e.preventDefault(); press(Number(b.dataset.key), `p${e.pointerId}`); } });
  for (const ev of ["pointerup", "pointercancel"]) addEventListener(ev, (e) => lift(`p${e.pointerId}`), { signal });
  on(hands, "click", (e) => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.oct) { octave = Math.max(-2, Math.min(2, octave + Number(b.dataset.oct))); paintHands(); } else if (e.detail === 0 && b.dataset.pad) beatPad(b.dataset.pad); else if (e.detail === 0 && b.dataset.key) { press(Number(b.dataset.key), "enter"); setTimeout(() => lift("enter"), 300); } });

  // ---- its own buttons
  on($("#pr-rec"), "click", S.record); on($("#pr-mic"), "click", S.sing);
  on($("#pr-grid-q"), "change", (e) => S.tidy(Number(e.target.value)));
  on($("#pr-stems"), "click", S.saveParts); on($("#pr-out"), "click", S.saveProject);
  on($("#pr-in"), "change", (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) S.openFile(f); });

  // ---- drawing
  const isOpen = () => !pro.hidden;
  function paint() {
    const p = now(); if (!p) return;
    if (sel.track && !p.tracks.some((x) => x.id === sel.track)) sel = { track: null, clip: null };
    if (sel.clip && !sk.clipOf(p, sel.clip)) sel.clip = null;
    if (isOpen()) paintPro();
  }
  function paintState() {
    const s = st.state(), play = $("#pr-play");
    $("#pr-rec").setAttribute("aria-pressed", String(s.recording || S.singing())); $("#pr-loop").setAttribute("aria-pressed", String(!!s.loop)); $("#pr-click").setAttribute("aria-pressed", String(s.metronome));
    play.setAttribute("aria-pressed", String(s.playing)); play.textContent = s.playing ? t("Pause") : t("Play");
    if (isOpen()) follow();
  }
  let going = false;
  function follow() {
    if (going || signal.aborted) return;
    going = true;
    requestAnimationFrame(() => {
      going = false;
      const p = now(); if (!p || !isOpen() || app.dataset.now !== "make") return;
      const at = st.position();
      lanes.style.setProperty("--at", at.toFixed(3));
      $("#pr-pos").textContent = `${Math.floor(at / p.metre) + 1}.${Math.floor(at % p.metre) + 1}`;
      for (const [k, el] of meters) el.style.setProperty("--l", st.level(k).toFixed(3));
      const c = sel.clip && sk.clipOf(p, sel.clip)?.clip;
      if (c && c.kind !== "sound") $("#pr-edit").style.setProperty("--in", at >= c.at && at < c.at + c.beats ? (((at - c.at) % c.loop) / c.loop).toFixed(4) : "-1");
      if (!st.state().playing) return;
      const x = at * zoom, left = scroller.scrollLeft, seen = scroller.clientWidth - headWidth();
      if (x < left || x > left + seen - 40) scroller.scrollLeft = x - 40;
      follow();
    });
  }
  S.on((what) => { if (what === "project") paint(); else if (what === "state") paintState(); else if (what === "peaks" && isOpen()) paintLanes(); });

  // ---- the keyboard, while it is open and nobody is writing
  const typing = (e) => e.target.closest?.("input:not([type=range]), textarea, select");
  document.addEventListener("keydown", (e) => {
    if (!isOpen() || app.dataset.now !== "make" || !now() || typing(e) || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    const take1 = () => { e.preventDefault(); e.stopPropagation(); };
    if ((e.key === "Delete" || e.key === "Backspace") && sel.clip) { take1(); gone(); return; }
    if (sel.clip && e.target.dataset?.clip && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { take1(); const c = clip(), cid = c.id; commit(sk.moveClip(now(), cid, c.at + (e.key === "ArrowLeft" ? -1 : 1) * (snap || 0.25))).then(() => $(`[data-clip="${CSS.escape(cid)}"]`, lanes)?.focus({ preventScroll: true })); return; }
    const x = player(); if (!x) return;
    if (x.kit && PADS[e.code]) { take1(); if (!e.repeat) beatPad(PADS[e.code]); }
    else if (x.instrument && KEYS.includes(e.code)) { take1(); if (!e.repeat) press(base(x) + KEYS.indexOf(e.code), e.code); }
  }, { signal, capture: true });
  document.addEventListener("keyup", (e) => lift(e.code), { signal });
  addEventListener("blur", () => [...downKeys.keys()].forEach(lift), { signal });

  return {
    isOpen,
    open(yes) {
      if (yes && !now()) return;
      pro.hidden = !yes; if (!yes) return;
      const p = now(); zoom = Math.max(3, Math.min(14, (scroller.clientWidth - 160) / p.beats));
      paintPro(); paintState();
      pro.scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
    },
  };
};
