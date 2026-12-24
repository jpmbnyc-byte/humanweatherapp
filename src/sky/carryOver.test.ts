import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TenderPage } from "../lib/tenderPages";
import type { SkyLetter } from "./engine.js";
import { carryTenderPages, forgetTenderPage, mergeLetters } from "./carryOver";

const page = (id: string, createdAt: string, body = "words"): TenderPage => ({
  id,
  createdAt,
  body,
  promptId: "open",
  durationMinutes: 5,
  stone: "river",
});
const PAGES = "hw-tender-pages-v1";

describe("carrying Tender pages into letters", () => {
  let store: Record<string, string>;
  beforeEach(() => {
    store = {
      [PAGES]: JSON.stringify([
        page("b", "2026-08-02T10:00:00Z"),
        page("a", "2026-07-01T10:00:00Z"),
      ]),
    };
    vi.stubGlobal("window", {});
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store[k] ?? null,
      setItem: (k: string, v: string) => void (store[k] = v),
      removeItem: (k: string) => void delete store[k],
    });
  });

  it("puts them in order beside letters already kept, whole", () => {
    const mine: SkyLetter = { id: "l1", t: Date.parse("2026-07-15T00:00:00Z"), to: 0, x: "mine" };
    const out = mergeLetters([mine], JSON.parse(store[PAGES]));
    expect(out.map((l) => l.id)).toEqual(["old-a", "l1", "old-b"]);
    expect(out[0].x).toBe("words\n\nriver");
  });

  it("happens once, and leaves the originals alone", () => {
    let letters: SkyLetter[] = [];
    const write = (l: SkyLetter[]) => ((letters = l), true);
    expect(carryTenderPages(() => ({ letters }), write)).toBe(2);
    letters = [];
    expect(carryTenderPages(() => ({ letters }), write)).toBe(0);
    expect(JSON.parse(store[PAGES])).toHaveLength(2);
  });

  it("tries again next time if the browser would not save", () => {
    let letters: SkyLetter[] = [];
    expect(
      carryTenderPages(
        () => ({ letters }),
        () => false,
      ),
    ).toBe(0);
    expect(
      carryTenderPages(
        () => ({ letters }),
        (l) => ((letters = l), true),
      ),
    ).toBe(2);
  });

  it("letting one go removes the original, and can be undone", () => {
    const back = forgetTenderPage({ id: "old-a", t: 0, to: 1, x: "", old: "a" });
    expect(JSON.parse(store[PAGES])).toHaveLength(1);
    back?.();
    expect(JSON.parse(store[PAGES])).toHaveLength(2);
  });
});
