import type { SkyEssay } from "./engine.js";

/** The newest essay at Human Weather Press, or null when it cannot be reached. */
export async function latestEssay(): Promise<SkyEssay | null> {
  try {
    const res = await fetch("/api/essay/latest");
    if (!res.ok) return null;
    return ((await res.json()) as { essay: SkyEssay | null }).essay;
  } catch {
    return null;
  }
}
