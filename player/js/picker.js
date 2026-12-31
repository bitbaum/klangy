// Choosing what goes onto a record, in the very place where that record is missing (js/stage.js puts one on each side).
// It answers the question somebody has there: what goes with what is playing? The pieces come in kinds, by what each
// would bring, and every one says why: what it brings and what DJoyride changes so that it fits. Which ones, and what
// has to be changed, is worked out in @bitbaum/soundkit (partnersFor, fitOver) from what was measured in the recordings.
window.KlangyPicker = function picker({ signal, sk, cat, own, rec, P, B, word, lexicon, odds, playlists, place, choose, both, dropAt, show, more, versions, top, startSet }) {
  // the kinds of music there is enough of for a set: one tap on one, and DJoyride plays it
  const KINDS = !startSet ? [] : ["Techno", "Drum & Bass", "Dubstep", "IDM", "Ambient", "Piano", "Classical"].filter((g) => cat.tracks.filter((x) => x.sound && x.genres?.includes(g)).length >= 6);
  const setsHtml = () => (KINDS.length ? `<div class="pk-sets"><p class="pk-h">${esc(t("Let DJoyride play a set"))}</p><form class="pk-setask" data-set-ask><input type="text" name="set" autocomplete="off" enterkeyhint="go" placeholder="${esc(t("hard techno, Berghain, Burial…"))}" aria-label="${esc(t("What mix should DJoyride play?"))}"><button type="submit" class="btn small primary">${esc(t("Play it"))}</button><output></output></form><div class="pk-lean">${KINDS.map((g) => `<button type="button" class="chip" data-set="${esc(g)}">${esc(word(g))}</button>`).join("")}</div></div>` : "");
  const C = window.KlangyCover, { byId } = own;
  const on = (el, type, fn, o) => el.addEventListener(type, fn, { signal, ...o });
  const look = [0, 1].map(() => ({ tab: "fit", take: 0, feel: "", beat: "", lean: "", words: "", found: null, more: 40, next: [] }));
  // ---- which way: one tap says what the next one should have more of than what plays. What it is called on the
  // button, and what is then said of a piece that is so.
  const LEAN = {
    up: [t("More upbeat"), t("livelier")], calm: [t("Calmer"), t("calmer")], dark: [t("Darker"), t("darker")], light: [t("Lighter"), t("lighter")],
    synth: [t("More synths"), t("synthesizers")], hand: [t("More acoustic"), t("played by hand")],
  };
  /** How much further that way a piece is than the one that plays, from −1 to 1: by what was measured in both, and by what is written about it. */
  function leans(way, a, x) {
    const c = (v) => Math.max(-1, Math.min(1, v)), awake = sk.energyOf(x) - sk.energyOf(a), is = (...vibes) => vibes.some((v) => x.vibes?.includes(v));
    const brighter = c(((x.sound?.bright ?? 0.5) - (a.sound?.bright ?? 0.5)) / 0.3), synth = !!x.instruments?.includes("synthesizer");
    if (way === "up") return c(awake / 0.2);
    if (way === "calm") return c(-awake / 0.2);
    if (way === "dark") return c((is("Dark") ? 1 : is("Playful", "Serene") ? -1 : 0) - 0.5 * brighter);
    if (way === "light") return c((is("Playful", "Serene", "Tender") ? 1 : is("Dark") ? -1 : 0) + 0.5 * brighter);
    if (way === "synth") return synth ? 1 : -1;
    if (way === "hand") return synth ? -1 : 1;
    return 0;
  }
  /** The pieces that are that way, where one was asked for. */
  const leaning = (i, list) => { const a = beside(i), way = wayOf(i); return way && a ? list.filter((x) => leans(way, a, x) > 0.15) : list; };
  /** The way that was asked for. Where DJoyride proposes the next record itself, its own card has these buttons, and they steer it. */
  const wayOf = (i) => (beside(i)?.sound?.notes && !top?.(i) ? look[i].lean : "");
  const leanHtml = (i) => `<div class="pk-lean" role="group" aria-label="${esc(t("Which way it should go"))}">${Object.entries(LEAN).map(([way, [label]]) => `<button type="button" class="chip" data-lean="${way}" aria-pressed="${look[i].lean === way}">${esc(label)}</button>`).join("")}</div>`;
  const find = (id) => byId.get(id);
  /** What everything on side `i` is measured against: the piece on the other side. */
  const beside = (i) => B.side(i ? 0 : 1).track;

  // ---- why a piece is offered, in a few words: what it brings, and what is changed for it
  const KIND = { beat: t("Gives it a beat"), ground: t("Lies quietly under it"), tune: t("Puts a tune on top"), step: t("Stays in step"), next: t("Comes well after it") };
  const notesWord = (n) => (n > 0 ? t("{n, plural, one {# note} other {# notes}} up", { n }) : t("{n, plural, one {# note} other {# notes}} down", { n: -n }));
  function brings(x, kind, rate, a) {
    const s = x.sound || {}, bpm = Math.round(s.bpm || s.tempo || 0);
    if (kind === "beat") {
      // a beat at 174 is felt at 87: how fast it is said to be is how one would nod to it
      const nod = bpm > 135 ? bpm / 2 : bpm, soft = (s.punch ?? 0.5) < 0.42, hard = (s.punch ?? 0.5) > 0.85;
      if (nod < 82) return soft ? t("a soft, slow beat") : hard ? t("a heavy, slow beat") : t("a slow beat");
      if (nod < 108) return soft ? t("a soft, easy beat") : hard ? t("a heavy, easy beat") : t("an easy beat");
      return soft ? t("a soft, quick beat") : hard ? t("a hard, quick beat") : t("a quick beat");
    }
    if (kind === "step") { const by = Math.round(Math.abs(rate - 1) * 100); return !by ? t("the same step") : rate > 1 ? t("in step, {n}% faster", { n: by }) : t("in step, {n}% slower", { n: by }); }
    if (kind === "tune") { const what = (x.instruments || [])[0]; return what && what !== "synthesizer" ? t("{what} over the beat", { what: word(what) }) : t("floats over the beat"); }
    if (kind === "turn") return t("nobody would expect it");
    const both = (x.vibes || []).filter((v) => a?.vibes?.includes(v));
    return both.length ? t("also {what}", { what: both.map((v) => word(v).toLowerCase()).join(COMMA) }) : t("a sound close to it");
  }
  const exact = new Map(); // how two pieces were found to fit, by both and by how the first is played
  const keyOf = (i, x) => { const o = i ? 0 : 1, s = B.state(o); return `${beside(i)?.id}/${x.id}/${s.transpose}/${s.rate.toFixed(2)}`; };
  /** What of it is heard and what it takes: from its measurements at once, from its beats and harmony when those are here. */
  function why(i, x, p) {
    const laid = B.fit(), f = (laid?.to === i && B.side(i).track === x ? laid.now : null) ?? exact.get(keyOf(i, x)), n = f ? f.notes.semitones - B.state(i ? 0 : 1).transpose : p?.semitones ?? 0;
    const comes = f?.comes ?? p?.comes, first = p ? brings(x, p.kind, f?.beat.rate ?? p.rate, beside(i)) : "";
    const how = comes === "after" ? (p?.kind === "next" || p?.kind === "turn" ? "" : t("one after the other")) : comes === "drums" ? t("only its drums") : f?.notes.is === "rub" ? t("the notes rub a little") : n ? t("{moved} and it fits", { moved: notesWord(n) }) : t("the notes agree");
    return [first, how].filter(Boolean).join(" · ");
  }
  const facts = (x) => [x.sound?.bpm || x.sound?.tempo ? t("{n} beats a minute", { n: Math.round(x.sound.bpm || x.sound.tempo) }) : t("no beat"), ...(x.own ? [sk.keyCalled(x.sound?.key || "", LANG)] : (x.vibes || []).slice(0, 2).map((v) => word(v).toLowerCase()))].filter(Boolean).join(" · ");
  const options = (i) => { const o = i ? 0 : 1, s = B.state(o); return { cost: rec.matcher.cost, odds: odds(), without: [B.side(0).track, B.side(1).track, ...B.gone().slice(0, 6)].filter(Boolean).map((x) => x.id), rate: s.rate, shift: s.transpose }; };

  // ---- the lists
  const row = (i, x, reason) => `<li><button type="button" class="pk" data-pick="${esc(x.id)}">${C.html(x)}<span class="pk-what"><span class="pk-name"><b>${esc(x.title)}</b> ${esc(x.composer)}</span><span class="pk-why">${esc(reason)}</span></span><svg class="ic pk-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.8v12.4L18.5 12z"/></svg></button></li>`;
  const group = (label, rows) => (rows.length ? `<h4 class="pk-kind">${esc(label)}</h4><ul class="pk-list">${rows.join("")}</ul>` : "");
  const none = (words) => `<p class="pk-none">${esc(words)}</p>`;
  const small = (attrs, label) => `<button type="button" class="chip" ${attrs}>${esc(label)}</button>`;
  /** With nothing on yet, three of each kind, other ones every day: what has a beat, and what is calm, as the box would understand it. */
  const steady = (x) => (x.sound?.steady ?? 0) >= sk.LOCKS, BEATS = cat.tracks.filter(steady), CALM = sk.answerWish(cat, sk.readWish("calm", cat)).tracks.filter((x) => !steady(x));
  CALM.length = Math.ceil((2 * CALM.length) / 3); // the best come first, and the last ones are lively
  function openers(take) {
    const day = sk.dayNumber(siteMoment().date) + take * 7, was = !take && P.started() && P.track(), o = odds();
    const from = (list, salt) => list.map((x, k) => [x === was ? Infinity : sk.seeded(day * 131 + k * 17 + salt) * o(x), x]).sort((a, b) => b[0] - a[0]).slice(0, 3).map((p) => p[1]);
    return { calm: from(CALM, 1), beats: from(BEATS, 2) };
  }
  // The one press that shows what mixing is: a piece everybody knows, in fours, and a beat of nearly its own speed. Only
  // the drums of the second are heard, and the first is drawn along them: every note of Bach's falls on their steps.
  const TWO = ["bach-wtc-prelude-1", "massju-korikon-limping-eyes"].map((id) => byId.get(id)).filter(Boolean);
  const SHOW = show === undefined ? (TWO.length < 2 ? null : { covers: TWO, title: t("Show me how it sounds"), words: t("Bach, and a beat under it that was made to fit"), go: () => both(...TWO) }) : show;
  const showMe = () => (SHOW ? `<button type="button" class="pk pk-show" data-show-me><span class="covers">${SHOW.covers.map((x) => C.html(x)).join("")}</span><span class="pk-what"><span class="pk-name"><b>${esc(SHOW.title)}</b></span><span class="pk-why">${esc(SHOW.words)}</span></span><svg class="ic pk-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.8v12.4L18.5 12z"/></svg></button>` : "");
  /** What the place that shows this has beside the music: tabs of its own, and something of one's own. */
  const extra = (i) => more?.tabs?.(i) || [];
  /** Of somebody's own music what goes best with the other side, or with nothing there what came last; three at a time. */
  function theirs(i) {
    const a = beside(i), o = options(i), mine = own.tracks().filter((x) => !own.why(x) && !o.without.includes(x.id));
    const all = a ? mine.map((x) => ({ x, p: sk.partnerOf(a, x, o) })).filter(({ p }) => p && p.beat !== "apart").sort((p, q) => q.p.suits - p.p.suits) : mine.map((x) => ({ x }));
    const from = all.length > 3 ? (3 * look[i].take) % all.length : 0;
    return [...all, ...all].slice(from, from + Math.min(3, all.length));
  }
  /** What is offered on side `i` now, as { label, list: [{ x, p }] }. */
  function offered(i) {
    const a = beside(i), l = look[i];
    if (a && !a.sound?.notes) return [];
    const list = theirs(i), mine = list.length ? [{ label: t("From your music"), list }] : [];
    if (!a) { const o = openers(l.take); return [...mine, { label: t("Something calm"), list: o.calm.map((x) => ({ x })) }, { label: t("Something with a beat"), list: o.beats.map((x) => ({ x })) }]; }
    const low = innerHeight < 820 && innerWidth > 900;
    return [...mine, ...sk.partnersFor(a, leaning(i, cat.tracks), { ...options(i), each: 3, take: l.take }).map((k, n) => ({ label: KIND[k.kind], list: k.list.slice(0, n && low ? 2 : 3).map((p) => ({ x: p.track, p })) }))];
  }
  /** The piece beside this place itself, in another manner: made from the same notes, so it always fits. */
  function anew(i) {
    const list = versions && beside(i) ? versions.list(beside(i), look[i].take) : [];
    return list.length ? `<h4 class="pk-kind">${esc(t("The same piece, made anew"))}</h4><div class="pk-as">${list.map(([style, label]) => small(`data-anew="${esc(style)}"`, label)).join("")}</div>` : "";
  }
  function listed(i) {
    const l = look[i], a = beside(i), o = options(i);
    let list = own.all().tracks.filter((x) => !own.why(x) && (!l.feel || x.vibes?.includes(l.feel)) && (!l.beat || ((x.sound?.steady ?? 0) >= sk.LOCKS) === (l.beat === "beat")) && x.id !== a?.id);
    const scored = list.map((x) => ({ x, p: a?.sound?.notes ? sk.partnerOf(a, x, o) : null }));
    return a?.sound?.notes ? scored.sort((p, q) => (q.p?.suits ?? 0) - (p.p?.suits ?? 0)) : scored;
  }
  const others = (i, list) => list.filter((x) => x.id !== beside(i)?.id).slice(0, 30).map(withPartner(i)).map(line(i));
  /** What a sentence asks for ("dinner", "dark and slow"), as `readSay` has it. */
  const wishOf = (words) => sk.readSay(words, own.all(), { ...sk.saidIn(sk.langOf(words, LANG)), lexicon: lexicon(words), loaded: false }).find;
  /** What answers it on side `i`, the best first. */
  function answers(i, find) {
    const a = beside(i), o = options(i), here = B.side(i).next ?? B.side(i).track; // "calmer" than what is there, or on its way
    return sk.answerFind(find, find.mine ? cat : own.all(), { own: own.tracks(), suits: (x) => (a?.sound?.notes ? sk.partnerOf(a, x, o)?.suits ?? 0.4 : 0.5), beside: here ?? a, without: [a?.id, here?.id].filter(Boolean), limit: 9 });
  }
  const withPartner = (i) => (x) => ({ x, p: beside(i)?.sound?.notes && x.sound?.notes ? sk.partnerOf(beside(i), x, options(i)) : null });
  /** What is said of a piece in a list; where a way was asked for and the piece is so, that comes first. */
  const says = (i, x, p) => {
    const a = beside(i), way = wayOf(i), said = a && (p || exact.has(keyOf(i, x))) ? why(i, x, p) : own.why(x) || facts(x);
    return way && a && look[i].tab === "fit" && leans(way, a, x) > 0.15 ? [LEAN[way][1], said].filter(Boolean).join(" · ") : said;
  };
  const line = (i) => ({ x, p }) => row(i, x, says(i, x, p));

  function body(i) {
    const l = look[i];
    if (l.words.length > 1) {
      // what is called so; and what it says about the sound, found while one writes: "gym" is a Gymnopédie, and the gym
      const words = l.words.trim(), named = sk.tracksCalled(own.all(), words);
      const find = words.length > 2 ? wishOf(words) : null, { absent, titles, like } = find?.wish || {}, meant = find && !(named.length && (titles || like.length)) ? answers(i, find) : [];
      return group(t("Found"), others(i, named)) + group(absent ? t("There is no {what} here yet. This comes nearest.", { what: notHere(absent) }) : t("For “{words}”", { words }), others(i, meant))
        || group(t("Found"), others(i, sk.findTracks(own.all(), words))) || none(t("No title or name like that. Press Enter, and it is read as a wish."));
    }
    if (l.found) return group(t("For “{words}”", { words: l.found.words }), l.found.list.map(withPartner(i)).map(line(i)));
    if (l.tab === "all") {
      const all = listed(i), chips = [small(`data-beat="beat" aria-pressed="${l.beat === "beat"}"`, t("with a beat")), small(`data-beat="calm" aria-pressed="${l.beat === "calm"}"`, t("without")), ...(cat.vibes || []).map((v) => small(`data-feel="${esc(v)}" aria-pressed="${l.feel === v}" style="--c1:${C.colour(v)}"`, word(v)))];
      return `<div class="pk-chips">${chips.join("")}</div>` + (all.length ? `<ul class="pk-list">${all.slice(0, l.more).map(line(i)).join("")}</ul>${all.length > l.more ? `<i class="pk-more" data-more></i>` : ""}` : none(t("Nothing matches.")));
    }
    const tab = extra(i).find(([id]) => id === l.tab);
    if (tab) return tab[2]();
    if (l.tab === "mine") {
      const loved = (P.queue().liked || []).map((id) => byId.get(id)).filter(Boolean), kept = playlists(), mine = own.tracks().filter((x) => x.id !== beside(i)?.id).map(withPartner(i));
      // what fits best stands first, once there is something it could fit
      if (beside(i)?.sound?.notes) mine.sort((p, q) => (q.p?.suits ?? 0) - (p.p?.suits ?? 0));
      return own.addHtml(more?.files) + `<p class="pk-note" data-own-says aria-live="polite">${esc(own.says() || t("It stays on this device and is sent nowhere. DJoyride listens to it here, so it can say what fits."))}</p>`
        + (mine.length ? group(t("Your music"), mine.slice(0, l.more).map(line(i))) + (mine.length > l.more ? `<i class="pk-more" data-more></i>` : "") + `<div class="pk-foot">${small("data-own-all", t("See all of it, and take pieces away"))}</div>` : `<h4 class="pk-kind">${esc(t("Where do I find music?"))}</h4>${own.whereHtml()}`)
        + (more?.mine?.(i) || "") + group(t("Loved"), loved.slice(0, 40).map(withPartner(i)).map(line(i)))
        + kept.map((k) => group(k.name, k.ids.map((id) => byId.get(id)).filter(Boolean).slice(0, 40).map(withPartner(i)).map(line(i)))).join("");
    }
    const all = offered(i), ways = beside(i)?.sound?.notes && !top?.(i) ? leanHtml(i) : "";
    if (!all.length && wayOf(i)) return (top?.(i) ?? "") + ways + none(t("Nothing here goes further that way and still fits. Tap it again to see everything."));
    if (!all.length) return (top?.(i) ?? "") + anew(i) + none(B.side(i ? 0 : 1).track?.mine ? t("DJoyride is still listening to it. In a moment it can say what goes with it.") : t("Nothing was measured in this piece, so anything may go with it."));
    const [first, ...rest] = all.map((k) => group(k.label, k.list.map(line(i))));
    return (beside(i) ? top?.(i) ?? "" : setsHtml() + showMe()) + ways + first + anew(i) + rest.join("") + `<div class="pk-foot">${small("data-others", t("Others"))}${small('data-tab="mine"', t("Your own music"))}</div>`;
  }
  const tabs = (i) => { const l = look[i], a = beside(i), names = [["fit", a ? t("Goes with it") : t("To begin with")], ["all", t("All music")], ...extra(i), ["mine", t("Yours")]]; return `<div class="pk-tabs" role="tablist">${names.map(([id, label]) => `<button type="button" role="tab" data-tab="${id}" aria-selected="${!l.found && l.words.length < 2 && l.tab === id}">${esc(label)}</button>`).join("")}</div>`; };

  function paint(i) {
    const el = place(i);
    if (!el || el.hidden || drag) return;
    const top = $(".pk-body", el)?.scrollTop || 0, same = el.dataset.tab === look[i].tab;
    el.dataset.tab = look[i].tab;
    el.innerHTML = tabs(i) + `<div class="pk-body">${body(i)}</div>`;
    if (same) $(".pk-body", el).scrollTop = top;
    const more = $("[data-more]", el);
    if (more) { const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); look[i].more += 60; paint(i); } }); io.observe(more); }
    refine(i);
  }
  /** The few that are in view are looked at closely, one after the other, and say then exactly what they take. */
  let looking = [0, 0];
  async function refine(i) {
    const el = place(i), turn = ++looking[i], o = i ? 0 : 1, a = B.side(o);
    if (!a.heard) return;
    const ids = $$("[data-pick]", el).slice(0, 9).map((b) => b.dataset.pick);
    if (ids[0] && B.sounding() && look[i].tab === "fit") setTimeout(() => { if (turn === looking[i]) B.near(i, find(ids[0])); }, 1500);
    for (const id of ids) {
      const x = find(id), key = keyOf(i, x);
      if (!exact.has(key)) {
        const h = await B.heardOf(x);
        if (turn !== looking[i] || signal.aborted || !B.side(o).heard) return;
        if (!h) continue;
        const s = B.state(o);
        exact.set(key, sk.fitOver({ ...asHeard(sk, B.side(o).track, B.side(o).heard), at: s.position + 1, rate: s.rate, shift: s.transpose }, asHeard(sk, x, h)));
        if (exact.size > 400) exact.delete(exact.keys().next().value);
      }
      const b = $(`[data-pick="${CSS.escape(id)}"] .pk-why`, el), p = beside(i)?.sound?.notes && x.sound?.notes ? partner(i, id) : null;
      if (b && p) b.textContent = says(i, x, p);
    }
  }
  /** The kind a piece was offered as, or the one it is most plainly. */
  const partner = (i, id) => (look[i].tab === "fit" && !look[i].found && look[i].words.length < 2 ? offered(i).flatMap((k) => k.list).find((q) => q.x.id === id)?.p : null) ?? sk.partnerOf(beside(i), find(id), options(i));

  /** A piece was chosen here: what else was offered is kept, for "another one". */
  function take(i, id) {
    const x = find(id);
    if (!x) return;
    const all = $$("[data-pick]", place(i)).map((b) => b.dataset.pick), at = all.indexOf(id);
    look[i].next = [...all.slice(at + 1), ...all.slice(0, Math.max(0, at))].map(find).filter(Boolean);
    Object.assign(look[i], { words: "", found: null });
    choose(i, x);
  }
  /** The next best for this side, without choosing: first what was offered with the last one, then more of the same kind. */
  function another(i) {
    const l = look[i], here = new Set([B.side(0).track?.id, B.side(1).track?.id]);
    while (l.next.length) { const x = l.next.shift(); if (!here.has(x.id)) return x; }
    const a = beside(i);
    if (!a?.sound?.notes) return cat.tracks[Math.floor(Math.random() * cat.tracks.length)];
    const all = sk.partnersFor(a, own.all().tracks, { ...options(i), each: 3, take: ++l.take }).flatMap((k) => k.list.map((p) => p.track));
    if (!all.length) l.take = 0;
    l.next = all.slice(1);
    return all[0] ?? null;
  }
  /** What answers a wish, the best first; the first is what is put on. */
  function answer(i, wish) {
    const a = beside(i);
    // "what fits?" is the list as it stands: what gives it a beat, what sounds like it, what nobody would expect
    const { track, next } = B.side(i), there = wish.any && a ? offered(i).flatMap((k) => k.list.map((l) => l.x)).filter((x) => x.id !== track?.id && x.id !== next?.id) : [];
    if (there.length) { Object.assign(look[i], { tab: "fit", words: "", found: null }); return there; }
    // "from my music", and there is none yet: here is how it gets here
    if (wish.mine && !own.tracks().length) { Object.assign(look[i], { tab: "mine", words: "", found: null }); return []; }
    const list = answers(i, wish);
    Object.assign(look[i], { words: "", found: list.length ? { words: wish.words, list } : null });
    return [...list];
  }
  /** Files are taken in: a single one goes onto the record at once, and of many one is chosen. */
  async function addFiles(i, given) {
    if (given.length === 1 && more?.file && /\.json$/i.test(given[0].name)) return more.file(given[0]);
    B.engine().catch(() => {}); // a browser gives sound only in the press itself
    const added = await own.add(given);
    if (given.length === 1 && added.length === 1) return choose(i, added[0]);
    Object.assign(look[i], { tab: "mine", words: "", found: null }); paint(i);
  }
  // what is found out about somebody's music is written where it belongs; the list is only laid out anew while no hand is on it
  let anewSoon = 0;
  const off = own.on((what, id) => {
    for (const i of [0, 1]) {
      const el = place(i);
      if (!el || el.hidden) continue;
      const line = $("[data-own-says]", el), row = what === "heard" && $(`[data-pick="${CSS.escape(id)}"] .pk-why`, el), x = row && find(id);
      if (line && own.says()) line.textContent = own.says();
      if (x) row.textContent = says(i, x, withPartner(i)(x).p);
      if (what === "says" || !/^(mine|fit)$/.test(look[i].tab)) continue;
      clearTimeout(anewSoon);
      anewSoon = setTimeout(() => [0, 1].forEach((k) => { const at = place(k); if (at && !at.hidden && !at.matches(":hover") && !at.contains(document.activeElement)) paint(k); }), 500);
    }
  });
  signal.addEventListener("abort", off);

  // ---- hands: a press chooses; with a mouse a row can also be taken to either record
  let drag = null;
  for (const i of [0, 1]) {
    const el = place(i);
    // a whole mix, said in words: a kind of music, a place, an artist, a mood
    on(el, "submit", (e) => {
      const f = e.target.closest("[data-set-ask]");
      if (!f) return;
      e.preventDefault();
      const words = String(new FormData(f).get("set") || "").trim();
      if (words && !startSet(words)) f.querySelector("output").textContent = t("DJoyride found no music for that. Try a kind of music, a mood or an artist.");
    });
    on(el, "click", (e) => {
      // what was pressed, inside this place: the place itself says which tab it shows (data-tab), and is no button
      const at = (s) => { const b = e.target.closest(s); return b && b !== el && el.contains(b) ? b : null; }, l = look[i], b = at("[data-pick]");
      if (b) { if (!drag) take(i, b.dataset.pick); return; }
      if (at("[data-show-me]")) return SHOW.go();
      if (at("[data-set]")) return void startSet(at("[data-set]").dataset.set);
      // a set that lies open here is changed by whoever put it here (`more`): this list knows nothing of who mixes
      if (at("[data-set-move]")) return more?.move?.(Number(at("[data-set-move]").dataset.i), Number(at("[data-set-move]").dataset.setMove));
      if (at("[data-set-out]")) return more?.drop?.(Number(at("[data-set-out]").dataset.i));
      if (at("[data-anew]")) { const x = versions.make(beside(i), at("[data-anew]").dataset.anew); if (x) choose(i, x); return; }
      if (at("[data-own-all]")) return document.dispatchEvent(new CustomEvent("klangy:own"));
      if (at("[data-tab]")) Object.assign(l, { tab: at("[data-tab]").dataset.tab, words: "", found: null, more: 40 });
      else if (at("[data-feel]")) l.feel = l.feel === at("[data-feel]").dataset.feel ? "" : at("[data-feel]").dataset.feel;
      else if (at("[data-beat]")) l.beat = l.beat === at("[data-beat]").dataset.beat ? "" : at("[data-beat]").dataset.beat;
      else if (at("[data-others]")) l.take++;
      else if (at("[data-lean]")) Object.assign(l, { lean: l.lean === at("[data-lean]").dataset.lean ? "" : at("[data-lean]").dataset.lean, take: 0 });
      if (at("[data-tab],[data-feel],[data-beat],[data-others],[data-lean]")) paint(i);
    });
    on(el, "change", (e) => { if (!e.target.matches("[data-own]")) return; const given = [...e.target.files]; e.target.value = ""; if (given.length) void addFiles(i, given); });
    // a hand that rests on a piece is about to press it: a moment that is enough to have its first seconds here
    let rests = 0;
    on(el, "pointerover", (e) => {
      const id = e.target.closest("[data-pick]")?.dataset.pick;
      clearTimeout(rests);
      if (id && e.pointerType === "mouse") rests = setTimeout(() => B.near(i, find(id)), 90);
    });
    on(el, "pointerleave", () => clearTimeout(rests));
    on(el, "pointerdown", (e) => {
      const b = e.target.closest("[data-pick]");
      if (b) { clearTimeout(rests); B.near(i, find(b.dataset.pick)); }
      if (!b || e.pointerType !== "mouse" || e.button) return;
      const from = [e.clientX, e.clientY];
      const move = (m) => {
        if (!drag) {
          if (Math.hypot(m.clientX - from[0], m.clientY - from[1]) < 8) return;
          drag = document.createElement("div"); drag.className = "pk-ghost"; drag.innerHTML = $(".cover", b).outerHTML; document.body.append(drag);
        }
        m.preventDefault();
        drag.style.transform = `translate(${m.clientX - 28}px, ${m.clientY - 28}px)`;
        dropAt(m.clientX, m.clientY);
      };
      const up = (m) => {
        removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up);
        if (!drag) return;
        drag.remove();
        const to = dropAt(m.clientX, m.clientY, true);
        setTimeout(() => { drag = null; if (to >= 0 && m.type === "pointerup") { const x = find(b.dataset.pick); if (x) choose(to, x); } }, 0); // the click that follows is not a choice
      };
      addEventListener("pointermove", move, { signal, passive: false }); addEventListener("pointerup", up, { signal }); addEventListener("pointercancel", up, { signal });
    });
    on(el, "dragstart", (e) => e.preventDefault());
  }
  return {
    paint, another, answer, addFiles, find,
    why: (i, x) => { const a = beside(i); return a?.sound?.notes && x.sound?.notes ? why(i, x, sk.partnerOf(a, x, options(i))) : ""; },
    type(i, words) { look[i].words = words.trim(); if (words.trim()) look[i].found = null; paint(i); },
    /** Opens one of its tabs. */
    tab(i, id) { Object.assign(look[i], { tab: id, words: "", found: null }); paint(i); },
    fresh(i) { Object.assign(look[i], { tab: "fit", take: 0, words: "", found: null, more: 40 }); },
    /** The best of what is offered on this side now. */
    best: (i) => offered(i).flatMap((k) => k.list)[0]?.x ?? null,
  };
};
