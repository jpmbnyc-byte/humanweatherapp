import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LINES, breathLine, colorLine, pieceLine, toneLine } from "./host.js";
// @ts-expect-error plain JavaScript
import { BREATH } from "./rooms.js";
import { PLAYERS } from "./players.js";


describe("the host's voice", () => {
  it("has a line for every piece, tone and breath, each with its own name", () => {
    expect(LINES).toHaveLength(24);
    expect(new Set(LINES.map((l) => l.id)).size).toBe(24);
    for (const q of Object.values(PLAYERS).flat()) expect(pieceLine(q)?.words).toContain(q.title);
    for (const t of ["n396", "p20"]) expect(toneLine(t)?.id).toMatch(new RegExp(`^${t}-`));
  });
  it("counts the breath the way the circle does, and never holds it", () => {
    const n = ["", "", "", "", "four", "five", "six", "seven", "eight"];
    for (const [w, [i, o]] of Object.entries(BREATH as Record<string, [number, number]>))
      expect(breathLine(w)?.words).toContain(`in for ${n[i]}, and out for ${n[o]}`);
    for (const l of LINES) expect(l.words).not.toMatch(/\bhold (it|your breath)\b|heal|therap|nervous/i);
    // the color may hold still, so she must not say that it moves
    expect(colorLine.words).not.toMatch(/bright to dim|move/);
  });
  // If this fails, the words changed after they were recorded. See scripts/host-voice.mjs.
  it.each(LINES.map((l) => l.id))("%s is recorded and kept with the app", (id) => {
    const f = `public/host/${id}.mp3`;
    expect(existsSync(f)).toBe(true);
    expect(statSync(f).size).toBeGreaterThan(15_000); // two and a half seconds at 48 kilobits
  });
  it("keeps no recording of words that are gone", () =>
    expect(readdirSync("public/host")).toHaveLength(LINES.length));
  it("needs nobody else to speak", () => {
    for (const f of ["src/sky/host.js", "package.json"])
      expect(readFileSync(f, "utf8")).not.toMatch(/hostVoice|host-voice\.mjs &&|\/api\/host/);
  });
});
