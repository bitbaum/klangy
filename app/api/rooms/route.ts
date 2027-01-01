import { clientIp } from "limitkit";
import { limits, tooMany } from "@/lib/limits";
import { listed } from "@/lib/room";

/**
 * GET /api/rooms — the rooms that their hosts opened to everyone, and the
 * server's clock, from which where each one's music is can be worked out
 * (lib/room.ts; player/js/together.js). Nothing about who is in them but how
 * many they are.
 */
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const limited = limits.roomRead.check(`rooms:${clientIp(request.headers)}`);
  if (!limited.allowed) return tooMany(limited);
  return Response.json(
    { rooms: listed(), now: Date.now() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
