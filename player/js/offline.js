// DJoyride without a network, and playlists kept on this device. On the web only: sw.js needs a server's address.
// A recording is kept by putting it into the cache "klangy-kept"; sw.js plays it from there. What is kept is
// this device's own: it is not sent anywhere and stays until the person takes it off or clears the browser.
onPage((signal) => {
  const keep = $("#mset-keep");
  if (!OWN_PAGES || !("serviceWorker" in navigator) || !("caches" in window)) return;
  navigator.serviceWorker.register(new URL("/sw.js", location.origin).href, { scope: "/" }).catch(() => {});
  if (!keep) return;
  const KEPT = "klangy-kept", urlOf = (id) => new URL(`/audio/${id}.mp3`, location.origin).href, heardOf = (id) => new URL(`/data/heard/${id}.json`, location.origin).href;
  const ids = () => $$("#mset-list [data-row]").map((li) => li.dataset.row).filter((id) => !id.startsWith("own:")); // what is somebody's own is here already (js/own.js)
  const said = $("#mset-kept-say");
  let busy = false;
  async function have() { const cache = await caches.open(KEPT), keys = new Set((await cache.keys()).map((r) => r.url)); return ids().filter((id) => keys.has(urlOf(id))); }
  async function paint() {
    if (busy) return;
    const all = ids(), here = all.length ? await have() : [], whole = all.length > 0 && here.length === all.length;
    keep.hidden = !all.length;
    keep.dataset.kept = String(whole);
    keep.textContent = whole ? t("Take off this device") : t("Keep on this device");
    said.textContent = whole ? t("On this device: it plays without a network.") : here.length ? t("{n} of {all} are on this device.", { n: here.length, all: all.length }) : "";
  }
  keep.addEventListener("click", async () => {
    if (busy) return;
    const all = ids(), cache = await caches.open(KEPT);
    if (keep.dataset.kept === "true") { for (const id of all) await cache.delete(urlOf(id)); return paint(); }
    busy = true; keep.disabled = true;
    let missed = 0;
    try {
      await navigator.storage?.persist?.();
      const here = new Set(await have()); let done = here.size;
      for (const id of all) {
        if (here.has(id)) continue;
        if (signal.aborted) break;
        said.textContent = t("Keeping {n} of {all}…", { n: done + 1, all: all.length });
        try { await cache.add(urlOf(id)); done++; fetch(heardOf(id)).catch(() => {}); } catch { missed++; }
      }
    } finally { busy = false; keep.disabled = false; }
    await paint();
    if (missed) said.textContent = t("{n} could not be kept: no room on this device, or no network.", { n: missed });
  }, { signal });
  // the list of the set changes when a set is opened, made again or put in order
  new MutationObserver(() => paint()).observe($("#mset-list"), { childList: true });
  paint();
});
