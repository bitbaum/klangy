import { afterEach, describe, expect, it } from "vitest";
import { forgetAll, ON_ITS_WAY } from "@/lib/room";
import { GET, POST, PUT } from "./route";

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
const tellRoom = (name: string, body: unknown, ip: string) =>
  POST(
    new Request(at(name), {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": ip },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
    of(name),
  );
/** What a listener's open connection gives, one thing at a time: its kind ("" for the room itself) and what it holds. */
const lines = (live: Response) => {
  const reader = live.body!.getReader();
  const text = new TextDecoder();
  return {
    reader,
    async next(): Promise<{ kind: string; data: unknown }> {
      const sent = text.decode((await reader.read()).value);
      const kind = /^event: (\w+)\n/.exec(sent)?.[1] ?? "";
      return { kind, data: JSON.parse(sent.slice(sent.indexOf("data: ") + 6)) };
    },
  };
};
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
    const told = await (await say(NAME, room, "203.0.113.21")).json();
    expect(told.room).toMatchObject(room);
    expect(told.room.since).toBeGreaterThanOrEqual(before);
    expect(told.rev).toBe(1);
    // a moment a listener names is believed only as far back as a press can be on its way
    const old = await (await say(NAME, { ...room, since: 5 }, "203.0.113.21")).json();
    expect(old.room.since).toBeGreaterThanOrEqual(before - ON_ITS_WAY);
    expect(old.room.since).toBeLessThan(before);
    const again = await (await ask(NAME, "203.0.113.21")).json();
    expect(again.room).toEqual(old.room);
    expect(again.now).toBeGreaterThanOrEqual(old.room.since);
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
    const { reader, next } = lines(live);

    expect(await next()).toMatchObject({ kind: "", data: { rev: 1, here: 1, room } });
    expect(await next()).toMatchObject({ kind: "seat", data: expect.any(String) });
    await say(NAME, { ...room, at: 1, from: 0, playing: false }, "203.0.113.24");
    expect(await next()).toMatchObject({
      kind: "",
      data: { rev: 2, here: 1, room: { at: 1, playing: false } },
    });

    gone.abort();
    expect((await reader.read()).done).toBe(true);
    expect((await (await ask(NAME, "203.0.113.23")).json()).here).toBe(0);
  });

  it("lets who listens give a name and say a few words, and nobody else", async () => {
    await say(NAME, room, "203.0.113.30");
    const gone = new AbortController();
    const anna = lines(await ask(NAME, "203.0.113.30", "?live=1", gone.signal));
    await anna.next();
    const a = (await anna.next()).data as string;
    const ben = lines(await ask(NAME, "203.0.113.31", "?live=1", gone.signal));
    await ben.next();
    const b = (await ben.next()).data as string;
    expect((await anna.next()).data).toMatchObject({ here: 2, names: [] }); // Ben came

    expect((await tellRoom(NAME, { seat: a, name: "Anna" }, "203.0.113.30")).status).toBe(200);
    expect((await ben.next()).data).toMatchObject({ names: ["Anna"] });
    await anna.next();

    // what Anna does is told with her name, and what Ben says reaches her and is not sent back to him
    await say(NAME, { ...room, at: 1, seat: a }, "203.0.113.30");
    expect((await ben.next()).data).toMatchObject({ rev: 2, by: "Anna" });
    await anna.next();
    expect((await tellRoom(NAME, { seat: b, words: "good choice" }, "203.0.113.31")).status).toBe(
      200,
    );
    expect(await anna.next()).toMatchObject({
      kind: "said",
      data: { said: { from: "", words: "good choice" } },
    });

    for (const [body, status] of [
      [{ seat: "no-such-seat", words: "hello" }, 409],
      [{ seat: "no-such-seat", name: "Eve" }, 409],
      [{ words: "hello" }, 400],
      [{ seat: a, words: "  " }, 400],
      ["not json", 400],
    ] as const)
      expect((await tellRoom(NAME, body, "203.0.113.32")).status).toBe(status);
    expect((await tellRoom("short", { seat: a, words: "hello" }, "203.0.113.32")).status).toBe(404);
    expect((await (await ask(NAME, "203.0.113.32")).json()).names).toEqual(["Anna"]);
    gone.abort();
  });

  it("rations one address, and no other with it", async () => {
    let last = 200;
    for (let i = 0; i < 601 && last === 200; i++) last = (await ask(NAME, "203.0.113.25")).status;
    expect(last).toBe(429);
    expect((await ask(NAME, "203.0.113.26")).status).toBe(200);
  });
});
