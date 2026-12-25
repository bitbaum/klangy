/**
 * The player is the static app in player/ (scripts/stage.mjs copies it into
 * public/). These are its addresses: the English one at the root, one for each
 * other language. Pages with accounts live beside it, in the same five languages.
 */
export const PLAYER_LANGUAGES = ["de", "fr", "es", "pt-BR"] as const;

const ADDRESSES = new Set<string>(["/", ...PLAYER_LANGUAGES.map((code) => `/${code}`)]);

/** /piece/<id> and /by/<name>, and the same under a language (lib/player-page.ts). */
const OWN_PAGE = new RegExp(`^/(?:(?:${PLAYER_LANGUAGES.join("|")})/)?(?:piece|by)/[a-z0-9-]+/?$`);

/** Its first page in a language. */
export const playerHome = (language: string) => (language === "en" ? "/" : `/${language}`);

export function isPlayer(pathname: string): boolean {
  return (
    ADDRESSES.has(pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname) ||
    OWN_PAGE.test(pathname)
  );
}

/**
 * Where the recordings are. 439 MB of MP3 do not belong in a code repository;
 * until they have a home of their own they are served by tlonix.com, through
 * this origin, so the player and its sound engine never leave it.
 */
export const RECORDINGS = process.env.RECORDINGS_ORIGIN || "https://tlonix.com";
