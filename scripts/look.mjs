// Opens the player in a real browser, at the sizes people have, and looks for what a person would
// see at once: something cut off, sticking out, hardly readable, too small for a finger, an error.
//
//   pnpm run stage && pnpm run look             public/, as it is on this computer
//   pnpm run look --pictures DIR                and keeps a picture of everything it saw
//   pnpm run look --only mix --sizes 390x844    one part of it: listen, mix, make
//   pnpm run look --site https://klangy.orangecat.ch
//
// CHROME names the browser (google-chrome if it does not). The recordings are not in this
// repository, so a hum of the same length is played in their place, muted.
//
// Why it exists: on 2026-12-24 the pads were cut off on a small tablet and a question in the guide
// was white on white. Both were live, and no test could see them.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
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
const say = (line) => process.stdout.write(`${line}\n`);
const nap = (ms) => new Promise((done) => setTimeout(done, ms));

// computer, laptop, small laptop, tablet on its side, a window beside another, upright tablet, phones
const SIZES = (
  option("sizes") ??
  "1920x1080 1366x768 1280x720 1024x768 900x700 768x1024 844x390 390x844 360x640"
)
  .split(" ")
  .map((s) => s.split("x").map(Number));
// the other languages have longer words: at the sizes where that shows
const TIGHT = SIZES.filter(([w]) => [1366, 1024, 390].includes(w));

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
const server = createServer((request, response) => {
  const path = decodeURIComponent(new URL(request.url, "http://x").pathname);
  if (path === "/api/guide") {
    response.writeHead(200, { "content-type": TYPES[".json"] });
    return response.end(JSON.stringify({ answer: ANSWER }));
  }
  const recording = /^\/audio\/(.+)\.mp3$/.exec(path)?.[1];
  const file = join(root, path.endsWith("/") ? `${path}index.html` : path);
  const body = lengths.has(recording)
    ? humOf(lengths.get(recording))
    : existsSync(file) && statSync(file).isFile() && readFileSync(file);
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
    "--autoplay-policy=no-user-gesture-required",
    `--user-data-dir=${profile}`,
    "--remote-debugging-port=0",
    "about:blank",
  ],
  { stdio: ["ignore", "ignore", "pipe"] },
);
const address = await new Promise((found, failed) => {
  let heard = "";
  browser.on("error", failed);
  browser.stderr.on("data", (data) => {
    heard += data;
    const at = /DevTools listening on (ws:\/\/\S+)/.exec(heard);
    if (at) found(at[1]);
  });
});
const tabs = await (await fetch(`http://127.0.0.1:${new URL(address).port}/json/list`)).json();
const socket = new WebSocket(tabs.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((open) => socket.addEventListener("open", open, { once: true }));

const faults = new Map(); // what is wrong -> where it was seen
let where = "start";
const fault = (what) => faults.set(what, [...(faults.get(what) ?? []), where]);
const waiting = new Map();
let number = 0;
socket.addEventListener("message", ({ data }) => {
  const m = JSON.parse(data);
  if (m.id) {
    waiting.get(m.id)?.(m);
    waiting.delete(m.id);
  } else if (m.method === "Runtime.exceptionThrown") {
    const e = m.params.exceptionDetails;
    fault(`error: ${(e.exception?.description ?? e.text).split("\n")[0]}`);
  } else if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") {
    fault(`console: ${String(m.params.args[0]?.value ?? m.params.args[0]?.description)}`);
  } else if (m.method === "Log.entryAdded" && m.params.entry.level === "error") {
    // accounts and shared lists need the app behind the files; the page must work without them
    const { url = "", text } = m.params.entry;
    if (!/\/api\/|favicon|webmanifest/.test(url + text)) fault(`log: ${text} ${url}`);
  }
});
const send = (method, params = {}) =>
  new Promise((answered) => {
    waiting.set(++number, answered);
    socket.send(JSON.stringify({ id: number, method, params }));
  });
/** Runs a function in the page and gives what it gives. */
async function inPage(run, ...given) {
  const { result } = await send("Runtime.evaluate", {
    expression: `(${run})(...${JSON.stringify(given)})`,
    awaitPromise: true,
    returnByValue: true,
    userGesture: true,
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.exception?.description ?? "a step failed in the page");
  }
  return result.result.value;
}
const press = (what) =>
  inPage(async (selector) => {
    const all = selector.split(" @ "); // "selector @ 2" is the third of them
    const at = document.querySelectorAll(all[0])[Number(all[1] ?? 0)];
    if (!at) throw new Error(`nothing to press: ${selector}`);
    at.click();
    await new Promise((done) => setTimeout(done, 350));
  }, what);
