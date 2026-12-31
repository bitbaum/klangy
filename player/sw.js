// DJoyride without a network. Registered by js/offline.js, on the web only.
//
// - The app itself (pages, scripts, styles, the catalogue) always comes from the network when there is one,
//   so a release is never held back by this file; what came is put aside and used when there is none.
// - A recording a person chose to keep on this device (the cache "klangy-kept", filled by js/offline.js)
//   is played from there, in parts when the player asks for parts.
// - Nothing that talks to the server about a person (/api/) is touched.
const SHELL = "klangy-shell-1", KEPT = "klangy-kept";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith("klangy-shell-") && name !== SHELL) await caches.delete(name);
  await self.clients.claim();
})()));

async function kept(request) {
  const hit = await (await caches.open(KEPT)).match(request.url, { ignoreSearch: true });
  if (!hit) return null;
  const range = /bytes=(\d+)-(\d*)/.exec(request.headers.get("range") || "");
  if (!range) return hit;
  const all = await hit.blob(), from = Number(range[1]), to = range[2] ? Math.min(Number(range[2]), all.size - 1) : all.size - 1;
  if (from >= all.size) return new Response(null, { status: 416, headers: { "content-range": `bytes */${all.size}` } });
  return new Response(all.slice(from, to + 1), { status: 206, headers: { "content-type": hit.headers.get("content-type") || "audio/mpeg", "content-range": `bytes ${from}-${to}/${all.size}`, "content-length": String(to - from + 1), "accept-ranges": "bytes" } });
}

async function shell(request) {
  const cache = await caches.open(SHELL);
  try {
    const fresh = await fetch(request);
    if (fresh.ok && fresh.status === 200 && fresh.type === "basic") cache.put(request, fresh.clone()).catch(() => {});
    return fresh;
  } catch (gone) {
    const old = await cache.match(request, { ignoreSearch: request.mode === "navigate" }) || (request.mode === "navigate" && await cache.match(new URL("/", self.location).href));
    if (old) return old;
    throw gone;
  }
}

self.addEventListener("fetch", (e) => {
  const request = e.request, url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  if (/^\/audio\/[^/]+\.mp3$/.test(url.pathname)) { e.respondWith(kept(request).then((hit) => hit || fetch(request))); return; }
  // the side pages (account, sign-in) are a person's own: never put aside
  if (request.mode === "navigate" && !/^\/(de|fr|es|pt|ru|ja|zh)?\/?$|^\/(piece|by)\//.test(url.pathname)) return;
  e.respondWith(shell(request));
});
