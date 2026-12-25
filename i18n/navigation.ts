import { createNavigation } from "next-intl/navigation";
// eslint-disable-next-line no-restricted-imports -- the one place it is allowed: leadOn, below
import { redirect as leadOn } from "next/navigation";
import { routing } from "./routing";

/**
 * Language-aware navigation. Use these instead of next/link and
 * next/navigation for any link inside the site, so a reader on /de stays on
 * /de. ESLint refuses the plain imports.
 */
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);

/** To an address that names its language already, or is the player's (lib/routes.ts, afterSignIn). */
export { leadOn };
