import { slidingWindow, toHeaders, type LimitResult } from "limitkit";
/** App-only budgets; account limits and proxy/recipient keys belong to accountkit. */
export const limits = {
  ai: slidingWindow({ limit: 20, windowMs: 60 * 60_000 }),
  /** Speech to words, for anybody: by address, since the visitor need not be signed in. */
  transcribe: slidingWindow({ limit: 30, windowMs: 60 * 60_000 }),
  /** Every change to a playlist is one save; a person dragging pieces makes many. */
  playlists: slidingWindow({ limit: 240, windowMs: 60 * 60_000 }),
  /** A sentence read by a model, for anybody: by address. */
  wish: slidingWindow({ limit: 40, windowMs: 60 * 60_000 }),
  /** Links to made pieces: each is a row kept for good, so few an hour from one address. */
  made: slidingWindow({ limit: 20, windowMs: 60 * 60_000 }),
  madeRead: slidingWindow({ limit: 600, windowMs: 60 * 60_000 }),
  /** A question to the guide in Mix, for anybody: by address. */
  guide: slidingWindow({ limit: 60, windowMs: 60 * 60_000 }),
  modelProbe: slidingWindow({ limit: 20, windowMs: 10 * 60_000 }),
  /** Listening together, for anybody: by address. Every pause, skip and jump of one listener is one. */
  roomPut: slidingWindow({ limit: 1200, windowMs: 60 * 60_000 }),
  /** What a room is now: asked on the way in, and a few times an hour to set the clock. */
  roomRead: slidingWindow({ limit: 600, windowMs: 60 * 60_000 }),
  /** A name given, or a few words said to the others in a room. */
  roomSay: slidingWindow({ limit: 600, windowMs: 60 * 60_000 }),
  /** A connection that stays open; it is asked for again whenever it broke. */
  roomListen: slidingWindow({ limit: 240, windowMs: 60 * 60_000 }),
};
export function tooMany(result: LimitResult): Response {
  return Response.json(
    { error: "rate_limited", retryAfterSeconds: result.retryAfterSeconds },
    { status: 429, headers: { ...toHeaders(result), "Cache-Control": "no-store" } },
  );
}
