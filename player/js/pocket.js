// The player in the hand (css/pocket.css says how it looks). On a phone what plays is one line above the menu; a tap or a push
// upwards makes it the whole screen, a pull downwards or "back" puts it away, and a push to the side is the next piece. Menus
// come up from below, where the thumb is. It is one and the same player in every size: nothing here is a second one.
window.KlangyPocket = function pocket({ signal, P, C, app, stage, add }) {
  const on = (el, type, fn, o) => el.addEventListener(type, fn, { signal, ...o });
  const small = matchMedia("(max-width: 760px), (max-height: 500px)"), rest = [$(".ma-nav"), $("#main")];
  const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)", tap = () => { if (matchMedia("(pointer: coarse)").matches) navigator.vibrate?.(8); };
  const move = (from, to, ms) => stage.animate([{ transform: from }, { transform: to }], { duration: reduceMotion ? 0 : ms, easing: EASE }).finished.catch(() => {});
  let keys = false; // somebody goes by the keyboard: where they are has to be seen
  on(document, "keydown", () => { keys = true; }, { capture: true }); on(document, "pointerdown", () => { keys = false; }, { capture: true });
  const whole = () => stage.classList.contains("whole");

  // ---- the whole screen
  function show(from = innerHeight) {
    if (whole() || !small.matches) return;
    stage.classList.add("whole");
    stage.setAttribute("role", "dialog"); stage.setAttribute("aria-modal", "true");
    rest.forEach((x) => { x.inert = true; });
    if (!history.state?.whole) { history.replaceState({ y: $("#main").scrollTop }, ""); history.pushState({ whole: true }, ""); }
    tint(); void move(`translateY(${from}px)`, "none", 420);
    stage.focus({ preventScroll: true });
  }
  async function hide(from = 0) {
    if (!whole() || stage.dataset.going) return;
    stage.dataset.going = "1";
    await move(`translateY(${from}px)`, "translateY(100%)", 260);
    delete stage.dataset.going;
    stage.classList.remove("whole"); stage.removeAttribute("role"); stage.removeAttribute("aria-modal");
    rest.forEach((x) => { x.inert = false; });
    tint();
    if (keys) $("#nw-open").focus({ preventScroll: true }); else stage.blur();
  }
  /** Put away by a hand: the step that opened it is taken back, so that "back" afterwards leads to where one was before. */
  const shut = (from) => { void hide(from); if (history.state?.whole) history.back(); };
  on(window, "popstate", (e) => { if (whole() && !e.state?.whole) void hide(); });
  on($("#nw-open"), "click", () => show());
  on($("#nw-shut"), "click", () => shut());
  on(document, "keydown", (e) => { if (e.key === "Escape" && whole()) { e.stopPropagation(); shut(); } });
  on(small, "change", () => { if (!small.matches && whole()) shut(); });
  // a name leads to its page, and "Mix it" to the records: the player makes way
  on(stage, "click", (e) => { if (whole() && e.target.closest("a[data-go], #ms-mix, #ms-remix")) void hide(); });
  on($("#ms-add"), "click", (e) => add(P.track().id, e.currentTarget));

  // ---- the hand on it: up is the whole screen, down puts it away, to the side is the next or the one before
  let hand = null, moved = false;
  const side = () => [$("#ms-face"), $(".mstage-info", stage)];
  on(stage, "pointerdown", (e) => {
    moved = false;
    if (!small.matches || e.button || stage.dataset.going || e.target.closest(".wave, .mstage-play, .ma-ic, .btn")) return;
    hand = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, way: "" };
  });
  on(window, "pointermove", (e) => {
    if (hand?.id !== e.pointerId) return;
    const dx = e.clientX - hand.x, dy = e.clientY - hand.y;
    if (!hand.way) {
      if (Math.hypot(dx, dy) < 9) return;
      hand.way = Math.abs(dx) > Math.abs(dy) ? "side" : "up"; moved = true;
      stage.setPointerCapture?.(e.pointerId);
    }
    if (hand.way === "side") for (const x of side()) { x.style.translate = `${dx * 0.7}px`; x.style.opacity = String(Math.max(0.15, 1 - Math.abs(dx) / 260)); }
    else if (whole()) stage.style.transform = `translateY(${Math.max(0, dy)}px)`;
    else if (dy < -22) { hand = null; tap(); show(innerHeight * 0.8); }
  });
  function let_(e) {
    if (hand?.id !== e.pointerId) return;
    const h = hand, dx = e.clientX - h.x, dy = e.clientY - h.y, fast = (v) => Math.abs(v) / Math.max(1, e.timeStamp - h.at) > 0.5 && Math.abs(v) > 30;
    hand = null; stage.style.transform = "";
    setTimeout(() => { moved = false; }, 60); // the press a pull may end in has come by then
    if (h.way === "side") {
      const far = e.type === "pointerup" && (Math.abs(dx) > 90 || fast(dx));
      for (const x of side()) {
        x.style.translate = ""; x.style.opacity = "";
        if (!reduceMotion) x.animate(far ? [{ translate: `${-Math.sign(dx) * 90}px`, opacity: 0 }, { translate: "0", opacity: 1 }] : [{ translate: `${dx * 0.7}px` }, { translate: "0" }], { duration: 240, easing: EASE });
      }
      if (far) { tap(); if (dx < 0) P.next(); else P.previous(); }
    } else if (h.way && whole()) { if (e.type === "pointerup" && (dy > 130 || (dy > 0 && fast(dy)))) shut(dy); else void move(`translateY(${Math.max(0, dy)}px)`, "none", 240); }
  }
  on(window, "pointerup", let_); on(window, "pointercancel", let_);
  // what was pulled was not pressed
  on(stage, "click", (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, { capture: true });

  // ---- menus come up from below, and the page behind them goes dark: a press there shuts them
  const shade = document.createElement("div"); shade.className = "shade"; shade.hidden = true; document.body.append(shade);
  const sheets = () => ["#madd:not([hidden])", ".lib-f[open]", ".mset-more[open]"].flatMap((q) => $$(q));
  function shades() {
    const up = small.matches ? sheets()[0] : null, among = up?.closest("details") ?? document.body;
    if (up && shade.parentNode !== among) among.append(shade); // a page is a layer of its own, and so is what lies in it
    app.classList.toggle("sheeted", !!up && among !== document.body);
    if (shade.hidden === !!up) shade.hidden = !up;
  }
  const watch = new MutationObserver(shades);
  watch.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open", "hidden"] });
  signal.addEventListener("abort", () => { watch.disconnect(); shade.remove(); });
  on(shade, "click", () => { for (const x of sheets()) if (x.id === "madd") x.hidden = true; else x.open = false; });

  // ---- the telephone's own line at the top has the colour of the page below it
  function tint() {
    const [a, b] = C.feels(P.track());
    stage.style.setProperty("--c1", C.colour(a)); stage.style.setProperty("--c2", C.colour(b));
    if (!small.matches) return;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", getComputedStyle(whole() ? stage : app).backgroundColor);
  }
  const looks = new MutationObserver(tint);
  looks.observe(app, { attributes: true, attributeFilter: ["data-now"] }); looks.observe(document.documentElement, { attributes: true, attributeFilter: ["data-phase"] });
  signal.addEventListener("abort", () => looks.disconnect());
  on($(".ma-tabs"), "click", tap);

  // ---- on the home screen it is an app. Android and computers ask by themselves when they may; an iPhone has to be told how
  const put = $("#you-app"), home = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true, apple = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let asks = null;
  function offer() { put.hidden = home || !OWN_PAGES || !(asks || apple); $("p", put).hidden = !apple || !!asks; $("button", put).hidden = !asks; }
  on(window, "beforeinstallprompt", (e) => { e.preventDefault(); asks = e; offer(); });
  on(window, "appinstalled", () => { asks = null; put.hidden = true; });
  on($("button", put), "click", async () => { const e = asks; asks = null; await e?.prompt(); offer(); });
  offer();
  return { tint, whole };
};
