// The list of pieces in Mix: what fits the piece that is sounding comes first and says how well it fits.
// A piece gets onto a deck by dragging it there (mouse: the whole row; finger: the grip, so the list still
// scrolls) or by pressing A or B beside it. The same list serves the simple decks and the desk; which of
// the two takes the piece is asked of js/music-page.js (KlangyMix) and js/desk.js (KlangyDesk).
onPage((signal) => {
  const el = $("#crate"), view = el?.closest("[data-view]");
  if (!el || !window.KlangySound) return;
  const on = (node, type, fn, o) => node.addEventListener(type, fn, { signal, ...o });
  const box = $(".ma-in", view), listEl = $("#crate-list"), q = $("#crate-q"), sayEl = $("#crate-say"), main = $("#main");
  const NAME = ["A", "B"];
  window.KlangySound.ready.then(({ P, sk, cat, rec }) => {
    if (signal.aborted) return;
    const byId = new Map(cat.tracks.map((x) => [x.id, x]));
    const decks = () => (box.dataset.mix === "desk" ? window.KlangyDesk : window.KlangyMix);
    const keyOf = (x) => { const k = sk.parseKey(x?.key || x?.sound?.keyIn || ""); return k ? sk.camelot(k) : ""; };
    /** The piece everything is measured against: the deck that sounds, else a loaded one, else what the player has. */
    function beside() {
      const d = decks(), tr = d?.tracks() || [], pl = d?.playing() || [];
      if (pl[0] !== pl[1]) return tr[pl[0] ? 0 : 1];
      return tr[d?.air() ?? 0] || tr[0] || tr[1] || P.track() || null;
    }
    let drag = null;
    const FIT = [t("Fits well"), t("Fits"), t("Better one after the other")];
    /** 0 fits well, 1 fits, 2 better one after the other: how alike the two are, and whether their keys and tempos can overlap. */
    function fitOf(a, x) {
      const cost = rec.matcher.cost(a, x), how = sk.transition(a, x).because;
      if (how === "far-keys" || how === "jump" || how === "two-voices") return 2;
      if (how === "near-keys" || how === "same-air") return cost < 0.5 ? 0 : 1;
      return cost < 0.3 ? 0 : cost < 0.48 ? 1 : 2;
    }
    const fitWord = (fit) => `<span class="crate-fit" data-fit="${fit}">${esc(FIT[fit])}</span>`;
    const putOn = (x, i) => `<button type="button" class="btn small crate-put" data-on="${i}" aria-label="${esc(t("Put {title} on deck {name}", { title: x.title, name: NAME[i] }))}">${NAME[i]}</button>`;
    const targetAt = (x, y) => { const d = document.elementFromPoint(x, y)?.closest(".deck[data-deck], .dk-deck[data-d]"); return d && view.contains(d) ? d : null; };
    // ---- music of one's own: files chosen or dropped here play from this device and are not sent anywhere.
    // They are gone when the page is closed, and they are not measured, so nothing is said about how they fit.
    const mine = [];
    function addFiles(files) {
      const added = [];
      for (const f of files) {
        if (!/^audio\//.test(f.type) && !/\.(mp3|m4a|aac|ogg|oga|opus|wav|flac)$/i.test(f.name)) continue;
        const x = { id: `mine:${Date.now().toString(36)}${mine.length}`, title: f.name.replace(/\.[a-z0-9]+$/i, "").replace(/[_]+/g, " "), composer: t("Your file"), src: URL.createObjectURL(f), mine: true, vibes: [] };
        mine.unshift(x); byId.set(x.id, x); added.push(x);
      }
      if (added.length) paint();
      return added;
    }
    signal.addEventListener("abort", () => mine.forEach((x) => URL.revokeObjectURL(x.src)));
    function paint() {
      if (drag) return;
      const words = q.value.trim(), a = beside(), here = new Set((decks()?.tracks() || []).map((x) => x?.id));
      const typed = words.toLowerCase();
      let found = sk.findTracks(cat, words).filter((x) => !here.has(x.id));
      if (!words && a && !a.mine) found = found.map((x) => [fitOf(a, x) + rec.matcher.cost(a, x), x]).sort((p, r) => p[0] - r[0]).map((p) => p[1]);
      sayEl.textContent = words ? "" : a && !a.mine ? t("What fits {title} comes first. Drag a piece onto a deck, or press A or B.", { title: a.title }) : t("Drag a piece onto a deck, or press A or B.");
      found = [...mine.filter((x) => !here.has(x.id) && (!typed || x.title.toLowerCase().includes(typed))), ...found];
      listEl.innerHTML = found.slice(0, 40).map((x) => {
        const fit = a && a.id !== x.id && !a.mine && !x.mine ? fitOf(a, x) : -1;
        const facts = [x.composer, keyOf(x), x.sound?.bpm ? t("{n} beats a minute", { n: Math.round(x.sound.bpm) }) : ""].filter(Boolean).join(" · ");
        return `<li data-id="${esc(x.id)}"><span class="crate-grip" data-grip aria-hidden="true"><svg class="ic" viewBox="0 0 24 24"><path d="M8 9.5h8M8 14.5h8"/></svg></span><span class="crate-what"><b>${esc(x.title)}</b><span>${esc(facts)}</span></span>${fit >= 0 ? fitWord(fit) : ""}${putOn(x, 0)}${putOn(x, 1)}</li>`;
      }).join("") || `<li class="crate-none">${esc(t("Nothing matches."))}</li>`;
    }
    function put(id, i) {
      const x = byId.get(id);
      if (!x || !decks()) return;
      decks().load(i, x);
      q.value = "";
      document.dispatchEvent(new CustomEvent("klangy:put", { detail: { on: i, mode: box.dataset.mix === "desk" ? "desk" : "simple" } }));
      paint();
    }
    on(q, "input", paint);
    on($("#crate-file"), "change", (e) => { addFiles(e.target.files); e.target.value = ""; });
    // files dragged in from the computer: onto a deck they go straight there, anywhere else into the list
    on(view, "dragover", (e) => { if ([...(e.dataTransfer?.types || [])].includes("Files")) { e.preventDefault(); targetAt(e.clientX, e.clientY)?.classList.add("drop-here"); } });
    on(view, "dragleave", () => $$(".drop-here", view).forEach((n) => n.classList.remove("drop-here")));
    on(view, "drop", (e) => {
      if (!e.dataTransfer?.files?.length) return;
      e.preventDefault();
      $$(".drop-here", view).forEach((n) => n.classList.remove("drop-here"));
      const over = targetAt(e.clientX, e.clientY), added = addFiles(e.dataTransfer.files);
      if (over && added[0]) put(added[0].id, Number(over.dataset.deck ?? over.dataset.d));
    });
    on(listEl, "click", (e) => { const b = e.target.closest(".crate-put"); if (b) put(b.closest("li").dataset.id, Number(b.dataset.on)); });
    on(document, "klangy:decks", paint);
    let heard = P.track()?.id;
    const unsub = P.subscribe((ev) => { if (ev === "time" || P.track()?.id === heard) return; heard = P.track()?.id; paint(); });
    signal.addEventListener("abort", () => unsub?.());
    new MutationObserver(paint).observe(box, { attributes: true, attributeFilter: ["data-mix"] });

    // ---- dragging: a small card follows the pointer, the deck under it lights up
    function begin(e) {
      const x = byId.get(drag.li.dataset.id);
      drag.on = true;
      drag.ghost = document.createElement("div");
      drag.ghost.className = "crate-ghost";
      drag.ghost.textContent = x.title;
      document.body.append(drag.ghost);
      drag.li.classList.add("dragged");
      view.classList.add("dragging");
      try { drag.li.setPointerCapture(e.pointerId); } catch {}
    }
    function end(drop) {
      if (!drag) return;
      clearInterval(drag.roll);
      const d = drag; drag = null;
      d.ghost?.remove();
      d.li.classList.remove("dragged");
      view.classList.remove("dragging");
      $$(".drop-here", view).forEach((n) => n.classList.remove("drop-here"));
      if (drop && d.over) put(d.li.dataset.id, Number(d.over.dataset.deck ?? d.over.dataset.d));
    }
    on(listEl, "pointerdown", (e) => {
      const li = e.target.closest("li[data-id]");
      if (!li || e.target.closest("button") || e.button > 0) return;
      // a finger drags by the grip (which does not scroll); a mouse by the whole row
      if (e.pointerType !== "mouse" && !e.target.closest("[data-grip]")) return;
      drag = { li, x: e.clientX, y: e.clientY, id: e.pointerId, on: false, over: null };
      if (e.pointerType !== "mouse") { e.preventDefault(); begin(e); move(e); }
    });
    function move(e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.on) { if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return; begin(e); }
      e.preventDefault();
      drag.ghost.style.transform = `translate(${e.clientX + 12}px, ${e.clientY + 12}px)`;
      const over = targetAt(e.clientX, e.clientY);
      if (over !== drag.over) { drag.over?.classList.remove("drop-here"); over?.classList.add("drop-here"); drag.over = over; }
      // near the top or the bottom of the page it rolls, so a deck off the screen can be reached
      const r = main.getBoundingClientRect(), by = e.clientY < r.top + 70 ? -14 : e.clientY > r.bottom - 70 ? 14 : 0;
      clearInterval(drag.roll);
      if (by) drag.roll = setInterval(() => { main.scrollTop += by; }, 16);
    }
    on(document, "pointermove", move, { passive: false });
    on(document, "pointerup", (e) => { if (drag && e.pointerId === drag.id) end(true); });
    on(document, "pointercancel", () => end(false));
    on(document, "keydown", (e) => { if (e.key === "Escape") end(false); });
    on(listEl, "dragstart", (e) => e.preventDefault());
    paint();
  });
});
