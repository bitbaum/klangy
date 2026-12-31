import { clientIp } from "limitkit";
import { limits, tooMany } from "@/lib/limits";
import { put, ROOM_NAME, stream, tell } from "@/lib/room";

/**
 * /api/room/<name> — people who listen to the same music at the same moment
 * (lib/room.ts; player/js/together.js).
 *
 * GET            what the room is now, and the server's clock
 * GET ?live=1    the same, and every change after it, as server-sent events
 * PUT            one listener did something: { ids, at, from, playing }
 *
 * Open to anybody who has the name, which is in the link they were sent and
 * cannot be guessed: listening together comes before an account. Rationed by
 * address. Nothing about a listener is stored or logged here.
 */
export const dynamic = "force-dynamic";

const quiet = { "Cache-Control": "no-store" };
/** A room of the most pieces it may hold is far smaller than this, in characters. */
const LARGEST = 40_000;

type Params = { params: Promise<{ id: string }> };
const answer = (error: string, status: number) =>
  Response.json({ error }, { status, headers: quiet });

export async function GET(request: Request, { params }: Params) {
  const { id } = await params;
  if (!ROOM_NAME.test(id)) return answer("not_found", 404);
  const live = new URL(request.url).searchParams.has("live");
  const limit = live ? limits.roomListen : limits.roomRead;
  const limited = limit.check(`room:${clientIp(request.headers)}`);
  if (!limited.allowed) return tooMany(limited);
  if (!live) return Response.json(tell(id), { headers: quiet });

  const body = stream(id, request.signal);
  if (body === "full") return answer("full", 503);
  return new Response(body, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      // no-transform: nothing on the way may hold lines back to compress them
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}

export async function PUT(request: Request, { params }: Params) {
  const { id } = await params;
  if (!ROOM_NAME.test(id)) return answer("not_found", 404);
  const limited = limits.roomPut.check(`room:${clientIp(request.headers)}`);
  if (!limited.allowed) return tooMany(limited);

  const sent = await request.text().catch(() => "");
  let value: unknown = null;
  if (sent.length <= LARGEST)
    try {
      value = JSON.parse(sent);
    } catch {
      // not JSON: not a room
    }
  const told = put(id, value);
  if (told === "bad") return answer("bad_request", 400);
  if (told === "full") return answer("full", 503);
  return Response.json(told, { headers: quiet });
}
