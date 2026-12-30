/**
 * Run by hand after the host's words change, never by the site:
 *   DEEPGRAM_API_KEY=... node scripts/host-voice.mjs
 * It records only the lines that have no file yet, and removes files whose words are gone.
 * Listen to each new one before it goes out.
 */
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { LINES } from "../src/sky/host.js";
import { readAloud } from "../src/sky/hostVoice.js";

const OUT = "public/host",
  key = process.env.DEEPGRAM_API_KEY;
await mkdir(OUT, { recursive: true });
const have = new Set(await readdir(OUT)),
  want = new Set(LINES.map((l) => `${l.id}.mp3`));
/** Names the voice gets wrong as written, spelled the way they are said. The screen keeps the real ones. */
const SAID = { Wroble: "Rohbel", Arirang: "Ah-ree-rahng" };
const aloud = (t) => Object.entries(SAID).reduce((x, [a, b]) => x.replaceAll(a, b), t);
const missing = LINES.filter((l) => !have.has(`${l.id}.mp3`));
if (missing.length && !key) {
  console.error("Set DEEPGRAM_API_KEY to record:", missing.map((l) => l.id).join(", "));
  process.exit(1);
}
for (const l of missing) {
  const a = await readAloud(aloud(l.words), key).catch(() => null);
  if (!a) console.warn("no recording of", l.id);
  else await writeFile(`${OUT}/${l.id}.mp3`, Buffer.from(a));
}
for (const f of have) if (!want.has(f)) await rm(`${OUT}/${f}`);
