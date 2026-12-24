import {
  loadTenderPages,
  tenderPageText,
  TENDER_PAGES_STORAGE_KEY,
  type TenderPage,
} from "../lib/tenderPages";
import { loadTenderSlots, TENDER_SLOTS_STORAGE_KEY, type TenderSlot } from "../lib/tenderSlots";
import type { SkyLetter } from "./engine.js";

const DONE = "hw-sky-carried-v1";
const DONE_NOTES = "hw-sky-carried-notes-v1";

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

export function slotToLetter(slot: TenderSlot): SkyLetter {
  return {
    id: `old-${slot.id}`,
    t: Date.parse(slot.updatedAt ?? "") || Date.now(),
    to: 1,
    x: slot.text,
    old: slot.id,
  };
}

/** The four message pages in the Tender were kept apart from its other pages. */
export function carryTenderNotes(
  read: () => { letters: SkyLetter[] },
  write: (letters: SkyLetter[]) => boolean,
): number {
  try {
    if (localStorage.getItem(DONE_NOTES)) return 0;
    const before = read().letters;
    const have = new Set(before.map((l) => l.id));
    const added = loadTenderSlots()
      .filter((s) => s.text?.trim())
      .map(slotToLetter)
      .filter((l) => !have.has(l.id));
    if (added.length && !write([...before, ...added].sort((a, b) => a.t - b.t))) return 0;
    localStorage.setItem(DONE_NOTES, new Date().toISOString());
    return added.length;
  } catch {
    return 0;
  }
}

/** Letting a carried letter go also lets the original go. Returns the way back. */
export function forgetTenderPage(letter: SkyLetter): (() => void) | undefined {
  if (!letter.old) return undefined;
  try {
    if (letter.old.startsWith("slot-")) {
      const notes = localStorage.getItem(TENDER_SLOTS_STORAGE_KEY);
      if (!notes) return undefined;
      localStorage.setItem(
        TENDER_SLOTS_STORAGE_KEY,
        JSON.stringify(
          (JSON.parse(notes) as TenderSlot[]).map((s) =>
            s.id === letter.old ? { ...s, text: "" } : s,
          ),
        ),
      );
      return () => localStorage.setItem(TENDER_SLOTS_STORAGE_KEY, notes);
    }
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
    localStorage.removeItem(TENDER_SLOTS_STORAGE_KEY);
  } catch {
    /* storage unavailable */
  }
}
