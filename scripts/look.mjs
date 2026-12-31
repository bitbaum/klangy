// Opens the player in a real browser, at the sizes people have, and looks for what a person would
// see at once: something cut off, sticking out, hardly readable, too small for a finger, an error.
//
//   pnpm run stage && pnpm run look             public/, as it is on this computer
//   pnpm run look --pictures DIR                and keeps a picture of everything it saw
//   pnpm run look --only mix --sizes 390x844    one part of it: listen, day, mix, make
//   pnpm run look --languages de,fr             two of the languages
//   pnpm run look --site https://klangy.orangecat.ch
//
// CHROME names the browser (google-chrome if it does not). The recordings are not in this
// repository, so a hum of the same length is played in their place, muted. How well words can be
// read is measured on the picture itself, against what really stands behind them (WCAG AA).
//
// Why it exists: on 2026-12-24 the pads were cut off on a small tablet and a question in the guide
// was white on white. Both were live, and no test could see them.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PLAYER_POLICY } from "../lib/security.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "../public");
const option = (name) => {
  const at = process.argv.indexOf(`--${name}`);
  return at < 0 ? undefined : process.argv[at + 1];
};
const pictures = option("pictures");
const only = option("only")?.split(",");
const languages =
  option("languages")?.split(",") ??
  (option("sizes")
    ? ["en"]
    : JSON.parse(readFileSync(new URL("../i18n/languages.json", import.meta.url), "utf8")));
const say = (line) => process.stdout.write(`${line}\n`);
const nap = (ms) => new Promise((done) => setTimeout(done, ms));

// computer, laptop, small laptop, tablet on its side, a window beside another, upright tablet, phones
const SIZES = (
  option("sizes") ?? "1920x1080 1366x768 1280x720 1024x768 900x700 768x1024 844x390 390x844 360x640"
)
  .split(" ")
  .map((s) => s.split("x").map(Number));
// the other languages have longer words: at the sizes where that shows
const TIGHT = SIZES.filter(([w]) => [1280, 900, 390].includes(w));
// pages that follow the visitor's hour are looked at by night and by day, whenever this runs
const HOUR = { night: "2026-12-25T22:00:00Z", day: "2026-12-25T11:00:00Z" };

// ---- the page's files, and a hum for every recording
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
};
const RATE = 8000;
const second = Buffer.alloc(RATE * 2);
for (let n = 0; n < RATE; n++) {
  const s = n / RATE;
  const hum = Math.sin(2 * Math.PI * 220 * s) + Math.sin(2 * Math.PI * 330 * s);
  second.writeInt16LE(Math.round(2500 * hum * Math.exp(-3 * s)), n * 2);
}
function humOf(seconds) {
  const head = Buffer.alloc(44);
  const size = seconds * second.length;
  head.write("RIFF", 0);
  head.writeUInt32LE(36 + size, 4);
  head.write("WAVEfmt ", 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20); // plain numbers
  head.writeUInt16LE(1, 22); // one channel
  head.writeUInt32LE(RATE, 24);
  head.writeUInt32LE(RATE * 2, 28);
  head.writeUInt16LE(2, 32);
  head.writeUInt16LE(16, 34);
  head.write("data", 36);
  head.writeUInt32LE(size, 40);
  return Buffer.concat([head, ...Array.from({ length: seconds }, () => second)]);
}
const lengths = existsSync(root)
  ? new Map(
      JSON.parse(readFileSync(join(root, "data/music.json"), "utf8")).tracks.map((x) => [
        x.id,
        x.seconds,
      ]),
    )
  : new Map();
const ANSWER =
  "Press the pad **Under water** and hold it.\n\n1. Tap it: it stays.\n2. Hold it: it lasts as long as your finger.\n\n" +
  "Then try it with a little echo, and go over to the other record while it plays. ".repeat(6);
