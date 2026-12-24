import { describe, expect, it } from "vitest";
import { find, groupOf, nearest, WORDS } from "./words.js";

describe("the fifty words", () => {
  it("has fifty, each once, each with a meaning and a place on the map", () => {
    expect(WORDS).toHaveLength(50);
    expect(new Set(WORDS.map((k) => k.w)).size).toBe(50);
    for (const k of WORDS) {
      expect(k.means.length).toBeGreaterThan(8);
      expect(Math.max(Math.abs(k.x), Math.abs(k.y))).toBeLessThanOrEqual(1);
    }
  });

  it("can reach every word with a finger on a small phone", () => {
    // the ring stops 30px short of the edge of a 360 x 230 map
    const reach = (v: number, side: number) => Math.max(-1 + 60 / side, Math.min(1 - 60 / side, v));
    const near = WORDS.filter((k) =>
      nearest(reach(k.x, 360), reach(k.y, 230), 5).some((n) => n.w === k.w),
    );
    expect(near).toHaveLength(50);
  });

  it("puts each side of the map with the right music", () => {
    expect(groupOf(-0.7, 0.8)).toBe("restless");
    expect(groupOf(-0.7, -0.8)).toBe("heavy");
    expect(groupOf(0.7, -0.8)).toBe("clear");
    expect(find("grieving")?.means).toMatch(/Love/);
  });
});
