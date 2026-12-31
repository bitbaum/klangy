/**
 * Rooms: people who listen to the same music at the same moment.
 *
 * A room is what its listeners agree on (which pieces, which of them plays,
 * from where, since when: soundkit's `Room`) under a name nobody can guess,
 * which is in the link they share. The server keeps the newest of it, stamps it
 * with its own clock, and tells everybody who listens the moment it changes.
 * Where the music is, every listener works out alone (soundkit's
 * `whereabouts`), so nothing is sent while a room simply plays.
 *
 * Rooms are kept in memory and nowhere else. After a restart the listeners come
 * back by themselves, find the room empty, and the first of them puts back what
 * it knew: every one of them holds the whole of it.
 *
 * Who listens may give a name and say a few words to the others. A name lasts
 * as long as its listener is here; words are passed on to who is here at that
 * moment and are kept nowhere. Nothing of it is logged, and no address.
 */
import { cleanRoom, type Room } from "@bitbaum/soundkit";

/** A room's name: made in the browser from random bytes, so long that it cannot be guessed. */
export const ROOM_NAME = /^[a-z0-9]{16,32}$/;
/** So many rooms at once, and so many listeners in one. */
export const ROOMS = 2000;
export const LISTENERS = 60;
/** A room nobody listened in or touched for so long is forgotten. */
export const FORGOTTEN_AFTER = 12 * 60 * 60_000;
/** So often a line goes to every listener, so that nothing between closes a quiet connection. */
export const BEAT = 25_000;
/**
 * A listener says when what they did was true, by the clock they set from the
 * server's. It is believed as far back as this, since a press can be this long
 * on its way; never ahead of the server's own clock.
 */
export const ON_ITS_WAY = 10_000;
/** The most a name, and what somebody says, may be: in characters. */
export const NAME_LONG = 40;
export const WORDS_LONG = 200;
/** So many names are told; the number says how many are here beyond them. */
const NAMES = 12;

/**
 * Text somebody typed, as one line: nothing that cannot be seen or that turns
 * the writing around, no runs of space, and not longer than `most`.
 */
