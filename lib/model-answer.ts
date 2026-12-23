/**
 * The one JSON object in a model's answer, or null.
 *
 * Models wrap what they were asked for ("Sure: {…}", a code fence). The readers
 * in lib/wish.ts, lib/touch.ts and lib/idea.ts take the object from here and
 * then keep only what they know, so nothing a model writes is passed on as it is.
 */
export function objectIn(answer: string): Record<string, unknown> | null {
  const from = answer.indexOf("{");
  const to = answer.lastIndexOf("}");
  if (from < 0 || to <= from) return null;
  try {
    const raw: unknown = JSON.parse(answer.slice(from, to + 1));
    return raw && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}
