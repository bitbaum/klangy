/**
 * What this product is called and where it lives — written once, when the
 * product was created from bitbaum/fleet templates/app, and nowhere else.
 *
 * `brand` is the fleet's brand contract (@bitbaum/design-tokens/brand): the
 * header, footer, titles and mail sender read it, so renaming the product is
 * an edit to this file. `design-tokens-brand-check` (in `verify`) fails if
 * the name is typed anywhere else; the baseline in package.json starts at 0.
 *
 * Problem, solution, mission and vision are NOT here: they have one producer, the
 * Loki project profile (fleet AGENTS.md, "The identity contract"). What is new and
 * what comes next are CHANGELOG.md and ROADMAP.md (lib/records.ts).
 */
import { defineBrand } from "@bitbaum/design-tokens/brand";

/**
 * Where the product lived until 31 December 2026. It only leads to `brand.url`
 * now; a request that still comes from there is accepted (lib/auth/server.ts).
 */
export const FORMER_URL = "https://klangy.orangecat.ch";

/** The box env was written for the former address: that value no longer decides. */
const fromEnv = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "");

export const brand = defineBrand({
  name: "DJoyride",
  slug: "klangy",
  domain: "djoyride.com",
  /** The one sentence the product claims. */
  promise: "Say what you feel, and hear it.",
  /** The public origin. The box env may override it (NEXT_PUBLIC_APP_URL). */
  url: fromEnv && fromEnv !== FORMER_URL ? fromEnv : undefined,
  sourceUrl: "https://github.com/bitbaum/klangy",
});

/** The older shape, derived from `brand`, for code that reads SITE. */
export const SITE = {
  slug: brand.slug,
  title: brand.name,
  url: brand.url,
  repo: brand.sourceUrl ?? "",
} as const;