/** What a file holds, or nothing: it is not there, it is a folder, or it lies outside what is served. */
function fileAt(file) {
  if (file.includes("..") || !file.startsWith(root)) return null;
  try {
    return readFileSync(file);
  } catch {
    return null;
  }
}
const server = createServer((request, response) => {
  const path = decodeURIComponent(new URL(request.url, "http://x").pathname);
  if (path === "/api/guide") {
    response.writeHead(200, { "content-type": TYPES[".json"] });
    return response.end(JSON.stringify({ answer: ANSWER }));
  }
  const recording = /^\/audio\/(.+)\.mp3$/.exec(path)?.[1];
  const file = join(root, path.endsWith("/") ? `${path}index.html` : path);
  const body = lengths.has(recording) ? humOf(lengths.get(recording)) : fileAt(file);
  if (!body) {
    response.writeHead(404);
    return response.end();
  }
  const headers = {
    "content-type": recording ? "audio/wav" : (TYPES[extname(file)] ?? "application/octet-stream"),
    "accept-ranges": "bytes",
  };
  if (extname(file) === ".html") headers["content-security-policy"] = PLAYER_POLICY;
  const range = /bytes=(\d+)-(\d*)/.exec(request.headers.range ?? "");
  if (!range) {
    response.writeHead(200, headers);
    return response.end(body);
  }
  const from = Number(range[1]);
  const to = range[2] ? Number(range[2]) : body.length - 1;
  response.writeHead(206, { ...headers, "content-range": `bytes ${from}-${to}/${body.length}` });
  return response.end(body.subarray(from, to + 1));
});
await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
// this name, because at a bare 127.0.0.1 the player takes itself for files on a disk
const site = option("site") ?? `http://klangy.localhost:${server.address().port}`;

// ---- the browser, through its own protocol
const profile = mkdtempSync(join(tmpdir(), "look-"));
const browser = spawn(
  process.env.CHROME ?? "google-chrome",
  [
    "--headless",
    "--no-first-run",
    "--mute-audio",
    "--disable-gpu",
    ...(process.env.CI ? ["--no-sandbox"] : []), // only our own page is opened there
    "--autoplay-policy=no-user-gesture-required",
    `--user-data-dir=${profile}`,
    "--remote-debugging-port=0",
    "about:blank",
  ],
  { stdio: ["ignore", "ignore", "pipe"], detached: true },
);
/** Ends it whole. What was started may be a script that starts the browser: ending that alone leaves the browser behind. */
function endBrowser() {
  try {
    process.kill(-browser.pid);
  } catch {
    // it has ended already
  }
}
process.on("exit", endBrowser);
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => process.exit(1));
const address = await new Promise((found, failed) => {
  let heard = "";
  browser.on("error", failed);
  browser.stderr.on("data", (data) => {
    heard += data;
    const at = /DevTools listening on (ws:\/\/\S+)/.exec(heard);
    if (at) found(at[1]);
  });
});
const faults = new Map(); // what is wrong -> where it was seen

// one wire to the browser for all its windows: a question has a number, a window has a session
const wire = new WebSocket(address);
await new Promise((open) => wire.addEventListener("open", open, { once: true }));
const asked = new Map(); // number -> who waits for the answer
const windows = new Map(); // session -> who hears what happens in it
let number = 0;
wire.addEventListener("message", ({ data }) => {
  const m = JSON.parse(data);
  const to = m.id ? asked.get(m.id) : windows.get(m.sessionId);
  asked.delete(m.id);
  if (typeof to === "function") to(m);
});
const ask = (method, params, sessionId) =>
  new Promise((answered) => {
    asked.set(++number, answered);
    wire.send(JSON.stringify({ id: number, method, params, sessionId }));
  });

