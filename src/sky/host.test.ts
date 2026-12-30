import { afterEach, describe, expect, it, vi } from "vitest";
import { hostLine } from "../lib/host.server";
import { LINES, VOICE, pieceLine, toneLine } from "./host.js";
import { PLAYERS } from "./players.js";

const mp3 = () => new Response(new Uint8Array([1, 2, 3]), { headers: { "content-type": "audio/mpeg" } });
afterEach(() => vi.unstubAllGlobals());

describe("the host's voice", () => {
  it("has a line for every piece and every tone, each with its own address", () => {
    expect(LINES).toHaveLength(20);
    expect(new Set(LINES.map((l) => l.id)).size).toBe(20);
    for (const q of Object.values(PLAYERS).flat()) expect(pieceLine(q)?.words).toContain(q.title);
    for (const t of ["n396", "p20"]) expect(toneLine(t)?.id).toMatch(new RegExp(`^${t}-`));
    for (const l of LINES) expect(l.id).toMatch(/^[a-z0-9-]+$/);
  });
  it("reads its own lines and nothing else", async () => {
    const f = vi.fn(async () => mp3());
    vi.stubGlobal("fetch", f);
    expect(await hostLine("say-something-rude", "k")).toBeNull();
    expect(await hostLine(LINES[0].id, "")).toBeNull();
    expect(f).not.toHaveBeenCalled();
  });
  it("asks once however many people are waiting", async () => {
    const f = vi.fn(async () => mp3());
    vi.stubGlobal("fetch", f);
    const all = await Promise.all([1, 2, 3].map(() => hostLine(LINES[1].id, "k")));
    expect(all.every((a) => a?.byteLength === 3)).toBe(true);
    expect(f).toHaveBeenCalledTimes(1);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain(`model=${VOICE}`);
    expect(JSON.parse(String(init.body)).text).toBe(LINES[1].words);
  });
  it("spells hard names by sound, and falls back to the plain words", async () => {
    const said: string[] = [];
    vi.stubGlobal("fetch", async (_: string, init: RequestInit) => {
      said.push(JSON.parse(String(init.body)).text);
      return said.length === 1 ? new Response("{}", { status: 400 }) : mp3();
    });
    const l = LINES.find((x) => x.words.includes("Dvořák"))!;
    expect(await hostLine(l.id, "k")).not.toBeNull();
    expect(said[0]).toContain('\\{"word": "Dvořák", "pronounce": "');
    expect(said[1]).toBe(l.words);
  });
  it("tries again after a failure", async () => {
    vi.stubGlobal("fetch", async () => new Response("", { status: 402 }));
    expect(await hostLine(LINES[2].id, "k")).toBeNull();
    vi.stubGlobal("fetch", async () => mp3());
    expect(await hostLine(LINES[2].id, "k")).not.toBeNull();
  });
});
