// "You": the listener's own page, and the reasons to come back. Today's piece (the same for everybody that
// day), the days somebody listened, how much of the music they have heard, what their listening says they
// like, and what they loved and have not heard for a while. All of it is worked out in this browser from what
// the player already keeps there (soundkit's taste store, the hearts); nothing is sent.
onPage((signal) => {
  const view = $('[data-view="you"]'), home = $("#today");
  if (!view || !window.KlangySound) return;
  window.KlangySound.ready.then(({ P, sk, cat, taste, word }) => {
    if (signal.aborted) return;
    const C = window.KlangyCover;
    const today = () => sk.dayNumber(siteMoment().date);
    const KEY = "klangy:days";
    let days = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } })().filter(Number.isFinite);
    const people = new Map(sk.artistsOf(cat).map((p) => [p.name, p]));
    const sorted = [...cat.tracks].sort((a, b) => (a.id < b.id ? -1 : 1));
    /** The piece of a day: one for everybody, another tomorrow, none twice until all have had their day. */
    const pieceOf = (d) => sorted[(((d * 89) % sorted.length) + sorted.length) % sorted.length];
    const streak = () => { const has = new Set(days), t = today(); let d = has.has(t) ? t : t - 1, n = 0; while (has.has(d)) { n++; d--; } return n; };
    const weight = (h) => Math.max(0, h.through + h.chosen - h.left * 0.5);
    const playBtn = (x, label) => `<button type="button" class="btn small primary" data-mpick="${esc(x.id)}">${esc(label)}</button>`;
    const link = (x) => `<a href="${pageOf("piece", esc(x.id))}" data-go>${esc(x.title)}</a>`;
    const byLink = (name) => (people.has(name) ? `<a href="${pageOf("by", sk.slug(name))}" data-go>${esc(name)}</a>` : esc(name));
    const feelings = (x) => (x.vibes || []).map((v) => esc(word(v))).join(" · ");
    const row = (label, share) => `<li><span>${label}</span><span class="you-bar"><i style="width:${Math.round(share * 100)}%"></i></span></li>`;

    function todayCard(big) {
      const x = pieceOf(today()), heard = taste.all()[x.id]?.day === today(), n = streak();
      const days28 = Array.from({ length: 28 }, (_, i) => today() - 27 + i).map((d) => `<i class="${days.includes(d) ? "on" : ""}${d === today() ? " now" : ""}"></i>`).join("");
      return `<div class="today-card">${C.html(x, "big")}<p class="mstage-eyebrow">${esc(t("Today's piece"))}</p>
        <p class="today-title">${link(x)}</p><p class="today-by">${byLink(x.composer)}${feelings(x) ? ` · ${feelings(x)}` : ""}</p>
        <div class="mstage-actions">${playBtn(x, heard ? t("Play it again") : t("Play"))}<span class="today-note">${esc(heard ? t("Heard today. Tomorrow there is another.") : t("One piece a day, the same for everybody. Tomorrow there is another."))}</span></div>
        ${big || n > 1 ? `<p class="today-days">${esc(n > 1 ? t("{n} days in a row", { n }) : n === 1 ? t("You listened today.") : t("Listen today and a row of days begins."))}</p>` : ""}
        ${big ? `<div class="you-dots" role="img" aria-label="${esc(t("The last four weeks: {n} days with music", { n: days.filter((d) => d > today() - 28).length }))}">${days28}</div>` : ""}</div>`;
    }

    const newBtn = () => `<div class="mstage-actions"><button type="button" class="btn small" id="you-new">${esc(t("Play what I have not heard"))}</button></div>`;
    const allHeard = () => `<p>${esc(t("You have heard everything here. More is coming."))}</p>`;
    function paint() {
      if (signal.aborted) return;
      if (home) home.innerHTML = todayCard(false);
      const all = taste.all(), heard = cat.tracks.filter((x) => all[x.id]?.n > 0), liked = new Set(P.queue().liked || []);
      const sum = (key) => { const m = new Map(); for (const x of heard) for (const v of [].concat(key(x) || [])) m.set(v, (m.get(v) || 0) + weight(all[x.id])); return [...m].filter((e) => e[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 5); };
      const feel = sum((x) => x.vibes), who = sum((x) => x.composer), top = Math.max(1, feel[0]?.[1] || 1, 0), topWho = Math.max(1, who[0]?.[1] || 1);
      const most = [...heard].sort((a, b) => all[b.id].n - all[a.id].n)[0];
      const back = cat.tracks.filter((x) => liked.has(x.id) && (all[x.id]?.day ?? 0) < today() - 13).slice(0, 3);
      const unheard = cat.tracks.length - heard.length;
      $("#you-body").innerHTML = `${todayCard(true)}
        <section class="you-card"><h3>${esc(t("What you have heard"))}</h3>
          <p class="you-big">${esc(t("{n} of {all} pieces", { n: heard.length, all: cat.tracks.length }))}</p>
          <span class="you-bar wide"><i style="width:${Math.round((heard.length / cat.tracks.length) * 100)}%"></i></span>
          ${unheard ? newBtn() : allHeard()}</section>
        ${heard.length ? `<section class="you-card"><h3>${esc(t("What you seem to like"))}</h3>
          ${feel.length ? `<ul class="you-rows">${feel.map(([v, w]) => row(esc(word(v)), w / top)).join("")}</ul>` : `<p>${esc(t("Play a few pieces to the end and it shows here."))}</p>`}
          ${who.length ? `<p class="mf-label">${esc(t("Whose music you stay with"))}</p><ul class="you-rows">${who.map(([v, w]) => row(byLink(v), w / topWho)).join("")}</ul>` : ""}
          ${most && all[most.id].n > 1 ? `<p class="you-most">${t("Played most: {piece}, {n} times", { piece: link(most), n: all[most.id].n })}</p>` : ""}</section>` : ""}
        ${back.length ? `<section class="you-card"><h3>${esc(t("You loved these, and it has been a while"))}</h3><ul class="you-back">${back.map((x) => `<li><span>${link(x)}<small>${esc(x.composer)}</small></span>${playBtn(x, t("Play"))}</li>`).join("")}</ul></section>` : ""}`;
    }
    view.addEventListener("click", (e) => {
      if (!e.target.closest("#you-new")) return;
      const all = taste.all(), list = cat.tracks.filter((x) => !(all[x.id]?.n > 0)).map((x) => x.id);
      if (list.length) P.setList(list);
    }, { signal });
    let soon = 0;
    const unsub = P.subscribe((ev) => {
      if (ev === "time") return;
      if (P.playing() && !days.includes(today())) { days = [...days, today()].slice(-400); try { localStorage.setItem(KEY, JSON.stringify(days)); } catch {} }
      clearTimeout(soon); soon = setTimeout(paint, 400);
    });
    signal.addEventListener("abort", () => { unsub?.(); clearTimeout(soon); });
    paint();
  });
});
