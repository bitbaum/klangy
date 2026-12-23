import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const say = (body: unknown, ip: string) =>
  POST(
    new Request("https://klangy.test/api/touch", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": ip },
      body: JSON.stringify(body),
    }),
  );

describe("POST /api/touch", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("without a model the player keeps its own reading; a bad post is refused", async () => {
    for (const key of ["GROQ_API_KEY", "GEMINI_API_KEY", "OPENROUTER_API_KEY"]) vi.stubEnv(key, "");
    const response = await say({ words: "mach es dreckiger", grooves: ["house"] }, "203.0.113.21");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ touch: null });
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect((await say({ words: "", grooves: ["house"] }, "203.0.113.21")).status).toBe(400);
    expect((await say({ words: "slower", grooves: [] }, "203.0.113.21")).status).toBe(400);
  });
});
