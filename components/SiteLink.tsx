import type { LinkProps } from "@bitbaum/sitekit/react";
import { Link } from "@/i18n/navigation";
import { isPlayer } from "@/lib/player";

/**
 * A link in the header and the footer. The player is a file, not one of Next's
 * pages: asking for it in the background, as Next's own link does, finds
 * nothing. So a link to it is a plain one, and its address already carries the
 * language.
 */
export function SiteLink({ href, ...rest }: LinkProps) {
  const path = href.split(/[?#]/)[0] ?? "";
  if (isPlayer(path)) return <a href={href} {...rest} />;
  return <Link href={href} {...rest} />;
}
