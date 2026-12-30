/**
 * For one build only: records three of the host's lines again, to say a singer's name the right way, so the best can be
 * checked and saved in public/host. The app does not use these. Goes away with the next change.
 */
import { copyFile, mkdir, stat, writeFile } from "node:fs/promises";
import { readAloud } from "../src/sky/hostVoice.js";

const OUT = "public/host-takes",
  KEEP = "node_modules/.cache/host-takes",
  key = process.env.DEEPGRAM_API_KEY;
const LINES = [
  [
    "first-clear-7zzikh",
    "This is Go Tell It on the Mountain. It’s a spiritual about good news that won’t keep. Paige Wroble sings it, with a jazz band and strings."
  ],
  [
    "high-restless-bb0j1v",
    "This is Ah-ree-rahng. It’s a Korean folk song about someone leaving over a mountain pass. Paige Wroble sings it with a jazz band."
  ],
  [
    "high-clear-1u3xll0",
    "This is Sakura. It’s a Japanese folk song about cherry blossoms in the spring. Paige Wroble sings it with a jazz band."
  ]
];
// Paige Wroble says it ROH-buhl. The names here are only for the voice; the screen keeps hers.
const SAID = ["Roeble", "Roe-bull", "Robull", "Rohbel"];
const TAKES = LINES.flatMap(([id, words]) =>
  SAID.flatMap((name, k) => [1, 2].map((n) => [`${id}.${k + 1}${n}`, words.replace("Wroble", name)])),
);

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
