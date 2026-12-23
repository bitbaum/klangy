import { clientIp } from "limitkit";
import { z } from "zod";
import { ask } from "@/lib/ai";
import { limits, tooMany } from "@/lib/limits";
import { Grooves, MAX_WORDS, readModelTouch, touchPrompt } from "@/lib/touch";

/**
 * POST /api/touch — { words, grooves } in, { touch } out: "change it by saying
 * so", read by a model into a change the player can make (lib/touch.ts).
 *
 * Asked only when the player did not understand the sentence by itself. Open
 * to anybody and rationed by address, together with /api/wish. Nothing is
 * stored or logged; no model, a busy one or an unusable answer is
 * `{ touch: null }`, and the player keeps what it understood itself.
 */
export const dynamic = "force-dynamic";

const quiet = { "Cache-Control": "no-store" };
const Body = z.object({ words: z.string().trim().min(1).max(MAX_WORDS), grooves: Grooves });

export async function POST(request: Request) {
  const limited = limits.wish.check(`wish:${clientIp(request.headers)}`);
  if (!limited.allowed) return tooMany(limited);

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return Response.json({ error: "bad_request" }, { status: 400, headers: quiet });

  const outcome = await ask(touchPrompt(parsed.data.words, parsed.data.grooves), {
    env: process.env,
    signal: AbortSignal.any([request.signal, AbortSignal.timeout(12_000)]),
  }).catch(() => null);
  const touch = outcome?.ok ? readModelTouch(outcome.text, parsed.data.grooves) : null;
  return Response.json({ touch }, { headers: quiet });
}
