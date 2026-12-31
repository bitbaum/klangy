import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { playerHome } from "@/lib/player";
import { SITE } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  title: SITE.title,
  icons: { icon: "/img/icon.svg", apple: "/img/icon-180.png" },
};

/**
 * An address where nothing is: a piece that has gone, a typing mistake. One
 * file, made at build time, answers for all of them, so it cannot know who
 * reads it and says it in every language DJoyride speaks.
 */
export default async function NothingHere() {
  const words = await Promise.all(
    routing.locales.map(async (locale) => {
      const t = await getTranslations({ locale, namespace: "NotFound" });
      return { locale, silent: t("silent"), listen: t("listen") };
    }),
  );
  return (
    <html lang="en" className="dark" data-phase="night">
      <body className="flex min-h-screen flex-col items-center justify-center gap-12 bg-surface-page px-4 py-12 text-fg-primary">
        {/* a record at rest: nobody has put the needle down */}
        <svg viewBox="0 0 200 200" className="w-48 text-fg-muted" fill="none" aria-hidden="true">
          {[96, 87, 78, 69, 60, 51, 42].map((r) => (
            <circle key={r} cx="100" cy="100" r={r} stroke="currentColor" strokeOpacity="0.45" />
          ))}
          <image href="/img/icon.svg" x="70" y="70" width="60" height="60" />
        </svg>
        <main>
          <h1 className="sr-only">404 · {SITE.title}</h1>
          <ul className="grid gap-3">
            {words.map(({ locale, silent, listen }) => (
              <li key={locale} lang={locale}>
                <a
                  href={playerHome(locale)}
                  className="group grid min-h-11 items-center gap-x-6 text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:grid-cols-2"
                >
                  <span className="font-display text-2xl italic sm:text-right">{silent}</span>
                  <span className="text-fg-secondary underline decoration-border-subtle underline-offset-4 group-hover:text-fg-primary sm:text-left">
                    {listen}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </main>
      </body>
    </html>
  );
}
