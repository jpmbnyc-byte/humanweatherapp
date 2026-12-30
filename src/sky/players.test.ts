import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PLAYERS, introduce, programme } from "./players.js";
// @ts-expect-error plain JavaScript
import { TONES as tones } from "./tones.js";

const TONES: [string, string, number, number, string][] = tones;

const rooms = ["first", "high", "lamp", "night"] as const;
const words = ["heavy", "restless", "clear"] as const;
const all = rooms.flatMap((r) => PLAYERS[r]);

describe("the twelve places", () => {
  it("has one piece for every hour and weather", () => {
    for (const r of rooms) expect(PLAYERS[r].map((q) => q.w).sort()).toEqual([...words].sort());
    expect(new Set(all.map((q) => q.src)).size).toBe(12);
  });
  it("streams files every phone can play", () => {
    for (const q of all)
      expect(q.src).toMatch(/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/\S+\.mp3$/);
  });
  it("introduces each piece and tone the way a person would, with no promises", () => {
    for (const x of [...all.map(introduce), ...TONES.map((t) => t[4])]) {
      expect(x.length).toBeLessThan(240);
      expect(x).not.toMatch(/heal|nervous|somatic|regulat|calm|relax|soothe|therap|frequenc|—/i);
    }
  });
  it.each(rooms.flatMap((r) => words.flatMap((w) => [10, 20, 40].map((m) => [r, w, m] as const))))(
    "%s, %s, %i minutes",
    (r, w, m) => {
      const q = programme(r, w, m);
      expect(q[0]).toMatchObject({ w, room: r });
      expect(Math.abs(q.reduce((n, x) => n + x.s, 0) / 60 - m)).toBeLessThan(4.1);
      q.slice(1).forEach((x, i) => expect(x.src).not.toBe(q[i].src));
      if (r === "night") expect(q.every((x) => x.room === "night")).toBe(true);
    },
  );
});

describe("a piece that will not play", () => {
  type Sound = {
    listen(f: (what: string) => void): void;
    sing(...a: unknown[]): Promise<void>;
    song(): { title: string };
    left(): number;
    kind(): string;
    room(): string;
  };
  let el: Record<string, () => void> & { src: string }, SOUND: Sound, heard: string[];
  beforeEach(async () => {
    vi.resetModules();
    vi.useFakeTimers();
    heard = [];
    const fake = {
      currentTime: 0,
      paused: true,
      setAttribute() {},
      removeAttribute() {},
      load() {},
      pause() {
        fake.paused = true;
      },
      play() {
        fake.paused = false;
        return Promise.resolve();
      },
    };
    el = fake as never;
    vi.stubGlobal("Audio", function () {
      return fake;
    });
    // @ts-expect-error plain JavaScript
    ({ SOUND } = await import("./sound.js"));
    SOUND.listen((w: string) => heard.push(w));
    SOUND.sing("lamp", programme("lamp", "heavy", 20), "heavy", 20, { lamp: "Lamplight" });
  });
  it("is passed over, and the count starts again once one plays", () => {
    el.onerror();
    expect(SOUND.song().title).toBe(programme("lamp", "heavy", 20)[1].title);
    el.onplaying();
    el.onerror();
    expect(SOUND.kind()).toBe("song");
  });
  it("gives way to the room's own music after two", () => {
    el.onerror();
    el.onerror();
    expect([SOUND.kind(), SOUND.room(), el.src]).toEqual(["room", "lamp", "/music/lamp-heavy.mp3"]);
    expect(heard).toContain("lost");
  });
  it("does not wait for ever, and leaves a paused piece alone", () => {
    el.onplaying();
    el.onpause();
    vi.advanceTimersByTime(60_000);
    expect(SOUND.song().title).toBe("Core ’ngrato");
    el.onwaiting();
    vi.advanceTimersByTime(12_500);
    expect(SOUND.song().title).toBe(programme("lamp", "heavy", 20)[1].title);
  });
  it("lets the host speak first, with the room and the time still the music's", async () => {
    const [a, b] = programme("lamp", "heavy", 20);
    const said: string[] = [];
    const say = (n: string) => () => (said.push(n), Promise.resolve(`blob:${n}`));
    SOUND.sing("lamp", [{ ...a, say: say("a") }, { ...b, say: say("b") }], "heavy", 20, {});
    await vi.advanceTimersByTimeAsync(0);
    expect([el.src, SOUND.song().title, SOUND.room()]).toEqual(["blob:a", a.title, "lamp"]);
    expect(SOUND.left()).toBe((a.s + b.s) * 1000);
    el.onended();
    expect(el.src).toBe(a.src);
    // the next line is fetched while this piece plays
    expect(said).toEqual(["a", "b"]);
    el.onended();
    await vi.advanceTimersByTimeAsync(0);
    expect([el.src, SOUND.song().title]).toEqual(["blob:b", b.title]);
  });
  it("goes straight to the music when the host cannot be had, and does not count it", async () => {
    const [a, b] = programme("lamp", "heavy", 20);
    SOUND.sing("lamp", [{ ...a, say: () => Promise.resolve(null) }, b], "heavy", 20, {});
    await vi.advanceTimersByTimeAsync(0);
    expect(el.src).toBe(a.src);
    el.onerror();
    expect([SOUND.kind(), el.src]).toEqual(["song", b.src]);
    // a line that is slow is left behind when the few seconds of quiet run out
    let late = (_: string) => {};
    SOUND.sing("lamp", [{ ...a, say: () => new Promise((r) => (late = r)) }, b], "heavy", 40, {});
    expect(el.src).toMatch(/^blob:/);
    el.onended();
    late("blob:late");
    await vi.advanceTimersByTimeAsync(0);
    expect(el.src).toBe(a.src);
  });
  it("keeps its own music ready", () =>
    expect(readFileSync("src/sky/sound.js", "utf8")).toContain("instead = pieces("));
});
