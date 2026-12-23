import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

/** What a phone or computer shows when somebody installs Klangy. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE.title,
    short_name: SITE.title,
    description:
      "Say what you feel and hear it: free recordings, playlists, two decks and a studio.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#040405",
    theme_color: "#040405",
    categories: ["music"],
    icons: [
      { src: "/img/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/img/icon-180.png", sizes: "180x180", type: "image/png" },
      { src: "/img/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/img/icon-512.png", sizes: "512x512", type: "image/png" },
      // with room around it, for launchers that cut icons into a circle or a squircle
      {
        src: "/img/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
