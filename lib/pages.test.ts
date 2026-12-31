import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { locales } from "@/i18n/routing";

// next-intl's own navigation wants Next around it; an address with its language is all that is needed
vi.mock("@/i18n/navigation", () => ({
  getPathname: ({ href, locale }: { href: string; locale: string }) => `/${locale}${href}`,
}));
const { articles, hrefIn, PAGES, paper, wordsPage } = await import("./pages");

/** What a page or an article is made of, without its words. */
const shape = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map(shape)
    : value && typeof value === "object"
      ? Object.fromEntries(Object.entries(value).map(([key, v]) => [key, shape(v)]))
      : typeof value;
const numbers = (text: string) => (text.match(/=\d+(\.\d+)?/g) ?? []).join(" ");

describe("the pages about DJoyride", () => {
  it.each(PAGES)("%s is there in every language, with the same parts", (name) => {
    const english = shape(wordsPage(name, "en"));
    for (const locale of locales) expect(shape(wordsPage(name, locale)), locale).toEqual(english);
  });

  it("leads to the reader's language", () => {
    expect(hrefIn("de", "/science")).toBe("/de/science");
    expect(hrefIn("de", "/#mix")).toBe("/de#mix");
    expect(hrefIn("en", "/#listen")).toBe("/#listen");
    expect(hrefIn("en", "/#ask=Für Elise")).toBe("/#ask=F%C3%BCr%20Elise");
  });

  it("shows only pictures there are", () => {
    for (const locale of locales)
      for (const section of wordsPage("about", locale).sections)
        if (section.kind === "feature" && section.image)
          expect(
            existsSync(join(process.cwd(), "player", section.image.src)),
            section.image.src,
          ).toBe(true);
  });
});

describe("the articles", () => {
  it("say the same in every language: the same parts, the same numbers, the same thing to try", () => {
    const english = articles("en");
    for (const locale of locales)
      articles(locale).forEach((entry, i) => {
        const where = `${locale}/${entry.slug}`;
        const model = english[i]!;
        expect(
          entry.blocks.map((block) => block.type),
          where,
        ).toEqual(model.blocks.map((block) => block.type));
        expect(numbers(entry.body), where).toBe(numbers(model.body));
        expect(Boolean(entry.ask), where).toBe(Boolean(model.ask));
      });
  });

  it("make one paper, whose sources are numbered throughout", () => {
    const { parts, notes } = paper("en");
    expect(parts.length).toBe(articles("en").length);
    expect(notes.map((note) => note.type === "footnote" && note.id)).toEqual(
      notes.map((_, i) => String(i + 1)),
    );
    expect(notes.length).toBeGreaterThan(60);
  });
});
