// The sky above the visitor, now: sun, moon, the five bright planets, the catalogue's stars, all 88 constellations and the
// Milky Way. It lies behind the first page, in every <div class="sky">, and follows the hour.
// The place is guessed from the time zone (astro.js); nothing is asked and nothing is sent.

// The look, in numbers.
const SKY = {
  stars: {
    // as the eye sees a dark sky: magnitude 1 and brighter plainly bright, 2 to 3 easily seen, 4 to 5 faint, 6 barely
    radius: (mag) => Math.max(0.7, 2.1 - 0.36 * mag), // CSS px: Sirius 2.6, Vega 2.1, a 3 star 1, 4 and fainter 0.7
    alpha: (mag) => Math.max(0.15, Math.min(1, 1 - (mag - 1) * 0.155)), // 1 at mag 1; 0.69 at 3; 0.38 at 5; 0.15 at 6.5
    pointFrom: 4.5, // fainter than this, a star is one whole device pixel
    // twilight: a star appears once the sky's darkness (0 to 1) passes this, fading in over `fade`: the brightest first
    appear: (mag) => Math.min(0.9, Math.max(0.02, 0.08 + 0.12 * mag)), fade: 0.08,
    haloBelowMag: 1.5, haloRadius: 4.5, haloAlpha: 0.35, // the brightest get a small soft halo in their own colour
    // scintillation: more air (low altitude), more shimmer
    twinkle: (alt) => 0.04 + 0.22 * Math.max(0, 1 - alt * 2.5),
  },
  lines: 0.16, // how strong a figure's lines are at night
  dusk: { starsFrom: 0.2, starsFull: 0.9 }, // the darkness at which the bright stars appear, and at which all are out
};

// The figures (all 88 constellations and the Pleiades) are FIGURES in js/sky-data.js; the stars, the Bright Star Catalogue
// in data/stars.bin, are loaded once the first sky is drawn.

// equatorial (J2000) → galactic
const EG = [[-0.0548755604, -0.8734370902, -0.4838350155], [0.4941094279, -0.44482963, 0.7469822445], [-0.867666149, -0.1980763734, 0.4559837762]];
const mul = (M, v) => [M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2], M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2], M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2]];
const mulT = (M, v) => [M[0][0] * v[0] + M[1][0] * v[1] + M[2][0] * v[2], M[0][1] * v[0] + M[1][1] * v[1] + M[2][1] * v[2], M[0][2] * v[0] + M[1][2] * v[1] + M[2][2] * v[2]];

