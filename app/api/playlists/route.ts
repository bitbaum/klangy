import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { requireUser } from "@/lib/auth/require";
import { getDb, schema } from "@/lib/db/client";
import { limits, tooMany } from "@/lib/limits";
import { mergePlaylists, Playlists } from "@/lib/playlists";

/**
 * A person's playlists on every device (lib/playlists.ts).
 *
 * GET  — what the server holds: { signedIn: false } or { signedIn: true, who, lists }.
 *        `who` tells a browser whether the person is the one it last agreed with,
 *        without naming them.
 *        It answers 200 to a visitor too, so the player can ask without an error
 *        in anybody's console.
 * POST — { mine, base } from one device; the server merges them with what it
 *        holds, keeps the result and returns it: { lists }.
 */
export const dynamic = "force-dynamic";

const quiet = { "Cache-Control": "no-store" };
const Body = z.object({ mine: Playlists, base: Playlists });

async function held(userId: string) {
  const [row] = await getDb()
    .select({ lists: schema.playlistShelf.lists })
    .from(schema.playlistShelf)
    .where(eq(schema.playlistShelf.userId, userId))
    .limit(1);
  return row?.lists ?? [];
}

export async function GET(request: Request) {
  const { user } = await requireUser(request);
  if (!user) return Response.json({ signedIn: false }, { headers: quiet });
  const who = createHash("sha256").update(user.id).digest("hex").slice(0, 12);
  return Response.json({ signedIn: true, who, lists: await held(user.id) }, { headers: quiet });
}

export async function POST(request: Request) {
  const { user, response } = await requireUser(request);
  if (response) return response;

  const limited = limits.playlists.check(`playlists:${user.id}`);
  if (!limited.allowed) return tooMany(limited);

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return Response.json({ error: "bad_request" }, { status: 400, headers: quiet });

  const lists = mergePlaylists(parsed.data.base, parsed.data.mine, await held(user.id));
  await getDb()
    .insert(schema.playlistShelf)
    .values({ userId: user.id, lists })
    .onConflictDoUpdate({
      target: schema.playlistShelf.userId,
      set: { lists, updatedAt: new Date() },
    });
  return Response.json({ lists }, { headers: quiet });
}
