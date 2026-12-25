// What a listener kept before Klangy had an address of its own comes along, once: playlists, taste, and the tracks they
// made. Nothing that is already here is written over.
// - On the web it was kept by tlonix.com/music.html. A press on that page leads here with it behind the # of the link, a
//   part no server is ever sent:
//   https://klangy.orangecat.ch/#from-tlonix=<encoded JSON: {"sets":"…","taste":"…","adventure":"…","prefs":"…","made":[…]}>
// - In the desktop's window it was kept at the address that window still has, under the old names. The old ones stay:
//   whoever goes back to an older system finds them there.
// A wish may come with the link too, also behind the #: https://klangy.orangecat.ch/#ask=a%20rainy%20night
/** Puts the tracks from before with the others, once the studio's store is open (js/studio.js). */
let tracksArrive = async () => {};
{
  const MARK = "#from-tlonix=", ASK = "#ask=", DONE = "klangy:arrived", DESK = location.hostname === "127.0.0.1";
  const read = (text) => { try { return JSON.parse(text); } catch { return null; } };
  const lists = (text) => { const x = read(text || "[]"); return Array.isArray(x) ? x.filter((p) => p?.id) : []; };

  let brought = {};
  if (location.hash.startsWith(MARK)) {
    try { if (document.referrer && new URL(document.referrer).origin === "https://tlonix.com") brought = read(decodeURIComponent(location.hash.slice(MARK.length))) || {}; } catch { /* the link was cut short */ }
    history.replaceState(null, "", location.pathname + location.search);
  }
  if (location.hash.startsWith(ASK)) {
    try { (window.roomAsks ||= []).push({ do: "play", words: decodeURIComponent(location.hash.slice(ASK.length)).slice(0, 200) }); } catch { /* the link was cut short */ }
    history.replaceState(null, "", location.pathname + location.search);
  }

  /** What the studio of the old window holds. */
  const oldWindow = () => new Promise((ok) => {
    const all = { projects: [], sources: [] }, r = indexedDB.open("tlonix-studio", 1);
    r.onupgradeneeded = () => r.transaction.abort(); // it was never used: nothing is made
    r.onerror = (e) => { e.preventDefault(); ok(all); };
    r.onsuccess = () => {
      const tx = r.result.transaction(["projects", "sources"]);
      for (const store in all) tx.objectStore(store).getAll().onsuccess = (e) => { all[store] = e.target.result; };
      tx.oncomplete = tx.onabort = () => { r.result.close(); ok(all); };
    };
  });

  try {
    const mine = localStorage;
    if (!mine.getItem(DONE)) {
      const old = (key) => (DESK ? mine.getItem(`tlonix:${key}`) : typeof brought[key] === "string" ? brought[key] : null);
      for (const key of ["taste", "adventure", "prefs"]) if (old(key) !== null && mine.getItem(`klangy:${key}`) === null) mine.setItem(`klangy:${key}`, old(key));
      const here = lists(mine.getItem("klangy:sets")), more = lists(old("sets")).filter((p) => !here.some((q) => q.id === p.id));
      if (more.length) mine.setItem("klangy:sets", JSON.stringify([...here, ...more]));
      const made = Array.isArray(brought.made) ? brought.made.filter((x) => x?.id && x.project) : [];
      if (DESK || more.length || made.length) tracksArrive = async (studio) => {
        const before = DESK ? await oldWindow() : { projects: made, sources: [] };
        await new Promise((ok) => {
          const tx = studio.transaction(["projects", "sources"], "readwrite");
          for (const store in before) for (const x of before[store]) tx.objectStore(store).add(x).onerror = (e) => { e.preventDefault(); e.stopPropagation(); }; // it is here already
          tx.oncomplete = tx.onabort = ok;
        });
        mine.setItem(DONE, "1");
      };
    }
  } catch { /* storage is off: the app starts empty, as for anybody new */ }
}