(function skies() {
  const place = guessPlace();
  const root = document.documentElement;

  // ---- deterministic noise (so the same sky looks the same on every visit)
  function mulberry32(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let z = Math.imul(a ^ (a >>> 15), 1 | a); z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z; return ((z ^ (z >>> 14)) >>> 0) / 4294967296; }; }
  const PERM = new Uint8Array(512); { const r = mulberry32(1993); const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) PERM[i] = p[i & 255]; }
  const fade = (x) => x * x * (3 - 2 * x);
  function vnoise(x, y, z) {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), fx = fade(x - X), fy = fade(y - Y), fz = fade(z - Z);
    const h = (i, j, k) => PERM[(PERM[(PERM[(X + i) & 255] + Y + j) & 255] + Z + k) & 255] / 255;
    const l = (a, b, t) => a + (b - a) * t;
    return l(l(l(h(0, 0, 0), h(1, 0, 0), fx), l(h(0, 1, 0), h(1, 1, 0), fx), fy), l(l(h(0, 0, 1), h(1, 0, 1), fx), l(h(0, 1, 1), h(1, 1, 1), fx), fy), fz);
  }
  function fbm(x, y, z, o) { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f, z * f); n += a; a *= 0.5; f *= 2.03; } return s / n; }
  const smooth = (a, b, x) => fade(Math.max(0, Math.min(1, (x - a) / (b - a))));
  const mix = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t));
  const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  // ---- the ground of the visitor's hour, which the stylesheet owns
  function ground() {
    const v = getComputedStyle(root).getPropertyValue("--ground-rgb").split(",").map(Number);
    return v.length === 3 && v.every(Number.isFinite) ? v : [4, 4, 5];
  }
  const isDay = () => root.dataset.phase === "day";

  // ---- background stars: the Yale Bright Star Catalogue, every star to about magnitude 6.5 (9,096), brightest first.
  // Seven bytes a star: RA and Dec (J2000) as 16 bits, V magnitude and B-V in tenths and
  // fortieths, and a flag for the stars the figures draw themselves. Loaded once, after the first sky is up.
  let field = [], fieldWait = null;
  const bvColour = (bv) => bv < 0 ? [196, 212, 255] : bv < 0.3 ? [228, 236, 255] : bv < 0.6 ? [248, 246, 240] : bv < 1.0 ? [255, 236, 210] : bv < 1.4 ? [255, 218, 182] : [255, 200, 160];
  function loadField(then) {
    fieldWait ||= fetch(new URL("data/stars.bin", document.baseURI)).then((r) => (r.ok ? r.arrayBuffer() : null)).then((buf) => {
      if (!buf) return;
      const dv = new DataView(buf), out = [];
      for (let o = 0; o + 7 <= buf.byteLength; o += 7) {
        if (dv.getUint8(o + 6) & 1) continue; // drawn by its figure
        const ra = (dv.getUint16(o, true) / 65536) * 360, dec = (dv.getInt16(o + 2, true) / 32767) * 90, mag = dv.getInt8(o + 4) / 10, b8 = dv.getInt8(o + 5);
        out.push({ v: eqVec(ra, dec), mag, c: bvColour(b8 === 127 ? 0.6 : b8 / 40) });
      }
      field = out;
    }).catch(() => {});
    fieldWait.then(then);
  }
  // The Milky Way's grain: points scattered in the band to read as its unresolved stars. Illustrative, not a catalogue;
  // fainter than any catalogued star.
  const dust = [];
  {
    const r = mulberry32(2009);
    const gauss = () => (r() + r() + r() + r() - 2) * 0.866;
    for (let i = 0; i < 16000; i++) {
      let l; do { l = (r() * 2 - 1) * Math.PI; } while (r() > 0.35 + 0.65 * Math.exp(-((l / 1.1) ** 2)));
      const b = gauss() * (0.06 + 0.06 * Math.exp(-((l / 0.6) ** 2)));
      const s = { v: mulT(EG, [Math.cos(b) * Math.cos(l), Math.cos(b) * Math.sin(l), Math.sin(b)]), a: 0.03 + 0.08 * r() ** 3, s: 0.55, c: r() < 0.12 ? [255, 221, 186] : [236, 240, 255] };
      if (i % 2 === 0) dust.push(s);
    }
  }
  const catalog = FIGURES.map((f) => ({ ...f, v: f.s.map(([ra, dec, mag, bv]) => ({ v: eqVec(ra, dec), mag, c: bvColour(bv) })) }));

  // equatorial unit vector → local horizontal (east, north, up)
  function toHor(v, m) {
    if (m.P) v = matVec(m.P, v); // J2000 to the equinox of date
    const lstR = m.lst * D2R, c = Math.cos(lstR), s = Math.sin(lstR);
    const xh = v[0] * c + v[1] * s, yh = v[0] * s - v[1] * c, z = v[2]; // hour-angle frame: x to the meridian, y to the west
    const sl = Math.sin(m.lat), cl = Math.cos(m.lat);
    return [-yh, -xh * sl + z * cl, xh * cl + z * sl];
  }
  function horToEq(e, n, u, m) {
    const sl = Math.sin(m.lat), cl = Math.cos(m.lat);
    const xh = -n * sl + u * cl, z = n * cl + u * sl, yh = -e;
    const lstR = m.lst * D2R, c = Math.cos(lstR), s = Math.sin(lstR), v = [xh * c + yh * s, xh * s - yh * c, z];
    return m.P ? matTVec(m.P, v) : v;
  }
  function camera(az, alt) {
    const f = [Math.cos(alt) * Math.sin(az), Math.cos(alt) * Math.cos(az), Math.sin(alt)];
    let r = [f[1], -f[0], 0]; const rl = Math.hypot(r[0], r[1]); r = [r[0] / rl, r[1] / rl, 0];
    const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    return { f, r, u };
  }
  function project(h, c) { // stereographic, from the camera
    const px = h[0] * c.r[0] + h[1] * c.r[1] + h[2] * c.r[2], py = h[0] * c.u[0] + h[1] * c.u[1] + h[2] * c.u[2], pz = h[0] * c.f[0] + h[1] * c.f[1] + h[2] * c.f[2];
    if (pz < -0.2) return null;
    const k = 2 / (1 + pz);
    return { x: c.cx + c.k * px * k, y: c.cy - c.k * py * k };
  }

  const moonTex = new Image();
  moonTex.decoding = "async";
  moonTex.src = "img/moon.webp";

  onPage((signal) => {
    const given = siteMoment(); // ?at=<ISO time> freezes the sky at that moment, as the theme does
    $$(".sky").forEach((el) => mount(el, signal, given.fixed ? given.date : null));
  });

  function mount(el, signal, fixedTime) {
    const host = el.parentElement, screen = el.closest("main") || document.documentElement; // what scrolls
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = '<div class="sky-layer"><canvas></canvas></div><div class="sky-layer sky-near"><canvas></canvas></div><div class="sky-moon"><canvas></canvas></div>';
    const [farLayer, nearLayer] = el.querySelectorAll(".sky-layer");
    const far = farLayer.firstChild, near = nearLayer.firstChild, moonBox = el.querySelector(".sky-moon"), moonCv = moonBox.firstChild;
    const fctx = far.getContext("2d", { alpha: false }), nctx = near.getContext("2d");
    let W = 0, H = 0, dpr = 1, cam = null, S = null, day = isDay();
    // while time moves (a minute has passed) the camera holds its view and leaves it only when it must
    let lastView = null, steady = false;

    function moment() {
      const date = fixedTime || new Date();
      const J = jd(date), lst = norm360(gmst(J) + place.lon), lat = place.lat * D2R, P = precession(J);
      const back = (b) => { const v = matTVec(P, eqVec(b.ra, b.dec)); return { ...b, ra: Math.atan2(v[1], v[0]) * R2D, dec: Math.asin(v[2]) * R2D }; };
      return { date, J, lst, lat, P, sun: back(sunRaDec(J)), moon: back(moonTopo(J, place.lat, lst)), planets: planets(J).map(back) };
    }
    // What covers this sky, in its own pixels, read from the page itself: its words and controls, and the fixed
    // chrome over it (the header, the music bar). The Moon is never put under any of them.
    function wordBoxes() {
      const fr = far.getBoundingClientRect();
      return $$("h1, form, .ask-now, .atl, .li-now, .li-set, .li-how, .li-rest", host).filter((e) => e.offsetParent).map((e) => {
        // the column of lists is theirs down to the bottom, also while they are still on their way
        const r = e.getBoundingClientRect(), y1 = e.classList.contains("li-rest") ? Infinity : r.bottom - fr.top;
        return { x0: r.left - fr.left, y0: r.top - fr.top, x1: r.right - fr.left, y1 };
      }).filter((b) => b.x1 > b.x0 && b.y1 > b.y0);
    }
    // The part of the canvas a visitor sees on arrival: the sky's own box, within the first screen.
    function visibleBox() {
      const fr = far.getBoundingClientRect(), er = el.getBoundingClientRect();
      return { x0: Math.max(er.left, 0) - fr.left, x1: Math.min(er.right, innerWidth) - fr.left, y0: er.top - fr.top, y1: er.bottom - fr.top };
    }
    const moonSize = () => Math.round(Math.max(44, Math.min(96, Math.min(W, H) * 0.075)));

    // Where to look: the richest stretch of Milky Way above the horizon, kept clear of the words.
    // The Moon comes first: whenever it is above the horizon, the view is turned and tilted until its disk is in the
    // visible frame and clear of everything that covers the sky. Only then does the Milky Way decide.
    function chooseView(m) {
      const boxes = wordBoxes(), vis = visibleBox(), moonR = moonSize() / 2 + Math.max(18, Math.min(W, H) * 0.04);
      const under = (q, r) => boxes.some((b) => q.x + r > b.x0 && q.x - r < b.x1 && q.y + r > b.y0 && q.y - r < b.y1);
      const framed = (q, r) => q.x - r > vis.x0 && q.x + r < vis.x1 && q.y - r > vis.y0 && q.y + r < vis.y1;
      const pts = [];
      for (let l = -180; l < 180; l += 5) {
        const L = l * D2R, w = 0.3 + Math.exp(-((L / 1.1) ** 2)) + 0.3 * Math.exp(-(((L - 1.4) / 0.4) ** 2));
        pts.push({ h: toHor(mulT(EG, [Math.cos(L), Math.sin(L), 0]), m), w });
      }
      const moonH = toHor(eqVec(m.moon.ra, m.moon.dec), m);
      // the words sit lower left on a wide frame, and fill the lower part of a tall one
      const portrait = H > W, clearOf = (q) => (portrait ? q.y < H * 0.4 : q.x > W * 0.5 || q.y < H * 0.3);
      let best = null;
      const moonUp = moonH[2] > 0.005, base = cam.alt / D2R;
      // tilts every 6 degrees; down to 40 below the horizon, so a low Moon can rise above words that fill the lower screen
      const alts = moonUp ? [base, ...Array.from({ length: 19 }, (_, i) => 72 - i * 6)].filter((x) => x >= -40 && x <= 72) : [base];
      for (const alt of alts) for (let a = 0; a < 360; a += 10) {
        const c = { ...camera(a * D2R, alt * D2R), cx: cam.cx, cy: cam.cy, k: cam.k };
        let score = -0.04 * Math.abs(alt - base);
        if (steady && lastView) {
          const turn = Math.abs(((a - lastView.az / D2R + 540) % 360) - 180);
          score -= 0.08 * turn + 0.08 * Math.abs(alt - lastView.alt / D2R);
        }
        for (const p of pts) {
          if (p.h[2] < 0.12) continue;
          const q = project(p.h, c);
          if (!q || q.x < 0 || q.x > W || q.y < 0 || q.y > H) continue;
          score += p.w * (clearOf(q) ? 1 : 0.45) * Math.min(1, p.h[2] * 3);
        }
        if (moonUp) {
          const q = project(moonH, c);
          if (q && framed(q, moonR * 0.6) && !under(q, moonR)) score += 1000 + (framed(q, moonR * 2) ? 2 : 0);
          else if (q && q.x > -moonR && q.x < W + moonR && q.y > -moonR && q.y < H + moonR && under(q, moonR)) score -= 1000;
        }
        if (!best || score > best.score) best = { score, az: a * D2R, alt: alt * D2R };
      }
      return best;
    }

    function layout() {
      dpr = Math.min(devicePixelRatio || 1, 1.75);
      W = far.clientWidth; H = far.clientHeight;
      if (!W || !H) return; // hidden, or being printed: nothing to draw into
      for (const cv of [far, near]) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      const portrait = H > W;
      cam = { alt: (portrait ? 42 : 34) * D2R, cx: W * 0.5, cy: H * (portrait ? 0.5 : 0.56), k: Math.max(W, H) * (portrait ? 0.62 : 0.5) };
      render();
    }

    function render() {
      S = moment();
      day = isDay(); S.ground = ground();
      const view = chooseView(S);
      lastView = view;
      Object.assign(cam, camera(view.az, view.alt));
      const sunH = toHor(eqVec(S.sun.ra, S.sun.dec), S);
      S.sunAlt = Math.asin(sunH[2]) * R2D; S.sunH = sunH;
      S.dark = Math.min(1, Math.max(0, (-S.sunAlt - 2) / 14)); // 0 by day, 1 in full night
      S.dim = day ? 0.6 : 0.45 + 0.55 * S.dark; // by day and at twilight the figures stay, as a chart
      if (day) paintDay(); else paintNight();
      paintStars();
      placeFigures();
      paintMoon();
    }

    // ---------------------------------------------------------------- the far layer by night and twilight: Milky Way and star dust
    function paintNight() {
      const c = fctx, d = S.dark;
      c.setTransform(1, 0, 0, 1, 0, 0);
      const topC = mix([14, 26, 46], [5, 6, 10], d), lowC = mix([44, 58, 92], [9, 12, 20], d);
      const g = c.createLinearGradient(0, 0, 0, far.height);
      g.addColorStop(0, rgb(topC)); g.addColorStop(0.75, rgb(lowC)); g.addColorStop(1, rgb(mix(lowC, S.ground, 0.5)));
      c.fillStyle = g; c.fillRect(0, 0, far.width, far.height);
      const tw = Math.max(0, 1 - Math.abs(S.sunAlt + 6) / 12); // twilight, where the sun is below the horizon
      if (tw > 0) {
        const q = project([S.sunH[0], S.sunH[1], Math.max(0.02, S.sunH[2])], cam) || { x: W * 0.8, y: H };
        const gx = Math.max(-W * 0.2, Math.min(W * 1.2, q.x)) * dpr, gy = H * dpr * 1.02;
        const rg = c.createRadialGradient(gx, gy, 0, gx, gy, W * dpr * 0.8);
        rg.addColorStop(0, `rgba(240,150,90,${0.2 * tw})`); rg.addColorStop(0.35, `rgba(150,84,96,${0.1 * tw})`); rg.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = rg; c.fillRect(0, 0, far.width, far.height);
        const band = c.createLinearGradient(0, far.height * 0.55, 0, far.height); // the whole horizon warms, not only where the sun went
        band.addColorStop(0, "rgba(220,130,110,0)"); band.addColorStop(1, `rgba(220,130,110,${0.14 * tw})`);
        c.fillStyle = band; c.fillRect(0, 0, far.width, far.height);
      }
      // the Milky Way on a coarse grid: galactic latitude, brightness by longitude, dust by noise
      const cell = 4, gw = Math.ceil(W / cell), gh = Math.ceil(H / cell);
      const img = new ImageData(gw, gh), px = img.data, vis = smooth(0.4, 1, d); // only a truly dark sky shows it
      for (let j = 0; j < gh; j++) {
        for (let i = 0; i < gw; i++) {
          const X = (i * cell - cam.cx) / cam.k, Y = -(j * cell - cam.cy) / cam.k, r2 = X * X + Y * Y, den = 4 + r2;
          const qx = (4 * X) / den, qy = (4 * Y) / den, qz = (4 - r2) / den;
          const e = qx * cam.r[0] + qy * cam.u[0] + qz * cam.f[0], n = qx * cam.r[1] + qy * cam.u[1] + qz * cam.f[1], u = qx * cam.r[2] + qy * cam.u[2] + qz * cam.f[2];
          if (u < -0.02) continue;
          const eq = horToEq(e, n, u, S), gv = mul(EG, eq);
          const b = Math.asin(Math.max(-1, Math.min(1, gv[2]))), l = Math.atan2(gv[1], gv[0]);
          const core = Math.exp(-((l / 0.75) ** 2)), cyg = Math.exp(-(((l - 1.38) / 0.35) ** 2));
          const nz = fbm(eq[0] * 7 + 7, eq[1] * 7, eq[2] * 7, 5);
          // no straight edges: the plane wanders a little, and its width breathes along its length
          const bb = b + (fbm(eq[0] * 2.6 + 11, eq[1] * 2.6, eq[2] * 2.6, 4) - 0.5) * 0.24;
          const sig = (0.085 + 0.12 * core) * (0.7 + 0.6 * nz);
          const band = Math.exp(-((bb / sig) ** 2)), halo = Math.exp(-((bb / (sig * 2.6)) ** 2)), glow = Math.exp(-((bb / (sig * 8)) ** 2));
          if (glow < 0.004) continue;
          const fine = band > 0.05 ? fbm(eq[0] * 34, eq[1] * 34 + 3, eq[2] * 34, 3) : 0.5;
          let I = (0.28 + 0.9 * core + 0.3 * cyg) * (band * (0.15 + 2.1 * nz ** 2.4) * (0.55 + 0.9 * fine ** 1.5) + halo * 0.24 + glow * 0.1);
          const lanes = smooth(0.52, 0.7, fbm(eq[0] * 16 + 3, eq[1] * 16, eq[2] * 16, 4)) * band; // the finer dust
          I *= 1 - 0.55 * lanes;
          const rift = Math.exp(-(((l - 0.55) / 0.75) ** 2)) * Math.exp(-(((b - 0.018) / (0.022 + 0.02 * nz)) ** 2)) * (0.4 + 0.9 * fbm(eq[0] * 9, eq[1] * 9, eq[2] * 9 + 5, 4));
          I *= (1 - Math.min(0.85, rift)) * Math.min(1, Math.max(0, u * 9)) * vis; // the rift; extinction near the horizon; daylight
          const warm = core * 0.85, k = (j * gw + i) * 4;
          px[k] = 190 + 55 * warm; px[k + 1] = 190 + 25 * warm; px[k + 2] = 205 - 40 * warm; px[k + 3] = Math.min(255, I * 150);
        }
      }
      const tmp = document.createElement("canvas"); tmp.width = gw; tmp.height = gh; tmp.getContext("2d").putImageData(img, 0, 0);
      c.save(); c.globalCompositeOperation = "lighter"; c.imageSmoothingQuality = "high";
      c.drawImage(tmp, 0, 0, gw * cell * dpr, gh * cell * dpr);
      c.globalAlpha = 0.5; c.filter = `blur(${10 * dpr}px)`; c.drawImage(tmp, 0, 0, gw * cell * dpr, gh * cell * dpr); c.filter = "none";
      c.restore();
    }

    // ---------------------------------------------------------------- the far layer by day: high, luminous, a little cirrus
    function paintDay() {
      const c = fctx, hi = smooth(4, 34, S.sunAlt); // 0 with the sun low, 1 high
      c.setTransform(1, 0, 0, 1, 0, 0);
      const zen = mix([138, 170, 208], [96, 146, 206], hi), mid = mix([206, 210, 222], [170, 200, 232], hi), hor = mix([246, 230, 214], [226, 235, 245], hi);
      const g = c.createLinearGradient(0, 0, 0, far.height);
      g.addColorStop(0, rgb(zen)); g.addColorStop(0.5, rgb(mid)); g.addColorStop(0.82, rgb(hor)); g.addColorStop(1, rgb(S.ground));
      c.fillStyle = g; c.fillRect(0, 0, far.width, far.height);
      // the glare around the sun, wherever it stands relative to the frame
      const q = project(S.sunH, cam);
      if (q) {
        const gx = Math.max(-W * 0.3, Math.min(W * 1.3, q.x)) * dpr, gy = Math.max(-H * 0.4, q.y) * dpr, R = Math.max(W, H) * dpr;
        const rg = c.createRadialGradient(gx, gy, 0, gx, gy, R * 0.9);
        rg.addColorStop(0, "rgba(255,252,242,0.75)"); rg.addColorStop(0.18, "rgba(255,250,238,0.32)"); rg.addColorStop(0.6, "rgba(255,250,240,0.08)"); rg.addColorStop(1, "rgba(255,255,255,0)");
        c.fillStyle = rg; c.fillRect(0, 0, far.width, far.height);
      }
      // cirrus: long combed wisps, the day's own, fading towards the horizon
      const cell = 4, gw = Math.ceil(W / cell), gh = Math.ceil(H / cell), img = new ImageData(gw, gh), px = img.data;
      const seed = Math.floor(S.date / 864e5) % 97, ang = -0.35 + 0.25 * Math.sin(seed), ca = Math.cos(ang), sa = Math.sin(ang);
      for (let j = 0; j < gh; j++) {
        const fadeLow = 1 - smooth(0.45, 0.85, j / gh);
        if (fadeLow <= 0) continue;
        for (let i = 0; i < gw; i++) {
          const x = (i * cell) / W, y = (j * cell) / W, u = x * ca + y * sa, v = -x * sa + y * ca;
          const n = fbm(u * 2.2 + seed, v * 9, seed * 0.37, 3);
          const w = fbm(u * 3.5 + n * 1.6, v * 26 + n * 3, seed * 0.37 + 4, 4);
          const I = smooth(0.5, 0.78, w) * smooth(0.42, 0.62, n) * fadeLow;
          if (I < 0.01) continue;
          const k = (j * gw + i) * 4;
          px[k] = 255; px[k + 1] = 255; px[k + 2] = 255; px[k + 3] = I * 150;
        }
      }
      const tmp = document.createElement("canvas"); tmp.width = gw; tmp.height = gh; tmp.getContext("2d").putImageData(img, 0, 0);
      c.save(); c.imageSmoothingQuality = "high"; c.filter = "blur(1.5px)";
      c.drawImage(tmp, 0, 0, gw * cell * dpr, gh * cell * dpr); c.filter = "none";
      c.restore();
    }

    // how far a star of this magnitude has come out in the twilight, 0 to 1: the brightest first
    const starOn = (mag) => smooth(SKY.stars.appear(mag), SKY.stars.appear(mag) + SKY.stars.fade, S.dark);
    // the catalogue's stars and the Milky Way's grain, fixed to the sky; only by night
    function paintStars() {
      if (day) return;
      const c = fctx;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!field.length) loadField(() => { if (!signal.aborted && W) render(); });
      for (const list of [dust, field]) {
        for (const s of list) {
          const star = s.mag != null;
          const on = star ? starOn(s.mag) : smooth(1 - s.a * 1.25, 1.1 - s.a * 1.25, S.dark);
          if (on <= 0) continue;
          const h = toHor(s.v, S); if (h[2] < 0) continue;
          const q = project(h, cam); if (!q || q.x < 0 || q.x > W || q.y < 0 || q.y > H) continue;
          const a = (star ? SKY.stars.alpha(s.mag) : s.a) * S.dim * Math.min(1, h[2] * 6) * on;
          if (a < 0.02) continue;
          c.fillStyle = `rgba(${s.c[0]},${s.c[1]},${s.c[2]},${a})`;
          if (star && s.mag < SKY.stars.pointFrom) { c.beginPath(); c.arc(q.x, q.y, SKY.stars.radius(s.mag), 0, TAU); c.fill(); }
          else { const px = Math.max(1, Math.round(dpr * (star ? 1 : s.s))) / dpr; c.fillRect(Math.round(q.x * dpr) / dpr, Math.round(q.y * dpr) / dpr, px, px); } // whole device pixels: a faint star stays a point
        }
      }
    }

    // ---------------------------------------------------------------- the near layer: figures and bright stars, by night only
    let figs = [], twinklers = [], wanderers = [];
    const PLANET_RGB = { Mercury: [236, 226, 214], Venus: [255, 250, 236], Mars: [255, 176, 140], Jupiter: [252, 240, 220], Saturn: [244, 226, 184] };
    function placeFigures() {
      figs = []; twinklers = []; wanderers = []; lines = null;
      if (day) return;
      for (const f of catalog) {
        const pts = f.v.map(({ v, mag, c }) => { const h = toHor(v, S); if (h[2] < 0.01) return null; const q = project(h, cam); return q && { ...q, mag, c, alt: h[2] }; });
        const on = pts.filter((p) => p && p.x > -40 && p.x < W + 40 && p.y > -40 && p.y < H + 40);
        if (!on.length) continue;
        figs.push({ pts, l: f.l });
      }
      const r = mulberry32(42);
      twinklers = figs.flatMap((f) => f.pts.filter(Boolean)).map((p) => ({ ...p, ph: r() * TAU, sp: 0.6 + r() * 1.4 }));
      // the planets: steady points (a disc does not twinkle), as bright as they are
      for (const pl of S.planets) {
        const h = toHor(eqVec(pl.ra, pl.dec), S); if (h[2] < 0.01) continue;
        const q = project(h, cam); if (!q || q.x < 0 || q.x > W || q.y < 0 || q.y > H) continue;
        wanderers.push({ ...q, n: pl.name, mag: pl.mag, alt: h[2] });
      }
    }

    const born = performance.now();
    let lines = null;
    function drawLines(c, drawn) {
      const col = [214, 222, 245], al = SKY.lines * smooth(SKY.dusk.starsFrom, SKY.dusk.starsFull, S.dark) * drawn;
      if (al < 0.005) return;
      const inView = (q) => q && q.x >= 0 && q.x <= W && q.y >= 0 && q.y <= H;
      c.lineWidth = 0.6;
      for (const f of figs) for (const [ia, ib] of f.l) {
        const a = f.pts[ia], b = f.pts[ib];
        if (!inView(a) || !inView(b)) continue;
        const g = c.createLinearGradient(a.x, a.y, b.x, b.y);
        g.addColorStop(0, rgba(col, al * 0.2)); g.addColorStop(0.5, rgba(col, al)); g.addColorStop(1, rgba(col, al * 0.2));
        c.strokeStyle = g; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
      }
    }
    function drawNear(t) {
      const c = nctx;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, near.width, near.height); c.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (day) return;
      // the figures draw themselves in once; from then on their lines are a picture that is only laid down
      const drawn = reduceMotion ? 1 : Math.min(1, Math.max(0, ((performance.now() - born) / 1000 - 0.8) / 4.5));
      if (drawn < 1) drawLines(c, drawn);
      else {
        if (!lines) {
          lines = document.createElement("canvas"); lines.width = near.width; lines.height = near.height;
          const l = lines.getContext("2d"); l.setTransform(dpr, 0, 0, dpr, 0, 0); drawLines(l, 1);
        }
        c.drawImage(lines, 0, 0, near.width / dpr, near.height / dpr);
      }
      for (const s of twinklers) {
        const on = starOn(s.mag); // twilight: the bright ones first
        if (on <= 0) continue;
        const base = SKY.stars.alpha(s.mag) * S.dim * Math.min(1, s.alt * 5) * on;
        const rad = SKY.stars.radius(s.mag);
        const tw = SKY.stars.twinkle(s.alt); // scintillation: more air, more shimmer
        const a = base * (reduceMotion ? 0.9 : 1 - tw + tw * Math.sin(t * s.sp + s.ph) * Math.sin(t * s.sp * 0.37 + s.ph * 2));
        if (s.mag < SKY.stars.haloBelowMag) { const R = rad * SKY.stars.haloRadius, col = s.c || [242, 245, 255], g = c.createRadialGradient(s.x, s.y, 0, s.x, s.y, R); g.addColorStop(0, rgba(col, SKY.stars.haloAlpha * a)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(s.x - R, s.y - R, R * 2, R * 2); }
        c.fillStyle = rgba(s.c || [242, 245, 255], a); c.beginPath(); c.arc(s.x, s.y, rad, 0, TAU); c.fill();
      }
      for (const p of wanderers) {
        const on = starOn(p.mag);
        if (p.mag > 3.5 || on <= 0) continue;
        const base = Math.min(1, SKY.stars.alpha(p.mag) * 1.1) * S.dim * Math.min(1, p.alt * 5) * on, rad = Math.min(3, SKY.stars.radius(p.mag) * 1.15); // steady: a planet's disc does not twinkle
        if (p.mag < 1) { const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad * 5); g.addColorStop(0, rgba(PLANET_RGB[p.n], 0.25 * base)); g.addColorStop(1, rgba(PLANET_RGB[p.n], 0)); c.fillStyle = g; c.fillRect(p.x - rad * 5, p.y - rad * 5, rad * 10, rad * 10); }
        c.fillStyle = rgba(PLANET_RGB[p.n], base); c.beginPath(); c.arc(p.x, p.y, rad, 0, TAU); c.fill();
      }
    }

    // ---------------------------------------------------------------- the moon: our painted face (img/moon.webp), lit for its phase
    let moonAlb = null, moonAlbSz = 0;
    function albedoAt(sz) {
      if (!moonTex.complete || !moonTex.naturalWidth) return null;
      if (moonAlbSz === sz) return moonAlb;
      const tex = document.createElement("canvas"); tex.width = tex.height = sz;
      const tc = tex.getContext("2d"); tc.drawImage(moonTex, 0, 0, sz, sz);
      moonAlb = tc.getImageData(0, 0, sz, sz).data; moonAlbSz = sz;
      return moonAlb;
    }
    function paintMoon() {
      const mh = toHor(eqVec(S.moon.ra, S.moon.dec), S);
      const q = mh[2] > 0.03 ? project(mh, cam) : null;
      const sv = eqVec(S.sun.ra, S.sun.dec), mv = eqVec(S.moon.ra, S.moon.dec);
      const elong = Math.acos(Math.max(-1, Math.min(1, mv.reduce((a, x, i) => a + x * sv[i], 0))));
      const frac = (1 - Math.cos(elong)) / 2;
      const v = visibleBox(), rim = moonSize() * 0.3, seen = q && q.x - rim > v.x0 && q.x + rim < v.x1 && q.y - rim > v.y0 && q.y + rim < v.y1;
      const D0 = moonSize(), clear = !wordBoxes().some((b) => q && q.x + D0 / 2 + 12 > b.x0 && q.x - D0 / 2 - 12 < b.x1 && q.y + D0 / 2 + 12 > b.y0 && q.y - D0 / 2 - 12 < b.y1);
      // no Moon by day: pale on a pale sky it reads as a smudge. Nor one that stands behind words
      if (!seen || day || !clear) { moonBox.style.display = "none"; return; }
      moonBox.style.display = "";
      // the direction of the sun on screen, seen from the moon
      const tv = mv.map((x, i) => x + (sv[i] - x * Math.cos(elong)) * 0.02), qt = project(toHor(tv, S), cam);
      let dx = qt ? qt.x - q.x : 1, dy = qt ? qt.y - q.y : 0; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
      const D = moonSize(), box = D * 4;
      moonBox.style.width = moonBox.style.height = `${box}px`;
      moonBox.style.left = `${q.x - box / 2 - 40}px`; moonBox.style.top = `${q.y - box / 2 - 40}px`; // the sky layers bleed 40px past the host
      const P = Math.round(box * dpr); moonCv.width = moonCv.height = P;
      const c = moonCv.getContext("2d"), R = (D / 2) * dpr, C0 = P / 2;
      {
        const hg = c.createRadialGradient(C0, C0, R * 0.9, C0, C0, P / 2);
        hg.addColorStop(0, `rgba(215,222,240,${0.16 * frac * S.dim + 0.02})`); hg.addColorStop(0.35, `rgba(190,200,230,${0.05 * frac})`); hg.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = hg; c.fillRect(0, 0, P, P);
      }
      const sz = Math.ceil(R * 2) + 2, img = c.createImageData(sz, sz), px = img.data, x0 = C0 - sz / 2, tex = albedoAt(sz);
      const Lx = Math.sin(elong) * dx, Ly = -Math.sin(elong) * dy, Lz = -Math.cos(elong);
      const earthK = 0.06 * (1 - frac) ** 2; // earthshine: strong at a thin crescent, gone near full
      for (let j = 0; j < sz; j++) for (let i = 0; i < sz; i++) {
        const u = (i + 0.5 - sz / 2) / R, v = -(j + 0.5 - sz / 2) / R, r2 = u * u + v * v;
        if (r2 > 1) continue;
        const nz = Math.sqrt(1 - r2), k = (j * sz + i) * 4;
        let ar = 0.86, ag = 0.85, ab = 0.82; // a plain disc until the painted face has loaded
        if (tex) { ar = tex[k] / 205; ag = tex[k + 1] / 205; ab = tex[k + 2] / 205; }
        const ndl = u * Lx + v * Ly + nz * Lz;
        const lit = Math.max(0, Math.min(1, (ndl + 0.05) / 0.1));
        const shade = lit * (0.62 + 0.38 * Math.sqrt(Math.max(0, ndl)));
        const earth = earthK * (1 - lit), edge = Math.min(1, (1 - Math.sqrt(r2)) * R * 1.2);
        px[k] = Math.min(255, ar * (250 * shade + 120 * earth)); px[k + 1] = Math.min(255, ag * (248 * shade + 138 * earth)); px[k + 2] = Math.min(255, ab * (240 * shade + 168 * earth));
        px[k + 3] = 255 * edge * Math.min(1, shade + earth * 9);
      }
      const tmp = document.createElement("canvas"); tmp.width = tmp.height = sz; tmp.getContext("2d").putImageData(img, 0, 0);
      c.drawImage(tmp, x0, x0);
    }
    moonTex.addEventListener("load", () => { moonAlbSz = 0; if (S) paintMoon(); });

    // ---------------------------------------------------------------- motion: breathing, depth, and the real turning of the sky
    let px = 0, py = 0, tx = 0, ty = 0;
    if (matchMedia("(pointer: fine)").matches) host.addEventListener("pointermove", (e) => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; });
    function motion(t) {
      px += (tx - px) * 0.03; py += (ty - py) * 0.03;
      const br = 1 + 0.009 * Math.sin((t * TAU) / 23), rot = 0.22 * Math.sin((t * TAU) / 41), br2 = 1 + 0.006 * Math.sin((t * TAU) / 29 + 1.7);
      farLayer.style.transform = `translate3d(${px * -8}px, ${py * -6}px, 0) scale(${br}) rotate(${rot}deg)`;
      nearLayer.style.transform = `translate3d(${px * -16}px, ${py * -12}px, 0) scale(${br2})`;
      moonBox.style.transform = `translate3d(${px * -22}px, ${py * -16}px, 0)`;
    }

    let running = false, last = 0, lastRender = performance.now();
    function frame(now) {
      if (!running) return;
      requestAnimationFrame(frame);
      if (now - last < 48) return; // ~20 fps: plenty for something this slow
      last = now;
      if (!fixedTime && now - lastRender > 60000) { lastRender = now; steady = true; render(); steady = false; } // the sky turns 0.25° a minute
      drawNear(now / 1000);
      motion(now / 1000);
    }

    const wide = () => far.clientWidth !== W || Math.abs(far.clientHeight - H) > 80;
    const again = () => { if (far.clientWidth && wide()) { layout(); drawNear(performance.now() / 1000); } };
    // as large as what one sees of the page, however long the page is
    const fit = () => { if (screen.clientHeight) { el.style.height = `${screen.clientHeight}px`; el.style.marginBottom = `${-screen.clientHeight}px`; } };
    fit();
    layout();
    drawNear(0);
    let sized;
    const ro = new ResizeObserver(() => { fit(); clearTimeout(sized); sized = setTimeout(again, 120); });
    ro.observe(screen);
    // the hour changes the whole palette: the theme flips data-phase, the sky follows
    const hour = new MutationObserver(() => { if (isDay() !== day && W) { render(); drawNear(performance.now() / 1000); } });
    hour.observe(root, { attributes: true, attributeFilter: ["data-phase"] });
    // words that appear later are words the Moon must stay clear of; the sky itself stays as it is
    let moved;
    const shown = new MutationObserver(() => { clearTimeout(moved); moved = setTimeout(() => { if (W && !day && el.offsetParent) paintMoon(); }, 300); });
    shown.observe(host, { attributes: true, attributeFilter: ["hidden"], subtree: true });
    let onScreen = true;
    const sync = () => {
      const go = onScreen && !document.hidden && !signal.aborted && !reduceMotion;
      if (go && !running) { running = true; requestAnimationFrame(frame); } else if (!go) running = false;
    };
    // a sky that was hidden while the window changed is laid out when it is seen again
    const seen = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) again(); sync(); });
    seen.observe(host);
    // the lists below want a quiet ground: the Moon goes first, then most of the stars
    const down = () => { const y = screen.scrollTop; el.style.opacity = String(1 - 0.65 * Math.min(1, y / 420)); moonBox.style.opacity = String(Math.max(0, 1 - y / 140)); };
    screen.addEventListener("scroll", down, { passive: true, signal });
    document.addEventListener("visibilitychange", sync, { signal });
    signal.addEventListener("abort", () => { for (const o of [ro, hour, shown, seen]) o.disconnect(); running = false; });
  }
})();