export function oneLine(value: unknown, most: number): string {
  if (typeof value !== "string") return "";
  const plain = value
    .replace(/[\p{Cc}\p{Zl}\p{Zp}\u202a-\u202e\u2066-\u2069\ufeff]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  return [...plain].slice(0, most).join("").trim();
}

/**
 * What a listener is told: the room (null where there is none yet), which
 * change it is and who made it (empty: somebody without a name), how many are
 * here and the names of those who gave one, and the clock.
 */
export type Told = {
  room: Room | null;
  rev: number;
  by: string;
  here: number;
  names: string[];
  now: number;
};
/** What somebody said to the room: passed on, never kept. */
export type Said = { said: { from: string; words: string }; now: number };

type Hears = (line: Told | Said) => void;
/** A listener's place: known by a name only the server and that listener have. */
type Seat = { hears: Hears; name: string };
type Kept = {
  room: Room | null;
  rev: number;
  by: string;
  touched: number;
  seats: Map<string, Seat>;
};

// One process serves every route, but a bundler may give each route its own copy of this file.
const shelf = globalThis as typeof globalThis & { __rooms?: Map<string, Kept> };
const rooms = (shelf.__rooms ??= new Map<string, Kept>());

const told = (kept: Kept | undefined, now: number): Told => ({
  room: kept?.room ?? null,
  rev: kept?.rev ?? 0,
  by: kept?.by ?? "",
  here: kept?.seats.size ?? 0,
  names: kept
    ? [...kept.seats.values()]
        .map((seat) => seat.name)
        .filter(Boolean)
        .slice(0, NAMES)
    : [],
  now,
});

function forget(now: number) {
  for (const [name, kept] of rooms)
    if (!kept.seats.size && now - kept.touched > FORGOTTEN_AFTER) rooms.delete(name);
}

/** The room under `name`, made where there is room for one more; null where there is not. */
function keep(name: string, now: number): Kept | null {
  let kept = rooms.get(name);
  if (kept) return kept;
  if (rooms.size >= ROOMS) forget(now);
  if (rooms.size >= ROOMS) return null;
  kept = { room: null, rev: 0, by: "", touched: now, seats: new Map() };
  rooms.set(name, kept);
  return kept;
}

/** Since when what was sent is true: the moment its listener names, where that can be believed. */
function sinceOf(value: unknown, now: number): number {
  const named = (value as { since?: unknown } | null)?.since;
  if (typeof named !== "number" || !Number.isFinite(named)) return now;
  return Math.min(now, Math.max(now - ON_ITS_WAY, named));
}

const say = (kept: Kept, now: number) => {
  const line = told(kept, now);
  for (const seat of kept.seats.values()) seat.hears(line);
};

/** What the room is now. */
export const tell = (name: string, now = Date.now()): Told => told(rooms.get(name), now);

/**
 * One listener did something: what they sent is the room from the moment they
 * did it (`since`, where it can be believed: see ON_ITS_WAY), else from now, by
 * the server's clock. `seat` says which of them, where they listen. "bad": it is
 * not a room. "full": there are too many rooms.
 */
export function put(
  name: string,
  value: unknown,
  now = Date.now(),
  seat = "",
): Told | "bad" | "full" {
  const clean = cleanRoom(value);
  if (!clean) return "bad";
  const kept = keep(name, now);
  if (!kept) return "full";
  kept.room = { ...clean, since: sinceOf(value, now) };
  kept.rev++;
  kept.by = kept.seats.get(seat)?.name ?? "";
  kept.touched = now;
  say(kept, now);
  return told(kept, now);
}

/**
 * Listens in a room until `gone` says the listener has left: what `hears` is
 * given first is the room as it is, then every change and what is said. Gives
 * the listener's seat, or "full" where the room, or the house, has no place
 * left.
 */
export function listen(
  name: string,
  hears: Hears,
  gone: AbortSignal,
  now = Date.now(),
): { seat: string } | "full" {
  const kept = keep(name, now);
  if (!kept || kept.seats.size >= LISTENERS) return "full";
  const seat = crypto.randomUUID();
  kept.seats.set(seat, { hears, name: "" });
  kept.touched = now;
  say(kept, now); // the others see that somebody came, and the newcomer hears the room
  gone.addEventListener(
    "abort",
    () => {
      const at = Date.now();
      kept.seats.delete(seat);
      kept.touched = at;
      // a room nobody ever put music in was only somebody waiting at a door
      if (!kept.seats.size && !kept.room) rooms.delete(name);
      else say(kept, at);
    },
    { once: true },
  );
  return { seat };
}

/** The listener on `seat` says what they are called (nothing: no name any more). False: nobody sits there. */
export function called(name: string, seat: string, who: unknown, now = Date.now()): boolean {
  const kept = rooms.get(name);
  const place = kept?.seats.get(seat);
  if (!kept || !place) return false;
  const next = oneLine(who, NAME_LONG);
  if (next === place.name) return true;
  place.name = next;
  say(kept, now);
  return true;
}

/**
 * The listener on `seat` says something: the others who are here hear it, and
 * it is kept nowhere. "none": nobody sits there. "bad": nothing was said.
 */
export function speak(
  name: string,
  seat: string,
  value: unknown,
  now = Date.now(),
): "ok" | "bad" | "none" {
  const kept = rooms.get(name);
  const place = kept?.seats.get(seat);
  if (!kept || !place) return "none";
  const words = oneLine(value, WORDS_LONG);
  if (!words) return "bad";
  kept.touched = now;
  const line: Said = { said: { from: place.name, words }, now };
  for (const [other, { hears }] of kept.seats) if (other !== seat) hears(line);
  return "ok";
}

/** The same as a stream of server-sent events: one line of JSON for each thing told. */
export function stream(name: string, gone: AbortSignal): ReadableStream<Uint8Array> | "full" {
  const text = new TextEncoder();
  const left = new AbortController();
  const leave = () => left.abort();
  let to!: ReadableStreamDefaultController<Uint8Array>;
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      to = controller; // called at once, so it is there for everything below
    },
    cancel: leave,
  });
  const send = (line: string) => {
    try {
      to.enqueue(text.encode(line));
    } catch {
      leave(); // the listener is gone, and the stream with them
    }
  };
  // What is said goes under a name of its own, so a page that knows nothing of it does not take it for a room.
  const heard = listen(
    name,
    (line) => send(`${"said" in line ? "event: said\n" : ""}data: ${JSON.stringify(line)}\n\n`),
    left.signal,
  );
  if (heard === "full") {
    to.close();
    return "full";
  }
  send(`event: seat\ndata: ${JSON.stringify(heard.seat)}\n\n`);
  const beat = setInterval(() => send(": still here\n\n"), BEAT);
  left.signal.addEventListener(
    "abort",
    () => {
      clearInterval(beat);
      try {
        to.close();
      } catch {
        // closed already: the listener went first
      }
    },
    { once: true },
  );
  gone.addEventListener("abort", leave, { once: true });
  if (gone.aborted) leave();
  return body;
}

/** For tests: how many rooms are kept, and a way to forget all of them. */
export const kept = () => rooms.size;
export const forgetAll = () => rooms.clear();