/** A window of its own, and what one can do in it. */
async function openTab() {
  const { targetId } = (await ask("Target.createTarget", { url: "about:blank", newWindow: true }))
    .result;
  const { sessionId } = (await ask("Target.attachToTarget", { targetId, flatten: true })).result;
  const tab = { where: "start" };
  tab.fault = (what) => faults.set(what, [...(faults.get(what) ?? []), tab.where]);
  windows.set(sessionId, (m) => {
    if (m.method === "Runtime.exceptionThrown") {
      const e = m.params.exceptionDetails;
      tab.fault(`error: ${(e.exception?.description ?? e.text).split("\n")[0]}`);
    } else if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") {
      const [first] = m.params.args;
      tab.fault(`console: ${String(first?.value ?? first?.description)}`);
    } else if (m.method === "Log.entryAdded" && m.params.entry.level === "error") {
      // accounts and shared lists need the app behind the files; the page must work without them
      const { url = "", text } = m.params.entry;
      if (!/\/api\/|favicon|webmanifest/.test(url + text)) tab.fault(`log: ${text} ${url}`);
    }
  });
  tab.send = (method, params = {}) => ask(method, params, sessionId);
  /** Runs a function in the page and gives what it gives. */
  tab.run = async (run, ...given) => {
    const { result } = await tab.send("Runtime.evaluate", {
      expression: `(${run})(...${JSON.stringify(given)})`,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    });
    if (result.exceptionDetails) {
      const why = result.exceptionDetails.exception?.description;
      throw new Error(why ?? "a step failed in the page");
    }
    return result.result.value;
  };
  tab.press = (what) =>
    tab.run(async (selector) => {
      const all = selector.split(" @ "); // "selector @ 2" is the third of them
      const at = document.querySelectorAll(all[0])[Number(all[1] ?? 0)];
      if (!at) throw new Error(`nothing to press: ${selector}`);
      at.click();
      await new Promise((done) => setTimeout(done, 350));
    }, what);
  tab.until = (what) =>
    tab.run(async (selector) => {
      for (let k = 0; k < 150; k++) {
        if (document.querySelector(selector)) return;
        await new Promise((done) => setTimeout(done, 200));
      }
      throw new Error(`never came: ${selector}`);
    }, what);
  tab.write = (what, words) =>
    tab.run(
      (selector, value) => {
        const box = document.querySelector(selector);
        box.value = value;
        box.dispatchEvent(new Event("input", { bubbles: true }));
      },
      what,
      words,
    );
  tab.close = () => ask("Target.closeTarget", { targetId });
  for (const domain of ["Page", "Runtime", "Log"]) await tab.send(`${domain}.enable`);
  // a colour that is still on its way would be measured half way there, and the light that goes with
  // the music at whatever moment this is: it is measured at its brightest
  const still = `const still = new CSSStyleSheet();
    still.replaceSync("*, *::before, *::after { transition: none !important; } .playing .sd-light { opacity: 1 !important; }");
    document.adoptedStyleSheets = [still];`;
  await tab.send("Page.addScriptToEvaluateOnNewDocument", { source: still });
  // the page guesses from the clock's zone where the visitor is, and so how blue the sky is: the same everywhere
  await tab.send("Emulation.setTimezoneOverride", { timezoneId: "UTC" });
  return tab;
}

