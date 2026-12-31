import { afterEach, describe, expect, it } from "vitest";
import { forgetAll, kept, listen, LISTENERS, put, ROOM_NAME, ROOMS, tell, type Told } from "./room";

const room = { ids: ["a", "b"], at: 0, from: 3, playing: true };
const name = (n: number) => `room${String(n).padStart(16, "0")}`;

describe("rooms", () => {
  afterEach(() => forgetAll());

  it("have names too long to guess, and nothing else is a name", () => {
    expect(ROOM_NAME.test("k3j9x0qzt7m2p5c8w1ab")).toBe(true);
    expect(ROOM_NAME.test("0f3a9c5e7b1d2468ace013579bdf2460")).toBe(true); // as the player makes them
    for (const no of ["short", "has-a-dash-0123456789", "UPPER0123456789abcd", "a".repeat(33), ""])
      expect(ROOM_NAME.test(no)).toBe(false);
  });

  it("are what the last listener did, by the keeper's clock, and each change has its number", () => {
    expect(put("r1", { ...room, since: 1 }, 1000)).toMatchObject({
      rev: 1,
      now: 1000,
      room: { ...room, since: 1000 },
    });
    expect(put("r1", { ...room, playing: false }, 2000)).toMatchObject({ rev: 2 });
    expect(tell("r1", 3000)).toMatchObject({ rev: 2, here: 0, now: 3000, room: { since: 2000 } });
    expect(put("r1", { ...room, at: 5 }, 4000)).toBe("bad");
    expect(tell("r1").rev).toBe(2);
  });

  it("tell everybody who listens: who came, what changed, who went", () => {
    put("r1", room, 1000);
    const first: Told[] = [];
    const second: Told[] = [];
    const one = new AbortController();
    const two = new AbortController();
    expect(listen("r1", (told) => first.push(told), one.signal, 1100)).toBe("ok");
    expect(first.at(-1)).toMatchObject({ rev: 1, here: 1 });
    listen("r1", (told) => second.push(told), two.signal, 1200);
    expect(first.at(-1)?.here).toBe(2);
    expect(second.at(-1)).toMatchObject({ rev: 1, here: 2, room });

    put("r1", { ...room, at: 1 }, 1300);
    expect([first.at(-1)?.rev, second.at(-1)?.rev]).toEqual([2, 2]);

    two.abort();
    expect(first.at(-1)?.here).toBe(1);
    const told = second.length;
    put("r1", room, 1400);
    expect(second).toHaveLength(told); // whoever left hears nothing more
  });

  it("wait with whoever came before the music: after a restart the first listener puts it back", () => {
    const heard: Told[] = [];
    const gone = new AbortController();
    listen("r1", (told) => heard.push(told), gone.signal);
    expect(heard.at(-1)).toMatchObject({ room: null, rev: 0, here: 1 });
    put("r1", room);
    expect(heard.at(-1)).toMatchObject({ rev: 1, room });
  });

  it("forget a door somebody only waited at, and keep a room that had music", () => {
    const gone = new AbortController();
    listen("r1", () => {}, gone.signal);
    gone.abort();
    expect(kept()).toBe(0);
    put("r2", room);
    const left = new AbortController();
    listen("r2", () => {}, left.signal);
    left.abort();
    expect(kept()).toBe(1);
  });

  it("have room for so many listeners, and the house for so many rooms", () => {
    put("r1", room);
    const gone = new AbortController();
    for (let i = 0; i < LISTENERS; i++) expect(listen("r1", () => {}, gone.signal)).toBe("ok");
    expect(listen("r1", () => {}, gone.signal)).toBe("full");
    gone.abort();

    forgetAll();
    const long = 1_000_000;
    for (let i = 0; i < ROOMS; i++) expect(put(name(i), room, long)).not.toBe("full");
    expect(put(name(ROOMS), room, long + 60_000)).toBe("full");
    // a day later nobody is in them: they are forgotten, and there is room again
    expect(put(name(ROOMS), room, long + 24 * 60 * 60_000)).not.toBe("full");
    expect(kept()).toBe(1);
  });
});
