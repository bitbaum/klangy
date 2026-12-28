// The face of a piece: a round label like the one in the middle of a record. Its shape is the piece itself, how loud it is
// from beginning to end, laid around a circle; its two colours are what it feels like. There is one colour for each
// feeling (css/style.css, --feel-…), the same on every page, so after a while one sees what a piece is like.
// Drawn from data/music-sound.json: no picture is loaded, and a piece added tomorrow has its face. A file of somebody's own
// (js/own.js) that brings a picture shows that, and has two colours out of it.
window.KlangyCover = (() => {
  const FEELS = ["Passionate", "Psychedelic", "Dreamlike", "Melancholic", "Tender", "Serene", "Sacred", "Vast", "Dark", "Playful"];
  const colour = (feel) => `var(--feel-${feel.toLowerCase()})`;
  /** Its two feelings; one nobody has described gets two of its own, always the same ones. */
  function feels(x) {
    const own = (x?.vibes || []).filter((v) => FEELS.includes(v));
    if (own.length > 1) return own.slice(0, 2);
    let h = 7; for (const c of x?.id || "") h = (h * 31 + c.charCodeAt(0)) % 9973;
    const more = FEELS[(h + 3) % 10] === own[0] ? FEELS[(h + 4) % 10] : FEELS[(h + 3) % 10];
    return own.length ? [own[0], more] : [FEELS[h % 10], more];
  }
  const vars = (x) => { if (x?.tint) return x.tint.map((hue, k) => `--c${k + 1}:oklch(var(--tint-${k + 1}) ${hue})`).join(";"); const [a, b] = feels(x); return `--c1:${colour(a)};--c2:${colour(b)}`; };
  /** The outline of its loudness as a closed line around the middle of a 100 by 100 field. */
  const lines = new Map();
  function line(x) {
    const wave = x?.sound?.wave || "";
    if (lines.has(wave)) return lines.get(wave);
    const w = [...wave].map((c) => (c.charCodeAt(0) - 97) / 25), n = w.length;
    let d = "";
    if (n) {
      // the end runs into the beginning, so the line closes without a step
      const at = (i) => { const k = ((i % n) + n) % n; return (w[(k + n - 1) % n] + 2 * w[k] + w[(k + 1) % n]) / 4; };
      for (let i = 0; i < n; i++) { const r = 13 + 33 * at(i) ** 0.9, a = (2 * Math.PI * i) / n - Math.PI / 2; d += `${i ? "L" : "M"}${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`; }
      d += "Z";
    } else d = "M50 20A30 30 0 1 1 49.9 20Z";
    lines.set(wave, d);
    return d;
  }
  /** `big`: the label of a record, with more in it. */
  const art = (x, big) => { if (x?.cover) return `<img src="${(big && x.big) || x.cover}" alt="">`; const d = line(x); return `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${d}"/>${big ? `<path d="${d}" transform="rotate(120 50 50) translate(17 17) scale(.66)"/><path d="${d}" transform="rotate(240 50 50) translate(31 31) scale(.38)"/>` : ""}</svg>`; };
  const html = (x, more = "") => `<span class="cover${more ? ` ${more}` : ""}" style="${vars(x)}" aria-hidden="true">${art(x, /big/.test(more))}</span>`;
  /** Play and pause, one of them shown at a time. */
  const icon = `<svg class="ic i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.8v12.4L18.5 12z"/></svg><svg class="ic i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 6v12M15.5 6v12"/></svg>`;
  return { html, art, vars, feels, colour, icon };
})();
