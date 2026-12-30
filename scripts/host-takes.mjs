/**
 * For one build only: records three takes of one new line for the host, so the best can be
 * checked and saved in public/host. The app does not use these. Goes away with the next change.
 */
import { copyFile, mkdir, stat, writeFile } from "node:fs/promises";
import { readAloud } from "../src/sky/hostVoice.js";

const OUT = "public/host-takes",
  KEEP = "node_modules/.cache/host-takes",
  key = process.env.DEEPGRAM_API_KEY;
const LINES = [
  [
    "high-heavy-lzgy9l",
    "This is The Italian Symphony. Mendelssohn started it on a trip to Italy, in his early twenties. He wrote home that it would be the jolliest thing he’d ever done. This is how it opens."
  ]
];
const TAKES = LINES.flatMap(([id, words]) => [1, 2, 3].map((n) => [`${id}.${n}`, words]));

if (key)
  try {
    await mkdir(OUT, { recursive: true });
    await mkdir(KEEP, { recursive: true });
    let n = 0;
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        for (let t; (t = TAKES.shift()); ) {
          const f = `${KEEP}/${t[0]}.mp3`;
          if (!(await stat(f).catch(() => null))) {
            const a = await readAloud(t[1], key).catch(() => null);
            if (!a) continue;
            await writeFile(f, Buffer.from(a));
          }
          await copyFile(f, `${OUT}/${t[0]}.mp3`);
          n++;
        }
      }),
    );
    console.log(`host takes: ${n} recorded`);
  } catch (e) {
    console.warn("host takes: skipped,", e.message);
  }
