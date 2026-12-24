import { clientIp } from "limitkit";
import { z } from "zod";
import { ask } from "@/lib/ai";
import {
  Before,
  guidePrompt,
  MAX_GUIDE_PROMPT,
  MAX_QUESTION,
  Page,
  readModelGuide,
} from "@/lib/guide";
import { limits, tooMany } from "@/lib/limits";

/**
 * POST /api/guide — { question, page, before? } in, { answer, point? } out:
 * a question about mixing from somebody who never has, answered in a few plain
 * sentences (lib/guide.ts). Open to anybody and rationed by address; nothing is
 * stored or logged; no usable answer is `{ answer: null }`.
 */
export const dynamic = "force-dynamic";

const quiet = { "Cache-Control": "no-store" };
const Body = z.object({
  question: z.string().trim().min(1).max(MAX_QUESTION),
  page: Page,
  before: Before.optional(),
});

export async function POST(request: Request) {
  const limited = limits.guide.check(`guide:${clientIp(request.headers)}`);
  if (!limited.allowed) return tooMany(limited);

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return Response.json({ error: "bad_request" }, { status: 400, headers: quiet });

  const { question, page, before } = parsed.data;
  const outcome = await ask(guidePrompt(question, page, before), {
    env: process.env,
    signal: AbortSignal.any([request.signal, AbortSignal.timeout(15_000)]),
    most: MAX_GUIDE_PROMPT,
  }).catch(() => null);
  const said = outcome?.ok ? readModelGuide(outcome.text, page) : null;
  return Response.json(said ?? { answer: null }, { headers: quiet });
}
