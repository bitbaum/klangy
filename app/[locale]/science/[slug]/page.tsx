import { ArticleBody, ReadingProgress } from "@bitbaum/bip-kit/react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { button, link } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { toLocale } from "@/i18n/routing";
import { article, ARTICLES, askHref } from "@/lib/pages";
import { ROUTES } from "@/lib/routes";

type Params = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, slug } = await params;
  const entry = article(slug, toLocale(locale));
  return entry ? { title: entry.title, description: entry.summary } : {};
}

export default async function ScienceArticle({ params }: Params) {
  const { slug, ...rest } = await params;
  const locale = toLocale(rest.locale);
  setRequestLocale(locale);
  const entry = article(slug, locale);
  if (!entry) notFound();
  const t = await getTranslations("Science");
  const next = article(ARTICLES[ARTICLES.findIndex((s) => s === slug) + 1] ?? "", locale);
  return (
    <div className="words words-article">
      <ReadingProgress />
      <Link className={link} href={ROUTES.science}>
        {t("all")}
      </Link>
      <header className="words-top">
        <h1 className="said">{entry.title}</h1>
        <p>{entry.summary}</p>
      </header>
      <ArticleBody blocks={entry.blocks} />
      <footer>
        {entry.ask && (
          <a className={button} href={askHref(locale, entry.ask)}>
            {t("try")}: {entry.ask}
          </a>
        )}
        {next && (
          <Link className="words-next" href={`${ROUTES.science}/${next.slug}`}>
            <small>{t("next")}</small> {next.title}
          </Link>
        )}
      </footer>
    </div>
  );
}