// ---- what a person would see
/** Runs in the page: everything wrong with it as it stands. */
function lookAround(finger) {
  const FINGER = 36; // px
  const wrong = [];
  const name = (e) => {
    const words = (e.getAttribute("aria-label") || e.textContent || e.title || e.placeholder || "")
      .replace(/\s+/g, " ")
      .trim();
    return `“${words.slice(0, 32) || e.id || e.className}”`;
  };
  const seen = (e) => {
    const r = e.getBoundingClientRect();
    return (
      r.width > 1.5 &&
      r.height > 1.5 &&
      e.checkVisibility({ opacityProperty: true, visibilityProperty: true })
    );
  };
  if (document.documentElement.scrollWidth > innerWidth + 1) {
    wrong.push(`the page is ${document.documentElement.scrollWidth - innerWidth} px too wide`);
  }

  // a control that something around it cuts off, where nobody can scroll to it
  const CONTROLS =
    "button, a[href], input, select, summary, textarea, [role=slider], [tabindex='0']";
  for (const e of document.querySelectorAll(CONTROLS)) {
    if (!seen(e)) continue;
    const own = e.getBoundingClientRect();
    let [left, top, right, bottom] = [own.left, own.top, own.right, own.bottom];
    let placed = getComputedStyle(e).position;
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (placed === "fixed") break;
      if (s.display === "contents" || s.display === "inline") continue; // it has no box to cut with
      if (placed === "absolute" && s.position === "static") continue; // not held by this one
      placed = s.position;
      if (/auto|scroll/.test(s.overflowX + s.overflowY)) break; // one can go there
      if (s.textOverflow === "ellipsis") continue; // a line that ends in … on purpose
      const r = p.getBoundingClientRect();
      if (s.overflowX !== "visible")
        [left, right] = [Math.max(left, r.left), Math.min(right, r.right)];
      if (s.overflowY !== "visible")
        [top, bottom] = [Math.max(top, r.top), Math.min(bottom, r.bottom)];
    }
    const part = (Math.max(0, right - left) * Math.max(0, bottom - top)) / (own.width * own.height);
    if (part < 0.9) wrong.push(`cut off: ${name(e)}`);
    const touched = getComputedStyle(e).pointerEvents !== "none";
    if (
      finger &&
      touched &&
      !e.disabled &&
      e.matches("button, select, summary, input:not([type=checkbox])")
    ) {
      // whoever touches the frame of a box to write in is in the box
      const box = (e.closest("label, .ck-field") ?? e).getBoundingClientRect();
      if (box.width < FINGER || box.height < FINGER) {
        const size = `${Math.round(box.width)} by ${Math.round(box.height)}`;
        wrong.push(`too small for a finger: ${name(e)}, ${size}`);
      }
    }
  }

  // words that end where the box ends, and the tails of g, p and y that something cuts off
  const line = document.createRange();
  const TAILS = /[gjpqyç]/;
  const cutter = (e) => {
    for (let p = e; p && p !== document.body; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (s.display === "contents" || s.display === "inline") continue;
      if (/auto|scroll/.test(s.overflowY)) return null;
      if (/hidden|clip/.test(s.overflowY)) return p.getBoundingClientRect().bottom;
    }
    return null;
  };
  // "C# menor" that goes on below the plus sign next to it. Fine are: a control over all of the words
  // (a slider over the name of what it moves), and one that is laid over the page (an open menu).
  const under = (e, r) => {
    if (e.closest("svg")) return false; // round a record, the box of a word is not where the word is
    let [left, right] = [r.left, r.right];
    const y = r.top + r.height / 2;
    for (let p = e; p && p !== document.body; p = p.parentElement) {
      const { display, overflowX, overflowY } = getComputedStyle(p);
      if (display === "contents" || display === "inline") continue; // it has no box to cut with
      if (overflowX === "visible" && overflowY === "visible") continue;
      const box = p.getBoundingClientRect(); // what ends in …, or is scrolled away, is not there
      if (y < box.top || y > box.bottom) return false;
      [left, right] = [Math.max(left, box.left), Math.min(right, box.right)];
    }
    if (right - left < 4) return false;
    return [left + 2, (left + right) / 2, right - 2].some((x) => {
      const control = document.elementFromPoint(x, y)?.closest(CONTROLS);
      if (!control || !seen(control) || control.contains(e) || e.contains(control)) return false;
      const own = control.getBoundingClientRect();
      if (own.left <= left && own.right >= right) return false;
      let p = control;
      while (!p.contains(e) && getComputedStyle(p).position === "static") p = p.parentElement;
      return p.contains(e);
    });
  };
  const written = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (written.nextNode()) {
    const e = written.currentNode.parentElement;
    if (!e || !written.currentNode.data.trim() || !seen(e)) continue;
    const s = getComputedStyle(e);
    line.selectNodeContents(written.currentNode);
    if ([...line.getClientRects()].some((r) => under(e, r)))
      wrong.push(`the words lie under what is beside them: ${name(e)}`);
    const tight = e.scrollWidth > e.clientWidth + 1 && /hidden|clip/.test(s.overflowX);
    if (tight && s.textOverflow !== "ellipsis") wrong.push(`the words do not fit: ${name(e)}`);
    const floor = TAILS.test(written.currentNode.data) ? cutter(e) : null;
    if (floor === null) continue;
    line.selectNodeContents(written.currentNode);
    const size = parseFloat(s.fontSize);
    // a line that is hidden whole is hidden on purpose
    const cut = [...line.getClientRects()].some(
      (r) => r.width > 2 && r.bottom - floor > size * 0.045 && r.bottom - floor < size * 0.5,
    );
    if (cut) wrong.push(`the letters are cut off below: ${name(e)}`);
  }

  // words that run into the frame of what one presses: "Leidenschaftlich" is longer than "Passionate"
  const AIR = 3; // px
  const bare = (color) => /[,/] ?0\)$/.test(color);
  for (const e of document.querySelectorAll("button, a[href], summary")) {
    if (!seen(e)) continue;
    const s = getComputedStyle(e);
    const lined = parseFloat(s.borderLeftWidth) > 0 && !bare(s.borderLeftColor);
    if (!lined && bare(s.backgroundColor) && s.backgroundImage === "none") continue; // no frame
    const frame = e.getBoundingClientRect();
    const inside = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    while (inside.nextNode()) {
      let p = inside.currentNode.parentElement;
      if (!inside.currentNode.data.trim() || !seen(p)) continue;
      while (p !== e && getComputedStyle(p).overflowX === "visible") p = p.parentElement;
      if (p !== e) continue; // it ends in … on purpose, or was looked at above
      line.selectNodeContents(inside.currentNode);
      const rows = [...line.getClientRects()].filter((r) => r.width > 2);
      if (rows.some((r) => r.left < frame.left + AIR || r.right > frame.right - AIR))
        wrong.push(`the words touch the edge: ${name(e)}`);
      const size = parseFloat(getComputedStyle(inside.currentNode.parentElement).fontSize);
      const letters = size * 0.2; // a row is taller than its letters by about this, above and below
      if (rows.some((r) => r.top + letters < frame.top || r.bottom - letters > frame.bottom))
        wrong.push(`the words are taller than their frame: ${name(e)}`);
    }
  }
  return [...new Set(wrong)];
}
/** Runs in the page: all words in sight, their colour, and points that lie on them. */
function wordsInSight() {
  const QUIET = "svg, option, :disabled, [aria-disabled=true], [aria-hidden=true], .sr";
  const solid = document.createElement("style");
  solid.textContent = "* { pointer-events: auto !important; }";
  const found = [];
  const written = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (written.nextNode()) {
    const node = written.currentNode;
    const e = node.parentElement;
    if (!node.data.trim() || !e || e.closest(QUIET)) continue;
    if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    let strength = 1;
    for (let p = e; p; p = p.parentElement) strength *= Number(getComputedStyle(p).opacity);
    if (strength < 0.6) continue; // what is faded on purpose is not there to be read
    const s = getComputedStyle(e);
    const { color, pointerEvents } = s;
    const size = parseFloat(s.fontSize);
    const large = size >= 24 || (size >= 18.6 && Number(s.fontWeight) >= 700);
    if (pointerEvents === "none") document.head.append(solid); // a finger goes through, an eye not
    range.selectNodeContents(node);
    const points = [];
    let asked = 0;
    for (const line of range.getClientRects()) {
      if (line.width < 3 || line.height < 6) continue;
      for (let i = 0; i < 48; i++) {
        const x = Math.round(line.left + ((i % 12) + 0.5) * (line.width / 12));
        const y = Math.round(line.top + (Math.floor(i / 12) + 0.5) * (line.height / 4));
        if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
        asked++;
        if (e.contains(document.elementFromPoint(x, y))) points.push([x, y]); // nothing lies over it
      }
    }
    solid.remove();
    // partly under something else, and so in its shadow
    if (points.length < 12 || points.length < asked * 0.9) continue;
    const words = node.data.replace(/\s+/g, " ").trim().slice(0, 32);
    found.push({ words, color, strength, need: large ? 3 : 4.5, points });
  }
  return found;
}
/** Runs in the page: waits until nothing fades any more. A colour on its way is not the one somebody reads. */
async function faded() {
  const going = document.getAnimations().filter((a) => a instanceof CSSTransition);
  const late = new Promise((done) => setTimeout(done, 3000));
  await Promise.race([Promise.allSettled(going.map((a) => a.finished)), late]);
}
/** Takes the words off the page, or puts them back. */
function words(on) {
  document.getElementById("wordless")?.remove();
  if (on) return;
  const s = Object.assign(document.createElement("style"), { id: "wordless" });
  s.textContent =
    "*, *::before, *::after, *::placeholder { color: transparent !important; transition: none !important; }";
  document.head.append(s);
}
/** Runs in the page, with a picture of it without words: which of them hardly differ from it? */
async function hardToRead(picture, found) {
  const bytes = Uint8Array.from(atob(picture), (c) => c.charCodeAt(0));
  const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
  const canvas = new OffscreenCanvas(image.width, image.height);
  const g = canvas.getContext("2d", { willReadFrequently: true });
  g.drawImage(image, 0, 0);
  const all = g.getImageData(0, 0, image.width, image.height).data;
  const dot = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });
  const colourOf = (c) => {
    dot.clearRect(0, 0, 1, 1);
    dot.fillStyle = c;
    dot.fillRect(0, 0, 1, 1);
    return dot.getImageData(0, 0, 1, 1).data;
  };
  const light = (...c) => {
    const [r, gr, b] = c.map((v) => {
      const x = v / 255;
      return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * gr + 0.0722 * b;
  };
  const wrong = found.flatMap(({ words, color, strength, need, points }) => {
    const [r, gr, b, a] = colourOf(color);
    const k = (a / 255) * strength;
    const ratios = points.map(([x, y]) => {
      const at = (y * image.width + x) * 4;
      const [br, bg, bb] = [all[at], all[at + 1], all[at + 2]];
      const ink = light(r * k + br * (1 - k), gr * k + bg * (1 - k), b * k + bb * (1 - k));
      const ground = light(br, bg, bb);
      return (Math.max(ink, ground) + 0.05) / (Math.min(ink, ground) + 0.05);
    });
    // a star behind one letter is no fault; a tenth of the words is
    const ratio = ratios.sort((m, n) => m - n)[Math.floor(ratios.length / 10)];
    if (ratio >= need - 0.05) return [];
    return [`hard to read (${ratio.toFixed(1)} to 1, ${need} is needed): “${words}”`];
  });
  return [...new Set(wrong)];
}
let looks = 0;
/** `to`: what is brought to the top of the page before one looks. */
async function look(tab, state, sizes, to) {
  for (const [width, height] of sizes) {
    await tab.send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 700,
    });
    tab.where = `${state} at ${width}x${height}`;
    await nap(300); // the records and the sky are drawn again for the new size
    if (to) {
      await tab.run((s) => document.querySelector(s).scrollIntoView({ block: "start" }), to);
      await nap(150);
    }
    const seen = await tab.run(lookAround, width < 700 || height < 500);
    const picture = async () =>
      (await tab.send("Page.captureScreenshot", { format: "png" })).result.data;
    if (pictures) {
      const file = `${state.replaceAll(/\W+/g, "-")}-${width}x${height}.png`;
      await writeFile(join(pictures, file), Buffer.from(await picture(), "base64"));
    }
    await tab.run(faded);
    // where something moved meanwhile, the picture does not show what was behind the words: once more
    let found, bare;
    for (let go = 0, before = ""; go < 4; go++) {
      found = await tab.run(wordsInSight);
      const now = JSON.stringify(found.map((f) => [f.words, f.points[0]]));
      if (bare && now === before) break;
      before = now;
      await tab.run(words, false);
      bare = await picture();
      await tab.run(words, true);
    }
    for (const what of [...seen, ...(await tab.run(hardToRead, bare, found))]) tab.fault(what);
    looks++;
  }
}

