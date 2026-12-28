import { describe, expect, it } from "vitest";
import { Observer } from "astronomy-engine";
import { reading } from "./explorer.js";

describe("Sky explorer", () => {
  const observer = new Observer(40.6687, -74.1143, 0);
  const start = new Date("2026-12-27T10:30:00Z");
  it("uses the local horizon for the Bayonne conjunction", () => {
    const j = reading("Jupiter", start, observer);
    expect(j.altitude).toBeCloseTo(52.2, 1);
    expect(j.distance).toBeCloseTo(4.28, 2);
    expect(j.sun).toBeLessThan(-6);
    expect(reading("Moon", start, observer).distance).toBeCloseTo(
      j.distance,
      6,
    );
  });
  it("tracks the change from night to daylight", () => {
    const noon = reading("Sun", new Date("2026-12-27T17:00:00Z"), observer);
    expect(noon.altitude).toBeGreaterThan(20);
    expect(noon.sun).toBe(noon.altitude);
  });
});
