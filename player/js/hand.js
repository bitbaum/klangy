// DJoyride's own hand: a second pointer that shows which control DJoyride is moving while it mixes by itself. It is not
// the person's cursor, takes no presses, and is not there for a screen reader: the words beside it say the same.
window.KlangyHand = function hand() {
  const el = document.createElement("div");
  el.className = "kl-hand"; el.hidden = true; el.setAttribute("aria-hidden", "true");
  el.innerHTML = `<svg viewBox="0 0 24 24"><path d="M6 3.5l11.5 9.2-5.2.6 3 6-2.3 1.1-3-6L6 18z"/></svg><span>DJoyride</span>`;
  document.body.append(el);
  return {
    /** Over `target`, at the share `x` of its width: for a slider, where its thumb is. */
    at(target, { x = 0.5 } = {}) {
      const r = target?.getBoundingClientRect();
      if (!r || !r.width || r.bottom < 0 || r.top > innerHeight) { el.hidden = true; return; }
      el.hidden = false;
      el.style.transform = `translate(${(r.left + x * r.width).toFixed(1)}px, ${(r.top + r.height / 2).toFixed(1)}px)`;
    },
    away() { el.hidden = true; },
  };
};
