import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const vocabulary = { feel: ["Serene"], genre: ["Piano"], region: [], era: [], instrument: [] };
const say = (body: unknown, ip: string) =>
  POST(
    new Request("https://klangy.test/api/wish", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": ip },
      body: JSON.stringify(body),
    }),
  );

describe("POST /api/wish", () => {
  afterEach(() => vi.unstubAllEnvs());
  const noModel = () => {
    for (const key of ["GROQ_API_KEY", "GEMINI_API_KEY", "OPENROUTER_API_KEY"]) vi.stubEnv(key, "");
  };

  it("without a model the player keeps what it understood: wish is null, never an error", async () => {
    noModel();
    const response = await say(
      { words: "etwas für einen verregneten Sonntag", vocabulary },
      "203.0.113.11",
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ wish: null });
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("refuses no words, too many words, and a vocabulary that is none", async () => {
    noModel();
    expect((await say({ words: " ", vocabulary }, "203.0.113.12")).status).toBe(400);
    expect((await say({ words: "x".repeat(301), vocabulary }, "203.0.113.12")).status).toBe(400);
    expect(
      (await say({ words: "rain", vocabulary: { feel: "Serene" } }, "203.0.113.12")).status,
    ).toBe(400);
  });

  it("rations one address", async () => {
    noModel();
    let last = 0;
    for (let i = 0; i < 41; i++)
      last = (await say({ words: "rain", vocabulary }, "203.0.113.13")).status;
    expect(last).toBe(429);
  });
});
