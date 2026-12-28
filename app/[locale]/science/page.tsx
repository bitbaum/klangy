import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Words } from "@/components/Words";
import { Link } from "@/i18n/navigation";
import { toLocale } from "@/i18n/routing";
import { articles, wordsPage } from "@/lib/pages";
import { ROUTES } from "@/lib/routes";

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
      <ul className="words-list">
        {articles(locale).map((entry) => (
          <li key={entry.slug}>
            <Link href={`${ROUTES.science}/${entry.slug}`}>
              <h2>{entry.title}</h2>
              <p>{entry.summary}</p>
              <small>{t("minutes", { n: entry.readingMinutes })}</small>
            </Link>
          </li>
        ))}
      </ul>
    </Words>
  );
}
