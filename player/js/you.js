// "You": the record of js/atlas.js once more, but only what somebody has heard is lit on it. That, a piece for every day and
// the days in a row are the reasons to come back. Below it stands what their listening says they like, what they loved and have
// not heard for a while, and the formula of it all, by which new music can be written for them. All of it is worked out in this browser from what the player already keeps there (soundkit's
// taste store, the hearts); nothing is sent.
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
    const heardOnce = (x) => taste.all()[x.id]?.n > 0;
    const link = (x) => `<a href="${pageOf("piece", esc(x.id))}" data-go>${esc(x.title)}</a>`;
    const byLink = (name) => (people.has(name) ? `<a href="${pageOf("by", sk.slug(name))}" data-go>${esc(name)}</a>` : esc(name));
    const bar = (label, share, colour) => `<li><span>${label}</span><span class="you-bar"><i style="width:${Math.round(share * 100)}%${colour ? `;background:${colour}` : ""}"></i></span></li>`;
    /** A piece as it stands in every list beside the record. */
    const row = (x, more) => `<li class="moffer"><button type="button" class="moffer-play" data-mpick="${esc(x.id)}" aria-label="${esc(t("Play {title}", x))}">${C.html(x)}${C.icon}</button><span class="mtrack-body"><strong class="mtrack-title">${esc(x.title)}</strong><span class="mtrack-meta">${more}</span></span></li>`;
    const todayRow = () => { const x = pieceOf(today()); return row(x, `<b>${esc(t("Today's piece"))}</b> · ${esc(x.composer)}`); };

    function dayByDay() {
      const n = streak(), here = today(), heard = taste.all()[pieceOf(here).id]?.day === here, lately = days.filter((d) => d > here - 28).length;
      const dots = Array.from({ length: 28 }, (_, i) => here - 27 + i).map((d) => `<i class="${days.includes(d) ? "on" : ""}${d === here ? " now" : ""}"></i>`).join("");
      return `<ul class="moffers li-row">${todayRow()}</ul>
        <p class="you-days">${esc(n > 1 ? t("{n} days in a row", { n }) : n === 1 ? t("You listened today.") : t("Listen today and a row of days begins."))} <span>${esc(heard ? t("Heard today. Tomorrow there is another.") : t("One piece a day, the same for everybody. Tomorrow there is another."))}</span></p>
        <div class="you-dots" role="img" aria-label="${esc(t("The last four weeks: {n} days with music", { n: lately }))}">${dots}</div>`;
    }
    const part = (title, inside) => `<section class="you-part"><h3>${esc(title)}</h3>${inside}</section>`;

    // ---- the formula of what they love (js/formula.js): it stays while everything around it is written anew
    const mine = document.createElement("section");
    mine.classList.add("you-part", "fx");
    let mineOf = "";
    /** The pieces somebody stays with, dearest first. Too few of them say nothing yet. */
    function dearest(all, liked) {
      const love = (x) => (liked.has(x.id) ? 3 : 0) + weight(all[x.id] || { through: 0, chosen: 0, left: 0 });
      return cat.tracks.filter((x) => love(x) >= 1).sort((a, b) => love(b) - love(a) || (a.id < b.id ? -1 : 1)).slice(0, 24);
    }
    function formula(all, liked) {
      const those = dearest(all, liked), counted = window.KlangyCounted, key = those.map((x) => x.id).sort().join(" ");
      if (those.length < 4 || !counted) return;
      $("#you-body").append(mine);
      if (key === mineOf) return;
      mineOf = key;
      void counted.show(mine, { ids: those.map((x) => x.id), title: t("Your formula"), face: those[0], play: () => { const l = dearest(taste.all(), new Set(P.queue().liked || [])); if (P.playing() && l.includes(P.track())) P.toggle(); else P.setList(sk.bestOrder(l).map((x) => x.id)); },
        note: (n) => t("Counted in the {n} pieces you stay with, against everything else here. It changes as you listen.", { n }), write: t("Write something for me") });
    }

    let map = null;
    function paint() {
      if (signal.aborted) return;
      if (home) home.innerHTML = todayRow();
      if (view.hidden) return;
      const all = taste.all(), heard = cat.tracks.filter(heardOnce), liked = new Set(P.queue().liked || []), n = heard.length, total = cat.tracks.length;
      $("#you-title").innerHTML = n === total ? esc(t("Every light is lit.")) : n ? t("You have lit {n} of {all} lights.", { n: `<em>${n}</em>`, all: total }) : esc(t("The record is still dark."));
      $("#you-lead").textContent = n === total ? t("You have heard everything here. More is coming.") : t("Every piece you hear lights up in its place and its colour. Touch a dark one, or a feeling at the rim.");
      $("#you-new").hidden = n === total;
      map ??= window.KlangyRecord?.($("#you-atlas"), {
        stay: true,
        feel: (name) => { const those = map.atlas.places.filter((p) => p.feel === name).map((p) => p.track), dark = those.filter((x) => !heardOnce(x)); P.setList(sk.bestOrder(dark.length ? dark : those).map((x) => x.id)); },
      });
      map?.mark("heard", heard.map((x) => x.id));
      const sum = (key) => { const m = new Map(); for (const x of heard) for (const v of [].concat(key(x) || [])) m.set(v, (m.get(v) || 0) + weight(all[x.id])); return [...m].filter((e) => e[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 5); };
      const feel = sum((x) => x.vibes), who = sum((x) => x.composer), top = Math.max(1, feel[0]?.[1] || 1), topWho = Math.max(1, who[0]?.[1] || 1);
      const most = [...heard].sort((a, b) => all[b.id].n - all[a.id].n)[0];
      const back = cat.tracks.filter((x) => liked.has(x.id) && (all[x.id]?.day ?? 0) < today() - 13).slice(0, 3);
      $("#you-body").innerHTML = [dayByDay(),
        n ? part(t("What you seem to like"), feel.length ? `<ul class="you-rows">${feel.map(([v, w]) => bar(esc(word(v)), w / top, C.colour(v))).join("")}</ul>` : `<p>${esc(t("Play a few pieces to the end and it shows here."))}</p>`) : "",
        who.length ? part(t("Whose music you stay with"), `<ul class="you-rows">${who.map(([v, w]) => bar(byLink(v), w / topWho)).join("")}</ul>${all[most.id].n > 1 ? `<p>${t("Played most: {piece}, {n} times", { piece: link(most), n: all[most.id].n })}</p>` : ""}`) : "",
        back.length ? part(t("You loved these, and it has been a while"), `<ul class="moffers">${back.map((x) => row(x, esc(x.composer))).join("")}</ul>`) : ""].join("");
      formula(all, liked);
    }
    $("#you-new").addEventListener("click", () => { const list = cat.tracks.filter((x) => !heardOnce(x)); if (list.length) P.setList(sk.bestOrder(list).map((x) => x.id)); }, { signal });
    new MutationObserver(paint).observe(view, { attributes: true, attributeFilter: ["hidden"] });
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
