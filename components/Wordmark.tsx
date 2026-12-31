import { SITE } from "@/lib/site";

/** How many letters of the name are set loud: "DJ". */
const LOUD = 2;

/** The product's name as its header shows it; player/index.html has the same (`.wm`, player/css/style.css). */
export function Wordmark() {
  return (
    <span className="wm">
      <b>{SITE.title.slice(0, LOUD)}</b>
      {SITE.title.slice(LOUD)}
    </span>
  );
}
