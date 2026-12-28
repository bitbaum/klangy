import { readFileSync } from "node:fs";
import { mapMp3, packMp3, type Mp3Map } from "@bitbaum/soundkit";
import * as soundkit from "@bitbaum/soundkit";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * How a recording comes over the network (player/js/flow.js), on a pretend line
 * that is as slow as wanted and breaks where it is told to. Nobody hears a
 * request too many, so they are counted here: two thresholds that were the
 * wrong way round once asked for the same bytes twelve thousand times.
 */
type Span = [from: number, to: number];
type User = {
  span(rate: number, from: number, to: number): Span;
  want(list: Span[], due: number): void;
  has(span: Span): boolean;
  more(): Promise<void>;
  sound(ctx: unknown, from: number, to: number): Promise<Float32Array[]>;
  close(): void;
};
/** What the player knows of somebody's own files (player/js/own.js). */
type Own = { about(id: string): Promise<unknown>; file(id: string): Blob | undefined };
type Flow = {
  mapOf(id: string): Promise<Mp3Map | null>;
  open(id: string, map: Mp3Map): User;
  whole(id: string): Promise<ArrayBuffer>;
  ahead(id: string, from?: number, seconds?: number): Promise<void>;
};

const RATE = 44100;
const EACH = 1152;
const FRAME = 417; // bytes, at 128 kbit/s

const file = (name: string) => readFileSync(new URL(`../player/${name}`, import.meta.url), "utf8");
/** What was heard in some recording: any will do. */
const HEARD = JSON.parse(file("data/heard/satie-gymnopedie-1.json")) as object;

/** An MP3 of so many seconds. Each frame says which one it is, and that is all it says. */
function recording(seconds: number): Uint8Array {
  const n = Math.ceil((seconds * RATE) / EACH);
  const bytes = new Uint8Array(n * FRAME);
  const view = new DataView(bytes.buffer);
  for (let k = 0; k < n; k++) {
    view.setUint32(k * FRAME, 0xfffb9000);
    view.setUint32(k * FRAME + 4, k);
  }
  return bytes;
}
/** The sample at a place is what only that place decides. */
const sample = (at: number) => Math.sin(at * 0.37);
/** What a browser makes of a file. `late`: one that is so many samples off where a file does not begin at the beginning. */
const ears = (late = 0) => ({
  sampleRate: RATE,
  decodeAudioData: async (file: ArrayBuffer) => {
    const view = new DataView(file);
    const out = new Float32Array((file.byteLength / FRAME) * EACH);
    const first = view.getUint32(4) * EACH;
    for (let k = 0; k < out.length; k++) out[k] = sample(first + k - (first ? late : 0));
    return { numberOfChannels: 2, getChannelData: () => out };
  },
});

type Line = {
  /** Bytes a second, for everything together, and milliseconds until an answer begins. */
  speed?: number;
  wait?: number;
  /** An answer breaks off after so many bytes. */
  breaks?: number;
  /** A server that sends all of a file whatever was asked for. */
  whole?: boolean;
  thrifty?: boolean;
};
/** The player's own file, on that line. `asked` is every request for a recording. */
function start(
  files: Record<string, Uint8Array>,
  line: Line = {},
  maps = files,
  mine: Record<string, Blob> = {},
) {
  const { speed = 400_000, wait = 80, breaks = Infinity, whole = false } = line;
  const asked: { id: string; from: number; to: number }[] = [];
  let free = 0;
  const fetch = (url: URL, o: RequestInit = {}) =>
    new Promise<Response>((ok, fail) => {
      const id = /([^/]+)\.(?:mp3|json)$/.exec(url.pathname)?.[1] as string;
      if (url.pathname.endsWith(".json")) {
        const of = maps[id];
        const map = of && mapMp3(of);
        const heard = { ...HEARD, mp3: map ? packMp3(map) : undefined };
        return ok(of ? new Response(JSON.stringify(heard)) : new Response("", { status: 404 }));
      }
      const song = files[id];
      const range = /bytes=(\d+)-(\d+)/.exec(new Headers(o.headers).get("range") ?? "");
      const [from, to] = range ? [Number(range[1]), Number(range[2]) + 1] : [0, song?.length ?? 0];
      asked.push({ id, from, to });
      if (asked.length > 500) return; // a storm: it gets no more answers, so that the test comes to its end
      const over = () => new DOMException("given up", "AbortError");
      if (o.signal?.aborted) return fail(over());
      let off = false;
      o.signal?.addEventListener("abort", () => {
        off = true;
        fail(over());
      });
      setTimeout(() => {
        if (off) return;
        if (!song) return ok(new Response("", { status: 404 }));
        const part = range && !whole ? song.subarray(from, to) : song;
        let at = 0;
        const body = new ReadableStream<Uint8Array>({
          start(c) {
            o.signal?.addEventListener("abort", () => c.error(over()));
            const next = () => {
              if (off) return;
              if (at >= part.length) return c.close();
              if (at >= breaks) return c.error(new TypeError("network error"));
              const some = part.subarray(at, at + 8192);
              const now = performance.now();
              free = Math.max(now, free) + (1000 * some.length) / speed;
              setTimeout(() => {
                if (off) return;
                c.enqueue(some);
                at += some.length;
                next();
              }, free - now);
            };
            next();
          },
        });
        const headers = { "content-length": `${part.length}` };
        const said = { ...headers, "content-range": `bytes ${from}-${to - 1}/${song.length}` };
        ok(new Response(body, range && !whole ? { status: 206, headers: said } : { headers }));
      }, wait);
    });
  const window: {
    KlangyFlow?: (o: { signal: AbortSignal; sk: typeof soundkit; own: Own }) => Flow;
  } = {};
  const page = { baseURI: "https://klangy.example/" };
  const navigator = { onLine: true, connection: { saveData: !!line.thrifty } };
  const code = new Function("window", "document", "navigator", "fetch", file("js/flow.js"));
  code(window, page, navigator, fetch);
  const leave = new AbortController();
  const own: Own = { about: async () => null, file: (id) => mine[id] };
  const flow = window.KlangyFlow?.({ signal: leave.signal, sk: soundkit, own }) as Flow;
  return { flow, asked, leave: () => leave.abort() };
}

