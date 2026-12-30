import { LINES, VOICE } from "../sky/host.js";

/**
 * Asks Deepgram to read one of the host's own lines. It will not read anything else, so the key
 * cannot be used by somebody outside to make recordings of their own.
 */

/** Names a reader would trip on, spelled by sound. A new one should be checked by ear. */
const SOUNDS: Record<string, string> = {
  Arirang: "ˌɑːɹiːˈɹɑːŋ",
  Sakura: "ˈsɑːkuːɹə",
  "’ngrato": "ənˈɡɹɑːtoʊ",
  Soave: "soʊˈɑːveɪ",
  Dvořák: "ˈdvɔːɹʒɑːk",
};
const speakable = (words: string) =>
  Object.entries(SOUNDS).reduce(
    (t, [word, ipa]) => t.replaceAll(word, `\\{"word": "${word}", "pronounce": "${ipa}"\\}`),
    words,
  );

const made = new Map<string, Promise<ArrayBuffer | null>>();

async function ask(text: string, key: string) {
  const r = await fetch(`https://api.deepgram.com/v2/speak?model=${VOICE}&encoding=mp3&bit_rate=48000`, {
    method: "POST",
    headers: { authorization: `Token ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ text }),
    signal: AbortSignal.timeout(9000),
  });
  if (r.ok && /^audio\//.test(r.headers.get("content-type") ?? "")) return r.arrayBuffer();
  console.warn("host voice: Deepgram answered", r.status);
  return r.status;
}

export async function hostLine(id: string, key = process.env.DEEPGRAM_API_KEY) {
  const line = LINES.find((l) => l.id === id);
  if (!line || !key) return null;
  let got = made.get(id);
  if (!got) {
    got = (async () => {
      const spelled = speakable(line.words);
      let a = await ask(spelled, key);
      // spelling by sound is new at Deepgram; the plain words are always taken
      if (a === 400 && spelled !== line.words) a = await ask(line.words, key);
      return typeof a === "number" ? null : a;
    })().catch(() => null);
    made.set(id, got);
  }
  const audio = await got;
  if (!audio) made.delete(id);
  return audio;
}
