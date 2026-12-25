// The record with all the music on it, as a picture (public/img/record.svg): the same places, colours and lights as the one
// that plays on Listen (player/js/atlas.js), for the pages beside the player. Drawn from the catalogue when the player is
// staged, so it always shows the music there is. The colours are read from player/css/tokens.css.
import { atlasOf, energyOf, FEELING_RING } from "@bitbaum/soundkit";

const TAU = 2 * Math.PI;
const at = (r, turn) => [100 + r * Math.sin(TAU * turn), 100 - r * Math.cos(TAU * turn)];
const n = (v) => Number(v.toFixed(2));

export function drawRecord(catalogue, tokens) {
  const { places, sectors } = atlasOf(catalogue, { inner: 0.36, outer: 0.865 });
  const colour = (feeling) => {
    const found = new RegExp(`--feel-${feeling.toLowerCase()}:\\s*([^;]+);`).exec(tokens);
    if (!found) throw new Error(`player/css/tokens.css has no colour for ${feeling}`);
    return found[1];
  };
  const wedge = ({ feel, from, to }) => {
    const [a, b] = [at(99, from), at(99, to)].map((p) => p.map(n).join(" "));
    return `<path fill="${colour(feel)}" d="M100 100L${a}A99 99 0 ${to - from > 0.5 ? 1 : 0} 1 ${b}Z"/>`;
  };
  // a light is white where it burns, then its first feeling, and around it a breath of its second
  const second = ({ feel, track }) =>
    (track.vibes ?? []).find((v) => v !== feel && FEELING_RING.includes(v)) ?? feel;
  const pairs = new Map(places.map((p) => [`${p.feel}-${second(p)}`, [p.feel, second(p)]]));
  const glow = ([id, [a, b]]) =>
    `<radialGradient id="${id}"><stop stop-color="#fff"/><stop offset=".2" stop-color="${colour(a)}"/><stop offset=".3" stop-color="${colour(a)}" stop-opacity=".9"/><stop offset=".38" stop-color="${colour(b)}" stop-opacity=".32"/><stop offset="1" stop-color="${colour(b)}" stop-opacity="0"/></radialGradient>`;
  const light = (p) =>
    `<circle cx="${n(100 + 100 * p.x)}" cy="${n(100 + 100 * p.y)}" r="${n(4.1 + 1.5 * energyOf(p.track))}" fill="url(#${p.feel}-${second(p)})"/>`;
  const grooves = Array.from({ length: 34 }, (_, i) => `<circle r="${31 + i * 2}"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs>
<filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7"/></filter>
<radialGradient id="where"><stop offset=".27" stop-color="#000"/><stop offset=".62" stop-color="#fff"/><stop offset=".84" stop-color="#fff"/><stop offset=".97" stop-color="#000"/></radialGradient>
<mask id="rim"><circle cx="100" cy="100" r="100" fill="url(#where)"/></mask>
<linearGradient id="label" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${colour("Dreamlike")}"/><stop offset="1" stop-color="${colour("Vast")}"/></linearGradient>
${[...pairs].map(glow).join("")}</defs>
<circle cx="100" cy="100" r="100" fill="#08080b"/>
<g fill="none" stroke="#131319" stroke-width=".5" transform="translate(100 100)">${grooves}</g>
<g mask="url(#rim)" opacity=".26"><g filter="url(#soft)">${sectors.map(wedge).join("")}</g></g>
<circle cx="100" cy="100" r="99.7" fill="none" stroke="#fff" stroke-opacity=".1" stroke-width=".6"/>
${places.map(light).join("")}
<circle cx="100" cy="100" r="28.6" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="1"/>
<circle cx="100" cy="100" r="27" fill="url(#label)"/>
<g fill="none" stroke="#0b0b10" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" transform="translate(78.4 78.6) scale(.68)"><path d="M27 42V22l16-3.5V38.5"/><path d="M27 26.5 43 23"/><g fill="#0b0b10" stroke="none"><circle cx="23.5" cy="42.5" r="4.2"/><circle cx="39.5" cy="39" r="4.2"/></g></g>
</svg>
`;
}
