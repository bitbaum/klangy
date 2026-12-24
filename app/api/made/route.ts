import { clientIp } from "limitkit";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth/require";
import { getDb, schema } from "@/lib/db/client";
import { limits, tooMany } from "@/lib/limits";
import { isMadeId, madeId, readMade } from "@/lib/made";
import { names } from "@/lib/player-page";

/**
 * A link for a piece somebody made (lib/made.ts).
 *
 * POST { project }  — keeps the recipe and answers { id }. For anybody, signed
 *                     in or not; few an hour from one address.
 * GET  ?id=<id>     — { name, project }, or 404. Anybody with the link.
 */
export const dynamic = "force-dynamic";

const quiet = { "Cache-Control": "no-store" };
const pieces = new Set(names.piece);

export async function GET(request: Request) {
  const limited = limits.madeRead.check(`made-read:${clientIp(request.headers)}`);
  if (!limited.allowed) return tooMany(limited);

  const id = new URL(request.url).searchParams.get("id");
  if (!isMadeId(id)) return Response.json({ error: "not_found" }, { status: 404, headers: quiet });
  const [row] = await getDb()
    .select({ name: schema.madePiece.name, project: schema.madePiece.project })
    .from(schema.madePiece)
    .where(eq(schema.madePiece.id, id))
    .limit(1);
  if (!row) return Response.json({ error: "not_found" }, { status: 404, headers: quiet });
  return Response.json(row, { headers: { "Cache-Control": "public, max-age=300" } });
}

export async function POST(request: Request) {
  const limited = limits.made.check(`made:${clientIp(request.headers)}`);
  if (!limited.allowed) return tooMany(limited);

  const made = readMade(await request.json().catch(() => null), (id) => pieces.has(id));
  if (typeof made === "string")
    return Response.json(
      { error: made },
      { status: made === "too_large" ? 413 : 400, headers: quiet },
    );

  const { user } = await requireUser(request);
  const id = madeId();
  await getDb()
    .insert(schema.madePiece)
    .values({
      id,
      name: made.name,
      project: made.project as unknown as Record<string, unknown>,
      userId: user?.id ?? null,
    });
  return Response.json({ id }, { headers: quiet });
}
