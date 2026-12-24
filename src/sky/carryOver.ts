import {
  loadTenderPages,
  tenderPageText,
  TENDER_PAGES_STORAGE_KEY,
  type TenderPage,
} from "../lib/tenderPages";
import type { SkyLetter } from "./engine.js";

const DONE = "hw-sky-carried-v1";

export function pageToLetter(page: TenderPage): SkyLetter {
  return {
    id: `old-${page.id}`,
    t: Date.parse(page.createdAt) || Date.now(),
    to: 1,
    x: tenderPageText(page),
    old: page.id,
  };
}

/** Adds pages to letters once, oldest first, without touching what is already there. */
export function mergeLetters(letters: SkyLetter[], pages: TenderPage[]): SkyLetter[] {
  const have = new Set(letters.map((l) => l.id));
  const added = pages.map(pageToLetter).filter((l) => l.x.trim() && !have.has(l.id));
  return [...letters, ...added].sort((a, b) => a.t - b.t);
}

export function carryTenderPages(
  read: () => { letters: SkyLetter[] },
  write: (letters: SkyLetter[]) => boolean,
): number {
  try {
    if (localStorage.getItem(DONE)) return 0;
    const before = read().letters;
    const after = mergeLetters(before, loadTenderPages());
    // Marked done only once the copies are really saved. The originals stay where they were.
    if (after.length !== before.length && !write(after)) return 0;
    localStorage.setItem(DONE, new Date().toISOString());
    return after.length - before.length;
  } catch {
    return 0;
  }
}

/** Letting a carried letter go also lets the original go. Returns the way back. */
export function forgetTenderPage(letter: SkyLetter): (() => void) | undefined {
  if (!letter.old) return undefined;
  try {
    const raw = localStorage.getItem(TENDER_PAGES_STORAGE_KEY);
    if (!raw) return undefined;
    const pages = JSON.parse(raw) as TenderPage[];
    localStorage.setItem(
      TENDER_PAGES_STORAGE_KEY,
      JSON.stringify(pages.filter((p) => p.id !== letter.old)),
    );
    return () => localStorage.setItem(TENDER_PAGES_STORAGE_KEY, raw);
  } catch {
    return undefined;
  }
}

export function wipeTenderPages(): void {
  try {
    localStorage.removeItem(TENDER_PAGES_STORAGE_KEY);
  } catch {
    /* storage unavailable */
  }
}
