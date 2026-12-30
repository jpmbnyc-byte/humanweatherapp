import { VOICE } from "./host.js";

/** Asks Deepgram to read a line. Used only by scripts/host-voice.mjs, never by the site. */

async function ask(text, key, ms) {
  const r = await fetch(
    `https://api.deepgram.com/v2/speak?model=${VOICE}&encoding=mp3&bit_rate=48000`,
    {
      method: "POST",
      headers: { authorization: `Token ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(ms),
    },
  );
  if (r.ok && /^audio\//.test(r.headers.get("content-type") ?? "")) return r.arrayBuffer();
  console.warn("host voice: Deepgram answered", r.status);
  return r.status;
}

/**
 * A recording, or null. A line takes Deepgram about as long to make as it takes to say. Do not use
 * its spelling by sound for hard names: it turned two of these lines to nonsense. Write the name
 * the way it is said, in plain letters, and listen to what comes back.
 */
export async function readAloud(words, key, ms = 40_000) {
  const a = await ask(words, key, ms);
  return typeof a === "number" ? null : a;
}
