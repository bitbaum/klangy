// audio/CREDITS.txt, written from the catalogue (data/music.json) by @bitbaum/soundkit, so the two cannot drift.
//   node player/tools/music/credits.mjs           write player/audio/CREDITS.txt
//   node player/tools/music/credits.mjs --check   fail if the catalogue has a problem or the file is not what it would write
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const sk = await import(process.env.SOUNDKIT || "@bitbaum/soundkit");

export function credits() {
  const cat = sk.defineCatalogue(JSON.parse(readFileSync(join(ROOT, "data/music.json"), "utf8")));
  return sk.creditsText(cat, {
    heading: "Music on this site",
    intro:
      "{n} recordings, each one hosted here under a licence that lets a site with paid services share it: public domain, " +
      "CC0, CC BY or CC BY-SA, never NonCommercial or NoDerivatives. Each licence was read on the page named under " +
      "Source on the date the catalogue records (data/music.json, field \"checked\"). The site plays them only when a " +
      "visitor presses play; the next piece is drawn by weighted chance from the hour, the weather, the season and the " +
      "World on screen, and a visitor can narrow it by mood, region and genre, or choose a piece by hand.",
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = join(ROOT, "audio/CREDITS.txt"), text = credits();
  if (process.argv.includes("--check")) {
    if (readFileSync(file, "utf8") !== text) { console.error("audio/CREDITS.txt is not what data/music.json says: run node player/tools/music/credits.mjs"); process.exit(1); }
    console.log("audio/CREDITS.txt matches data/music.json");
  } else { writeFileSync(file, text); console.log("wrote audio/CREDITS.txt"); }
}
