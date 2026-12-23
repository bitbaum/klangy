// A person's playlists on every device. The player keeps playlists in this browser and
// needs no account; signed in on the web, it sends what it has and what it last agreed
// on with the server, and takes back what all the person's devices now agree on
// (the merging is the server's: lib/playlists.ts). From a computer's own disk and in a
// phone app there is no such server, and nothing here runs.
onPage((signal) => {
  if (!OWN_PAGES) return;
  let store; try { store = localStorage; } catch { return; }
  const KEY = "klangy:sets", AGREED = "klangy:sets:agreed";
  const lists = () => { try { const v = JSON.parse(store.getItem(KEY) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
  let who = "", busy = false, again = false, timer = 0;
  // what was agreed, only if it was agreed with this person
  const agreed = () => { try { const v = JSON.parse(store.getItem(AGREED) || "{}"); return v.who === who && Array.isArray(v.lists) ? v.lists : []; } catch { return []; } };
  const later = () => { clearTimeout(timer); timer = setTimeout(sync, 1500); };
  async function sync() {
    if (busy) { again = true; return; }
    busy = true;
    try {
      const mine = lists(), sent = JSON.stringify(mine);
      const r = await fetch("/api/playlists", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ mine, base: agreed() }) });
      if (!r.ok) return;
      const now = (await r.json()).lists;
      if (!Array.isArray(now)) return;
      store.setItem(AGREED, JSON.stringify({ who, lists: now }));
      // changed here while the answer was on its way: keep that, and agree again
      if (JSON.stringify(lists()) !== sent) { again = true; return; }
      if (JSON.stringify(now) !== sent) { store.setItem(KEY, JSON.stringify(now)); window.dispatchEvent(new StorageEvent("storage", { key: KEY })); }
    } catch { /* no network: the next change tries again */ }
    finally { busy = false; if (again) { again = false; later(); } }
  }
  fetch("/api/playlists", { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).then((a) => {
    if (!a?.signedIn || signal.aborted) return;
    who = String(a.who || "");
    sync();
    window.addEventListener("klangy:sets", later, { signal });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) later(); }, { signal });
  }).catch(() => {});
});