const until = (what) =>
  inPage(async (selector) => {
    for (let k = 0; k < 150; k++) {
      if (document.querySelector(selector)) return;
      await new Promise((done) => setTimeout(done, 200));
    }
    throw new Error(`never came: ${selector}`);
  }, what);

// ---- what a person would see
/** Runs in the page: everything wrong with it as it stands. */
function lookAround(finger) {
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
  const CONTROLS = "button, a[href], input, select, textarea, [role=slider], [tabindex='0']";
  for (const e of document.querySelectorAll(CONTROLS)) {
    if (!seen(e)) continue;
    const own = e.getBoundingClientRect();
    let [left, top, right, bottom] = [own.left, own.top, own.right, own.bottom];
    let placed = getComputedStyle(e).position;
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (placed === "fixed") break;
      if (/contents|inline$/.test(s.display)) continue; // it has no box to cut with
      if (placed === "absolute" && s.position === "static") continue; // not held by this one
      placed = s.position;
      if (/auto|scroll/.test(s.overflowX + s.overflowY)) break; // one can go there
      const r = p.getBoundingClientRect();
      if (s.overflowX !== "visible")
        [left, right] = [Math.max(left, r.left), Math.min(right, r.right)];
      if (s.overflowY !== "visible")
        [top, bottom] = [Math.max(top, r.top), Math.min(bottom, r.bottom)];
    }
    const part =
      (Math.max(0, right - left) * Math.max(0, bottom - top)) / (own.width * own.height);
    if (part < 0.9) wrong.push(`cut off: ${name(e)}`);
    if (finger && !e.disabled && e.matches("button, select, input:not([type=checkbox])")) {
      if (own.width < 32 || own.height < 32) {
        const size = `${Math.round(own.width)} by ${Math.round(own.height)}`;
        wrong.push(`too small for a finger: ${name(e)}, ${size}`);
      }
    }
  }

  // words that end where the box ends, or that hardly differ from what they stand on
  const numbers = (colour) => {
    const c = Object.assign(document.createElement("canvas"), { width: 1, height: 1 });
    const g = c.getContext("2d", { willReadFrequently: true });
    g.fillStyle = colour;
    g.fillRect(0, 0, 1, 1);
    const [r, gr, b, a] = g.getImageData(0, 0, 1, 1).data;
    return [r, gr, b, a / 255];
  };
  const known = new Map();
  const colourOf = (c) => known.get(c) ?? known.set(c, numbers(c)).get(c);
  const over = (top, under) =>
    [0, 1, 2].map((k) => top[k] * top[3] + under[k] * (1 - top[3])).concat(1);
  const light = (c) => {
    const [r, g, b] = c.map((v) => {
      const x = v / 255;
      return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const written = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const done = new Set();
  while (written.nextNode()) {
    const e = written.currentNode.parentElement;
    if (!e || done.has(e) || !written.currentNode.data.trim() || !seen(e)) continue;
    done.add(e);
    const s = getComputedStyle(e);
    if (
      e.scrollWidth > e.clientWidth + 1 &&
      /hidden|clip/.test(s.overflowX) &&
      s.textOverflow !== "ellipsis"
    ) {
      wrong.push(`the words do not fit: ${name(e)}`);
    }
    if (e.closest("svg, option, :disabled, [aria-disabled=true], [aria-hidden=true], kbd")) continue;
    let strength = 1;
    const layers = [];
    let known_ = false;
    for (let p = e; p; p = p.parentElement) {
      const ps = getComputedStyle(p);
      strength *= Number(ps.opacity);
      if (ps.backgroundImage !== "none") break; // a picture or a gradient: not for this to judge
      const c = colourOf(ps.backgroundColor);
      if (c[3] > 0) layers.push(c);
      if (c[3] === 1 || p === document.documentElement) {
        known_ = true;
        break;
      }
    }
    if (!known_ || strength < 0.6) continue; // what is faded on purpose is not there to be read
    const ground = layers.reduceRight((under, c) => over(c, under), [0, 0, 0, 1]);
    const ink = colourOf(s.color);
    const [a, b] = [light(over([ink[0], ink[1], ink[2], ink[3] * strength], ground)), light(ground)];
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (ratio < 2.6) wrong.push(`hardly readable (${ratio.toFixed(1)} to 1): ${name(e)}`);
  }
  return [...new Set(wrong)];
}
let looks = 0;
async function look(state, sizes) {
  for (const [width, height] of sizes) {
    await send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 700,
    });
    where = `${state} at ${width}x${height}`;
    await nap(260); // the records are drawn again for the new size
    for (const what of await inPage(lookAround, width < 700 || height < 500)) fault(what);
    looks++;
    if (pictures) {
      const { result } = await send("Page.captureScreenshot", { format: "png" });
      const file = `${state.replaceAll(/\W+/g, "-")}-${width}x${height}.png`;
      await writeFile(join(pictures, file), Buffer.from(result.data, "base64"));
    }
  }
}

