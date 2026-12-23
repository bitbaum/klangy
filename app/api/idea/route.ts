import { clientIp } from "limitkit";
import { z } from "zod";
import { ask } from "@/lib/ai";
import { Choices, ideaPrompt, MAX_WORDS, readModelIdea } from "@/lib/idea";
import { limits, tooMany } from "@/lib/limits";

/**
 * POST /api/idea — { words, choices } in, { idea } out: what somebody asks the
 * studio to make, read by a model into a manner and a feeling the studio has
 * (lib/idea.ts). Asked only when the studio found nothing in the sentence by
 * itself; open to anybody and rationed by address with /api/wish; nothing is
 * stored or logged; no usable answer is `{ idea: null }`.
 */
export const dynamic = "force-dynamic";

const quiet = { "Cache-Control": "no-store" };
const Body = z.object({ words: z.string().trim().min(1).max(MAX_WORDS), choices: Choices });

export async function POST(request: Request) {
  const limited = limits.wish.check(`wish:${clientIp(request.headers)}`);
  if (!limited.allowed) return tooMany(limited);

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return Response.json({ error: "bad_request" }, { status: 400, headers: quiet });

  const outcome = await ask(ideaPrompt(parsed.data.words, parsed.data.choices), {
    env: process.env,
    signal: AbortSignal.any([request.signal, AbortSignal.timeout(12_000)]),
  }).catch(() => null);
  const idea = outcome?.ok ? readModelIdea(outcome.text, parsed.data.choices) : null;
  return Response.json({ idea }, { headers: quiet });
}
