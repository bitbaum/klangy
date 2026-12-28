import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Words } from "@/components/Words";
import { toLocale } from "@/i18n/routing";
import { wordsPage } from "@/lib/pages";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { title, description } = wordsPage("about", toLocale((await params).locale));
  return { title, description };
}

export default async function AboutPage({ params }: Params) {
  const locale = toLocale((await params).locale);
  setRequestLocale(locale);
  const t = await getTranslations("Words");
  return <Words record page={wordsPage("about", locale)} sources={t("sources")} />;
}
