import { clientIp } from "limitkit";
import { ask } from "@/lib/ai";
import { deckPrompt, readModelDeck, Said } from "@/lib/deck";
import { limits, tooMany } from "@/lib/limits";

/**
 * POST /api/deck — { words, loaded, vocabulary, grooves } in, { find } or
 * { change } or {} out: a sentence said to one record in Mix, read by a model
 * into a piece to look for or a change to make (lib/deck.ts).
 *
 * Asked only when the player did not understand the sentence by itself. Open
 * to anybody and rationed by address, together with /api/wish. Nothing is
 * stored or logged; no model, a busy one or an unusable answer is `{}`, and the
 * player says what it does understand.
 */
export const dynamic = "force-dynamic";

const quiet = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  const limited = limits.wish.check(`wish:${clientIp(request.headers)}`);
  if (!limited.allowed) return tooMany(limited);

  const parsed = Said.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return Response.json({ error: "bad_request" }, { status: 400, headers: quiet });

  const outcome = await ask(deckPrompt(parsed.data), {
    env: process.env,
    signal: AbortSignal.any([request.signal, AbortSignal.timeout(12_000)]),
  }).catch(() => null);
  return Response.json(outcome?.ok ? readModelDeck(outcome.text, parsed.data) : {}, {
    headers: quiet,
  });
}
