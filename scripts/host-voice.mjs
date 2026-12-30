/**
 * Runs before the site is built. Makes the host's lines and puts them with the site's own files,
 * so they start at once for everybody. Lines made before are kept between builds and not paid for
 * again. It never stops a build: with no key, or no answer, the server tries when asked.
 */
import { copyFile, mkdir, readdir, rm, stat, writeFile } from "node:fs/promises";
import { LINES } from "../src/sky/host.js";
import { readAloud } from "../src/sky/hostVoice.js";

const OUT = "public/host",
  KEEP = "node_modules/.cache/host-voice",
  key = process.env.DEEPGRAM_API_KEY;

async function one(l) {
  const kept = `${KEEP}/${l.id}.mp3`;
  if (!(await stat(kept).catch(() => null))) {
    let a = null;
    for (let i = 0; i < 3 && !a; i++) {
      if (i) await new Promise((r) => setTimeout(r, 2000 * i));
      a = await readAloud(l.words, key).catch(() => null);
    }
    if (!a) return console.warn("host voice: no recording of", l.id);
    await writeFile(kept, Buffer.from(a));
  }
  await copyFile(kept, `${OUT}/${l.id}.mp3`);
  return true;
}

try {
  if (!key) console.log("host voice: no key here, so the words stay on the screen");
  else {
    await rm(OUT, { recursive: true, force: true });
    await mkdir(OUT, { recursive: true });
    await mkdir(KEEP, { recursive: true });
    const left = [...LINES];
    let n = 0;
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        for (let l; (l = left.shift()); ) if (await one(l)) n++;
      }),
    );
    // readings of words that have since changed
    for (const f of await readdir(KEEP))
      if (!LINES.some((l) => f === `${l.id}.mp3`)) await rm(`${KEEP}/${f}`);
    console.log(`host voice: ${n} of ${LINES.length} lines ready`);
  }
} catch (e) {
  console.warn("host voice: skipped,", e.message);
}
