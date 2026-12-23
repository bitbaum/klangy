import { z } from "zod";

/**
 * A person's playlists on every device.
 *
 * The player keeps playlists in the browser (soundkit's `playlistStore`) and
 * works without an account. Signed in, each device sends what it has now
 * (`mine`) and what it last agreed on with the server (`base`); the server
 * holds `theirs`. Merging the three is what makes two devices safe: a list
 * removed on the phone is not brought back by the laptop, and a list made on
 * the laptop is not lost because the phone saved later.
 */
export const MAX_LISTS = 300;
export const MAX_PIECES = 1000;

export const Playlist = z.object({
  id: z.string().min(1).max(80),
  name: z.string().max(160),
  ids: z.array(z.string().min(1).max(120)).max(MAX_PIECES),
  ask: z.string().max(400).optional(),
  made: z.string().max(40).optional(),
});
export type Playlist = z.infer<typeof Playlist>;
export const Playlists = z.array(Playlist).max(MAX_LISTS);

const same = (a: Playlist, b: Playlist) =>
  a.name === b.name &&
  a.ask === b.ask &&
  a.ids.length === b.ids.length &&
  a.ids.every((id, i) => id === b.ids[i]);

/**
 * What both sides become. For each list: whoever changed it since `base` wins;
 * when both did, this device does (it is the one being used right now); a list
 * one side removed and the other left alone is gone; a list one side removed
 * and the other changed is kept. This device's order, then what is new from
 * the others.
 */
export function mergePlaylists(
  base: readonly Playlist[],
  mine: readonly Playlist[],
  theirs: readonly Playlist[],
): Playlist[] {
  const was = new Map(base.map((p) => [p.id, p]));
  const there = new Map(theirs.map((p) => [p.id, p]));
  const here = new Set(mine.map((p) => p.id));
  const out: Playlist[] = [];
  for (const p of mine) {
    const before = was.get(p.id);
    const other = there.get(p.id);
    if (!other) {
      // removed elsewhere: gone, unless it is new here or was changed here since
      if (!before || !same(before, p)) out.push(p);
      continue;
    }
    out.push(before && same(before, p) ? other : p);
  }
  for (const p of theirs) {
    if (here.has(p.id)) continue;
    const before = was.get(p.id);
    // removed here: gone, unless it is new there or was changed there since
    if (!before || !same(before, p)) out.push(p);
  }
  return out.slice(0, MAX_LISTS);
}
