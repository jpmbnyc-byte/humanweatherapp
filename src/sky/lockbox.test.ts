import { describe, expect, it } from "vitest";
import { join, makeKey, open, saltOf, seal, type Kept } from "./lockbox";

const letter = (id: string, t: number, x = "a private line") => ({ id, t, to: 0, x });
const kept = (letters = [letter("1", 1)], gone = {}): Kept => ({ letters, readings: [], gone });

describe("locking letters", () => {
  it("opens with the passphrase and nothing else", async () => {
    const key = await makeKey("four plain words here");
    const blob = await seal(key, kept());
    expect(blob).not.toContain("private");
    expect(await open(await makeKey("four plain words here", saltOf(blob)), blob)).toEqual(kept());
    await expect(
      open(await makeKey("four plain words hers", saltOf(blob)), blob),
    ).rejects.toThrow();
  });

  it("holds long letters and any alphabet", async () => {
    const key = await makeKey("four plain words here");
    const big = kept([letter("1", 1, "isiZulu, español, 日本語 🌧 ".repeat(20_000))]);
    expect(await open(key, await seal(key, big))).toEqual(big);
  });

  it("joins two phones without losing or bringing back a letter", () => {
    const a = kept([letter("1", 1), letter("2", 2)]);
    const b = kept([letter("1", 1), letter("3", 3)], { "2": 9 });
    expect(join(a, b).letters.map((l) => l.id)).toEqual(["1", "3"]);
    expect(join(b, a).letters.map((l) => l.id)).toEqual(["1", "3"]);
  });
});
