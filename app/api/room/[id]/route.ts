import { clientIp } from "limitkit";
import { limits, tooMany } from "@/lib/limits";
import { called, put, ROOM_NAME, speak, stream, tell } from "@/lib/room";

/**
 * /api/room/<name> — people who listen to the same music at the same moment
 * (lib/room.ts; player/js/together.js).
 *
 * GET            what the room is now, and the server's clock
 * GET ?live=1    the same, and every change after it, as server-sent events
 * PUT            one listener did something: { ids, at, from, playing, seat? }
 * POST           one listener gives a name, { seat, name }, or says something
 *                to the others, { seat, words }
 *
 * Open to anybody who has the name, which is in the link they were sent and
 * cannot be guessed: listening together comes before an account. Rationed by
 * address. A name lasts while its listener is here, words are passed on and
 * not kept, and nothing about a listener is stored or logged here.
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

  const value = await sentTo(request);
  const told = put(id, value, Date.now(), textOf(value, "seat"));
  if (told === "bad") return answer("bad_request", 400);
  if (told === "full") return answer("full", 503);
  return Response.json(told, { headers: quiet });
}

export async function POST(request: Request, { params }: Params) {
  const { id } = await params;
  if (!ROOM_NAME.test(id)) return answer("not_found", 404);
  const limited = limits.roomSay.check(`room:${clientIp(request.headers)}`);
  if (!limited.allowed) return tooMany(limited);

  const value = await sentTo(request);
  const seat = textOf(value, "seat");
  if (!seat) return answer("bad_request", 400);
  // only who listens in the room may be named in it or speak in it
  if (value && typeof value === "object" && "words" in value) {
    const said = speak(id, seat, (value as { words: unknown }).words);
    if (said === "none") return answer("not_here", 409);
    if (said === "bad") return answer("bad_request", 400);
  } else if (!called(id, seat, textOf(value, "name"))) return answer("not_here", 409);
  return Response.json({ ok: true }, { headers: quiet });
}

/** What was sent, read as JSON: null where it is none, or too much. */
async function sentTo(request: Request): Promise<unknown> {
  const sent = await request.text().catch(() => "");
  if (sent.length > LARGEST) return null;
  try {
    return JSON.parse(sent);
  } catch {
    return null;
  }
}
const textOf = (value: unknown, key: string): string => {
  const found = value && typeof value === "object" ? (value as Record<string, unknown>)[key] : "";
  return typeof found === "string" ? found : "";
};
