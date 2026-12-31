import createMiddleware from "next-intl/middleware";
import { type NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";
import { ENTERED, FRONT_DOOR, frontDoor, isPlayer, movedTo } from "./lib/player";
import { contentSecurityPolicy, newNonce, PLAYER_POLICY } from "./lib/security";

const handleI18nRouting = createMiddleware(routing);

/**
 * Every page request gets two things here:
 *
 *  1. A language. `/de/account` renders German; `/` redirects to the reader's.
 *  2. A Content-Security-Policy with a fresh nonce, so the browser runs only
 *     scripts this response vouched for — Next's own, carrying the nonce.
 *
 * Next reads the nonce from the REQUEST's CSP header and stamps it on its own
 * scripts, so the policy is forwarded on the request as well as set on the
 * response. next-intl builds its own response, so the request headers are
 * forwarded with Next's override mechanism rather than NextResponse.next().
 *
 * Nothing here logs or stores anything about the person. One cookie is read:
 * whether the player was opened in this browser before (lib/player.ts).
 */
export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // A language that has another code now: the old address leads to the new one, with all it carried.
  const moved = movedTo(pathname);
  if (moved) {
    const to = new URL(request.url);
    to.pathname = moved;
    return NextResponse.redirect(to, 308);
  }
  // Who comes for the first time sees what it is: the page /about, at the player's own address.
  const first = frontDoor({
    pathname,
    search: request.nextUrl.search,
    entered: request.cookies.has(ENTERED),
  });
  // The player is a file (next.config.ts), so it has no nonce to carry.
  if (isPlayer(pathname) && !first) {
    const page = NextResponse.next();
    page.headers.set("Content-Security-Policy", PLAYER_POLICY);
    page.headers.append("Vary", "Cookie");
    return page;
  }
  // English is the root of the player; the pages beside it are under /en.
  if (/^\/en\/?$/.test(pathname)) return NextResponse.redirect(new URL("/", request.url), 308);

  const nonce = newNonce();
  const csp = contentSecurityPolicy(nonce, {
    dev: process.env.NODE_ENV === "development",
    widget: Boolean(process.env.NEXT_PUBLIC_FC_WIDGET_TOKEN),
  });

  // At the front door the address stays as it is; next.config.ts shows the page (see FRONT_DOOR).
  const response = first ? NextResponse.next() : handleI18nRouting(request);

  const overridden = response.headers.get("x-middleware-override-headers");
  const names = new Set(overridden ? overridden.split(",") : []);
  if (!overridden) {
    // Next replaces the request's headers with exactly the overridden list,
    // so the first override has to carry every original header along.
    request.headers.forEach((value, key) => {
      names.add(key);
      response.headers.set(`x-middleware-request-${key}`, value);
    });
  }
  const forwarded: [string, string][] = [
    ["content-security-policy", csp],
    ["x-nonce", nonce],
  ];
  if (first) forwarded.push([FRONT_DOOR, first]);
  for (const [key, value] of forwarded) {
    names.add(key);
    response.headers.set(`x-middleware-request-${key}`, value);
  }
  response.headers.set("x-middleware-override-headers", [...names].join(","));
  response.headers.set("Content-Security-Policy", csp);
  if (first) response.headers.append("Vary", "Cookie");
  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!api|_next/static|_next/image|_vercel|.*\\..*).*)",
      // A prefetch is not rendered for a reader and needs no nonce.
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
