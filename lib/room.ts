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
 *
 * A room may be opened to everyone (a street session): whoever made it names the
 * place in their own words, and from then on the room is listed for anybody
 * (/api/rooms) for as long as they are in it. Whoever listens may wish for a
 * piece and back another's wish; the host may keep the changing of the music to
 * themselves. No position is ever asked of a device.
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
/** The most a place's name may be. */
export const PLACE_LONG = 60;
/** So many pieces may be wished for at once, and so many by one listener. */
export const WISHES = 20;
export const WISHES_EACH = 5;
/** So many open rooms are listed. */
export const LISTED = 12;
/** The secret by which a host is known again: made in their browser. */
const HOST_KEY = /^[a-z0-9]{32}$/;
const PIECE = /^[a-z0-9][a-z0-9-]{0,79}$/;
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
  /** Where it is, if it is open to everyone; `ask`: only the host changes the music. */
  open: Open | null;
  /** What is wished for, the most wanted first. */
  wishes: Wish[];
  now: number;
};
export type Open = { place: string; ask: boolean };
export type Wish = { id: string; votes: number };
/** An open room, as it is listed for anybody. */
export type Listed = { name: string; place: string; here: number; room: Room };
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
  open: Open | null;
  host: { key: string; seat: string } | null;
  /** Each wished piece and the seats that want it, in the order first wished. */
  wishes: Map<string, Set<string>>;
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
  // a host who is gone holds the music back from nobody
  open: kept?.open ? { place: kept.open.place, ask: hostOnly(kept) } : null,
  // sorting is stable: of two wanted as much, the one wished first stays first
  wishes: kept
    ? [...kept.wishes]
        .map(([id, who]) => ({ id, votes: who.size }))
        .sort((a, b) => b.votes - a.votes)
    : [],
  now,
});

/** Only the host changes the music: where they asked for that, and while they are here. */
const hostOnly = (kept: Kept) => !!(kept.open?.ask && kept.host && kept.seats.has(kept.host.seat));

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
  kept = {
    room: null,
    rev: 0,
    by: "",
    touched: now,
    seats: new Map(),
    open: null,
    host: null,
    wishes: new Map(),
  };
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
 * not a room. "full": there are too many rooms. "hosted": only the host changes
 * the music here.
 */
export function put(
  name: string,
  value: unknown,
  now = Date.now(),
  seat = "",
): Told | "bad" | "full" | "hosted" {
  const clean = cleanRoom(value);
  if (!clean) return "bad";
  const kept = keep(name, now);
  if (!kept) return "full";
  if (hostOnly(kept) && kept.host?.seat !== seat) return "hosted";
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

/**
 * The listener on `seat` opens the room to everyone, or closes it (`value`
 * null). Whoever does so first is its host, and is known again by `key`.
 */
export function open(
  name: string,
  seat: string,
  key: string,
  value: unknown,
  now = Date.now(),
): "ok" | "bad" | "none" | "hosted" {
  const kept = rooms.get(name);
  if (!kept || !kept.seats.has(seat)) return "none";
  if (!HOST_KEY.test(key)) return "bad";
  if (kept.host && kept.host.key !== key) return "hosted";
  let next: Open | null = null;
  if (value !== null) {
    const sent = value as { place?: unknown; ask?: unknown } | undefined;
    const place = oneLine(sent?.place, PLACE_LONG);
    if (!place) return "bad";
    next = { place, ask: sent?.ask === true };
  }
  kept.host = { key, seat };
  kept.open = next;
  kept.touched = now;
  say(kept, now);
  return "ok";
}

/** The listener on `seat` wishes for a piece, or, having wished for it, takes that back. */
export function wish(
  name: string,
  seat: string,
  id: unknown,
  now = Date.now(),
): "ok" | "bad" | "none" | "full" {
  const kept = rooms.get(name);
  if (!kept || !kept.seats.has(seat)) return "none";
  if (typeof id !== "string" || !PIECE.test(id)) return "bad";
  const who = kept.wishes.get(id);
  if (who?.has(seat)) {
    who.delete(seat);
    if (!who.size) kept.wishes.delete(id);
  } else {
    let mine = 0;
    for (const others of kept.wishes.values()) if (others.has(seat)) mine++;
    if (mine >= WISHES_EACH || (!who && kept.wishes.size >= WISHES)) return "full";
    if (who) who.add(seat);
    else kept.wishes.set(id, new Set([seat]));
  }
  kept.touched = now;
  say(kept, now);
  return "ok";
}

/** A wish has been put on, so it is a wish no more. Where only the host changes the music, only they say so. */
export function granted(
  name: string,
  seat: string,
  id: unknown,
  now = Date.now(),
): "ok" | "none" | "hosted" {
  const kept = rooms.get(name);
  if (!kept || !kept.seats.has(seat)) return "none";
  if (hostOnly(kept) && kept.host?.seat !== seat) return "hosted";
  if (typeof id === "string" && kept.wishes.delete(id)) say(kept, now);
  return "ok";
}

/** The open rooms whose host is in them, the fullest first. */
export function listed(): Listed[] {
  const out: Listed[] = [];
  for (const [name, kept] of rooms)
    if (kept.open && kept.room && kept.host && kept.seats.has(kept.host.seat))
      out.push({ name, place: kept.open.place, here: kept.seats.size, room: kept.room });
  return out.sort((a, b) => b.here - a.here).slice(0, LISTED);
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