// ---- a visit: what somebody does, and a look at every stop
async function visit(language, part, sizes) {
  const tab = await openTab();
  const { press, until, write } = tab;
  const see = (state) => look(tab, `${language} ${state}`, sizes);
  // what hangs from a page that has been seen at every size
  const seeToo = (state, to) =>
    look(
      tab,
      `${language} ${state}`,
      sizes.filter((s) => sizes === TIGHT || option("sizes") || TIGHT.includes(s)),
      to,
    );
  const open = async (view, hour = HOUR.night) => {
    tab.where = `${language} ${view}`;
    const page = language === "en" ? "/" : `/${language}/`;
    await tab.send("Page.navigate", { url: `${site}${page}?at=${hour}` });
    await nap(300);
    await until("#mfor-list > li"); // what waits for a quiet moment is there too
    await press(`[data-show="${view}"]`);
    await nap(700);
  };
  const wide = { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false };
  await tab.send("Emulation.setDeviceMetricsOverride", wide);
  if (part === "listen" || part === "day") {
    const by = part === "day" ? "by day, " : "";
    await open("listen", HOUR[part === "day" ? "day" : "night"]);
    await see(`${by}listen`);
    await write("#ask-q", "Chopin");
    await until("#ask-finds [data-find]");
    await seeToo(`${by}listen, names while one types`);
    await write("#ask-q", "like Satie, but stranger");
    await tab.run(() => document.querySelector("#ask").requestSubmit());
    await until("#mset:not([hidden]) .mset-item");
    await nap(1200);
    await seeToo(`${by}listen, a set for a sentence`);
    // the chat, with a whole DJ set in it, planned from the first of its examples
    if (!option("site")) {
      await press("#ma-chat");
      await until("#guide-chat .ck-starters button");
      await see(`${by}the chat`);
      await press("#guide-chat .ck-starters button");
      await until("#guide-chat .nc-row");
      await nap(600);
      await seeToo(`${by}the chat, a set for a club`);
      await press("#chat-x");
    }
    await press("#ask-now [data-say]");
    await until('#ask-now [data-say][aria-pressed="true"]');
    await nap(700);
    await see(`${by}listen, a set is on`);
    await press("#mset-more summary");
    await seeToo(`${by}listen, what one can do with a set`);
    await press("#mset-more summary");
    // on a phone what plays is the whole screen when it is pressed
    for (const size of sizes.filter(([w, h]) => w <= 760 || h <= 500)) {
      await look(tab, `${language} ${by}listen, the bar`, [size]);
      await press("#nw-open");
      await nap(600);
      await look(tab, `${language} ${by}the player as the whole screen`, [size]);
      await press("#nw-shut");
      await nap(600);
    }
    await tab.send("Emulation.setDeviceMetricsOverride", wide);
    await press('[data-show="all"]');
    await see(`${by}all music`);
    await write("#ms-q", "like Aphex Twin"); // nobody here is called so: what comes nearest
    await nap(500);
    await seeToo(`${by}all music, for a sentence`);
    await press("#ms-clear");
    await press("#ms-filters summary @ 2");
    await seeToo(`${by}all music, a filter`);
    await press(".mtrack-src");
    await nap(900);
    await see(`${by}a piece`);
    await until("#prof-rest .fx svg");
    await seeToo(`${by}a piece, its formula`, "#prof-rest .fx");
    await press(".prof-by a");
    await nap(500);
    await seeToo(`${by}a person`);
    await until("#prof-rest .fx svg");
    await seeToo(`${by}a person, the formula`, "#prof-rest .fx");
    await press('[data-show="all"]');
    await press("[data-ours]");
    await until("#ms-own .own-places");
    await seeToo(`${by}your music, none yet`);
    await press("[data-ours]");
    await press('[data-show="you"]');
    await see(`${by}you`);
    // somebody who has listened for a while
    await tab.run(async () => {
      const { tracks } = await fetch("/data/music.json").then((r) => r.json());
      const heard = tracks
        .slice(0, 40)
        .map((x) => [x.id, { n: 2, through: 2, chosen: 1, left: 0 }]);
      localStorage.setItem("klangy:taste", JSON.stringify(Object.fromEntries(heard)));
    });
    await open("you", HOUR[part === "day" ? "day" : "night"]);
    await until("#you-body .fx svg");
    await seeToo(`${by}you, the formula`, "#you-body .fx");
    await press('[data-show="about"]');
    await seeToo(`${by}about`);
  }
  if (part === "mix") {
    await open("decks");
    await until('.sd[data-side="0"] [data-pick]');
    await see("mix, first visit");
    await press('.sd[data-side="0"] [data-pick]');
    await until('.sd[data-side="0"].playing');
    await until('.sd[data-side="1"] [data-pick]');
    await nap(1200);
    await see("mix, one record on");
    await write("#say-1", "like Aphex Twin");
    await nap(500);
    await seeToo("mix, a sentence while one types");
    await write("#say-1", "");
    await until('.sd[data-side="1"] [data-pick]');
    await press('.sd[data-side="1"] [data-pick] @ 1');
    await until('.sd[data-side="1"].playing');
    await nap(800);
    await see("mix, both on");
    // drums under it bring dials and a line of words into the middle, where there is the least room
    await press("#drum-on");
    await until(".stage.drums .drum-why:not(:empty)");
    await nap(500);
    await see("mix, drums under it");
    await press("#drum-on");
    if (!option("site")) {
      await press("#guide-tab");
      await until("#guide-chat .ck-composer-wrap textarea");
      await tab.run(async () => {
        const box = document.querySelector("#guide-chat .ck-composer-wrap textarea");
        const value = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value");
        value.set.call(box, "How do I make it sound as if it were under water?");
        box.dispatchEvent(new Event("input", { bubbles: true }));
        await new Promise((done) => setTimeout(done, 250));
        [...document.querySelectorAll("#guide-chat .ck-composer-wrap button")].at(-1).click();
      });
      await until("#guide-chat .ck-turn-answer");
      await nap(400);
      await see("the guide's answer");
    }
  }
  if (part === "make") {
    await open("make");
    await see("make, first visit");
    await press("#mk-play");
    await until('.making[data-is="on"], .making.playing');
    await nap(1500);
    await see("make, a piece is there");
    const small = sizes.filter(([w, h]) => w < 700 || h < 500);
    for (const which of ["parts", "bend", "play"]) {
      await press(`[data-view="make"] [data-turn="${which}"]`);
      await look(tab, `${language} make, ${which}`, small);
    }
    await press('[data-choose="1"]');
    await until('.pick[data-slot="1"] [data-pick]');
    await nap(1200);
    await see("make, choosing a second");
    await press('[data-view="make"] [data-turn="style"]');
    await press('[data-choose="0"]');
    await press('.pick[data-slot="0"] [data-tab="new"]');
    await until("[data-new]");
    await seeToo("make, something newly written");
    await press('[data-new=""]');
    await until(".mk-after");
    await until(".making:not(.busy)"); // its name and its manner come with it
    await press(".mk-from-where summary");
    await seeToo("make, what new music learned from");
  }
  tab.close();
}

