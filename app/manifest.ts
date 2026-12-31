import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

/** What a phone or computer shows when somebody installs DJoyride. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE.title,
    short_name: SITE.title,
    description:
      "Say what you feel and hear it: free recordings, playlists, two decks and a studio.",
    id: "/",
    // somebody who opens the app has come for the player, not for the page that says what it is (lib/player.ts)
    start_url: "/?app=1",
    scope: "/",
    display: "standalone",
    background_color: "#040405",
    theme_color: "#040405",
    categories: ["music"],
    // holding the icon on a phone, or a right click on a computer, opens these
    shortcuts: [
      { name: "Mix", url: "/#mix" },
      { name: "Make", url: "/#make" },
      { name: "All music", url: "/#all" },
    ],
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
