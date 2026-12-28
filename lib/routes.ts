import { locales } from "@/i18n/routing";
import { isPlayer, playerHome } from "./player";

/** Every internal path, once (fleet SHARED.md, navigation contract rule 6). */
export const ROUTES = {
  home: "/",
  signIn: "/sign-in",
  signUp: "/sign-up",
  account: "/account",
  blog: "/blog",
  roadmap: "/roadmap",
  changelog: "/changelog",
  about: "/about",
  compare: "/compare",
  science: "/science",
  paper: "/science/paper",
} as const;

export type Route = (typeof ROUTES)[keyof typeof ROUTES];

/**
 * Where the browser goes after signing in: back to where the person was, or to
 * the music. Only a path inside this site is accepted, so a crafted
 * `?next=https://evil.example` or `//evil.example` cannot turn the sign-in page
 * into an open redirect. The player's addresses (/de, /piece/x) and those of a
 * page beside it that name their language stay as they are; any other page gets
 * the reader's language.
 */
export function afterSignIn(next: string | null | undefined, locale: string): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) {
    return playerHome(locale);
  }
  const path = next.split(/[?#]/)[0] ?? "";
  const named = locales.some((l) => path === `/${l}` || path.startsWith(`/${l}/`));
  return named || isPlayer(path) ? next : `/${locale}${next}`;
}
