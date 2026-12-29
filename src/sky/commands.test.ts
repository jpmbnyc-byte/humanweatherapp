import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { inWords, readForecast, weatherThere } from "../lib/there.server";
import { drifting, inMiles, measure, ofDay, READERS, SPOTS, way } from "./commands.js";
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
    // GeographicLib says 5716.46
    expect(w.miles).toBeCloseTo(5716.46, 1);
    expect(w.turn).toBeGreaterThan(50);
    expect(w.turn).toBeLessThan(58);
  });
  it("measures the earth as it is, a little flat at the poles", () => {
    const km = (...a: [number, number, number, number]) => way(...a).miles * 1.609344;
    // one degree along the equator, one up from it, and a quarter of the way round, all on WGS 84
    expect(km(0, 0, 0, 1)).toBeCloseTo(111.319, 2);
    expect(km(0, 0, 1, 0)).toBeCloseTo(110.574, 2);
    expect(km(0, 0, 90, 0)).toBeCloseTo(10001.966, 0);
    expect(km(31.7, 35.2, 31.7, 35.2)).toBeLessThan(0.01);
    expect(Number.isFinite(km(31.778, 35.2354, -31.778, -144.7646))).toBe(true);
  });
  it("moves with the place", () => {
    const to = SPOTS.olives;
    const far = (lat: number, lon: number, us: boolean) =>
      measure(way(lat, lon, to[2], to[3]).miles, us);
    expect(far(40.68, -73.95, true)).toBe("5,710 miles");
    expect(far(-29.54, 31.21, false)).toBe("6,800 kilometers");
    expect(far(32.08, 34.78, false)).toBe("60 kilometers");
  });
  it("speaks in the measure of the place", () => {
    expect(inMiles("New York, United States")).toBe(true);
    expect(inMiles("England, United Kingdom")).toBe(true);
    expect(inMiles("KwaZulu-Natal, South Africa")).toBe(false);
    expect(inMiles("", "en-US")).toBe(true);
    expect(inMiles("", "fr-FR")).toBe(false);
    expect(measure(1.2, true)).toBe("1 mile");
    expect(measure(12, false)).toBe("19 kilometers");
  });
  it("knows how far a compass is from true north", async () => {
    const d = new Date("2026-12-29");
    expect(await drifting(40.68, -73.95, d)).toBeCloseTo(-12.5, 0);
    expect(await drifting(-29.54, 31.21, d)).toBeCloseTo(-27.4, 0);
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
