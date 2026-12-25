import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-start/server-only", () => ({}));

import { openingOf, pickLatest, toEssay, type PressArticle } from "./pressEssay.server";

const essay = (over: Partial<PressArticle> = {}): PressArticle => ({
  title: "A Title",
  slug: "a-title",
  status: "published",
  access_level: "free",
  published_at: "2026-12-14",
  body_md: "---\n\n## Part one\n\nFirst *plain* line.\n\nSecond line.\n\n---\n\nAfter the break.",
  ...over,
});

describe("the newest essay", () => {
  it("is the latest live one, never a draft or one dated ahead", () => {
    const now = new Date("2026-12-24T12:00:00Z");
    const list = [
      essay({ slug: "old", published_at: "2026-11-24" }),
      essay({ slug: "new" }),
      essay({ slug: "draft", status: "draft", published_at: "2026-12-20" }),
      essay({ slug: "ahead", published_at: "2027-01-10" }),
    ];
    expect(pickLatest(list, now)?.slug).toBe("new");
    expect(pickLatest([], now)).toBeNull();
  });

  it("opens at the beginning and stops at the first break", () => {
    expect(openingOf(essay().body_md!)).toEqual(["First plain line.", "Second line."]);
  });

  it("stays short, and never cuts a paragraph", () => {
    const body = Array.from({ length: 9 }, (_, i) => `${i} ${"word ".repeat(39).trim()}`).join(
      "\n\n",
    );
    expect(openingOf(body)).toHaveLength(2);
  });

  it("never shows the words of an essay that is not marked free", () => {
    for (const access_level of ["members", null, "something new"]) {
      const e = toEssay(essay({ access_level }));
      expect(e.free).toBe(false);
      expect(e.opening).toEqual([]);
    }
  });

  it("gives the date as written", () => {
    expect(toEssay(essay()).date).toBe("December 14, 2026");
  });

  it("offers the recording only with a free essay that has one", () => {
    expect(toEssay(essay({ slug: "slow-sacrifice" })).audio?.seconds).toBe(64);
    expect(
      toEssay(essay({ slug: "slow-sacrifice", access_level: "members" })).audio,
    ).toBeUndefined();
    expect(toEssay(essay({ slug: "something-else" })).audio).toBeUndefined();
  });
});
