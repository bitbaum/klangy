// A set for a place and an hour (planNight in @bitbaum/soundkit), as somebody sees it: its shape, what comes when and why
// (`list`), and who is to mix it (`html`). js/chat.js shows it under an answer, js/stage.js beside the records.
window.KlangyNightCard = function nightCard({ C, clock, sk, card }) {
  const SHAPE = {
    opens: t("It begins calmly and climbs, for people who are only just arriving."),
    peaks: t("It starts high, takes one breath in the middle, and then goes higher."),
    closes: t("It comes down slowly, so that the last ones go home happy."),
    night: t("It climbs, is at its height two thirds of the way, and lands softly."),
  };
  const WHO = [["auto", t("DJoyride mixes")], ["together", t("Together")], ["hand", t("You mix")]];
  const FEW = 5; // so many are shown before somebody asks for all
  /** How awake the set is from its beginning to its end, as a line; every record is a dot on it. */
  function shape({ stops, seconds }) {
    const e = stops.map((s) => sk.energyOf(s.track)), low = Math.min(...e), high = Math.max(...e);
    const at = stops.map((s, i) => [((s.at + s.stays / 2) / seconds) * 300, 44 - 36 * ((e[i] - low) / (high - low || 1))].map((v) => v.toFixed(1)));
    return `<svg class="nc-shape" viewBox="0 0 300 52" preserveAspectRatio="none" aria-hidden="true"><path d="M${at.map((p) => p.join(" ")).join("L")}"/></svg>`;
  }
  const EDIT = [["move", -1, t("Play it earlier"), "M12 19V6M6.5 11.5 12 6l5.5 5.5"], ["move", 1, t("Play it later"), "M12 5v13M6.5 12.5 12 18l5.5-5.5"], ["out", 0, t("Take it out of the set"), "M6.5 6.5l11 11M17.5 6.5l-11 11"]];
  /** The stops: when, what and why. `pick`: a press puts one on. `edit`: one that is still to come can be moved and taken out. */
  function list({ stops, stop = -1 }, { pick = false, most = Infinity, edit = false } = {}) {
    const hands = (i) => (!edit || i <= stop ? "" : `<span class="nc-edit">${EDIT.map(([what, by, label, d]) => `<button type="button" data-set-${what}="${by}" data-i="${i}" aria-label="${esc(label)}" title="${esc(label)}"${(what === "move" && (i + by <= stop || i + by >= stops.length)) || (what === "out" && stops.length - stop <= 2) ? " disabled" : ""}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></button>`).join("")}</span>`);
    let at = 0;
    const rows = stops.slice(0, most).map((s, i) => {
      const x = s.track, when = clock(s.at ?? at), now = i === stop, tag = pick ? "button" : "div";
      at += s.stays ?? x.seconds;
      return `<li${now ? ' aria-current="true"' : i < stop ? ' class="was"' : ""}><${tag} class="nc-row"${pick ? ` type="button" data-pick="${esc(x.id)}"` : ""}><span class="nc-at">${esc(when)}</span>${C.html(x)}<span class="pk-what"><span class="pk-name"><b>${esc(x.title)}</b> ${esc(x.composer)}</span>${s.because?.length ? `<span class="pk-why">${esc(card.reasons(s.because))}</span>` : ""}</span></${tag}>${hands(i)}</li>`;
    });
    return `<ol class="nc-list">${rows.join("")}</ol>`;
  }
  return {
    list, shape: (night) => SHAPE[night.shape],
    /** The whole card: `open` shows every record. */
    html(night, { open = false } = {}) {
      const more = night.stops.length - FEW;
      return `<div class="nc">${shape(night)}
        <div class="nc-do" role="group" aria-label="${esc(t("Who mixes?"))}">${WHO.map(([mode, label], i) => `<button type="button" class="btn small${i ? "" : " primary"}" data-night="${mode}">${esc(label)}</button>`).join("")}</div>
        ${list(night, { most: open ? Infinity : FEW })}${more > 0 && !open ? `<button type="button" class="nc-all" data-night="all">${esc(t("{n} more", { n: more }))}</button>` : ""}
        <div class="nc-also"><button type="button" class="chip" data-night="another">${esc(t("Another one"))}</button><button type="button" class="chip" data-night="keep">${esc(t("Keep it as a playlist"))}</button></div></div>`;
    },
  };
};
