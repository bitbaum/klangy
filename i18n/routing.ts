import { defineLanguages, type LanguageCode } from "@bitbaum/langkit";
import codes from "./languages.json";
import { defineRouting } from "next-intl/routing";

/**
 * The languages this product speaks. The one list is `i18n/languages.json`,
 * English first: this file, the player, the checks and the live check all read
 * it, and `node scripts/languages.mjs` writes what has to name them elsewhere.
 * The fleet's @bitbaum/langkit knows each language's own name, how it is read
 * and what it falls back to. A language is added with
 * `node scripts/languages.mjs add <code>` (docs/languages.md).
 *
 * English is the source every translation is made from. German follows Swiss
 * spelling (ss, never ß); `langkit check` in `verify` enforces it.
 */
export const languages = defineLanguages({
  locales: codes as [LanguageCode, ...LanguageCode[]],
  defaultLocale: "en",
});

export const locales = languages.locales;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = languages.defaultLocale;

/** A route's `[locale]` segment as a Locale — English for anything unknown. */
export function toLocale(value: string): Locale {
  return languages.isLocale(value) ? value : defaultLocale;
}

/** Each language named in itself, as the switcher shows it. */
export const localeNames = Object.fromEntries(
  locales.map((locale) => [locale, languages.name(locale)]),
) as Record<Locale, string>;

export const routing = defineRouting({
  locales,
  defaultLocale,
  // "always", not "as-needed". With an unprefixed default language, next-intl
  // serves `/account` by REWRITING it to `/en/account`, and a standalone Next
  // server behind the box's HTTPS proxy performs that rewrite as a request to
  // https://localhost:<port> — every English page answered 500 in production
  // while /de and /fr worked (causius, 2026-10-11). A prefix on every language
  // means no rewrite exists to go wrong; `/` is a redirect.
  localePrefix: "always",
  localeDetection: true,
});
