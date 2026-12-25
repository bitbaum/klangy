import { DevelopmentPage } from "@bitbaum/bip-kit/react";
import { getTranslations } from "next-intl/server";
import { getPathname } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { playerHome } from "@/lib/player";
import { development } from "@/lib/records";
import { ROUTES } from "@/lib/routes";

/**
 * What is new, or what comes next: bip-kit's renderer over this repository's own
 * two files (lib/records.ts). The labels are translated; the records are left in
 * the words they were written in.
 */
export async function DevelopmentRecords({
  section,
  locale,
}: {
  section: "roadmap" | "changelog";
  locale: Locale;
}) {
  const t = await getTranslations("Records");
  const day = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" });
  return (
    <DevelopmentPage
      profile={development()}
      section={section}
      homeHref={playerHome(locale)}
      roadmapHref={getPathname({ href: ROUTES.roadmap, locale })}
      changelogHref={getPathname({ href: ROUTES.changelog, locale })}
      formatDate={(date) => day.format(new Date(date))}
      labels={{
        roadmap: t("roadmap"),
        changelog: t("changelog"),
        home: t("home"),
        profile: t("profile"),
        beta: t("beta"),
        source: t("source"),
        progress: t("progress"),
      }}
      linkLabels={{
        deliveredIn: t("since"),
        advances: t("partOf"),
        trail: t("trail"),
        stepDone: t("done"),
        stepOpen: t("open"),
      }}
      // the words of ROADMAP.md's and CHANGELOG.md's own headings
      statusLabels={{ "in progress": t("now"), planned: t("next"), later: t("later") }}
      headingLabels={{ Added: t("added"), Changed: t("changed"), Fixed: t("fixed") }}
    />
  );
}
