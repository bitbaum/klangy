import { afterEach, describe, expect, it } from "vitest";
import {
  called,
  forgetAll,
  kept,
  listen,
  LISTENERS,
  ON_ITS_WAY,
  oneLine,
  put,
  ROOM_NAME,
  ROOMS,
  type Said,
  speak,
  tell,
  type Told,
} from "./room";

/** A listener: what they were told of the room, and apart from it what was said in it. */
const ear = () => {
  const told: Told[] = [];
  const said: Said[] = [];
  const hears = (line: Told | Said) => void ("said" in line ? said.push(line) : told.push(line));
  return { told, said, hears };
};
const seatOf = (heard: ReturnType<typeof listen>) => (heard === "full" ? "" : heard.seat);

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
    expect(put("r1", room, 1000)).toMatchObject({
      rev: 1,
      now: 1000,
      room: { ...room, since: 1000 },
    });
    expect(put("r1", { ...room, playing: false }, 2000)).toMatchObject({ rev: 2 });
    expect(tell("r1", 3000)).toMatchObject({ rev: 2, here: 0, now: 3000, room: { since: 2000 } });
    expect(put("r1", { ...room, at: 5 }, 4000)).toBe("bad");
    expect(tell("r1").rev).toBe(2);
  });

  it("believe a listener about when they did it, as long as a press can be on its way", () => {
    const now = 5_000_000;
    const since = (named: unknown) => {
      const told = put("r1", { ...room, since: named }, now);
      return typeof told === "string" ? told : told.room?.since;
    };
    expect(since(now - 400)).toBe(now - 400); // an ordinary press: where the music was then is where it is counted from
    expect(since(now - 4000)).toBe(now - 4000); // one that was held up
    expect(since(now - 60_000)).toBe(now - ON_ITS_WAY); // nothing is a minute on its way
    expect(since(now + 5000)).toBe(now); // a clock that runs ahead moves nobody ahead
    for (const none of [undefined, null, "5", Number.NaN, Number.POSITIVE_INFINITY])
      expect(since(none)).toBe(now);
  });

  it("tell everybody who listens: who came, what changed, who went", () => {
    put("r1", room, 1000);
    const first: Told[] = [];
    const second: Told[] = [];
    const one = new AbortController();
    const two = new AbortController();
    expect(listen("r1", (told) => first.push(told as Told), one.signal, 1100)).not.toBe("full");
    expect(first.at(-1)).toMatchObject({ rev: 1, here: 1 });
    listen("r1", (told) => second.push(told as Told), two.signal, 1200);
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
    listen("r1", (told) => heard.push(told as Told), gone.signal);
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
    for (let i = 0; i < LISTENERS; i++)
      expect(listen("r1", () => {}, gone.signal)).not.toBe("full");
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

  it("know who is here by the name they gave, as long as they are here", () => {
    put("r1", room, 1000);
    const anna = ear();
    const ben = ear();
    const one = new AbortController();
    const two = new AbortController();
    const a = seatOf(listen("r1", anna.hears, one.signal, 1100));
    const b = seatOf(listen("r1", ben.hears, two.signal, 1200));
    expect(a).not.toBe(b);
    expect(anna.told.at(-1)).toMatchObject({ here: 2, names: [] });

    expect(called("r1", a, "  Anna\n", 1300)).toBe(true);
    expect(ben.told.at(-1)).toMatchObject({ here: 2, names: ["Anna"] });
    const before = ben.told.length;
    called("r1", a, "Anna", 1350); // the same name again: nothing to tell
    expect(ben.told).toHaveLength(before);
    called("r1", b, "Ben", 1400);
    expect(anna.told.at(-1)?.names).toEqual(["Anna", "Ben"]);

    // only who sits in the room is named in it
    expect(called("r1", "no-such-seat", "Eve", 1500)).toBe(false);
    expect(called("r2", a, "Eve", 1500)).toBe(false);
    expect(tell("r1", 1500).names).toEqual(["Anna", "Ben"]);

    one.abort();
    expect(ben.told.at(-1)).toMatchObject({ here: 1, names: ["Ben"] });
    called("r1", b, "", 1600); // and a name can be taken back
    expect(tell("r1", 1700).names).toEqual([]);
  });

  it("say who changed the music", () => {
    const anna = ear();
    const ben = ear();
    const gone = new AbortController();
    const a = seatOf(listen("r1", anna.hears, gone.signal, 1000));
    listen("r1", ben.hears, gone.signal, 1000);
    called("r1", a, "Anna", 1100);
    put("r1", room, 1200, a);
    expect(ben.told.at(-1)).toMatchObject({ rev: 1, by: "Anna" });
    put("r1", { ...room, at: 1 }, 1300); // somebody who gave no seat: nobody is named
    expect(ben.told.at(-1)).toMatchObject({ rev: 2, by: "" });
    put("r1", room, 1400, "a-seat-that-is-not-there");
    expect(ben.told.at(-1)).toMatchObject({ rev: 3, by: "" });
    gone.abort();
  });

  it("pass on what somebody says to the others who are here, and keep none of it", () => {
    put("r1", room, 1000);
    const anna = ear();
    const ben = ear();
    const gone = new AbortController();
    const a = seatOf(listen("r1", anna.hears, gone.signal, 1100));
    const b = seatOf(listen("r1", ben.hears, gone.signal, 1100));
    called("r1", a, "Anna", 1200);

    expect(speak("r1", a, "  this one\nis for you  ", 1300)).toBe("ok");
    expect(ben.said).toEqual([{ said: { from: "Anna", words: "this one is for you" }, now: 1300 }]);
    expect(anna.said).toEqual([]); // who said it knows what they said
    expect(speak("r1", b, "thank you", 1400)).toBe("ok");
    expect(anna.said.at(-1)?.said).toEqual({ from: "", words: "thank you" });

    expect(speak("r1", a, "   ", 1500)).toBe("bad");
    expect(speak("r1", a, 7, 1500)).toBe("bad");
    expect(speak("r1", "no-such-seat", "hello", 1500)).toBe("none");
    expect(speak("r9", a, "hello", 1500)).toBe("none");
    expect(speak("r1", a, "x".repeat(900), 1600)).toBe("ok");
    expect(ben.said.at(-1)?.said.words).toHaveLength(200);

    // somebody who comes later hears nothing of it: it was said, not written down
    const late = ear();
    listen("r1", late.hears, gone.signal, 1700);
    expect(late.said).toEqual([]);
    expect(JSON.stringify(tell("r1", 1800))).not.toContain("thank you");
    gone.abort();
  });

  it("take a typed line as one line of plain text", () => {
    expect(oneLine("  a\tb\n\nc  ", 40)).toBe("a b c");
    expect(oneLine("x\u0000y\u202ez\u2028w", 40)).toBe("x y z w");
    expect(oneLine("👩‍👧 Zoë مرحبا", 40)).toBe("👩‍👧 Zoë مرحبا"); // joined signs and other scripts stay whole
    expect(oneLine("🎶".repeat(50), 40)).toBe("🎶".repeat(40)); // counted in signs, never cut in half
    expect(oneLine(null, 40)).toBe("");
    expect(oneLine({ toString: () => "x" }, 40)).toBe("");
  });
});
