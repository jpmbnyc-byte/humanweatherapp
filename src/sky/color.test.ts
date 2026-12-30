import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
// @ts-expect-error plain JavaScript
import { SWELL as swell } from "./rooms.js";

it("never brings the color near the speed of a flash", () => {
  for (const [seconds] of swell as [number, string][]) expect(seconds).toBeGreaterThanOrEqual(3);
  expect(readFileSync("src/sky/sky.css", "utf8")).not.toMatch(/steps\(|animation: dim 0/);
});
