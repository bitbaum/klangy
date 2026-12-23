import {
  createHealthTracker,
  looksLikeSilence,
  speechChain,
  speechConfigured,
  transcribe,
} from "@bitbaum/ai-kit";
import { clientIp } from "limitkit";
import { limits, tooMany } from "@/lib/limits";

/**
 * POST /api/transcribe — a short recording in, its words out: { text }.
 *
 * The server leg of the player's microphone (@bitbaum/chatkit's dictation posts
 * `audio` and `locale` here when the browser has no recogniser of its own, which
 * is every WebKit window and many Chromiums). The model call is ai-kit's
 * `transcribe()`. Open to anybody, since a visitor says what they feel before
 * they have an account, so it is rationed by address and the recording is small.
 * Neither the recording nor its words are stored or logged.
 */
export const dynamic = "force-dynamic";

const MAX_BYTES = 4 * 1024 * 1024;
const TIMEOUT_MS = 20_000;
const health = createHealthTracker();

function no(error: string, status: number) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const limited = limits.transcribe.check(`transcribe:${clientIp(request.headers)}`);
  if (!limited.allowed) return tooMany(limited);
  if (!speechConfigured(process.env)) return no("not_configured", 503);

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BYTES + 4096) return no("too_large", 413);
  const form = await request.formData().catch(() => null);
  const audio = form?.get("audio");
  if (!(audio instanceof Blob) || audio.size === 0) return no("bad_request", 400);
  if (audio.size > MAX_BYTES) return no("too_large", 413);
  const locale = form?.get("locale");

  try {
    const result = await transcribe({
      audio,
      filename: audio instanceof File && audio.name ? audio.name : "said.webm",
      language: typeof locale === "string" ? locale.slice(0, 12) : undefined,
      chain: speechChain(),
      env: process.env,
      health,
      timeoutMs: TIMEOUT_MS,
      signal: request.signal,
    });
    const said = result.text.trim();
    return Response.json(
      { text: looksLikeSilence(said) ? "" : said },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return no("unavailable", 502);
  }
}
