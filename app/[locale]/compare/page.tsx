import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Words } from "@/components/Words";
import { toLocale } from "@/i18n/routing";
import { wordsPage } from "@/lib/pages";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { title, description } = wordsPage("compare", toLocale((await params).locale));
  return { title, description };
}

export default async function ComparePage({ params }: Params) {
  const locale = toLocale((await params).locale);
  setRequestLocale(locale);
  const t = await getTranslations("Words");
  return <Words page={wordsPage("compare", locale)} sources={t("sources")} />;
}
