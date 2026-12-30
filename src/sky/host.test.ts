import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LINES, pieceLine, toneLine } from "./host.js";
import { PLAYERS } from "./players.js";

// Garbled the first time. Their words stay on the screen until a good take is chosen.
const WAITING = ["high-restless-bb0j1v", "high-clear-1u3xll0"];

describe("the host's voice", () => {
  it("has a line for every piece and every tone, each with its own name", () => {
    expect(LINES).toHaveLength(20);
    expect(new Set(LINES.map((l) => l.id)).size).toBe(20);
    for (const q of Object.values(PLAYERS).flat()) expect(pieceLine(q)?.words).toContain(q.title);
    for (const t of ["n396", "p20"]) expect(toneLine(t)?.id).toMatch(new RegExp(`^${t}-`));
  });
  // If this fails, the words changed after they were recorded. See scripts/host-voice.mjs.
  it.each(LINES.map((l) => l.id).filter((id) => !WAITING.includes(id)))("%s is recorded and kept with the app", (id) => {
    const f = `public/host/${id}.mp3`;
    expect(existsSync(f)).toBe(true);
    expect(statSync(f).size).toBeGreaterThan(15_000); // two and a half seconds at 48 kilobits
  });
  it("keeps no recording of words that are gone", () =>
    expect(readdirSync("public/host")).toHaveLength(LINES.length - WAITING.length));
  it("needs nobody else to speak", () => {
    for (const f of ["src/sky/host.js", "package.json"])
      expect(readFileSync(f, "utf8")).not.toMatch(/hostVoice|host-voice\.mjs &&|\/api\/host/);
  });
});
