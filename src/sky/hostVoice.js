import { VOICE } from "./host.js";

/** Asks Deepgram to read a line. Used while the site is being built, and by the server. */

/** Names a reader would trip on, spelled by sound. A new one should be checked by ear. */
const SOUNDS = {
  Arirang: "ˌɑːɹiːˈɹɑːŋ",
  Sakura: "ˈsɑːkuːɹə",
  "’ngrato": "ənˈɡɹɑːtoʊ",
  Soave: "soʊˈɑːveɪ",
  Dvořák: "ˈdvɔːɹʒɑːk",
};
export const speakable = (words) =>
  Object.entries(SOUNDS).reduce(
    (t, [word, ipa]) => t.replaceAll(word, `\\{"word": "${word}", "pronounce": "${ipa}"\\}`),
    words,
  );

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

/** A recording, or null. A line takes Deepgram about as long to make as it takes to say. */
export async function readAloud(words, key, ms = 40_000) {
  const spelled = speakable(words);
  let a = await ask(spelled, key, ms);
  // spelling by sound is new at Deepgram; the plain words are always taken
  if (a === 400 && spelled !== words) a = await ask(words, key, ms);
  return typeof a === "number" ? null : a;
}
