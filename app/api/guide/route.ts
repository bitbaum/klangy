import { clientIp } from "limitkit";
import { z } from "zod";
import { IN_A_WHILE, replyTo } from "@/lib/ai";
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
 * POST /api/guide — { question, page, before? } in, { answer, point?, do? } out:
 * a question from somebody who has never mixed or made music, answered in a few plain
 * sentences, or a wish, turned into orders the player carries out (lib/guide.ts). Open to anybody and rationed by address; nothing is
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
  const prompt = guidePrompt(question, page, before);
  const said = await replyTo(request, prompt, IN_A_WHILE, MAX_GUIDE_PROMPT);
  return Response.json((said && readModelGuide(said, page)) || { answer: null }, {
    headers: quiet,
  });
}
