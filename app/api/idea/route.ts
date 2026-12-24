import { clientIp } from "limitkit";
import { z } from "zod";
import { replyTo, SOON } from "@/lib/ai";
import { Choices, ideaPrompt, MAX_WORDS, Parts, readModelIdea } from "@/lib/idea";
import { limits, tooMany } from "@/lib/limits";

/**
 * POST /api/idea — { words, choices, parts? } in, { idea } out: what somebody
 * asks the studio to make, or to change in the piece whose parts are sent, read
 * by a model into words the studio has (lib/idea.ts). Asked only when the
 * studio found nothing in the sentence by itself; open to anybody and rationed
 * by address with /api/wish; nothing is stored or logged; no usable answer is
 * `{ idea: null }`.
 */
export const dynamic = "force-dynamic";

const quiet = { "Cache-Control": "no-store" };
const Body = z.object({
  words: z.string().trim().min(1).max(MAX_WORDS),
  choices: Choices,
  parts: Parts.optional(),
});

export async function POST(request: Request) {
  const limited = limits.wish.check(`wish:${clientIp(request.headers)}`);
  if (!limited.allowed) return tooMany(limited);

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return Response.json({ error: "bad_request" }, { status: 400, headers: quiet });

  const { words, choices, parts } = parsed.data;
  const said = await replyTo(request, ideaPrompt(words, choices, parts), SOON);
  const idea = said ? readModelIdea(said, choices, parts) : null;
  return Response.json({ idea }, { headers: quiet });
}
