import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const said = (bytes: number, ip: string, type = "audio/webm") => {
  const body = new FormData();
  body.append("audio", new File([new Uint8Array(bytes)], "said.webm", { type }));
  body.append("locale", "de");
  return new Request("https://klangy.test/api/transcribe", {
    method: "POST",
    body,
    headers: { "x-forwarded-for": ip },
  });
};

describe("POST /api/transcribe", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("says so when this deployment cannot write speech down, and never caches the answer", async () => {
    vi.stubEnv("GROQ_API_KEY", "");
    const response = await POST(said(100, "203.0.113.1"));
    expect(response.status).toBe(503);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("refuses a post without a recording, and one that is too large", async () => {
    vi.stubEnv("GROQ_API_KEY", "test-key-never-used");
    const empty = new Request("https://klangy.test/api/transcribe", {
      method: "POST",
      body: new FormData(),
      headers: { "x-forwarded-for": "203.0.113.2" },
    });
    expect((await POST(empty)).status).toBe(400);
    expect((await POST(said(4 * 1024 * 1024 + 1, "203.0.113.2"))).status).toBe(413);
  });

  it("rations one address, and leaves another alone", async () => {
    vi.stubEnv("GROQ_API_KEY", "");
    let last = 0;
    for (let i = 0; i < 31; i++) last = (await POST(said(10, "203.0.113.3"))).status;
    expect(last).toBe(429);
    expect((await POST(said(10, "203.0.113.4"))).status).toBe(503);
  });
});
