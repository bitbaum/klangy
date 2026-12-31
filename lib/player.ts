/**
 * The player is the static app in player/ (scripts/stage.mjs copies it into
 * public/). These are its addresses: the English one at the root, one for each
 * other language. Pages with accounts live beside it, in the same languages
 * (i18n/languages.json, the one list).
 */
import codes from "../i18n/languages.json";

export const PLAYER_LANGUAGES: readonly string[] = codes.slice(1);

/**
 * Addresses a language had before: Portuguese was under /pt-BR until 31 December
 * 2026. A link that was sent to somebody keeps working (proxy.ts sends it on).
 */
export const MOVED: Readonly<Record<string, string>> = { "pt-BR": "pt" };
/** Where an address under a language's old code lives now, or null. */
export function movedTo(pathname: string): string | null {
  const first = pathname.split("/")[1] ?? "";
  const now = MOVED[first];
  return now ? `/${now}${pathname.slice(first.length + 1)}` : null;
}

const ADDRESSES = new Set<string>(["/", ...PLAYER_LANGUAGES.map((code) => `/${code}`)]);

/** /piece/<id> and /by/<name>, and the same under a language (lib/player-page.ts). */
/**
 * Where a playlist that was sent to somebody opens: the player, under a title
 * that says what it is, so the link reads "A playlist for you" where it is sent.
 * Which pieces, and the sender's words, come after "?" and "#" (player/js/gift.js).
 */
export const GIVEN = "for/you";
/**
 * Where a room of people who listen together opens: the player, under a title
 * that says so. Which room is after "#", so one page serves them all, and no
 * server is asked for the page of one room (player/js/together.js).
 */
export const TOGETHER = "with/you";

const OWN_PAGE = new RegExp(
  `^/(?:(?:${PLAYER_LANGUAGES.join("|")})/)?(?:(?:piece|by)/[a-z0-9-]+|${GIVEN}|${TOGETHER})/?$`,
);

/** Its first page in a language. */
export const playerHome = (language: string) => (language === "en" ? "/" : `/${language}`);

export function isPlayer(pathname: string): boolean {
  return (
    ADDRESSES.has(pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname) ||
    OWN_PAGE.test(pathname)
  );
}

/**
 * The front door. Somebody who comes to the player's own address for the first
 * time, with nothing in their hand, sees what DJoyride is (the page /about) and
 * goes in from there. Whoever has been in, or comes for something (a search, a
 * piece, a shared set), is let straight through. The player sets `ENTERED`
 * when it opens (player/js/base.js); a page beside it sets it when somebody
 * goes in (components/Enter.tsx). It says nothing about who that is.
 */
export const ENTERED = "klangy_in";

/**
 * How proxy.ts tells next.config.ts that this request is at the front door. The
 * page is shown by a rule there and not by a rewrite from the proxy: behind the
 * web server Next takes a proxy's rewrite for a call to another machine, and
 * fails (a 500 for every first visit, 28 December 2026).
 */
export const FRONT_DOOR = "x-klangy-door";

/** The language of the page to show instead of the player, or null to let the player through. */
export function frontDoor(at: {
  pathname: string;
  search: string;
  entered: boolean;
}): string | null {
  const path = at.pathname.length > 1 ? at.pathname.replace(/\/$/, "") : at.pathname;
  if (at.entered || at.search || !ADDRESSES.has(path)) return null;
  return path === "/" ? "en" : path.slice(1);
}

/**
 * Where the recordings are. 439 MB of MP3 do not belong in a code repository;
 * until they have a home of their own they are served by tlonix.com, through
 * this origin, so the player and its sound engine never leave it.
 */
export const RECORDINGS = process.env.RECORDINGS_ORIGIN || "https://tlonix.com";
