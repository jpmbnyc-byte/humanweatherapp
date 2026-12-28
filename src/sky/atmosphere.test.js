import { expect, it } from "vitest";
import { palette, forecastAt } from "./atmosphere.js";
it("distinguishes sunrise from sunset at equal elevation", () => {
  expect(palette(0, 0).colors[2]).toBe("#ffe2ce");
  expect(palette(0, 1).colors[2]).toBe("#ffb27f");
  expect(palette(40, 0).colors).toEqual(palette(40, 1).colors);
});
it("softens the sun and keeps distinct weather palettes", () => {
  const skies = ["fog", "snow", "rain", "cloudy"].map((symbol) =>
    palette(1, 0, { symbol, cloud: 95 }),
  );
  expect(new Set(skies.map((s) => s.colors[0])).size).toBe(4);
  for (const s of skies) expect(s.veil).toBeLessThan(0.5);
});
it("interpolates close samples without extrapolating across gaps", () => {
  const f = {
    hours: [
      { time: 0, cloud: 0 },
      { time: 3600000, cloud: 100 },
    ],
  };
  expect(forecastAt(f, 1800000).cloud).toBe(50);
  expect(forecastAt(f, 7200000)).toBeUndefined();
  expect(forecastAt(null, new Date())).toBeUndefined();
});
