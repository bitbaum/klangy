// The desk (Mix → Desk): two decks for mixing by hand, with the keyboard, a pointer or a MIDI controller.
// A deck here plays the decoded recording through a stretcher (Signalsmith Stretch, MIT, js/vendor/stretch.js),
// so it can run faster or slower without changing its pitch, start on a beat, loop and fall into step with the
// other deck. What a press means, where the beats are and how one goes over to the other deck is decided in
// @bitbaum/soundkit (createDeck, createDesk, KEYS, midiMap); this file draws it and passes the hands on.
onPage((signal) => {
  const host = $("#desk"), view = host?.closest("[data-view]"), box = host?.parentElement;
  if (!host || !window.KlangySound) return;
  const on = (el, type, fn, o) => el.addEventListener(type, fn, { signal, ...o });
  const able = !!window.AudioWorklet && !!window.WebAssembly;
  const wide = matchMedia("(min-width: 60rem) and (pointer: fine)");
  const kept = (() => { try { return localStorage.getItem("klangy:mix"); } catch { return null; } })();
  let mode = able && (kept ? kept === "desk" : wide.matches) ? "desk" : "simple";
  const modeBtns = $$("[data-mix-mode]");
  function setMode(m, keep) {
    mode = able ? m : "simple";
    box.dataset.mix = mode;
    modeBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mixMode === mode)));
    if (keep) try { localStorage.setItem("klangy:mix", mode); } catch {}
    if (mode === "desk") build();
  }
  modeBtns.forEach((b) => { b.hidden = !able; on(b, "click", () => setMode(b.dataset.mixMode, true)); });
  // a set sent to the decks from elsewhere on the page is played by the simple ones, which mix by themselves
  for (const id of ["#mset-mix", "#touch"]) { const el = $(id); if (el) on(el, el.tagName === "FORM" ? "submit" : "click", () => setMode("simple"), { capture: true }); }

  let built = false;
  function build() {
    if (built) return;
    built = true;
    window.KlangySound.ready.then((ready) => { if (!signal.aborted) start(ready); });
  }

  function start({ P, sk, cat, audio, clock, rec }) {
    const byId = new Map(cat.tracks.map((x) => [x.id, x]));
    const AB = ["a", "b"], NAME = ["A", "B"];
    const keys = { ...Object.fromEntries(Object.keys(sk.KEYS).map((code) => [code, code.replace(/^Key|^Digit/, "").replace("ArrowLeft", "←").replace("ArrowRight", "→").replace("Comma", ",").replace("Period", ".").replace("Enter", "↵")])) };
    const keyOf = (control) => { const code = Object.keys(sk.KEYS).find((c) => sk.KEYS[c].plain === control); return code ? keys[code] : ""; };
    const btn = (control, label, more = "") => `<button type="button" class="dk-b" data-c="${control}" aria-pressed="false" ${more}><span>${label}</span>${keyOf(control) ? `<kbd data-k="${control}">${esc(keyOf(control))}</kbd>` : ""}</button>`;
    const WAYS = { fade: t("Fade"), bass: t("Swap the basses"), filter: t("Filter"), echo: t("Leave it in an echo"), cut: t("Cut") };
    const ROWS = [["high", t("High")], ["mid", t("Middle")], ["low", t("Low")], ["filter", t("Filter")], ["echo", t("Echo")], ["level", t("Loudness")]];
    const deckHtml = (i) => { const d = AB[i]; return `
      <article class="dk-deck" data-d="${i}" aria-label="${esc(t("Deck {name}", { name: NAME[i] }))}">
        <header><span class="deck-n" aria-hidden="true">${NAME[i]}</span><p class="deck-now"><b class="dk-title">${esc(t("Empty"))}</b><span class="dk-by">${esc(t("Choose a piece below"))}</span></p><p class="dk-nums"><output class="dk-bpm"></output><output class="dk-key"></output><output class="dk-left"></output></p></header>
        <canvas class="dk-over" height="44" role="slider" tabindex="0" aria-label="${esc(t("Position on deck {name}", { name: NAME[i] }))}" aria-valuemin="0" aria-valuemax="0" aria-valuenow="0"></canvas>
        <div class="dk-row">${btn(`${d}.play`, esc(t("Play")))}${btn(`${d}.cue`, esc(t("Cue")))}${btn(`${d}.sync`, esc(t("In step")))}${btn(`${d}.keylock`, esc(t("Same pitch")), 'data-x')}</div>
        <div class="dk-row dk-x">${btn(`${d}.back`, "◀ 4", `aria-label="${esc(t("Four beats back"))}"`)}${btn(`${d}.on`, "4 ▶", `aria-label="${esc(t("Four beats on"))}"`)}${btn(`${d}.loop`, esc(t("Loop")))}${btn(`${d}.loopHalf`, "½", `aria-label="${esc(t("Half the loop"))}"`)}${btn(`${d}.loopDouble`, "×2", `aria-label="${esc(t("Double the loop"))}"`)}</div>
        <div class="dk-row dk-hots dk-x" role="group" aria-label="${esc(t("Places to come back to"))}">${[1, 2, 3, 4].map((n) => btn(`${d}.hot${n}`, String(n))).join("")}</div>
        <div class="dk-row dk-speed dk-x">${btn(`${d}.slower`, "−", `aria-label="${esc(t("Hold it back"))}"`)}<label>${esc(t("Speed"))} <output class="dk-pct"></output><input type="range" data-c="${d}.speed" min="-1" max="1" step="0.01" value="0"></label>${btn(`${d}.faster`, "+", `aria-label="${esc(t("Push it on"))}"`)}</div>
      </article>`; };
    host.innerHTML = `
      <div class="dk-zoom" aria-hidden="true"><canvas data-z="0" height="56"></canvas><canvas data-z="1" height="56"></canvas></div>
      <div class="dk-grid">${deckHtml(0)}
        <div class="dk-mid">
          <div class="dk-strips dk-x"><span></span><b>A</b><b>B</b>${ROWS.map(([name, label]) => `<span>${esc(label)}</span>${AB.map((d, i) => `<input type="range" data-c="${d}.${name}" min="${name === "echo" || name === "level" ? 0 : -1}" max="1" step="0.01" value="${name === "level" ? 1 : 0}" aria-label="${esc(`${label}, ${NAME[i]}`)}">`).join("")}`).join("")}</div>
          <label class="dk-fader"><span>A</span><input type="range" data-c="fader" min="0" max="1" step="0.005" value="0" aria-label="${esc(t("Slide from deck A to deck B"))}"><span>B</span></label>
          <div class="dk-row dk-go">${btn("toA", esc(t("To A")))}${btn("toB", esc(t("To B")))}</div>
          <div class="dk-row dk-go"><select id="dk-way" aria-label="${esc(t("How to go over"))}">${Object.entries(WAYS).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("")}</select><select id="dk-bars" aria-label="${esc(t("Over how many bars"))}">${[2, 4, 8, 16, 32].map((n) => `<option value="${n}"${n === 8 ? " selected" : ""}>${esc(t("{n} bars", { n }))}</option>`).join("")}</select></div>
          <div class="dk-row dk-x">${btn("record", esc(t("Record the set")))}<button type="button" class="dk-b" id="dk-midi"><span>${esc(t("Connect a controller"))}</span></button><button type="button" class="dk-b" id="dk-learn" aria-pressed="false" hidden><span>${esc(t("Teach it"))}</span></button></div>
          <button type="button" class="dk-b dk-more" id="dk-more" aria-pressed="false"><span>${esc(t("All the controls"))}</span></button>
          <p class="dk-say" id="dk-say" aria-live="polite"></p>
        </div>${deckHtml(1)}
      </div>
      <div class="dk-find"><label for="dk-q">${esc(t("Put a piece on a deck"))}</label><input type="search" id="dk-q" autocomplete="off" spellcheck="false" placeholder="${esc(t("Title, composer, instrument"))}"><ul class="dk-list" id="dk-list"></ul></div>
      <p class="dk-hint">${esc(t("The left hand plays deck A, the right hand deck B: the keys are written on the buttons. Shift and the key of a place puts that place here."))}</p>`;
    const say = (text) => { $("#dk-say").textContent = text; };
    // a phone shows what a set needs first: play, cue, in step, the fader and the way over; the rest is one press away
    on($("#dk-more"), "click", (e) => { const all = host.classList.toggle("dk-all"); e.currentTarget.setAttribute("aria-pressed", String(all)); });
    const deckEls = $$(".dk-deck", host), zooms = $$("[data-z]", host), overs = deckEls.map((el) => $(".dk-over", el));
    // letters as this keyboard prints them
    navigator.keyboard?.getLayoutMap?.().then((m) => { for (const [code, k] of Object.entries(sk.KEYS)) { const ch = m.get(code); if (ch && /^Key|^Digit|Comma|Period/.test(code)) $$(`[data-k="${k.plain}"]`, host).forEach((el) => { el.textContent = ch.toUpperCase(); }); } }).catch(() => {});

    // ---- the engine: made at the first touch, since a browser gives sound only then
    let E = null, making = null;
    const tracks = [null, null], grids = [null, null], peaks = [null, null], loads = [0, 0];
    function engine() {
      if (E) { if (E.ctx.state === "suspended") E.ctx.resume().catch(() => {}); return Promise.resolve(E); }
      return (making ??= (async () => {
        const ctx = new AudioContext({ latencyHint: "interactive" });
        const url = new URL("js/vendor/stretch.js", document.baseURI).href;
        const Stretch = (await import(url)).default;
        Stretch.moduleUrl = url; // the same file is the worklet: this page runs no script made on the fly
        const safe = ctx.createDynamicsCompressor(); // two loud moments at once must not crackle
        safe.threshold.value = -3; safe.knee.value = 0; safe.ratio.value = 20; safe.attack.value = 0.002; safe.connect(ctx.destination);
        const master = ctx.createGain(); master.connect(safe);
        const nodes = [await Stretch(ctx), await Stretch(ctx)];
        const ahead = (await nodes[0].latency()) || 0.12;
        const strips = nodes.map((n) => sk.webStrip(ctx, n, master));
        const now = () => ctx.currentTime;
        const decks = nodes.map((n) => sk.createDeck({ stretch: n, now, ahead, onChange: later }));
        const desk = sk.createDesk({ decks, strips, now, master: (v) => master.gain.setTargetAtTime(v, ctx.currentTime, 0.02), onAsk: asked, onChange: later });
        E = { ctx, nodes, decks, desk, safe };
        later();
        return E;
      })().catch((e) => { making = null; say(t("The desk could not start in this browser.")); throw e; }));
    }

    async function load(i, x) {
      const mine = ++loads[i];
      say(t("Putting {title} on deck {name}…", { title: x.title, name: NAME[i] }));
      const e = await engine();
      try {
        const [bytes, heard] = await Promise.all([
          fetch(new URL(x.src || `audio/${x.id}.mp3`, document.baseURI)).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }),
          fetch(new URL(`data/heard/${x.id}.json`, document.baseURI)).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        ]);
        const buf = await e.ctx.decodeAudioData(bytes);
        if (mine !== loads[i]) return;
        const L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L;
        // the outline: the loudest moment of every hundredth of a second
        const per = Math.round(buf.sampleRate / 100), pk = new Float32Array(Math.ceil(L.length / per));
        for (let k = 0, at = 0; k < pk.length; k++) { let m = 0; for (const end = Math.min(L.length, at + per); at < end; at += 4) { const v = L[at] < 0 ? -L[at] : L[at]; if (v > m) m = v; } pk[k] = m; }
        let top = 0.05; for (let k = 0; k < pk.length; k++) if (pk[k] > top) top = pk[k];
        for (let k = 0; k < pk.length; k++) pk[k] /= top;
        e.decks[i].unload();
        await e.nodes[i].dropBuffers();
        await e.nodes[i].addBuffers([L, R]);
        if (mine !== loads[i]) return;
        const h = heard ? sk.unpackHeard(heard) : null;
        const g = h && h.beats.length > 8 ? sk.gridOf(h) : null;
        tracks[i] = x; peaks[i] = pk; grids[i] = g ? { ...g, downs: new Set(g.downs), steady: h.steady } : null;
        e.decks[i].loaded(buf.duration, g);
        e.desk.loaded(i, x.id);
        say(g && h.steady < 0.5 ? t("{title} has no steady beat: it plays, but it will not fall into step.", { title: x.title }) : "");
        list();
        later();
      } catch { if (mine === loads[i]) say(t("That file would not play.")); }
    }

    // ---- what was asked of the page: a recording of the set
    let recorder = null;
    function asked(what, isOn) {
      if (what !== "record" || !E) return;
      if (isOn && !recorder && window.MediaRecorder) {
        const out = E.ctx.createMediaStreamDestination(); E.safe.connect(out);
        const parts = []; recorder = new MediaRecorder(out.stream);
        recorder.ondataavailable = (ev) => { if (ev.data.size) parts.push(ev.data); };
        recorder.onstop = () => {
          E.safe.disconnect(out);
          const blob = new Blob(parts, { type: recorder.mimeType || "audio/webm" }), a = document.createElement("a");
          a.href = URL.createObjectURL(blob); a.download = `klangy-set-${new Date().toISOString().slice(0, 16).replace(/[T:]/g, "-")}.${/ogg/.test(blob.type) ? "ogg" : "webm"}`;
          document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
          try { localStorage.setItem("klangy:lastset", JSON.stringify(E.desk.log())); } catch {}
          recorder = null; say(t("The set is saved as a file."));
        };
        recorder.start(1000); say(t("Recording the set."));
      } else if (!isOn && recorder) recorder.stop();
    }

    // ---- drawing
    const css = getComputedStyle(host), ink = () => ({ wave: css.getPropertyValue("--ink-3") || "#999", done: css.getPropertyValue("--accent") || "#e8c07a", line: css.getPropertyValue("--ink-5") || "#777", hot: css.getPropertyValue("--phosphor") || "#7fe0d0" });
    function fit(c) { const r = c.getBoundingClientRect(), k = devicePixelRatio || 1, w = Math.round(r.width * k), h = Math.round(r.height * k); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return [w, h]; }
    function drawOver(i, s) {
      const c = overs[i], [w, h] = fit(c), g = c.getContext("2d"), pk = peaks[i], col = ink();
      g.clearRect(0, 0, w, h);
      if (!pk || !s.seconds) return;
      const done = (s.position / s.seconds) * w, n = pk.length / w;
      for (let x = 0; x < w; x++) { let m = 0; for (let k = Math.floor(x * n), end = Math.floor((x + 1) * n); k < end; k++) if (pk[k] > m) m = pk[k]; const y = Math.max(1, m * h * 0.95); g.fillStyle = x < done ? col.done : col.wave; g.fillRect(x, (h - y) / 2, 1, y); }
      if (s.loop) { g.fillStyle = "rgba(127,224,208,0.25)"; g.fillRect((s.loop.from / s.seconds) * w, 0, Math.max(2, ((s.loop.to - s.loop.from) / s.seconds) * w), h); }
      g.fillStyle = col.hot; s.hot.forEach((at) => { if (at != null) g.fillRect((at / s.seconds) * w - 1, 0, 2, h); });
      g.fillStyle = col.done; g.fillRect((s.cue / s.seconds) * w - 1, 0, 2, 6);
    }
    function drawZoom(i, s) {
      const c = zooms[i], [w, h] = fit(c), g = c.getContext("2d"), pk = peaks[i], col = ink();
      g.clearRect(0, 0, w, h);
      if (!pk || !s.seconds) return;
      // eight seconds as they are heard: a deck running faster shows more of its recording, so beats in step stand in line
      const span = 8 * (s.rate || 1), from = s.position - span / 2, perPx = span / w;
      g.fillStyle = col.wave;
      for (let x = 0; x < w; x++) { const k = Math.floor((from + x * perPx) * 100); if (k < 0 || k >= pk.length) continue; const y = Math.max(1, pk[k] * h * 0.9); g.fillRect(x, (h - y) / 2, 1, y); }
      const gr = grids[i];
      if (gr) { let lo = 0, hi = gr.beats.length; while (lo < hi) { const m = (lo + hi) >> 1; if (gr.beats[m] < from) lo = m + 1; else hi = m; }
        for (let b = lo; b < gr.beats.length && gr.beats[b] < from + span; b++) { const x = Math.round((gr.beats[b] - from) / perPx), one = gr.downs.has(b); g.fillStyle = one ? col.done : col.line; g.fillRect(x, one ? 0 : h * 0.2, one ? 2 : 1, one ? h : h * 0.6); } }
      if (s.loop) { g.fillStyle = "rgba(127,224,208,0.22)"; g.fillRect((s.loop.from - from) / perPx, 0, (s.loop.to - s.loop.from) / perPx, h); }
      g.fillStyle = col.hot; g.fillRect(Math.round(w / 2) - 1, 0, 2, h);
    }
    const idle = { loaded: false, playing: false, position: 0, seconds: 0, beat: 0, rate: 1, bpm: 0, keylock: true, transpose: 0, cue: 0, hot: [], loop: null, synced: false };
    const stateOf = (i) => E?.decks[i].state() ?? idle;
    const wheel = (x) => { const k = sk.parseKey(x?.key || x?.sound?.keyIn || ""); return k ? sk.camelot(k) : ""; };
    let asked2 = false;
    function later() { if (asked2) return; asked2 = true; requestAnimationFrame(() => { asked2 = false; paint(); }); }
    function paint() {
      if (signal.aborted) return;
      const v = E?.desk.state().values ?? {};
      deckEls.forEach((el, i) => {
        const s = stateOf(i), x = tracks[i], d = AB[i];
        el.classList.toggle("playing", s.playing);
        $(".dk-title", el).textContent = x ? x.title : t("Empty");
        $(".dk-by", el).textContent = x ? x.composer : t("Choose a piece below");
        $(".dk-key", el).textContent = x ? wheel(x) : "";
        const pressed = { play: s.playing, sync: s.synced, keylock: s.keylock, loop: !!s.loop };
        for (const [name, isOn] of Object.entries(pressed)) $(`[data-c="${d}.${name}"]`, el).setAttribute("aria-pressed", String(isOn));
        [0, 1, 2, 3].forEach((n) => $(`[data-c="${d}.hot${n + 1}"]`, el).setAttribute("aria-pressed", String(s.hot[n] != null)));
        $$("button[data-c]", el).forEach((b) => { b.disabled = !s.loaded; });
        $(`[data-c="${d}.sync"]`, el).disabled = !s.loaded || !grids[i] || grids[i].steady < 0.5;
        $(".dk-pct", el).textContent = s.loaded && Math.abs(s.rate - 1) > 0.0005 ? `${s.rate > 1 ? "+" : "−"}${(Math.abs(s.rate - 1) * 100).toFixed(1)}%` : "";
        const sp = $(`[data-c="${d}.speed"]`, el); if (document.activeElement !== sp) sp.value = String(Math.max(-1, Math.min(1, (s.rate - 1) / 0.08)));
      });
      $$("input[data-c]", host).forEach((inp) => { const c = inp.dataset.c; if (c.endsWith(".speed") || document.activeElement === inp || !(c in v)) return; inp.value = String(v[c]); });
      $('[data-c="record"]', host).setAttribute("aria-pressed", String(!!v.record));
      frame();
    }
    let ticking = false;
    function frame() {
      if (signal.aborted) return;
      const going = E?.desk.state().going;
      if (going) { E.desk.tick(); const f = $('[data-c="fader"]', host); if (document.activeElement !== f) f.value = String(E.desk.value("fader")); }
      let moving = !!going;
      [0, 1].forEach((i) => {
        const s = stateOf(i), el = deckEls[i];
        if (s.playing) moving = true;
        $(".dk-bpm", el).textContent = s.bpm && grids[i]?.steady >= 0.5 ? s.bpm.toFixed(1) : "";
        $(".dk-left", el).textContent = s.loaded ? `−${clock(Math.max(0, s.seconds - s.position))}` : "";
        overs[i].setAttribute("aria-valuemax", String(Math.round(s.seconds))); overs[i].setAttribute("aria-valuenow", String(Math.round(s.position)));
        drawOver(i, s); drawZoom(i, s);
        // the end of the recording: the deck stops by itself
        if (s.playing && !s.loop && s.position >= s.seconds - 0.03) E.decks[i].pause();
      });
      if (moving && !ticking && !view.hidden) { ticking = true; requestAnimationFrame(() => { ticking = false; frame(); }); }
    }

    // ---- the list of pieces: what goes with the deck that plays comes first
    function list() {
      const words = $("#dk-q").value.trim(), air = stateOf(0).playing ? tracks[0] : stateOf(1).playing ? tracks[1] : tracks[0] || tracks[1];
      const here = new Set(tracks.map((x) => x?.id));
      let found = sk.findTracks(cat, words).filter((x) => !here.has(x.id));
      // what was typed is in the order of what was meant; else what goes with the deck that plays comes first
      if (!words && air) found = found.map((x) => [rec.matcher.cost(air, x), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
      else if (!words) found = found.filter((x) => x.sound?.bpm && x.era === "Contemporary").concat(found.filter((x) => !(x.sound?.bpm && x.era === "Contemporary")));
      $("#dk-list").innerHTML = found.slice(0, 8).map((x) => `<li><span class="dk-what"><b>${esc(x.title)}</b> <span>${esc(x.composer)}${wheel(x) ? ` · ${esc(wheel(x))}` : ""}${x.sound?.bpm ? ` · ${Math.round(x.sound.bpm)}` : ""}</span></span>${[0, 1].map((i) => `<button type="button" class="dk-b dk-put" data-put="${esc(x.id)}" data-on="${i}" aria-label="${esc(t("Put {title} on deck {name}", { title: x.title, name: NAME[i] }))}">${NAME[i]}</button>`).join("")}</li>`).join("") || `<li>${esc(t("Nothing matches."))}</li>`;
    }
    on($("#dk-q"), "input", list);
    on($("#dk-list"), "click", (e) => { const b = e.target.closest("[data-put]"); if (b) load(Number(b.dataset.on), byId.get(b.dataset.put)); });
    list();

    // ---- hands: pointer, keys, a controller
    const hush = () => { if (P.playing()) P.pause(); window.__klangyDecks?.M.stop(); window.KlangyStudio?.pause?.(); };
    on(audio, "play", () => { if (E) E.decks.forEach((d) => d.pause()); });
    function move(m) {
      const d = m.control[1] === "." ? (m.control[0] === "b" ? 1 : 0) : -1, name = m.control.split(".")[1] || m.control;
      if ((name === "toA" || name === "toB") && !tracks[name === "toA" ? 0 : 1]) return say(t("There is nothing on that deck yet."));
      if (d >= 0 && !tracks[d] && sk.CONTROLS[m.control] !== "level" && sk.CONTROLS[m.control] !== "balance") return;
      engine().then((e) => {
        if (("down" in m && m.down) && (name === "play" || name === "cue" || name === "toA" || name === "toB" || name === "blend")) hush();
        e.desk.move(m);
        if ("down" in m && m.down && name === "sync" && !e.decks[d].state().synced) say(t("These two are too far apart in tempo to fall into step."));
        midi?.placed(m.control, e.desk.value(m.control));
        later();
      });
    }
    const HOLD = new Set(["cue", "slower", "faster"]);
    on(host, "pointerdown", (e) => {
      const b = e.target.closest("button[data-c]");
      if (!b || b.disabled) return;
      const control = b.dataset.c;
      if (learning) { midi.learn(control, e.shiftKey); say(t("Now touch the pad, knob or fader that should move it.")); return; }
      const hot = /hot\d$/.test(control);
      move({ control, shift: e.shiftKey, down: true, set: hot && e.shiftKey });
      if (HOLD.has(control.split(".")[1])) { b.setPointerCapture(e.pointerId); const up = () => { move({ control, shift: false, down: false }); b.removeEventListener("pointerup", up); b.removeEventListener("pointercancel", up); }; b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up); }
    });
    // a button reached with Tab is pressed with Enter or Space
    on(host, "click", (e) => { const b = e.target.closest("button[data-c]"); if (b && !b.disabled && e.detail === 0) { move({ control: b.dataset.c, shift: false, down: true }); move({ control: b.dataset.c, shift: false, down: false }); } });
    on(host, "input", (e) => {
      const c = e.target.dataset?.c;
      if (c) engine().then((en) => { en.desk.set(c, Number(e.target.value)); midi?.placed(c, Number(e.target.value)); later(); });
    });
    on(host, "dblclick", (e) => { const c = e.target.dataset?.c; if (c && e.target.matches("input")) { const rest = c.endsWith(".level") ? 1 : 0; e.target.value = String(rest); engine().then((en) => { en.desk.set(c, rest); later(); }); } });
    on($("#dk-way"), "change", () => engine().then((e) => e.desk.setStyle($("#dk-way").value, Number($("#dk-bars").value))));
    on($("#dk-bars"), "change", () => engine().then((e) => e.desk.setStyle($("#dk-way").value, Number($("#dk-bars").value))));
    overs.forEach((c, i) => {
      on(c, "pointerdown", (e) => { const s = stateOf(i); if (!s.loaded) return; const r = c.getBoundingClientRect(); E.decks[i].seek(((e.clientX - r.left) / r.width) * s.seconds); later(); });
      on(c, "keydown", (e) => { const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (by && tracks[i]) { e.preventDefault(); e.stopPropagation(); move({ control: `${AB[i]}.${by > 0 ? "on" : "back"}`, shift: false, down: true }); } });
    });
    // the keyboard is the desk's while the desk is on the screen, and nobody is writing
    const typing = (el) => el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && el.type !== "range");
    const live = () => mode === "desk" && !view.hidden && app().dataset.now === view.dataset.view;
    const app = () => $("#ma");
    for (const type of ["keydown", "keyup"]) window.addEventListener(type, (e) => {
      if (!live() || e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
      const m = sk.keyMove(e.code, type === "keydown", e.shiftKey);
      if (!m) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.repeat) return;
      if (type === "keyup" && sk.CONTROLS[m.control] !== "hold") return;
      move(m);
    }, { signal, capture: true });
    // a MIDI controller: any one, taught by touching it
    let midi = null, learning = false;
    on($("#dk-midi"), "click", async () => {
      if (!navigator.requestMIDIAccess) return say(t("This browser cannot hear a controller. Chrome, Edge and Firefox can."));
      try {
        const access = await navigator.requestMIDIAccess();
        midi ??= sk.midiMap(localStorage, "klangy:midi");
        const hear = (port) => { port.onmidimessage = (ev) => { const msg = sk.readMidi(ev.data); if (!msg) return; const was = midi.learning(), m = midi.take(msg); if (was && !midi.learning()) { learning = false; $("#dk-learn").setAttribute("aria-pressed", "false"); say(t("Learned. It is kept on this device.")); } if (m) move(m); }; };
        access.inputs.forEach(hear);
        access.onstatechange = (ev) => { if (ev.port.type === "input" && ev.port.state === "connected") hear(ev.port); };
        const names = [...access.inputs.values()].map((p) => p.name).filter(Boolean);
        say(names.length ? t("Connected: {names}. Press “Teach it”, then a button here, then touch the controller.", { names: names.join(", ") }) : t("No controller is plugged in yet. Plug one in: it is heard at once."));
        $("#dk-learn").hidden = false;
      } catch { say(t("The browser did not allow the controller.")); }
    });
    on($("#dk-learn"), "click", () => { learning = !learning; $("#dk-learn").setAttribute("aria-pressed", String(learning)); if (!learning) midi?.learn(null); say(learning ? t("Press the button, knob or fader here that the controller should move.") : ""); });
    on(host, "pointerdown", (e) => { const inp = e.target.closest("input[data-c]"); if (learning && inp) { e.preventDefault(); midi.learn(inp.dataset.c, e.shiftKey); say(t("Now touch the pad, knob or fader that should move it.")); } }, { capture: true });
    $$("[data-show]").forEach((b) => on(b, "click", () => setTimeout(later, 0)));
    on(window, "resize", later);
    paint();
  }
  setMode(mode);
});
