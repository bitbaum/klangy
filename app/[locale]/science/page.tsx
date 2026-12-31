import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Words } from "@/components/Words";
import { Link } from "@/i18n/navigation";
import { toLocale } from "@/i18n/routing";
import { parts, wordsPage } from "@/lib/pages";
import { ROUTES } from "@/lib/routes";
import { SITE } from "@/lib/site";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { title, description } = wordsPage("science", toLocale((await params).locale));
  return { title, description };
}

export default async function SciencePage({ params }: Params) {
  const locale = toLocale((await params).locale);
  setRequestLocale(locale);
  const t = await getTranslations("Science");
  return (
    <Words page={wordsPage("science", locale)}>
      {parts(locale).map((part) => (
        <section key={part.id} className="words-group">
          <h2>{t(`parts.${part.id}.title`, { site: SITE.title })}</h2>
          <p>{t(`parts.${part.id}.lead`, { site: SITE.title })}</p>
          <ul className="words-list">
            {part.articles.map((entry) => (
              <li key={entry.slug}>
                <Link href={`${ROUTES.science}/${entry.slug}`}>
                  <h3>{entry.title}</h3>
                  <p>{entry.summary}</p>
                  <small>{t("minutes", { n: entry.readingMinutes })}</small>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Words>
  );
}
