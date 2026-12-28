import { ArticleBody } from "@bitbaum/bip-kit/react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Said } from "@/components/Words";
import { toLocale } from "@/i18n/routing";
import { paper } from "@/lib/pages";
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
      <ol className="words-parts">
        {parts.map((part) => (
          <li key={part.slug}>
            <a href={`#${part.slug}`}>{part.title}</a>
          </li>
        ))}
      </ol>
      {parts.map((part, i) => (
        <article key={part.slug} id={part.slug}>
          <h2 className="words-part">
            {i + 1}. {part.title}
          </h2>
          <p className="words-sum">{part.summary}</p>
          <ArticleBody blocks={part.blocks} />
        </article>
      ))}
      <article>
        <h2 className="words-part">{words("sources")}</h2>
        <ArticleBody blocks={notes} />
      </article>
    </div>
  );
}
