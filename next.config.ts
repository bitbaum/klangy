import { execFileSync } from "node:child_process";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { FRONT_DOOR, PLAYER_LANGUAGES, RECORDINGS } from "./lib/player";
import { SECURITY_HEADERS } from "./lib/security";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

/**
 * The commit this build was made from, so /api/health can say what production
 * runs (the auto-merge sweep's reconciler compares it to main). The deploy
 * builds inside GitHub Actions, where GITHUB_SHA is set; a local build asks
 * git; anything else is reported as unknown, never guessed.
 */
function buildCommit(): string {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA;
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  } catch {
    return "";
  }
}

const nextConfig: NextConfig = {
  // The box's launch.sh starts the standalone server.js.
  output: "standalone",
  reactStrictMode: true,
  outputFileTracingIncludes: { "/*": ["./content/**/*", "./CHANGELOG.md", "./ROADMAP.md"] },
  // Nothing to gain from telling the internet which framework this is.
  poweredByHeader: false,
  // app/global-not-found.tsx: the layout belongs to a language, so no single one could frame a 404.
  experimental: { globalNotFound: true },
  env: { BUILD_COMMIT: buildCommit() },
  async rewrites() {
    return {
      beforeFiles: [
        // whoever comes for the first time sees what DJoyride is (proxy.ts says who that is)
        ...["en", ...PLAYER_LANGUAGES].map((code) => ({
          source: code === "en" ? "/" : `/${code}`,
          has: [{ type: "header" as const, key: FRONT_DOOR }],
          destination: `/${code}/about`,
        })),
        { source: "/", destination: "/index.html" },
        ...PLAYER_LANGUAGES.map((code) => ({
          source: `/${code}`,
          destination: `/${code}/index.html`,
        })),
      ],
      afterFiles: [
        {
          source: "/audio/:id([a-z0-9-]+\\.mp3)",
          destination: `${RECORDINGS}/audio/:id`,
        },
      ],
      fallback: [],
    };
  },
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      // Nothing an API answers — a session, a setting, a model's reply — may
      // sit in a shared cache.
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
      // What was measured in a recording hardly ever changes, and it is asked for right before
      // the recording is heard: whoever has it already does not wait for it again.
      {
        source: "/data/heard/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" },
        ],
      },
    ];
  },
};

export default withNextIntl(nextConfig);
