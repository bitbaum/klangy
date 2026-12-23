import { clientIp } from "limitkit";
import { z } from "zod";
import { ask } from "@/lib/ai";
import { limits, tooMany } from "@/lib/limits";
import { MAX_WORDS, readModelWish, Vocabulary, wishPrompt } from "@/lib/wish";

/**
 * POST /api/wish — { words, vocabulary } in, { wish } out: what a listener
 * said, read by a model into the catalogue's own words (lib/wish.ts).
 *
 * The player asks only when it did not understand a sentence by itself. Open
 * to anybody, since saying what you feel comes before an account, so it is
 * rationed by address. The sentence is not stored or logged. A model that is
 * busy, missing or says nothing usable is `{ wish: null }`: the player then
 * keeps what it understood itself.
 */
export const dynamic = "force-dynamic";

const quiet = { "Cache-Control": "no-store" };
const Body = z.object({ words: z.string().trim().min(1).max(MAX_WORDS), vocabulary: Vocabulary });

export async function POST(request: Request) {
  const limited = limits.wish.check(`wish:${clientIp(request.headers)}`);
  if (!limited.allowed) return tooMany(limited);

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return Response.json({ error: "bad_request" }, { status: 400, headers: quiet });

  const outcome = await ask(wishPrompt(parsed.data.words, parsed.data.vocabulary), {
    env: process.env,
    signal: AbortSignal.any([request.signal, AbortSignal.timeout(12_000)]),
  }).catch(() => null);
  const wish = outcome?.ok ? readModelWish(outcome.text, parsed.data.vocabulary) : null;
  return Response.json({ wish }, { headers: quiet });
}
