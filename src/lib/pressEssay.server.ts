import "@tanstack/react-start/server-only";
import type { SkyEssay } from "@/sky/engine.js";

const PRESS = "https://www.humanweather.press";
const LIST =
  "https://humanweather.base44.app/api/apps/6a57ce138c2f29923fec6bc4/entities/Article?sort=-published_at&limit=10" +
  "&fields=title,subtitle,excerpt,slug,series_label,status,access_level,published_at,reading_time_mins,body_md";
const HOUR = 3_600_000;
const PREVIEW_WORDS = 110;

/**
 * Recordings offered at the Press, by essay. The Press keeps this list in its own code
 * (src/lib/essayAudio.js), so a new recording has to be added in both places.
 */
const RECORDINGS: Record<string, NonNullable<SkyEssay["audio"]>> = {
  "slow-sacrifice": {
    src: "https://media.base44.com/files/public/6a57ce138c2f29923fec6bc4/84572e41be3f7dcd1a0c2f4717e86621_slow-sacrifice-extended-preview.mp3",
    seconds: 64,
    label: "Listen to a preview",
  },
  "yoked-to-one": {
    src: `${PRESS}/audio/yoked-to-one.mp3`,
    seconds: 613,
    label: "Listen to the essay",
  },
};

export type PressArticle = {
  title?: string | null;
  subtitle?: string | null;
  excerpt?: string | null;
  slug?: string | null;
  series_label?: string | null;
  status?: string | null;
  access_level?: string | null;
  published_at?: string | null;
  reading_time_mins?: number | null;
  body_md?: string | null;
};

/** The first few paragraphs, whole, stopping at the first break in the essay. */
export function openingOf(body: string, words = PREVIEW_WORDS): string[] {
  const out: string[] = [];
  let count = 0;
  for (const raw of body.split(/\n\s*\n/)) {
    const p = raw.trim();
    if (!p || /^#{1,6}\s/.test(p)) continue;
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(p)) {
      if (out.length) break;
      continue;
    }
    const text = p
      .replace(/^>\s?/gm, "")
      .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/(\*\*|__|\*|_)(\S(?:.*?\S)?)\1/g, "$2")
      .replace(/\s+/g, " ")
      .trim();
    if (!text) continue;
    const n = text.split(" ").length;
    if (out.length && count + n > words) break;
    out.push(text);
    count += n;
  }
  return out;
}

export function toEssay(a: PressArticle): SkyEssay {
  // Only an essay marked free is ever previewed. Anything else gives its title and summary.
  const free = a.access_level === "free";
  const [y, m, d] = (a.published_at ?? "").slice(0, 10).split("-").map(Number);
  return {
    title: a.title!.trim(),
    series: a.series_label?.trim() || "Human Weather Press",
    about: (a.excerpt || a.subtitle || "").trim(),
    date: new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
      timeZone: "UTC",
      month: "long",
      day: "numeric",
      year: "numeric",
    }),
    minutes: a.reading_time_mins || null,
    url: `${PRESS}/journal/${encodeURIComponent(a.slug!)}`,
    free,
    audio: free ? RECORDINGS[a.slug!] : undefined,
    opening: free ? openingOf(a.body_md ?? "") : [],
  };
}

export function pickLatest(list: PressArticle[], today = new Date()): PressArticle | null {
  const cutoff = new Date(+today + 14 * HOUR).toISOString().slice(0, 10);
  const live = list.filter(
    (a) =>
      a.title?.trim() &&
      a.slug &&
      (a.status === "published" || a.status === "featured") &&
      /^\d{4}-\d{2}-\d{2}/.test(a.published_at ?? "") &&
      a.published_at!.slice(0, 10) <= cutoff,
  );
  return live.sort((a, b) => b.published_at!.localeCompare(a.published_at!))[0] ?? null;
}

let cached: { at: number; essay: SkyEssay | null } | null = null;
let pending: Promise<SkyEssay | null> | null = null;

/** Asks the Press at most once an hour. If it cannot be reached, keeps the last answer. */
export async function latestPressEssay(): Promise<SkyEssay | null> {
  if (cached && Date.now() - cached.at < HOUR) return cached.essay;
  pending ??= (async () => {
    try {
      const res = await fetch(LIST, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(`the Press answered ${res.status}`);
      const found = pickLatest((await res.json()) as PressArticle[]);
      cached = { at: Date.now(), essay: found ? toEssay(found) : null };
    } catch (err) {
      console.error("[press]", err instanceof Error ? err.message : err);
      // try again in five minutes
      cached = { at: Date.now() - HOUR + 300_000, essay: cached?.essay ?? null };
    } finally {
      pending = null;
    }
    return cached.essay;
  })();
  return pending;
}
