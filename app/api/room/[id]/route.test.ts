import { afterEach, describe, expect, it } from "vitest";
import { forgetAll } from "@/lib/room";
import { GET, PUT } from "./route";

const NAME = "abcdefghij0123456789";
const at = (name: string, more = "") => `https://klangy.test/api/room/${name}${more}`;
const of = (name: string) => ({ params: Promise.resolve({ id: name }) });
const ask = (name: string, ip: string, more = "", signal?: AbortSignal) =>
  GET(new Request(at(name, more), { headers: { "x-forwarded-for": ip }, signal }), of(name));
const say = (name: string, body: unknown, ip: string) =>
  PUT(
    new Request(at(name), {
      method: "PUT",
      headers: { "content-type": "application/json", "x-forwarded-for": ip },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
    of(name),
  );
const room = {
  ids: ["satie-gymnopedie-1", "bach-goldberg-aria"],
  at: 0,
  from: 12.5,
  playing: true,
};

describe("/api/room/<name>", () => {
  afterEach(() => forgetAll());

  it("knows no room under a name that is none, and none before somebody made it", async () => {
    expect((await ask("short", "203.0.113.20")).status).toBe(404);
    expect((await say("Has-Capitals-And-Dashes", room, "203.0.113.20")).status).toBe(404);
    const empty = await ask(NAME, "203.0.113.20");
    expect(empty.status).toBe(200);
    expect(empty.headers.get("cache-control")).toBe("no-store");
    expect(await empty.json()).toMatchObject({ room: null, rev: 0, here: 0 });
  });

  it("keeps what one listener did as the room, stamped with its own clock", async () => {
    const before = Date.now();
    const told = await (await say(NAME, { ...room, since: 5 }, "203.0.113.21")).json();
    expect(told.room).toMatchObject(room);
    expect(told.room.since).toBeGreaterThanOrEqual(before);
    expect(told.rev).toBe(1);
    const again = await (await ask(NAME, "203.0.113.21")).json();
    expect(again.room).toEqual(told.room);
    expect(again.now).toBeGreaterThanOrEqual(told.room.since);
  });

  it("refuses what is not a room, and what is far too long to be one", async () => {
    expect((await say(NAME, "not json", "203.0.113.22")).status).toBe(400);
    expect((await say(NAME, { ...room, ids: [] }, "203.0.113.22")).status).toBe(400);
    expect((await say(NAME, { ...room, ids: ["own:my-file"] }, "203.0.113.22")).status).toBe(400);
    const long = { ...room, ids: Array.from({ length: 300 }, () => "x".repeat(200)) };
    expect((await say(NAME, long, "203.0.113.22")).status).toBe(400);
    expect((await (await ask(NAME, "203.0.113.22")).json()).room).toBeNull();
  });

  it("tells whoever listens the room as it is, and every change the moment it is made", async () => {
    await say(NAME, room, "203.0.113.23");
    const gone = new AbortController();
    const live = await ask(NAME, "203.0.113.23", "?live=1", gone.signal);
    expect(live.headers.get("content-type")).toContain("text/event-stream");
    expect(live.headers.get("cache-control")).toContain("no-transform");
    const reader = live.body!.getReader();
    const text = new TextDecoder();
    const line = async () => JSON.parse(text.decode((await reader.read()).value).slice(6));

    expect(await line()).toMatchObject({ rev: 1, here: 1, room });
    await say(NAME, { ...room, at: 1, from: 0, playing: false }, "203.0.113.24");
    expect(await line()).toMatchObject({ rev: 2, here: 1, room: { at: 1, playing: false } });

    gone.abort();
    expect((await reader.read()).done).toBe(true);
    expect((await (await ask(NAME, "203.0.113.23")).json()).here).toBe(0);
  });

  it("rations one address, and no other with it", async () => {
    let last = 200;
    for (let i = 0; i < 601 && last === 200; i++) last = (await ask(NAME, "203.0.113.25")).status;
    expect(last).toBe(429);
    expect((await ask(NAME, "203.0.113.26")).status).toBe(200);
  });
});
