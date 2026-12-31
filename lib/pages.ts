import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createSlugger, parseContentBlocks } from "@bitbaum/bip-kit";
import { readEntry } from "@bitbaum/bip-kit/node";
import { siteActionSchema, siteSectionSchema } from "@bitbaum/sitekit";
import { z } from "zod";
import { getPathname } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { playerHome } from "./player";

/**
 * The pages that tell about DJoyride, as data: content/pages/<language>/<name>.json, whose
 * sections are @bitbaum/sitekit's. Their links are written without a language: "/science" is a
 * page beside the player, "/#mix" one of the player's, and "/#ask=…" a sentence it takes at once.
 */
export const PAGES = ["about", "compare", "science"] as const;

const Page = z.object({
  title: z.string(),
  description: z.string(),
  first: z.string(),
  second: z.string(),
  lead: z.array(z.string()),
  actions: z.array(siteActionSchema),
  sections: z.array(siteSectionSchema),
  sources: z.array(siteActionSchema),
});
export type WordsPage = z.infer<typeof Page>;

const folder = (...path: string[]) => join(process.cwd(), "content", ...path);

/** An address in somebody's language. */
export function hrefIn(locale: Locale, href: string): string {
  if (href.startsWith("/#ask=")) return askHref(locale, href.slice("/#ask=".length));
  if (href.startsWith("/#")) return playerHome(locale) + href.slice(1);
  return getPathname({ href, locale });
}

/** The player, with a sentence said to it. */
export const askHref = (locale: Locale, words: string) =>
  `${playerHome(locale)}#ask=${encodeURIComponent(words)}`;

const mapHrefs = (value: unknown, to: (href: string) => string): unknown =>
  JSON.parse(JSON.stringify(value), (key, v) => (key === "href" ? to(v) : v));

export function wordsPage(name: (typeof PAGES)[number], locale: Locale): WordsPage {
  const page = JSON.parse(readFileSync(folder("pages", locale, `${name}.json`), "utf8"));
  return mapHrefs(Page.parse(page), (href) =>
    href.startsWith("/") ? hrefIn(locale, href) : href,
  ) as WordsPage;
}

/**
 * The white paper's three parts: what others have measured, what is done with it
 * here, and what follows. In each, the articles in the order in which they build
 * on each other.
 */
export const PARTS = [
  { id: "known", slugs: ["floor", "mixes", "consonance", "machine", "listening", "beginner"] },
  {
    id: "does",
    slugs: ["words", "hearing", "fit", "drums", "dj", "night", "sleep", "formula", "making"],
  },
  { id: "next", slugs: ["next"] },
] as const;

export const ARTICLES: readonly string[] = PARTS.flatMap((part) => part.slugs);

/** content/science/<language>/<slug>.md; `ask` is what to say to DJoyride to hear it. */
export function article(slug: string, locale: Locale) {
  if (!ARTICLES.some((known) => known === slug)) return null;
  const entry = readEntry(folder("science", locale), slug);
  if (!entry) throw new Error(`content/science/${locale}/${slug}.md is missing`);
  return { ...entry, ask: typeof entry.meta.try === "string" ? entry.meta.try : null };
}

export const articles = (locale: Locale) => ARTICLES.map((slug) => article(slug, locale)!);

/** The parts with their articles, and where each part's first article stands in the whole. */
export const parts = (locale: Locale) =>
  PARTS.map((part, i) => ({
    id: part.id,
    from: PARTS.slice(0, i).reduce((n, before) => n + before.slugs.length, 0),
    articles: part.slugs.map((slug) => article(slug, locale)!),
  }));

/** All articles as one document: footnotes numbered throughout and gathered at the end. */
export function paper(locale: Locale) {
  const slugify = createSlugger();
  let before = 0;
  const parts = articles(locale).map((entry) => {
    const body = entry.body.replace(/\[\^(\d+)\]/g, (_, n) => `[^${before + Number(n)}]`);
    const blocks = parseContentBlocks(body, { slugify });
    before += blocks.filter(({ type }) => type === "footnote").length;
    return { ...entry, blocks };
  });
  return {
    parts: parts.map((part) => ({
      ...part,
      blocks: part.blocks.filter(({ type }) => type !== "footnote"),
    })),
    notes: parts.flatMap(({ blocks }) => blocks.filter(({ type }) => type === "footnote")),
  };
}
