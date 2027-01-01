import { afterEach, describe, expect, it } from "vitest";
import { forgetAll, granted, listed, listen, open, put, tell, wish, WISHES_EACH } from "@/lib/room";

const NAME = "abcdefghij0123456789";
const KEY = "a".repeat(32); // made here, opens nothing
const room = { ids: ["satie-gymnopedie-1"], at: 0, from: 0, playing: true };
const join = () => {
  const gone = new AbortController();
  const heard = listen(NAME, () => {}, gone.signal);
  if (heard === "full") throw new Error("full");
  return { seat: heard.seat, leave: () => gone.abort() };
};

describe("a room open to everyone", () => {
  afterEach(() => forgetAll());

  it("is listed only once opened with a place, and only while its host is in it", () => {
    const host = join();
    put(NAME, room, Date.now(), host.seat);
    expect(listed()).toEqual([]);
    expect(open(NAME, host.seat, KEY, { place: "  " })).toBe("bad");
    expect(open(NAME, host.seat, "short", { place: "By the stairs" })).toBe("bad");
    expect(open(NAME, host.seat, KEY, { place: "By  the\nstairs" })).toBe("ok");
    expect(listed()).toMatchObject([{ name: NAME, place: "By the stairs", here: 1 }]);
    const guest = join();
    host.leave();
    expect(listed()).toEqual([]);
    guest.leave();
  });

  it("belongs to its host, who alone closes it", () => {
    const host = join();
    const guest = join();
    open(NAME, host.seat, KEY, { place: "Square" });
    expect(open(NAME, guest.seat, "f".repeat(32), null)).toBe("hosted");
    expect(open(NAME, host.seat, KEY, null)).toBe("ok");
    expect(tell(NAME).open).toBe(null);
  });

  it("lets only the host change the music where the host says so", () => {
    const host = join();
    const guest = join();
    put(NAME, room, Date.now(), host.seat);
    open(NAME, host.seat, KEY, { place: "Square", ask: true });
    expect(put(NAME, room, Date.now(), guest.seat)).toBe("hosted");
    expect(put(NAME, room, Date.now(), "")).toBe("hosted");
    expect(put(NAME, room, Date.now(), host.seat)).toMatchObject({ rev: 2 });
    wish(NAME, guest.seat, "bach-jesu-joy");
    expect(granted(NAME, guest.seat, "bach-jesu-joy")).toBe("hosted");
    expect(granted(NAME, host.seat, "bach-jesu-joy")).toBe("ok");
    expect(tell(NAME).wishes).toEqual([]);
    host.leave();
    expect(tell(NAME).open).toMatchObject({ ask: false });
    expect(put(NAME, room, Date.now(), guest.seat)).toMatchObject({ rev: 3 });
  });

  it("puts the most wanted wish first, takes a second press back, and rations wishes", () => {
    const a = join();
    const b = join();
    wish(NAME, a.seat, "one");
    wish(NAME, a.seat, "two");
    wish(NAME, b.seat, "two");
    expect(tell(NAME).wishes).toEqual([
      { id: "two", votes: 2 },
      { id: "one", votes: 1 },
    ]);
    wish(NAME, a.seat, "one");
    expect(tell(NAME).wishes).toEqual([{ id: "two", votes: 2 }]);
    for (let n = 1; n < WISHES_EACH; n++) expect(wish(NAME, a.seat, `p-${n}`)).toBe("ok");
    expect(wish(NAME, a.seat, "too-many")).toBe("full");
    expect(wish(NAME, a.seat, "own:file")).toBe("bad");
    expect(wish(NAME, "nobody", "one")).toBe("none");
  });
});
