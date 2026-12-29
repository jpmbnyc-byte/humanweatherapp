// @ts-nocheck
import { beforeEach, describe, expect, it, vi } from "vitest";
import { VOICES, from, session } from "./songs.js";

const rooms = Object.keys(VOICES);
const all = rooms.flatMap((r) => VOICES[r].songs);

describe("the songbook", () => {
  it("holds only recordings that are in the public domain", () => {
    for (const q of all) expect(q.year, q.title).toBeLessThanOrEqual(1925);
  });
  it("plays every song from the Internet Archive, once", () => {
    for (const q of all) expect(q.src).toMatch(/^https:\/\/archive\.org\/download\/[\w-]+\/[\w-]+\.mp3$/);
    expect(new Set(all.map((q) => q.src)).size).toBe(all.length);
  });
  it("says how many songs there are on the membership page", async () => {
    const { readFileSync } = await import("node:fs");
    expect(all.length).toBe(41);
    expect(readFileSync("src/sky/engine.js", "utf8")).toContain("a songbook of forty-one");
  });
  it("leaves the night room without a voice", () => expect(VOICES.night).toBeUndefined());

  const runs = rooms.flatMap((r) =>
    ["heavy", "restless", "clear"].flatMap((w) => [10, 20, 40].map((m) => [r, w, m])),
  );
  it.each(runs)("%s, %s, %i minutes: starts there, ends clear, no repeats", (r, w, m) => {
    const q = session(r, w, m);
    expect(q[0].w).toBe(w);
    expect(q[q.length - 1].w).toBe("clear");
    expect(new Set(q).size).toBe(q.length);
    expect(Math.abs(q.reduce((n, x) => n + x.s, 0) / 60 - m)).toBeLessThan(2.6);
  });
  it("starts from the song that was picked", () => {
    expect(from("lamp", 8, 10)[0].title).toBe("Largo");
    expect(new Set(from("lamp", 8, 40)).size).toBe(from("lamp", 8, 40).length);
  });
});

describe("a song that will not play", () => {
  let el, SOUND, heard;
  beforeEach(async () => {
    vi.resetModules();
    vi.useFakeTimers();
    heard = [];
    vi.stubGlobal(
      "Audio",
      class {
        constructor() {
          el = this;
          this.currentTime = 0;
          this.paused = true;
        }
        setAttribute() {}
        removeAttribute() {}
        load() {}
        pause() {
          this.paused = true;
        }
        play() {
          this.paused = false;
          return Promise.resolve();
        }
      },
    );
    ({ SOUND } = await import("./sound.js"));
    SOUND.listen((w) => heard.push(w));
    SOUND.sing("lamp", session("lamp", "heavy", 20), "heavy", 20, { lamp: "Lamplight" });
  });
  it("is passed over, and the count starts again once one plays", () => {
    el.onerror();
    expect(SOUND.song().title).toBe("E lucevan le stelle");
    el.onplaying();
    el.onerror();
    expect(SOUND.kind()).toBe("song");
  });
  it("gives way to the room's own music after two", () => {
    el.onerror();
    el.onerror();
    expect(SOUND.kind()).toBe("room");
    expect(SOUND.room()).toBe("lamp");
    expect(el.src).toBe("/music/lamp-heavy.mp3");
    expect(heard).toContain("lost");
  });
  it("does not wait for ever", () => {
    vi.advanceTimersByTime(12_500);
    expect(SOUND.song().title).toBe("E lucevan le stelle");
    vi.advanceTimersByTime(12_500);
    expect(SOUND.kind()).toBe("room");
  });
  it("leaves a paused song alone", () => {
    el.onplaying();
    el.onpause();
    vi.advanceTimersByTime(60_000);
    expect(SOUND.song().title).toBe("Una furtiva lagrima");
  });
});
