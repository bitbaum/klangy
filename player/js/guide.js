// The guide (Mix): the way in for somebody who has never mixed. Three things, all on the page:
//  - steps to a first mix, ticked off as the person does them, each with "Show me";
//  - what a control does, said beside it when it is pointed at, tapped or reached with Tab;
//  - a box to ask anything. On the web a model answers (/api/guide) and may point at a control;
//    the thread and the box are @bitbaum/chatkit's (js/vendor/islands.js, from web/guide.tsx).
// What is done and whether the guide is open is kept in this browser.
onPage((signal) => {
  const el = $("#guide"), view = el?.closest("[data-view]"), tip = $("#tip");
  if (!el || !view) return;
  const on = (node, type, fn, o) => node.addEventListener(type, fn, { signal, ...o });
  const box = $(".ma-in", view);
  const mode = () => (box.dataset.mix === "desk" ? "desk" : "simple");

  // ---- what each control does: [name, where it is, what it does]. The first that fits is said.
  const FADER = t("The slider between the decks. On the left you hear A, on the right B, in between both. Moving it is mixing.");
  const RECORD = t("Records what you hear into a file you can keep.");
  const HELP = [
    ["start-a-mix", "#first-go", t("Puts two pieces that go well together on the decks and starts the first.")],
    ["simple", '[data-mix-mode="simple"]', t("Two decks and a slider. Enough for a real mix.")],
    ["the-desk", '[data-mix-mode="desk"]', t("The full desk: speed without changing the pitch, loops, places to come back to, the keyboard and a controller.")],
    ["play", ".deck-play", t("Starts or pauses this deck. Two decks playing at once: that is a mix.")],
    ["picture", ".deck-wave", t("The whole piece as a picture. Click anywhere to jump there.")],
    ["key-and-tempo", ".deck-facts", t("The key and the tempo of this piece. Pieces in the same or a neighbouring key sound good together.")],
    ["change-the-sound", ".deck-more > summary", t("Opens five sliders that change how this deck sounds.")],
    ["tone", ".deck-tone", t("To the left it gets dark and muffled, to the right thin and bright.")],
    ["speed", ".deck-rate", t("Faster or slower, like a record: the pitch goes with it.")],
    ["distort", '[data-fx="drive"]', t("Makes it rough and dirty.")],
    ["echo", '[data-fx="echo"]', t("Repeats the sound, fading away.")],
    ["space", '[data-fx="space"]', t("Puts the sound into a big hall.")],
    ["pieces", "#crate", t("Every piece, with what fits the sounding one first. Drag one onto a deck, or press A or B beside it.")],
    ["sound-field", "#fxpad", t("Press and drag here: up is more echo, distortion or space, left is darker, right is brighter. Let go and it is gone.")],
    ["slider", "#mix-x, .mix-fade", FADER],
    ["let-it-mix", "#mix-auto", t("Klangy mixes by itself, one piece after another, until you stop it.")],
    ["blend-now", "#mix-now", t("Goes over to the other deck now, in the way that suits these two pieces.")],
    ["stop", "#mix-stop", t("Stops both decks and the beat.")],
    ["record", "#mix-rec", RECORD],
    ["say-a-change", "#touch", t("Say what you want in your own words: “add a house beat”, “more echo”, “slower”.")],
    ["beats", "#grooves", t("A drum pattern under the music, in step with it. Press one to hear it.")],
    ["play-the-drums", ".beats-hand > summary", t("Opens drums you play yourself, and the tempo of the beat.")],
    ["beat", "#beat-on", t("The beat on or off.")],
    ["tempo-of-the-beat", ".beats-tempo", t("How fast the beat goes, in beats a minute.")],
    ["tap-the-tempo", "#beat-tap", t("Tap along with the music a few times: the beat takes that tempo.")],
    ["first-beat", "#beat-one", t("Press on the first beat of a bar: the drums line up with the music there.")],
    ["bass", "#beat-bass", t("A bass line under the beat, in the key of the piece.")],
    ["loudness-of-the-beat", ".beats-level", t("How loud the beat is.")],
    ["drums", "#pads", t("Drums to play yourself, with a tap or the letter on your keyboard.")],
    ["keep-what-I-play", "#beat-rec", t("Keeps what you play on the drums: it then goes round in time.")],
    ["take-back", "#beat-undo, #beat-clear", t("Takes away what you played.")],
    ["desk-play", '[data-c$=".play"]', t("Starts or stops this deck.")],
    ["desk-cue", '[data-c$=".cue"]', t("Goes back to the place where this deck started, so you can bring the piece in again.")],
    ["desk-in-step", '[data-c$=".sync"]', t("This deck takes the other deck's tempo and lines up its beats, so both pulse together.")],
    ["desk-same-pitch", '[data-c$=".keylock"]', t("When on, a change of speed does not change how high it sounds.")],
    ["desk-jump", '[data-c$=".back"], [data-c$=".on"]', t("Jumps four beats back or on, and stays in time.")],
    ["desk-loop", '[data-c$=".loop"]', t("Repeats the last beats round and round until you press it again.")],
    ["desk-loop-length", '[data-c$=".loopHalf"], [data-c$=".loopDouble"]', t("Makes the loop half or twice as long.")],
    ["desk-places", '[data-c*=".hot"]', t("A place to come back to. The first press remembers this place, later presses jump to it.")],
    ["desk-nudge", '[data-c$=".slower"], [data-c$=".faster"]', t("A short push or pull, to bring the beats of the two decks together by ear.")],
    ["desk-speed", ".dk-speed > label", t("The tempo of this deck. With “Same pitch” on, it sounds no higher or lower.")],
    ["desk-high-middle-low", '[data-c$=".high"], [data-c$=".mid"], [data-c$=".low"]', t("More or less of the high, middle or low sounds. Two basses at once sound muddy: turn one down.")],
    ["desk-filter", '[data-c$=".filter"]', t("One slider that muffles to the left and thins out to the right. Good for bringing a piece in or taking it out.")],
    ["desk-echo", '[data-c$=".echo"]', t("Repeats the sound, fading away.")],
    ["desk-loudness", '[data-c$=".level"]', t("How loud this deck is.")],
    ["desk-slider", ".dk-fader", FADER],
    ["desk-go-over", '[data-c="toA"], [data-c="toB"]', t("Goes over to that deck by itself, in the way and over the number of bars chosen below.")],
    ["desk-how-to-go-over", "#dk-way", t("How to go over: a fade, swapping the basses, a filter, an echo or a cut.")],
    ["desk-how-long", "#dk-bars", t("How long going over takes. A bar is four beats.")],
    ["desk-record", '[data-c="record"]', RECORD],
    ["desk-controller", "#dk-midi, #dk-learn", t("Connects a DJ controller that is plugged into this computer.")],
    ["desk-all-the-controls", "#dk-more", t("Shows every control. You can mix without them.")],
    ["desk-picture", ".dk-over, .dk-zoom", t("The piece as a picture: the lines are its beats. Click to jump.")],
    ["desk-numbers", ".dk-nums", t("Beats a minute, the key, and the time left.")],
  ];
  const helpFor = (node) => { for (const h of HELP) { const hit = node.closest?.(h[1]); if (hit && view.contains(hit)) return [h, hit]; } return null; };

  // ---- kept in this browser
  const KEY = "klangy:guide";
  const kept = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
  kept.done ??= {};
  kept.tips ??= true;
  kept.open ??= matchMedia("(min-width: 60rem)").matches;
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch {} };

  // ---- said beside a control
  let tipFor = null, wait = 0, gone = 0;
  function hideTip() { clearTimeout(wait); clearTimeout(gone); tip.hidden = true; tipFor = null; }
  function showTip(words, at, forMs) {
    tip.textContent = words; tip.hidden = false;
    const r = at.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    const below = r.bottom + 10 + h < innerHeight - 8;
    tip.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2))}px`;
    tip.style.top = `${below ? r.bottom + 10 : Math.max(8, r.top - h - 10)}px`;
    clearTimeout(gone);
    if (forMs) gone = setTimeout(hideTip, forMs);
  }
  function explain(node, touch) {
    if (!kept.tips) return;
    const found = helpFor(node);
    if (!found) return hideTip();
    if (found[1] === tipFor) return;
    hideTip(); tipFor = found[1];
    if (touch) showTip(found[0][2], found[1], 4500);
    else wait = setTimeout(() => showTip(found[0][2], found[1], 0), 350);
  }
  on(view, "pointerover", (e) => explain(e.target, e.pointerType !== "mouse"));
  on(view, "pointerleave", hideTip);
  on(view, "focusin", (e) => { if (e.target.matches?.(":focus-visible")) explain(e.target, false); });
  on(view, "focusout", hideTip);
  on($("#main") || view, "scroll", hideTip, { passive: true });
  on(document, "keydown", (e) => { if (e.key === "Escape") hideTip(); });
  const tipsBox = $("#guide-tips");
  tipsBox.checked = kept.tips;
  on(tipsBox, "change", () => { kept.tips = tipsBox.checked; keep(); hideTip(); });

  // ---- the steps
  const STEPS = {
    simple: [
      ["start", "#first-go", t("Press “Start a mix”. Klangy puts two pieces that go together on the decks and plays the first.")],
      ["slide", "#mix-x", t("Slide slowly from A to B. For a moment you hear both: you are mixing.")],
      ["blend", "#mix-now", t("Press “Blend now”. Klangy goes over for you, and says under the slider why it does it that way.")],
      ["next", "#crate", t("Drag another piece from the list onto the silent deck, or press A or B beside it. What fits best is on top.")],
      ["beat", "#grooves", t("Give it a beat: press “House”, or say what you want under “Change it”.")],
      ["record", "#mix-rec", t("Press “Record this mix”, mix a little, press it again: the file is yours.")],
    ],
    desk: [
      ["dk-a", "#crate", t("Put a piece on deck A: drag one from the list, or press “A” beside it.")],
      ["dk-play", '[data-c="a.play"]', t("Press “Play” on A.")],
      ["dk-b", "#crate", t("Put a piece on deck B: what fits A is on top of the list.")],
      ["dk-sync", '[data-c="b.sync"]', t("Press “In step” on B: it takes A's tempo, so the two pulse together.")],
      ["dk-over", '[data-c="toB"]', t("Press “To B”. The desk goes over in eight bars. That was a mix by hand.")],
    ],
  };
  const stepsEl = $("#guide-steps"), doneEl = $("#guide-done"), countEl = $("#guide-count"), body = $("#guide-body"), tab = $("#guide-tab");
  const shown = (sel) => $$(sel, view).find((n) => n.offsetParent !== null) || null;
  const showMe = (id) => `<br><button type="button" class="btn small show" data-show-me="${id}">${esc(t("Show me"))}</button>`;
  function paint() {
    const list = STEPS[mode()], next = list.find((s) => !kept.done[s[0]]), left = list.filter((s) => !kept.done[s[0]]).length;
    stepsEl.innerHTML = list.map((s, i) => `<li class="${kept.done[s[0]] ? "done" : s === next ? "now" : ""}"><button type="button" class="tick" data-step="${s[0]}" aria-pressed="${!!kept.done[s[0]]}" aria-label="${esc(t("Step {n}, done or not", { n: i + 1 }))}">${kept.done[s[0]] ? "✓" : ""}</button><span>${esc(s[2])}${s === next ? showMe(s[0]) : ""}</span></li>`).join("");
    doneEl.hidden = !!next;
    doneEl.textContent = next ? "" : mode() === "desk" ? t("You have mixed by hand. “All the controls” shows the rest; ask below when you want to know what one is for.") : t("That was a mix. Keep going, or try “The desk” at the top: the same, with more in your hands.");
    countEl.textContent = left ? t("{n} of {all}", { n: list.length - left + 1, all: list.length }) : "";
    el.classList.toggle("open", kept.open);
    body.hidden = !kept.open;
    tab.setAttribute("aria-expanded", String(kept.open));
  }
  const mark = (id) => { if (kept.done[id] || !STEPS[mode()].some((s) => s[0] === id)) return; kept.done[id] = true; keep(); paint(); };
  /** Brings a control into view and rings it. */
  function point(sel) {
    const at = typeof sel === "string" ? shown(sel) : sel;
    if (!at) return false;
    at.closest("details:not([open])")?.setAttribute("open", "");
    at.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    at.classList.add("guide-ring");
    setTimeout(() => at.classList.remove("guide-ring"), 3800);
    return true;
  }
  on(tab, "click", () => { kept.open = !kept.open; keep(); paint(); });
  on(stepsEl, "click", (e) => {
    const tick = e.target.closest("[data-step]"), show = e.target.closest("[data-show-me]");
    if (tick) { kept.done[tick.dataset.step] = !kept.done[tick.dataset.step]; keep(); paint(); }
    if (show) { point(STEPS[mode()].find((s) => s[0] === show.dataset.showMe)[1]); if (matchMedia("(max-width: 760px)").matches) { kept.open = false; paint(); } }
  });

  // ---- what the person does, seen from the page
  let low = 1, high = 0;
  on(view, "input", (e) => { if (e.target.id !== "mix-x") return; const v = Number(e.target.value); low = Math.min(low, v); high = Math.max(high, v); if (high - low > 0.5) mark("slide"); });
  on(view, "submit", (e) => { if (e.target.id === "touch") mark("beat"); }, { capture: true });
  on(view, "click", (e) => {
    const at = (sel) => e.target.closest(sel);
    if (at("#first-go")) mark("start");
    if (at("#mix-now")) mark("blend");
    if (at("#grooves > button") || at("#beat-on")) mark("beat");
    if (at("#mix-rec")) mark("record");
    if (at('[data-c="a.play"]')) mark("dk-play");
    if (at('[data-c="b.sync"]')) mark("dk-sync");
    if (at('[data-c="toB"]')) mark("dk-over");
  });
  on(document, "klangy:put", (e) => mark(e.detail.mode === "desk" ? (e.detail.on ? "dk-b" : "dk-a") : "next"));
  // a mix started some other way (a playlist sent to the decks) is a start too
  new MutationObserver(() => { if ($(".deck.playing", view)) mark("start"); paint(); }).observe(box, { attributes: true, attributeFilter: ["class", "data-mix"], subtree: true });

  // ---- ask anything (the web only: a model answers)
  const chat = $("#guide-chat");
  if (OWN_PAGES && chat) {
    chat.hidden = false;
    window.KlangyGuide = {
      slot: chat,
      askUrl: "/api/guide",
      transcribeUrl: "/api/transcribe",
      language: LANG,
      labels: { placeholder: t("Ask anything about mixing"), send: t("Ask"), failed: t("No answer came. Try again."), title: t("Or ask") },
      starters: [t("What do I do first?"), t("How do I make two pieces fit together?"), t("What is a beat, a bar, a key?")],
      /** What the model is told about the page: where the person is and what is on it. */
      context: () => ({ mode: mode(), step: STEPS[mode()].find((s) => !kept.done[s[0]])?.[2] || "", controls: HELP.filter((h) => (mode() === "desk") === h[0].startsWith("desk-") || /^(simple|the-desk)$/.test(h[0])).map((h) => ({ name: h[0], what: h[2] })) }),
      point: (name) => { const h = HELP.find((x) => x[0] === name); return h ? point(h[1]) : false; },
    };
  }
  paint();
});
