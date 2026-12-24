import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const say = (body: unknown, ip: string) =>
  POST(
    new Request("https://klangy.test/api/deck", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": ip },
      body: JSON.stringify(body),
    }),
  );
const vocabulary = { feel: ["Dark"], genre: [], region: [], era: [], instrument: [] };

describe("POST /api/deck", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("without a model the player keeps its own reading; a bad post is refused", async () => {
    for (const key of ["GROQ_API_KEY", "GEMINI_API_KEY", "OPENROUTER_API_KEY"]) vi.stubEnv(key, "");
    const good = { words: "mach es dreckiger", loaded: true, vocabulary, grooves: ["house"] };
    const response = await say(good, "203.0.113.21");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({});
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect((await say({ ...good, words: "" }, "203.0.113.21")).status).toBe(400);
    expect((await say({ ...good, loaded: "yes" }, "203.0.113.21")).status).toBe(400);
  });
});