/** Seconds until something is so, on the pretend clock. */
async function until(so: () => boolean, most = 120): Promise<number> {
  const from = performance.now();
  while (!so() && performance.now() - from < 1000 * most) await vi.advanceTimersByTimeAsync(20);
  return (performance.now() - from) / 1000;
}
/** Somebody who plays it: whenever more is here, they say again what they need, as the records in Mix do. */
async function plays(u: User, list: Span[], due: number) {
  while (list.some((span) => !u.has(span))) {
    u.want(list, due);
    await u.more();
  }
}
const mapOf = (file: Uint8Array) => mapMp3(file) as Mp3Map;
const same = (is: Float32Array | undefined, from: number) =>
  !!is?.length && is.every((v, k) => Math.abs(v - sample(from + k)) < 1e-6);

vi.setConfig({ testTimeout: 30_000 }); // the clock is a pretend one, but a busy computer takes its time with it
beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe("a recording on its way", () => {
  const song = recording(200); // 3.2 MB: eight seconds on this line

  it("is heard from the first seconds that are here, and from the middle as soon", async () => {
    const { flow, asked } = start({ song });
    const u = flow.open("song", mapOf(song));
    const middle: Span = u.span(RATE, 100 * RATE, 103 * RATE);
    u.want([middle, [0, song.length]], 0);
    expect(await until(() => u.has(middle))).toBeLessThan(0.4);
    const [left, right] = await u.sound(ears(), 100 * RATE, 103 * RATE);
    expect(same(left, 100 * RATE) && same(right, 100 * RATE)).toBe(true);
    expect(await until(() => u.has([0, song.length]))).toBeLessThan(8.5);
    expect(asked.length).toBeLessThan(5);
    expect(asked.reduce((n, a) => n + a.to - a.from, 0)).toBeLessThan(1.2 * song.length + 2e5);
    expect(same((await u.sound(ears(), 180 * RATE, 200 * RATE))[0], 180 * RATE)).toBe(true);
  });

  it("is read from this device where it is somebody's own, and asked of nobody", async () => {
    const id = "own:1";
    const { flow, asked } = start({}, {}, {}, { [id]: new Blob([song.slice()]) });
    const u = flow.open(id, mapOf(song));
    u.want([[0, song.length]], 0);
    vi.useRealTimers(); // a file is read by the machine itself, which no pretend clock moves on
    await vi.waitFor(() => expect(u.has([0, song.length])).toBe(true), 5000);
    expect(same((await u.sound(ears(), 100 * RATE, 103 * RATE))[0], 100 * RATE)).toBe(true);
    expect(new Uint8Array(await flow.whole(id))).toEqual(song);
    expect(asked).toEqual([]);
  });

  it("lets one that is wanted sooner go first, and asks for nothing twice", async () => {
    for (const due of [0, 3, 6, 9, 11.9, 12.1, 14, 16, 18, 19.9, 20.1, 30, 1000]) {
      const next = recording(180);
      const { flow, asked } = start({ song, next }, { speed: 150_000 });
      const on = flow.open("song", mapOf(song));
      const first = plays(on, [[0, song.length]], due);
      await vi.advanceTimersByTimeAsync(1500);
      const comes = flow.open("next", mapOf(next));
      const start3 = comes.span(RATE, 0, 3 * RATE);
      const second = plays(comes, [start3], 0);
      const took = await until(() => comes.has(start3));
      // one that is nearly out of sound shares the line; one that has enough leaves it
      expect(took, `with ${due} s in hand`).toBeLessThan(due > 20 ? 0.8 : 1.5);
      expect(asked.length, `requests with ${due} s in hand`).toBeLessThan(6);
      const rest = plays(comes, [[0, next.length]], 16);
      await until(() => comes.has([0, next.length]) && on.has([0, song.length]));
      await Promise.all([first, second, rest]);
      expect(asked.length, `requests with ${due} s in hand, in all`).toBeLessThan(12);
    }
  });

  it("is asked for by many at once, and comes once", async () => {
    const { flow, asked } = start({ song });
    const all = Array.from({ length: 6 }, () => flow.open("song", mapOf(song)));
    const spans = all.map((u, k) => u.span(RATE, 20 * k * RATE, (20 * k + 5) * RATE));
    const played = all.map((u, k) => plays(u, [spans[k] as Span], k));
    await until(() => all.every((u, k) => u.has(spans[k] as Span)));
    await Promise.all(played);
    expect(asked.length).toBeLessThan(8);
    expect(asked.reduce((n, a) => n + a.to - a.from, 0)).toBeLessThan(0.4 * song.length);
    all.forEach((u) => u.close());
    await vi.advanceTimersByTimeAsync(5000);
    expect(asked.length).toBeLessThan(8);
  });

  it("comes over a line that breaks, with a pause before each new try", async () => {
    const { flow, asked } = start({ song }, { breaks: 300_000 });
    const u = flow.open("song", mapOf(song));
    u.want([[0, song.length]], 0);
    expect(await until(() => u.has([0, song.length]))).toBeLessThan(20);
    expect(asked.length).toBeLessThan(13);
  });

  it("says so where it does not come at all, after a while and a few tries", async () => {
    const none = start({}, {}, { song });
    const gone = none.flow.open("song", mapOf(song));
    gone.want([[0, song.length]], 0);
    const said = gone.more().catch((e: Error) => e.message);
    await vi.advanceTimersByTimeAsync(1000);
    expect(await said).toBe("gone");
    expect(none.asked.length).toBe(1);

    const dead = start({ song }, { breaks: 0 });
    const u = dead.flow.open("song", mapOf(song));
    u.want([[0, song.length]], 0);
    let last = "";
    const wait = (async () => {
      for (;;) await u.more();
    })().catch((e: Error) => void (last = e.message));
    await until(() => !!last);
    await wait;
    expect(last).toBe("gone");
    expect(dead.asked.length).toBe(8);
    // asked for anew, it is tried anew
    u.close();
    dead.flow.open("song", mapOf(song)).want([[0, song.length]], 0);
    await vi.advanceTimersByTimeAsync(100);
    expect(dead.asked.length).toBe(9);
  });

  it("notices that the server has another file than the one that was listened to", async () => {
    const { flow } = start({ song: recording(150) }, {}, { song });
    const u = flow.open("song", mapOf(song));
    u.want([[0, 50_000]], 0);
    const said = u.more().catch((e: Error) => e.message);
    await vi.advanceTimersByTimeAsync(500);
    expect(await said).toBe("other");
    expect(await flow.mapOf("song")).toBe(null);
  });

  it("takes all of a file from a server that knows no parts", async () => {
    const { flow, asked } = start({ song }, { whole: true });
    const u = flow.open("song", mapOf(song));
    const end = u.span(RATE, 190 * RATE, 195 * RATE);
    u.want([end, [0, song.length]], 0);
    expect(await until(() => u.has([0, song.length]))).toBeLessThan(8.5);
    expect(same((await u.sound(ears(), 190 * RATE, 195 * RATE))[0], 190 * RATE)).toBe(true);
    expect(asked.length).toBeLessThan(3);
  });

  it("goes back to whole files in a browser whose parts do not meet", async () => {
    const { flow } = start({ song });
    const u = flow.open("song", mapOf(song));
    u.want([[0, song.length]], 0);
    await until(() => u.has([0, song.length]));
    const odd = ears(40);
    await u.sound(odd, 0, 10 * RATE);
    await expect(u.sound(odd, 10 * RATE, 20 * RATE)).rejects.toThrow("joint song");
    expect(await flow.mapOf("song")).toBe(null);
    expect((await flow.whole("song")).byteLength).toBe(song.length);
  });

  it("is begun before it is asked for, once, and not where every byte is paid for", async () => {
    const { flow, asked } = start({ song });
    const both = Promise.all([flow.ahead("song"), flow.ahead("song")]);
    await vi.advanceTimersByTimeAsync(3000);
    await both;
    expect(asked.length).toBe(1);
    expect((asked[0]?.to ?? 0) - (asked[0]?.from ?? 0)).toBeLessThan(200_000);
    const { flow: thrifty, asked: none } = start({ song }, { thrifty: true });
    await thrifty.ahead("song");
    await vi.advanceTimersByTimeAsync(1000);
    expect(none.length).toBe(0);
  });

  it("asks for nothing more once the page is left", async () => {
    const { flow, asked, leave } = start({ song }, { breaks: 100_000 });
    flow.open("song", mapOf(song)).want([[0, song.length]], 0);
    await vi.advanceTimersByTimeAsync(700);
    leave();
    const n = asked.length;
    await vi.advanceTimersByTimeAsync(30_000);
    expect(asked.length).toBe(n);
  });
});