// ---- a visit: what somebody does, and a look at every stop
async function visit(language, sizes) {
  const wants = (part) => !only || only.includes(part);
  const open = async (view) => {
    where = `${language} ${view}`;
    await send("Page.navigate", { url: `${site}${language === "en" ? "/" : `/${language}/`}` });
    await until(`[data-show="${view}"]`);
    await nap(700);
    await press(`[data-show="${view}"]`);
    await nap(500);
  };
  await send("Emulation.setDeviceMetricsOverride", {
    width: 1366,
    height: 768,
    deviceScaleFactor: 1,
    mobile: false,
  });
  if (wants("listen")) {
    for (const view of ["listen", "all", "you", "about"]) {
      await open(view);
      await look(`${language} ${view}`, sizes);
    }
  }
  if (wants("mix")) {
    await open("decks");
    await until('.sd[data-side="0"] [data-pick]');
    await look(`${language} mix, first visit`, sizes);
    await press('.sd[data-side="0"] [data-pick]');
    await until('.sd[data-side="0"].playing');
    await until('.sd[data-side="1"] [data-pick]');
    await nap(1200);
    await look(`${language} mix, one record on`, sizes);
    await press('.sd[data-side="1"] [data-pick] @ 1');
    await until('.sd[data-side="1"].playing');
    await nap(800);
    await look(`${language} mix, both on`, sizes);
    if (!option("site")) {
      await press("#guide-tab");
      await until("#guide .ck-composer-wrap textarea");
      await inPage(async () => {
        const box = document.querySelector("#guide .ck-composer-wrap textarea");
        const value = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value");
        value.set.call(box, "How do I make it sound as if it were under water?");
        box.dispatchEvent(new Event("input", { bubbles: true }));
        await new Promise((done) => setTimeout(done, 250));
        [...document.querySelectorAll("#guide .ck-composer-wrap button")].at(-1).click();
      });
      await until("#guide .ck-turn-answer");
      await nap(400);
      await look(`${language} the guide's answer`, sizes);
    }
  }
  if (wants("make")) {
    await open("make");
    await look(`${language} make, first visit`, sizes);
    await press("#mk-play");
    await until('.making[data-is="on"], .making.playing');
    await nap(1500);
    await look(`${language} make, a piece is there`, sizes);
    for (const tab of ["parts", "bend", "play"]) {
      await inPage(
        (which) => document.querySelector(`[data-view="make"] [data-turn="${which}"]`).click(),
        tab,
      );
      await look(
        `${language} make, ${tab}`,
        sizes.filter(([w, h]) => w < 700 || h < 500),
      );
    }
    await press('[data-choose="1"]');
    await until('.pick[data-slot="1"] [data-pick]');
    await nap(1200);
    await look(`${language} make, choosing a second`, sizes);
  }
}

const started = performance.now();
const limit = setTimeout(() => {
  say(`look: gave up after five minutes, at “${where}”`);
  browser.kill();
  process.exit(1);
}, 300_000);
if (pictures) mkdirSync(pictures, { recursive: true });
let broken = "";
try {
  for (const domain of ["Page", "Runtime", "Log"]) await send(`${domain}.enable`);
  await visit("en", SIZES);
  if (!option("sizes")) for (const l of ["de", "fr", "es", "pt-BR"]) await visit(l, TIGHT);
} catch (error) {
  broken = `look: stopped at “${where}”: ${error.message}`;
}
clearTimeout(limit);
socket.close();
browser.kill();
server.close();
await nap(300);
rmSync(profile, { recursive: true, force: true, maxRetries: 5 });

for (const [what, places] of faults) {
  say(`- ${what}\n    ${places.slice(0, 4).join("; ")}${places.length > 4 ? "; …" : ""}`);
}
const took = Math.round((performance.now() - started) / 1000);
say(`look: ${looks} looks in ${took} s, ${faults.size} thing(s) wrong`);
if (broken) say(broken);
process.exit(faults.size || broken ? 1 : 0);
