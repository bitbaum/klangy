import { SiteMasthead, SiteFooter } from "@bitbaum/sitekit/react";
import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import Image from "next/image";
import { notFound } from "next/navigation";
import Script from "next/script";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Enter } from "@/components/Enter";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { NavLink } from "@/components/NavLink";
import { SiteLink } from "@/components/SiteLink";
import { Wordmark } from "@/components/Wordmark";
import { link } from "@/components/ui";
import { routing, toLocale } from "@/i18n/routing";
import { getSession } from "@/lib/auth/session";
import { publishedPosts } from "@/lib/content";
import { playerHome } from "@/lib/player";
import { ROUTES } from "@/lib/routes";
import { LOKI_ORIGIN } from "@/lib/security";
import { SITE } from "@/lib/site";
import "../globals.css";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: toLocale(locale), namespace: "Meta" });
  return {
    metadataBase: new URL(SITE.url),
    title: { default: SITE.title, template: `%s · ${SITE.title}` },
    description: t("description", { site: SITE.title }),
    openGraph: { siteName: SITE.title, type: "website" },
    icons: { icon: "/img/icon.svg", apple: "/img/icon-180.png" },
    alternates: { languages: Object.fromEntries(routing.locales.map((l) => [l, `/${l}`])) },
    // Nothing behind sign-in belongs in a search index; public pages opt in.
    robots: { index: true, follow: true },
  };
}

/** The hour's colours before the first script has run; js/theme.js then keeps both in step. */
export const viewport: Viewport = { themeColor: "#040405", colorScheme: "dark" };

/** The visitor's hour, as in the player: the same three files it uses. */
const HOUR = ["/js/tz-places.js", "/js/astro.js", "/js/theme.js"];

/**
 * The three things DJoyride does, each a place in the player (player/js/music-page.js).
 * The player has its own menu with all of its places; up here they stand beside
 * the pages that say what DJoyride is.
 */
const PLACES = [
  ["listen", "#listen"],
  ["mix", "#mix"],
  ["make", "#make"],
] as const;

/**
 * Deliberately bare: no analytics, no third-party script, no structured data
 * belonging to anyone else. The Loki feedback widget is the one exception, and
 * only when this deployment turns it on.
 */
export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  // Set by proxy.ts. Reading it renders every page per request, which a nonce
  // needs: a nonce baked into a static page is no nonce at all.
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const nav = await getTranslations("Nav");
  const footer = await getTranslations("Footer");
  const session = await getSession();

  const home = playerHome(locale);
  const chrome = { name: SITE.title, tagline: footer("note"), footerNote: footer("note") };

  return (
    <html lang={locale} className="dark" data-phase="night" suppressHydrationWarning>
      <head>
        {/* in order and before the first paint, or the page would flash the wrong light */}
        {HOUR.map((src) => (
          // eslint-disable-next-line @next/next/no-sync-scripts
          <script key={src} src={src} nonce={nonce} />
        ))}
      </head>
      <body className="flex min-h-screen flex-col bg-surface-page text-fg-primary">
        <NextIntlClientProvider>
          <Enter />
          <SiteMasthead
            appearance="application"
            chrome={chrome}
            navItems={[
              ...PLACES.map(([place, hash]) => ({ path: home + hash, label: nav(place) })),
              { path: ROUTES.science, label: footer("science") },
              { path: ROUTES.compare, label: footer("compare") },
              { path: ROUTES.about, label: nav("about", { site: SITE.title }) },
            ]}
            currentPath=""
            mainId="main"
            skipLabel={nav("skip")}
            navLabel={nav("label")}
            menuLabel={nav("menu")}
            Link={SiteLink}
            brandHref={home}
            brand={
              <>
                <Image src="/img/icon.svg" alt="" width={28} height={28} unoptimized />
                <span>
                  <Wordmark /> <small className="beta">{nav("beta")}</small>
                </span>
              </>
            }
            actions={
              <>
                <NavLink href={session ? ROUTES.account : ROUTES.signIn} className={link}>
                  {session ? nav("account") : nav("signIn")}
                </NavLink>
                <LocaleSwitcher label={nav("language")} />
              </>
            }
          />

          <main id="main" className="flex-1">
            {children}
          </main>

          <SiteFooter
            appearance="application"
            chrome={chrome}
            Link={SiteLink}
            brandHref={home}
            label={footer("label")}
            links={[
              { href: ROUTES.about, label: footer("about", { site: SITE.title }) },
              { href: ROUTES.science, label: footer("science") },
              { href: ROUTES.compare, label: footer("compare") },
              { href: ROUTES.changelog, label: footer("changelog") },
              { href: ROUTES.roadmap, label: footer("roadmap") },
              // a journal nobody has written in yet is no place to send anybody
              ...(publishedPosts().length ? [{ href: ROUTES.blog, label: footer("journal") }] : []),
              { href: SITE.repo, label: footer("source") },
            ]}
          />
        </NextIntlClientProvider>

        {process.env.NEXT_PUBLIC_FC_WIDGET_TOKEN && (
          <Script
            src={`${LOKI_ORIGIN}/widget.js`}
            strategy="afterInteractive"
            nonce={nonce}
            data-fc-project={process.env.NEXT_PUBLIC_FC_WIDGET_TOKEN}
          />
        )}
      </body>
    </html>
  );
}
