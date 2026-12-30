import { LINES } from "../sky/host.js";
import { readAloud } from "../sky/hostVoice.js";

/**
 * Makes one of the host's own lines on the spot, for when the build did not. It will not read
 * anything else, so the key cannot be used by somebody outside to make recordings of their own.
 */
const made = new Map<string, Promise<ArrayBuffer | null>>();

export async function hostLine(id: string, key = process.env.DEEPGRAM_API_KEY) {
  const line = LINES.find((l) => l.id === id);
  if (!line || !key) return null;
  let got = made.get(id);
  if (!got) made.set(id, (got = readAloud(line.words, key).catch(() => null)));
  const audio = await got;
  if (!audio) made.delete(id);
  return audio;
}
