import { existsSync, readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("the music", () => {
  const rooms = ["first", "high", "lamp", "night"];
  const words = ["heavy", "restless", "clear"];
  it.each(rooms.flatMap((r) => words.map((w) => `${r}-${w}`)))("%s is a finished file", (name) => {
    const path = `public/music/${name}.mp3`;
    expect(existsSync(path)).toBe(true);
    // 200 seconds at 96 kilobits, so the clock on the screen is right
    expect(statSync(path).size / 12000).toBeGreaterThan(199);
    expect(statSync(path).size / 12000).toBeLessThan(202);
  });
  it("never makes sound live, which an iPhone on silent would mute", () => {
    for (const f of ["sound.js", "rooms.js", "engine.js"])
      expect(readFileSync(`src/sky/${f}`, "utf8")).not.toMatch(/AudioContext/);
  });
});

describe("the earlier design", () => {
  it("is not reachable from the app", () => {
    for (const f of ["src/sky/SkyApp.tsx", "src/sky/engine.js", "src/sky/rooms.js"])
      expect(readFileSync(f, "utf8")).not.toMatch(/\/station|host\.earlier/);
    expect(readFileSync("src/routes/station.tsx", "utf8")).toContain("redirect");
  });
});
