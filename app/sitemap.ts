import type { MetadataRoute } from "next";
import { locales } from "@/i18n/routing";
import { ARTICLES } from "@/lib/pages";
import { PLAYER_LANGUAGES } from "@/lib/player";
import { names } from "@/lib/player-page";
import { ROUTES } from "@/lib/routes";
import { brand } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "",
    ...names.piece.map((id) => `/piece/${id}`),
    ...names.by.map((id) => `/by/${id}`),
  ];
  // the pages beside the player name every language, English too
  const beside = [
    ROUTES.about,
    ROUTES.compare,
    ROUTES.science,
    ROUTES.paper,
    ...ARTICLES.map((slug) => `${ROUTES.science}/${slug}`),
  ].map((path) => ({
    url: `${brand.url}/en${path}`,
    alternates: {
      languages: Object.fromEntries(locales.map((code) => [code, `${brand.url}/${code}${path}`])),
    },
  }));
  const player = paths.map((path) => ({
    url: `${brand.url}${path || "/"}`,
    alternates: {
      languages: Object.fromEntries(
        PLAYER_LANGUAGES.map((code) => [code, `${brand.url}/${code}${path}`]),
      ),
    },
  }));
  return [...player, ...beside];
}
