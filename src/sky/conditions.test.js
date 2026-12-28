import { it, expect } from "vitest";
import { cloudAt, nextShower } from "./conditions.js";
it("matches the nearest forecast and leaves missing times blank", () => {
  const d = new Date("2026-12-28T12:00Z");
  const w = {
    source: "MET Norway",
    hours: [
      { time: +d, cloud: 0 },
      { time: +d + 3600000, cloud: 85 },
    ],
  };
  expect(cloudAt(w, d)).toBe(0);
  expect(cloudAt(w, +d + 3400000)).toBe(85);
  expect(cloudAt(w, +d + 7200000)).toBeUndefined();
  expect(cloudAt(null, d)).toBeUndefined();
});
it("uses a wider sample for three-hour forecasts", () => {
  const w = { source: "meteoblue", hours: [{ time: 0, cloud: 72 }] };
  expect(cloudAt(w, 3600000)).toBe(72);
  expect(cloudAt(w, 7200000)).toBeUndefined();
});
it("handles annual shower rollover", () => {
  expect(nextShower(new Date("2026-12-28T12:00Z"))).toContain("Quadrantids");
  expect(nextShower(new Date("2026-12-13T12:00Z"))).toContain("Geminids");
});
import { clearest } from "./conditions.js";
it("filters daylight, low horizons and overcast times", () => {
  const samples = [
    { date: 0, sun: 5, altitude: 20 },
    { date: 3600000, sun: -15, altitude: 35 },
    { date: 7200000, sun: -15, altitude: 63 },
    { date: 10800000, sun: -10, altitude: 2 },
  ];
  const forecast = {
    hours: samples.map((s, i) => ({ time: s.date, cloud: [0, 21, 80, 0][i] })),
  };
  expect(clearest(samples, forecast).date).toBe(3600000);
  expect(clearest(samples, null)).toBeNull();
});
