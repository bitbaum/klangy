// A dial: a round button with a ring that shows how far it is turned. A press puts it on or off, a pull turns it, to the
// right or up for more; the arrow keys turn it too. It knows nothing of what it turns: `wire` says what to do.
//   KlangyDial.html({ of: 'data-pad="echo"', cls, face: svg, label, name, kbd })   the button
//   KlangyDial.paint(button, 0.6, "60 %")                                          how far, and what to call that
//   KlangyDial.wire(box, "[data-pad]", { signal, value, turn, down, up, tap })     its hands
window.KlangyDial = {
  html: ({ of, cls = "", face, label, name = label, kbd = "" }) =>
    `<button type="button" class="dial ${cls}" ${of} role="slider" aria-label="${name}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i class="dl" aria-hidden="true">${face}</i><span data-is="${label}">${label}</span>${kbd}</button>`,
  /** `v` from 0 to 1. `says`: the words for that, shown in place of its name while it is turned. */
  paint(el, v, says = `${Math.round(100 * v)} %`) {
    el.style.setProperty("--turn", v.toFixed(3));
    el.classList.toggle("on", v > 0);
    el.setAttribute("aria-valuenow", String(Math.round(100 * v))); el.setAttribute("aria-valuetext", says);
    const s = el.querySelector("span"), text = el.classList.contains("turning") ? says : s.dataset.is;
    if (s.textContent !== text) s.textContent = text;
  },
  /**
   * value(b): how far a dial is turned now. turn(b, v): turn it. down(b, e), up(b, e): a finger is on it, and gone again
   * without having turned it. tap(b): pressed by a key; without `down`, by a finger as well.
   */
  wire(box, sel, { signal, value, turn, down, up, tap }) {
    const on = (type, fn) => box.addEventListener(type, fn, { signal });
    const WAY = 150; // so many pixels from nothing to all of it
    let held = null;
    const bound = (v) => Math.min(1, Math.max(0, v));
    on("pointerdown", (e) => {
      const b = e.target.closest(sel); if (!b || b.disabled || e.button > 0 || held) return;
      e.preventDefault(); b.focus({ preventScroll: true, focusVisible: false }); b.setPointerCapture(e.pointerId);
      down?.(b, e);
      held = { b, id: e.pointerId, x: e.clientX, y: e.clientY, from: null };
    });
    on("pointermove", (e) => {
      if (!held || e.pointerId !== held.id) return;
      // a finger going up or down moves the page
      const by = e.clientX - held.x + (e.pointerType === "mouse" ? held.y - e.clientY : 0);
      if (held.from === null) { if (Math.abs(by) < 6) return; held.from = value(held.b); held.x += Math.sign(by) * 6; held.b.classList.add("turning"); return; }
      turn(held.b, bound(held.from + by / (e.shiftKey ? 4 * WAY : WAY)));
    });
    const end = (e) => {
      if (!held || e.pointerId !== held.id) return;
      const { b, from } = held; held = null;
      if (from !== null) { b.classList.remove("turning"); turn(b, value(b)); return; }
      if (up) up(b, e); else if (e.type === "pointerup") tap(b);
    };
    on("pointerup", end); on("pointercancel", end);
    on("click", (e) => { const b = e.target.closest(sel); if (b && e.detail === 0) tap(b); }); // Enter
    on("contextmenu", (e) => { if (e.target.closest(sel)) e.preventDefault(); }); // a finger that stays is a hand on it, not a question
    on("keydown", (e) => {
      const b = e.target.closest(sel), by = { ArrowRight: 0.05, ArrowUp: 0.05, ArrowLeft: -0.05, ArrowDown: -0.05, Home: -1, End: 1 }[e.key];
      if (!b || b.disabled || !by) return;
      e.preventDefault(); e.stopPropagation(); turn(b, bound(value(b) + by));
    });
  },
};
