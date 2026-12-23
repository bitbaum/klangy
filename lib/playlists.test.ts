import { describe, expect, it } from "vitest";
import { mergePlaylists, Playlists, type Playlist } from "./playlists";

const list = (id: string, ids: string[] = ["a"], name = id): Playlist => ({ id, name, ids });
const ids = (lists: Playlist[]) => lists.map((p) => `${p.id}:${p.name}:${p.ids.join("")}`);

describe("mergePlaylists", () => {
  it("a first device with lists and an empty server keeps them all", () => {
    expect(ids(mergePlaylists([], [list("x"), list("y")], []))).toEqual(["x:x:a", "y:y:a"]);
  });

  it("a new device gets what the others made, after its own", () => {
    expect(ids(mergePlaylists([], [list("mine")], [list("x"), list("y")]))).toEqual([
      "mine:mine:a",
      "x:x:a",
      "y:y:a",
    ]);
  });

  it("a change made elsewhere arrives; a change made here stays", () => {
    const base = [list("x"), list("y")];
    const merged = mergePlaylists(
      base,
      [list("x"), list("y", ["a", "b"])],
      [list("x", ["a"], "Evening"), list("y")],
    );
    expect(ids(merged)).toEqual(["x:Evening:a", "y:y:ab"]);
  });

  it("both changed the same list: this device wins", () => {
    const merged = mergePlaylists([list("x")], [list("x", ["b"])], [list("x", ["c"])]);
    expect(ids(merged)).toEqual(["x:x:b"]);
  });

  it("removed elsewhere and untouched here: gone. Removed here and untouched there: gone", () => {
    const base = [list("x"), list("y")];
    expect(ids(mergePlaylists(base, [list("x"), list("y")], [list("y")]))).toEqual(["y:y:a"]);
    expect(ids(mergePlaylists(base, [list("y")], [list("x"), list("y")]))).toEqual(["y:y:a"]);
  });

  it("removed on one side but changed on the other: the work is kept", () => {
    const base = [list("x")];
    expect(ids(mergePlaylists(base, [list("x", ["a", "b"])], []))).toEqual(["x:x:ab"]);
    expect(ids(mergePlaylists(base, [], [list("x", ["a", "b"])]))).toEqual(["x:x:ab"]);
  });

  it("merging again with the result as the base changes nothing", () => {
    const merged = mergePlaylists(
      [list("x")],
      [list("x"), list("n")],
      [list("x", ["z"]), list("m")],
    );
    expect(ids(mergePlaylists(merged, merged, merged))).toEqual(ids(merged));
  });
});

describe("Playlists", () => {
  it("takes what the player keeps and refuses what it never writes", () => {
    expect(
      Playlists.safeParse([{ id: "x", name: "Night", ids: ["a"], made: "2026-12-23" }]).success,
    ).toBe(true);
    expect(Playlists.safeParse([{ id: "x", name: "Night", ids: [1] }]).success).toBe(false);
    expect(Playlists.safeParse([{ id: "", name: "Night", ids: [] }]).success).toBe(false);
    expect(Playlists.safeParse({}).success).toBe(false);
  });
});
