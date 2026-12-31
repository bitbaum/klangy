// Help in Mix and in Make, and the chat that is one press away on every page. The screen says by itself what can be done next (the line at its top, js/stage.js and js/make.js);
// this is for whoever wants to know more:
//  - what a thing does, said beside it when it is pointed at, held for a moment with a finger or reached with Tab;
//  - a chat to say or ask anything. js/chat.js does what was said; what it does not understand a model reads (/api/guide), on
//    the web only. The thread and the box are @bitbaum/chatkit's (js/vendor/islands.js, from web/guide.tsx).
// Whether things are explained is kept in this browser.
onPage((signal) => {
  const el = $("#guide"), tip = $("#tip"), app = $("#ma"), views = { decks: $('[data-view="decks"]'), make: $('[data-view="make"]') };
  if (!el || !views.decks || !views.make) return;
  const here = () => (app.dataset.now === "make" ? "make" : "decks"), tool = () => /^(make|decks)$/.test(app.dataset.now);
  const on = (node, type, fn, o) => node.addEventListener(type, fn, { signal, ...o });
  // ---- what each thing does: [name, where it is, what it does]. The first that fits is said.
  const HOLD = t("Tap: it stays on until you tap again. Hold: only as long as you hold. Pull it to the right for more.");
  const pad = (name, what) => [name, `[data-pad="${name}"]`, `${what} ${HOLD}`];
  const MIX = [
    ["stop-or-start", ".rec-play", t("Stops or starts this record.")],
    ["record-in-the-hand", ".rec-plate", t("Take the record in your hand: pull it, push it, scratch. Let go and it plays on where it would have been.")],
    ["place-in-the-piece", ".rec-rim", t("The whole piece as a circle, loud where it is wide. Press anywhere on it to go there. A stroke is where a new part of it begins, a dot where it breaks loose: press near one and you land exactly on it.")],
    ["another", ".sd-next", t("Puts the next best piece on this side.")],
    ["choose", ".sd-choose", t("Shows what else could go on this side. The record plays on until you choose.")],
    ["drums-for-it", '[data-part="drums"].lent', t("This recording has no drums of its own. Press, and DJoyride plays some under it.")],
    ["its-drums", '[data-part="drums"]', t("The drums in this recording. Tap: out, and in again. Hold: out for as long. Drag: how loud.")],
    ["its-music", '[data-part="music"]', t("Everything in it but the drums. Tap: out, and only the drums are left. Drag: how loud.")],
    pad("echo", t("Repeats the sound in time, fading away.")), pad("distort", t("Makes it rough and dirty.")), pad("water", t("As if it played under water.")),
    pad("room", t("Puts it into a huge hall.")), pad("radio", t("As if it came out of a small old radio.")), pad("chop", t("Cuts the sound open and shut in time: it gives a calm piece a pulse.")),
    pad("stutter", t("Repeats a tiny piece over and over, then plays on as if nothing had happened.")), pad("slow", t("Pulls the record down: slower and lower.")),
    ["drums-loud", '[data-drum="loud"]', t("How loud the drums are. They go with the music by themselves: softer where it is soft.")],
    ["drums-many", '[data-drum="full"]', t("How many of the drums play. In the middle DJoyride decides, by how full the music is.")],
    ["drums-speed", '[data-drum="speed"]', t("Half as fast, as the music goes, or twice as fast.")],
    ["ideas", ".sd-ideas", t("Things to say. Press one, and it happens.")],
    ["say-it", ".sd-say", t("Say or type what should come onto this side, or what should happen to what is on it: “something with a beat”, “loop this”, “build it up”, “as a tango”. Any language.")],
    ["what-you-changed", ".sd-on", t("What you have changed on this record. Press one to take it back.")],
    ["made-anew", ".pk-as", t("The same piece in another style, on a second record. Both are made of the same notes, so they go together.")],
    ["what-goes-with-it", ".pick", t("What goes with the other record, and why. Tap a piece and you hear both.")],
    ["notes", '[data-f="notes"]', t("When the notes of two pieces lie right beside each other they rub. Moving one of them a few notes up or down makes nearly any two agree.")],
    ["beat", '[data-f="beat"]', t("Two beats have to walk in step, so one runs a little faster or slower, and somebody who plays is drawn along, beat by beat. Soft music floats. What can do neither comes afterwards.")],
    ["room-for-both", '[data-f="room"]', t("Two basses sound like mud, two voices like noise. So one of them makes room while both are heard.")],
    ["make-them-fit", ".sw", t("On: DJoyride moves the notes, the speed and the bass so that the two fit. Off: both as they were recorded. Switch it to hear the difference.")],
    ["slider", ".fade", t("Left you hear the left record, right the right one, in the middle both. Sliding it is mixing.")],
    ["blend", '[data-way="blend"]', t("Goes over slowly, in time, and swaps the basses half way.")],
    ["drop", '[data-way="cut"]', t("Waits for the bar, then the new one drops in at once.")],
    ["echo-out", '[data-way="echo"]', t("Leaves the old one in its own echo.")],
    ["sweep", '[data-way="filter"]', t("The old one thins out to nothing while the new one opens up.")],
    ["spin-back", '[data-way="spin"]', t("Throws the old record backwards; the new one drops on the next bar.")],
    ["build-up", '[data-way="rise"]', t("Thinner and higher, shorter and shorter loops, one beat of silence, and the new one drops. With one record on, that one drops.")],
    ["when-it-ends", ".ends", t("The music stops by itself then. Press to let it play on.")],
    ["drums", ".drum", t("Drums and a bass under what plays, in its tempo and its key. Press the small record to hear them.")],
    ["klangy-mixes", '[data-mode="auto"]', t("DJoyride chooses the next piece, makes it fit and goes over, again and again, until you touch something. It says what it does, and why.")],
    ["together", '[data-mode="together"]', t("DJoyride proposes what comes next and how to go over, and says why. One press does it. If you do nothing, it comes at the end.")],
    ["you-mix", '[data-mode="hand"]', t("DJoyride proposes nothing and does nothing by itself. All the tools are yours.")],
    ["proposal", ".dj", t("What DJoyride would play next, why this one, and how it would go over.")],
    ["why-this-way", ".way-why", t("The way over that DJoyride would take here, marked above, and why.")],
    ["record-it", "#st-tape", t("Records what you hear into a file you can keep.")],
    ["more-controls", "#st-all", t("Speed, notes, bass, loops, places to come back to, and a controller. You can mix without them.")],
    ["speed", '[data-knob="speed"]', t("Faster or slower; it sounds no higher or lower.")],
    ["low-middle-high", '[data-knob="low"], [data-knob="mid"], [data-knob="high"]', t("More or less of the low, middle or high sounds.")],
    ["loudness", '[data-knob="level"]', t("How loud this record is.")],
    ["a-note-up-or-down", '[data-act="lower"], [data-act="higher"]', t("Moves the whole piece a note down or up.")],
    ["loop", '[data-act="loop"]', t("Repeats four beats until you press it again.")],
    ["jump", '[data-act="back"], [data-act="on"]', t("Jumps four beats back or on, and stays in time.")],
    ["places", ".sd-hots", t("A place to come back to: the first press remembers it, later ones jump there. Shift and a press forgets it.")],
    ["a-controller", ".wires", t("Plug in any DJ controller or pads, and teach each knob by touching it.")],
  ];
  const MAKE = [
    ["play", "#mk-play, #mk-label", t("Plays the piece; before there is one, it makes it first.")],
    ["the-record", ".whl-host", t("Every ring is a part. The wide one is open: press on it and a drum or a note comes there, press again and it goes. Press another ring to open it, or the rim to go to that place.")],
    ["undo", "#mk-undo, #mk-redo", t("Takes the last change back, and the one before it. Nothing you do here is lost.")],
    ["stay-here", "#mk-stay", t("Repeats the four bars that are playing, so that you can work on them.")],
    ["as-recorded", "#mk-was", t("The recording it is made from, as it was played. Press again to come back to yours.")],
    ["another-version", "#mk-again", t("The same music in the same style, put together anew. Undo brings each one back.")],
    ["say-what-you-want", "#mk-ask", t("Say or type what it should become, or what should change. Any language.")],
    ["styles", ".mn", t("Another style: the same music, played another way. Under “Acoustic” it is played as if Satie, Bach or Chopin had written it. A star: this recording fits the style nearly as it was played.")],
    ["change-the-piece", '[data-choose="0"]', t("Another piece, new music that DJoyride writes, or a recording of your own.")],
    ["a-second-piece", '[data-choose="1"]', t("A second piece on top, moved and stretched until its notes and its beat go with the first.")],
    ["another-take", ".pt-dice", t("This part plays something else. Everything else stays as it is.")],
    ["a-part", ".pt-bar", t("One part. Tap: out, and in again. Drag: how loud. Hold: this one alone.")],
    ["one-more-part", "[data-add-part]", t("Writes this part to go with the others.")],
    ["bend-the-sound", "#mk-bend", t("Pull the ball: left is dark, right bright, up a dream, down dirt. Twice on it, and the sound is as it was made.")],
    ["tempo", "[data-bpm]", t("Faster or slower; it sounds no higher or lower.")],
    ["key", "[data-key]", t("Moves the whole piece a note down or up.")],
    ["play-along", ".mk-along .key", t("Play along: every note here fits. On a computer keyboard they are A to K, and the drums Z, X, C and V.")],
    ["record-what-i-play", "#mk-tape", t("What you play from now on is kept in the piece, in time.")],
    ["record-my-voice", "#mk-sing", t("Sing or speak over it, and your voice becomes a part.")],
    ["plug-in-a-keyboard", "#mk-midi", t("A music keyboard or drum pads on a cable. Every key lands on a note that fits.")],
    ["when-it-ends", ".ends", t("The music stops by itself then. Press to let it play on.")],
    ["save", "#mk-save", t("A file in the best quality (WAV), for any player and any music program.")],
    ["share", "#mk-share", t("A link. Whoever opens it hears this piece and can change it.")],
    ["into-the-mix", "#mk-mix", t("Puts the finished piece on a record in Mix.")],
    ["more-controls", "#mk-more", t("Every section, note and knob of every part. You can make music without them.")],
  ];
  const HELP = { decks: MIX, make: MAKE };
  const helpFor = (node) => { const view = views[here()]; for (const h of HELP[here()]) { const hit = node.closest?.(h[1]); if (hit && view.contains(hit)) return [h, hit]; } return null; };

  // ---- kept in this browser
  const KEY = "klangy:guide";
  const kept = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
  kept.tips ??= true;
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ tips: kept.tips })); } catch {} };

  // ---- said beside a thing
  let tipFor = null, wait = 0, gone = 0;
  function hideTip() { clearTimeout(wait); clearTimeout(gone); tip.hidden = true; tipFor = null; }
  function showTip(words, at, forMs) {
    tip.textContent = words; tip.hidden = false;
    // above it, so that what lies below stays free for the hand; pads as a whole, so that no pad is covered by the words about another
    const about = at.closest(".p8s, .ways-row") || at, r = at.getBoundingClientRect(), top = about.getBoundingClientRect().top, w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2))}px`;
    tip.style.top = `${top - h - 8 > 8 ? top - h - 8 : Math.min(innerHeight - h - 8, r.bottom + 8)}px`;
    clearTimeout(gone);
    if (forMs) gone = setTimeout(hideTip, forMs);
  }
  function explain(node, after) {
    if (!kept.tips) return;
    // whoever writes in a box on a side has ideas over it, and needs the room
    const found = node.closest(".sd-say:focus-within") ? null : helpFor(node);
    if (!found) return hideTip();
    if (found[1] === tipFor) return;
    hideTip(); tipFor = found[1];
    wait = setTimeout(() => showTip(found[0][2], found[1], 6000), after);
  }
  // with a mouse after a moment of rest; a finger that plays is not asking, so it has to stay on something that is not played.
  // The record in Make says by itself what is under the mouse.
  const PLAYED = ".dial, .rec-plate, input[type=range], .whl-host, .pt-bar, .bend, .key", TELLS = ".whl-host";
  // Who has just pressed something is doing, not asking: nothing is said until the mouse has left that place.
  let pressed = null;
  const over = (e) => { if (e.target.closest(TELLS)) hideTip(); else explain(e.target, 700); };
  for (const view of Object.values(views)) {
    on(view, "pointerover", (e) => { if (e.pointerType === "mouse" && !pressed) over(e); });
    on(view, "pointermove", (e) => { if (!pressed || e.buttons || Math.hypot(e.clientX - pressed[0], e.clientY - pressed[1]) < 14) return; pressed = null; over(e); });
    on(view, "pointerdown", (e) => { if (e.pointerType === "mouse") { pressed = [e.clientX, e.clientY]; return hideTip(); } if (!e.target.closest(PLAYED)) explain(e.target, 650); });
    on(view, "pointerup", (e) => { if (e.pointerType !== "mouse") clearTimeout(wait); });
    on(view, "pointerleave", hideTip);
    on(view, "focusin", (e) => { if (e.target.matches?.(":focus-visible")) explain(e.target, 300); });
    on(view, "focusout", hideTip);
    on(view, "scroll", hideTip, { passive: true, capture: true });
  }
  on(document, "keydown", hideTip, { capture: true });
  const tipsBox = $("#guide-tips");
  tipsBox.checked = kept.tips;
  on(tipsBox, "change", () => { kept.tips = tipsBox.checked; keep(); hideTip(); });

  // its button stands with the others at the top of the page that is open, as soon as that is drawn
  const move = () => { const acts = $(".st-acts", views[here()]); if (acts && el.parentNode !== acts) acts.append(el); if (was !== app.dataset.now) { was = app.dataset.now; hideTip(); help.hidden = !tool(); document.dispatchEvent(new Event("klangy:guide")); } };
  let was = "";
  const body = $("#chat"), tab = $("#guide-tab"), opener = $("#ma-chat"), help = $("#guide-help");
  for (const [id, o] of [["#ma", { attributes: true, attributeFilter: ["data-now"] }], ["#stage", { childList: true }], ["#make", { childList: true }]]) { const w = new MutationObserver(move); w.observe($(id), o); signal.addEventListener("abort", () => w.disconnect()); }
  let from = tab; // the button it was opened with
  function show(open) {
    el.classList.toggle("open", open); body.hidden = !open;
    for (const b of [tab, opener]) b.setAttribute("aria-expanded", String(open));
    // with a finger the keyboard would cover what can be pressed
    if (open && matchMedia("(pointer: fine)").matches) $("textarea, input:not([type=checkbox])", $("#guide-chat"))?.focus();
  }
  move();
  for (const b of [tab, opener]) on(b, "click", () => { from = b; show(body.hidden); });
  on($("#chat-x"), "click", () => { show(false); from.focus(); });
  on(document, "keydown", (e) => { if (e.key === "Escape" && !body.hidden) { show(false); from.focus(); } });
  /** Brings a thing into view and rings it. */
  function point(sel) {
    const at = $$(sel, views[here()]).find((n) => n.offsetParent !== null);
    if (!at) return false;
    at.scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
    at.classList.add("guide-ring");
    setTimeout(() => at.classList.remove("guide-ring"), 3800);
    if (matchMedia("(max-width: 760px)").matches) show(false);
    return true;
  }

  // ---- say or ask anything (the web only: a model answers what the page cannot)
  const chat = $("#guide-chat");
  if (OWN_PAGES && chat) {
    chat.hidden = false; opener.hidden = false;
    const said = { listen: [t("An hour-long DJ set for a techno club"), t("Something calm for a rainy night"), t("Für Elise as dubstep"), t("What can you do?")], decks: [t("An hour-long DJ set for a techno club"), t("What do I do first?"), t("How do I make two pieces fit together?"), t("Build it up and drop")], make: [t("What do I do first?"), t("How do I make it sound like a real track?"), t("What is a bass, a chord, a tune?")] };
    window.KlangyGuide = {
      slot: chat,
      askUrl: "/api/guide",
      transcribeUrl: "/api/transcribe",
      language: LANG,
      labels: { send: t("Send"), failed: t("No answer came. Try again."), title: t("Say what you want to hear, or ask. For example:") },
      /** What stands in the box and what one could say, on the page that is open; "klangy:guide" says that it is another one. */
      asks: () => ({ placeholder: t("Say or ask anything"), starters: tool() ? said[here()] : said.listen }),
      /** What the model is told about the page: what is on it, what the page itself advises next, and by which words the music is sorted. */
      context: () => {
        const now = window.KlangyNow?.() ?? { left: "", right: "", next: "" }, words = window.KlangyActs?.words ?? [];
        return { on: tool() ? (here() === "make" ? "make" : "mix") : "listen", left: now.left, right: now.right, step: tool() ? now.next : "", words, controls: tool() ? HELP[here()].map((h) => ({ name: h[0], what: h[2].replace(HOLD, "").trim() })) : [] };
      },
      say: async (words) => (await window.KlangyActs?.say(words)) ?? null,
      anyway: async (words) => (await window.KlangyActs?.anyway(words)) ?? null,
      carryOut: (orders, answer) => window.KlangyActs.carryOut(orders, answer),
      /** Once a set begins, the records are what one wants to see. */
      draw: (host, night, act) => window.KlangyActs.draw(host, night, (next) => { if (next) act(next); else show(false); }),
      point: (name) => { const h = HELP[here()].find((x) => x[0] === name); return h ? point(h[1]) : false; },
    };
  }
});
