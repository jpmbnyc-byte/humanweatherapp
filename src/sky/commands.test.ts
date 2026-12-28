import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { inWords, readForecast, weatherThere } from "../lib/there.server";
import { ofDay, READERS, SPOTS, way } from "./commands.js";
import { COMMANDS } from "./commandsdata.js";

describe("the commands", () => {
  it("has forty-eight, each with a place and a recording", () => {
    expect(COMMANDS.map((c) => c.n)).toEqual(Array.from({ length: 48 }, (_, i) => i + 1));
    for (const c of COMMANDS) {
      expect(SPOTS[c.at], c.name).toBeTruthy();
      expect(existsSync(`public/commands/${String(c.n).padStart(2, "0")}.mp3`)).toBe(true);
      // a time for every word, in order, starting right after the tap
      expect(c.w, c.name).toHaveLength(c.verse.split(" ").length);
      expect([...c.w, c.end]).toEqual([...c.w, c.end].sort((a, b) => a - b));
      expect(c.w[0]).toBeLessThan(0.6);
      expect(READERS[c.book], c.name).toBeTruthy();
    }
  });
  it("keeps to the house words", () => {
    const all = COMMANDS.map((c) => [c.name, c.hint, c.when, c.do].join(" ")).join(" ");
    expect(all).not.toMatch(/nervous|regulat|somatic|embod|heal|trauma|—|\bhold the breath/i);
  });
  it("gives a different one each day until all have come round", () => {
    const seen = Array.from({ length: 48 }, (_, i) => ofDay(2026, 12, 27 + i).n);
    expect(new Set(seen).size).toBe(48);
  });
  it("points the right way", () => {
    const w = way(40.6687, -74.1143, 31.778, 35.2354);
    expect(Math.round(w.miles / 10) * 10).toBe(5700);
    expect(w.turn).toBeGreaterThan(50);
    expect(w.turn).toBeLessThan(58);
  });
});

describe("the weather there", () => {
  it("reads the hour we are in", () => {
    const at = (time: string, t: number) => ({
      time,
      data: {
        instant: { details: { air_temperature: t, cloud_area_fraction: 90 } },
        next_1_hours: { summary: { symbol_code: "lightrain" } },
      },
    });
    const f = {
      properties: { timeseries: [at("2026-12-25T09:00:00Z", 10), at("2026-12-25T10:00:00Z", 20)] },
    };
    expect(readForecast(f, Date.parse("2026-12-25T09:40:00Z"))).toEqual({
      f: 50,
      words: "light rain",
      cloud: 0.9,
      rain: true,
    });
    expect(readForecast({})).toBeNull();
    expect(inWords("clearsky_night", 0)).toBe("clear");
  });
  it("answers only for the ten places", async () => {
    expect(await weatherThere("constructor")).toBeNull();
    expect(await weatherThere("")).toBeNull();
  });
});
