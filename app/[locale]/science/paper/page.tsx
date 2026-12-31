import { ArticleBody } from "@bitbaum/bip-kit/react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Said } from "@/components/Words";
import { toLocale } from "@/i18n/routing";
import { paper, parts as inParts } from "@/lib/pages";
import { SITE } from "@/lib/site";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const t = await getTranslations({
    locale: toLocale((await params).locale),
    namespace: "Science",
  });
  return { title: t("paper"), description: t("paperLead", { site: SITE.title }) };
}

/** Every article in one document, numbered, to read in one go or to print (globals.css, print). */
export default async function Paper({ params }: Params) {
  const locale = toLocale((await params).locale);
  setRequestLocale(locale);
  const t = await getTranslations("Science");
  const words = await getTranslations("Words");
  const { parts, notes } = paper(locale);
  const site = { site: SITE.title };
  // the three parts of the paper, each with its articles as the paper numbers them
  const groups = inParts(locale).map((group) => ({
    ...group,
    articles: parts.slice(group.from, group.from + group.articles.length),
  }));
  const day = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" });
  const newest = parts
    .map((part) => part.date)
    .sort()
    .at(-1)!;
  return (
    <div className="words words-article words-paper">
      <Said first={t("paper")} second={t("paperSecond")}>
        <p>{t("paperLead", { site: SITE.title })}</p>
        <p className="words-day">{day.format(new Date(newest))}</p>
      </Said>
      <nav className="words-contents">
        {groups.map((group) => (
          <section key={group.id}>
            <h2>{t(`parts.${group.id}.title`, site)}</h2>
            <ol className="words-parts" start={group.from + 1}>
              {group.articles.map((part) => (
                <li key={part.slug}>
                  <a href={`#${part.slug}`}>{part.title}</a>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </nav>
      {groups.map((group) =>
        group.articles.map((part, i) => (
          <article key={part.slug} id={part.slug}>
            {i === 0 && (
              <p className="words-of">
                <b>{t(`parts.${group.id}.title`, site)}</b> {t(`parts.${group.id}.lead`, site)}
              </p>
            )}
            <h2 className="words-part">
              {group.from + i + 1}. {part.title}
            </h2>
            <p className="words-sum">{part.summary}</p>
            <ArticleBody blocks={part.blocks} />
          </article>
        )),
      )}
      <article>
        <h2 className="words-part">{words("sources")}</h2>
        <ArticleBody blocks={notes} />
      </article>
    </div>
  );
}
