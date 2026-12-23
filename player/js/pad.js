// The sound field in Mix (the simple decks): one hand for echo, distortion and space instead of five thin
// sliders. Press and drag in the field: up is more of the chosen effect, left is darker, right is brighter;
// let go and the sound is as it was (unless "Keep it" is on). With the keyboard and the mouse together:
// hold 1, 2 or 3 and move the mouse anywhere, let the key go and it is gone. It plays the deck that sounds.
onPage((signal) => {
  const el = $("#fxpad"), view = el?.closest("[data-view]"), area = $("#fxpad-area"), dot = $("#fxpad-dot");
  if (!el || !area) return;
  const on = (node, type, fn, o) => node.addEventListener(type, fn, { signal, ...o });
  const box = $(".ma-in", view), keep = $("#fxpad-keep");
  const KEYS = { Digit1: "echo", Digit2: "drive", Digit3: "space" };
  let which = "echo", held = null; // held: { deck, before, by: "pointer" | a key's code }
  const choose = (name) => { which = name; $$("[data-pad]", el).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.pad === name))); };
  on($("#fxpad-which"), "click", (e) => { const b = e.target.closest("[data-pad]"); if (b) choose(b.dataset.pad); });
  const usable = () => !view.hidden && box.dataset.mix !== "desk" && !!window.KlangyMix;
  function grab(by) {
    const M = window.KlangyMix, pl = M.playing(), deck = pl[0] !== pl[1] ? (pl[0] ? 0 : 1) : M.air();
    held = { deck, before: M.sound(deck), by };
    el.classList.add("held");
  }
  /** x and y from 0 to 1 across the field (or the window): y up is more, x left is darker. */
  function play(x, y) {
    if (!held) return;
    const M = window.KlangyMix, much = Math.max(0, Math.min(1, y)), side = Math.max(-1, Math.min(1, x * 2 - 1));
    M.setSound(held.deck, which, Math.max(held.before[which], much));
    M.setSound(held.deck, "tone", Math.abs(side) < 0.12 ? held.before.tone : side);
    dot.style.left = `${Math.max(0, Math.min(1, x)) * 100}%`; dot.style.top = `${(1 - much) * 100}%`;
  }
  function release() {
    if (!held) return;
    const M = window.KlangyMix, h = held; held = null;
    el.classList.remove("held");
    if (keep.checked) return;
    for (const name of ["echo", "drive", "space", "tone"]) M.setSound(h.deck, name, h.before[name]);
    dot.style.left = "50%"; dot.style.top = "100%";
  }
  const inArea = (e) => { const r = area.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height]; };
  on(area, "pointerdown", (e) => { if (!usable()) return; e.preventDefault(); try { area.setPointerCapture(e.pointerId); } catch {} grab("pointer"); play(...inArea(e)); });
  on(area, "pointermove", (e) => { if (held?.by === "pointer") play(...inArea(e)); });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) on(area, type, () => { if (held?.by === "pointer") release(); });
  // a key held, the mouse moved: the whole window is the field
  const typing = (n) => n?.closest?.("input:not([type=range]):not([type=checkbox]), textarea, select, [contenteditable]");
  on(window, "keydown", (e) => {
    const name = KEYS[e.code];
    if (!name || e.repeat || e.metaKey || e.ctrlKey || e.altKey || typing(e.target) || !usable() || held) return;
    e.preventDefault(); choose(name); grab(e.code);
    play(last[0], last[1]);
  });
  on(window, "keyup", (e) => { if (held?.by === e.code) release(); });
  on(window, "blur", release);
  let last = [0.5, 0.5];
  on(window, "mousemove", (e) => { last = [e.clientX / innerWidth, 1 - e.clientY / innerHeight]; if (held && held.by !== "pointer") play(last[0], last[1]); });
  // the arrow keys, for a hand without a mouse: up and down is how much, Escape takes it away
  on(area, "keydown", (e) => {
    const step = { ArrowUp: 0.1, ArrowDown: -0.1 }[e.key];
    if ((!step && e.key !== "Escape") || !usable()) return;
    e.preventDefault();
    const M = window.KlangyMix, pl = M.playing(), deck = pl[0] !== pl[1] ? (pl[0] ? 0 : 1) : M.air(), v = step ? Math.max(0, Math.min(1, M.sound(deck)[which] + step)) : 0;
    M.setSound(deck, which, v);
    dot.style.left = "50%"; dot.style.top = `${(1 - v) * 100}%`;
  });
});
