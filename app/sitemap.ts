import type { MetadataRoute } from "next";
import { PLAYER_LANGUAGES } from "@/lib/player";
import { names } from "@/lib/player-page";
import { brand } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "",
    ...names.piece.map((id) => `/piece/${id}`),
    ...names.by.map((id) => `/by/${id}`),
  ];
  return paths.map((path) => ({
    url: `${brand.url}${path || "/"}`,
    alternates: {
      languages: Object.fromEntries(
        PLAYER_LANGUAGES.map((code) => [code, `${brand.url}/${code}${path}`]),
      ),
    },
  }));
}
