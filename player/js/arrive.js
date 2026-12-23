// The music app used to live at tlonix.com/music.html, and a browser keeps what a listener saved per address. So that
// page sends people on with their own playlists and taste behind the # of the link, a part no server is ever sent:
//   https://klangy.orangecat.ch/#from-tlonix=<encoded JSON: {"sets":"…","taste":"…","adventure":"…","prefs":"…"}>
// Taken in once, only from tlonix.com, and never over something that is already here.
{
  const MARK = "#from-tlonix=", KEPT = ["sets", "taste", "adventure", "prefs"];
  if (location.hash.startsWith(MARK)) {
    try {
      const mine = localStorage, from = document.referrer && new URL(document.referrer).origin;
      if (from === "https://tlonix.com" && !mine.getItem("klangy:arrived")) {
        const brought = JSON.parse(decodeURIComponent(location.hash.slice(MARK.length)));
        for (const key of KEPT) if (typeof brought[key] === "string" && mine.getItem(`klangy:${key}`) === null) mine.setItem(`klangy:${key}`, brought[key]);
        mine.setItem("klangy:arrived", "1");
      }
    } catch { /* storage is off, or the link was cut short: the app starts empty, as for anybody new */ }
    history.replaceState(null, "", location.pathname + location.search);
  }
}
