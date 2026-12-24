/**
 * A made piece with a link: what the server will keep, and what it refuses.
 *
 * Only the recipe is kept (a soundkit `Project`): which recordings of ours, which
 * notes, which knobs. The sound is made again in the browser of whoever opens
 * the link. A piece that uses a recording of the maker's own cannot have a link,
 * because that recording never left their computer.
 *
 * Anybody may send one, signed in or not, so everything in it is checked: the
 * shape by soundkit's own `checkProject`, the sources against our catalogue,
 * and every text for length, since a stranger will read it on our page.
 */
import { randomBytes } from "node:crypto";
import { checkProject, type Project } from "@bitbaum/soundkit";

export const MADE_LIMITS = { bytes: 400_000, name: 80, text: 300, credits: 24 } as const;

export type Refused = "bad_request" | "too_large" | "own_recording" | "unknown_source";
export type Made = { name: string; project: Project };

/** Every string anywhere inside, so none can be longer than a line a person would write. */
function texts(value: unknown, into: string[] = []): string[] {
  if (typeof value === "string") into.push(value);
  else if (Array.isArray(value)) for (const v of value) texts(v, into);
  else if (value && typeof value === "object") for (const v of Object.values(value)) texts(v, into);
  return into;
}

/** What may be kept, or why not. `known` says whether a recording is in the catalogue. */
export function readMade(body: unknown, known: (id: string) => boolean): Made | Refused {
  if (!body || typeof body !== "object") return "bad_request";
  const project = (body as { project?: unknown }).project;
  if (!project || typeof project !== "object" || Array.isArray(project)) return "bad_request";
  if (JSON.stringify(project).length > MADE_LIMITS.bytes) return "too_large";

  const p = project as Project;
  if (typeof p.name !== "string" || !p.name.trim() || p.name.length > MADE_LIMITS.name)
    return "bad_request";
  if (!p.sounds || typeof p.sounds !== "object" || !Array.isArray(p.tracks)) return "bad_request";
  if (!Array.isArray(p.credits) || p.credits.length > MADE_LIMITS.credits) return "bad_request";
  if (texts(p).some((text) => text.length > MADE_LIMITS.text)) return "bad_request";

  for (const recipe of Object.values(p.sounds)) {
    const source = (recipe as { source?: unknown })?.source;
    if (typeof source !== "string") return "bad_request";
    if (source.startsWith("own:")) return "own_recording";
    if (source && !known(source)) return "unknown_source";
  }
  if (p.from != null && typeof p.from !== "string") return "bad_request";

  try {
    if (checkProject(p).length) return "bad_request";
  } catch {
    return "bad_request";
  }
  return { name: p.name.trim(), project: p };
}

/** A name for the link: ten letters and digits nobody can guess, none of them easy to misread. */
export function madeId(): string {
  const letters = "abcdefghjkmnpqrstuvwxyz23456789";
  return [...randomBytes(10)].map((byte) => letters[byte % letters.length]).join("");
}

export const isMadeId = (id: unknown): id is string =>
  typeof id === "string" && /^[a-z0-9]{10}$/.test(id);
