import type { DevelopmentProfile } from "@bitbaum/bip-kit";
import { readDevelopment } from "@bitbaum/bip-kit/node";
import { SITE } from "@/lib/site";

let read: DevelopmentProfile | undefined;

/**
 * What is new and what comes next, from the CHANGELOG.md and ROADMAP.md this
 * build was made with (next.config.ts ships them), so the pages speak of the
 * version that is running. Loki reads the same two files for the fleet's map.
 */
export const development = (): DevelopmentProfile =>
  (read ??= readDevelopment(process.cwd(), { slug: SITE.slug, name: SITE.title }));