const started = performance.now();
// two minutes for every language on the list: five took six of them on 2026-12-31
const minutes = Math.max(10, 2 * languages.length);
const limit = setTimeout(() => {
  say(`look: gave up after ${minutes} minutes`);
  process.exit(1);
}, minutes * 60_000);
if (pictures) mkdirSync(pictures, { recursive: true });
const broken = [];
const visits = [];
for (const part of ["mix", "listen", "make", "day"]) {
  if (only && !only.includes(part)) continue;
  for (const language of languages) {
    const all = option("sizes") || (language === "en" && part !== "day");
    if (part !== "day" || language === languages[0])
      visits.push([language, part, all ? SIZES : TIGHT]);
  }
}
// three windows, each taking the next visit when it has finished one
await Promise.all(
  [0, 1, 2].map(async () => {
    while (visits.length) {
      const [language, part, sizes] = visits.shift();
      await visit(language, part, sizes).catch((error) => {
        broken.push(`look: ${language} ${part} stopped: ${error.message}`);
      });
    }
  }),
);
clearTimeout(limit);
endBrowser();
server.close();
await nap(300);
rmSync(profile, { recursive: true, force: true, maxRetries: 5 });

for (const [what, places] of faults) {
  say(`- ${what}\n    ${places.slice(0, 4).join("; ")}${places.length > 4 ? "; …" : ""}`);
}
const took = Math.round((performance.now() - started) / 1000);
say(`look: ${looks} looks in ${took} s, ${faults.size} thing(s) wrong`);
broken.forEach(say);
process.exit(faults.size || broken.length ? 1 : 0);
