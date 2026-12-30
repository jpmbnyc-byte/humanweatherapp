/**
 * For one build only: records two takes each of four new lines for the host, so the best can be
 * checked and saved in public/host. The app does not use these. Goes away with the next change.
 */
import { copyFile, mkdir, stat, writeFile } from "node:fs/promises";
import { readAloud } from "../src/sky/hostVoice.js";

const OUT = "public/host-takes",
  KEEP = "node_modules/.cache/host-takes",
  key = process.env.DEEPGRAM_API_KEY;
const LINES = [
  [
    "breathe-heavy-60bijr",
    "We’ll breathe in for five, and out for five. Follow the circle, or close your eyes and count. Let whatever is under you hold you."
  ],
  [
    "breathe-restless-5bedta",
    "We’ll breathe in for four, and out for seven. Follow the circle, or close your eyes and count. Let the breath out take its time."
  ],
  [
    "breathe-clear-bha1eb",
    "We’ll breathe in for six, and out for eight. Follow the circle, or close your eyes and count. There’s nothing to fix here."
  ],
  [
    "color-d0vxwy",
    "The color will fill your screen. Turn the brightness up, and the lights down. Tap when you’re done."
  ]
];
const TAKES = LINES.flatMap(([id, words]) => [1, 2].map((n) => [`${id}.${n}`, words]));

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
