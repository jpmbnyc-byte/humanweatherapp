/**
 * For one build only: records one of the host's lines again, to say a singer's name the right way, so the best can be
 * checked and saved in public/host. The app does not use these. Goes away with the next change.
 */
import { copyFile, mkdir, stat, writeFile } from "node:fs/promises";
import { readAloud } from "../src/sky/hostVoice.js";

const OUT = "public/host-takes",
  KEEP = "node_modules/.cache/host-takes",
  key = process.env.DEEPGRAM_API_KEY;
// Paige Wroble rhymes with noble. "Noble" is recorded too, as the sound to measure the others against.
const SAID = ["Noble", "Roble", "Rohble", "Roeble", "Robal", "Rowbel", "Roabull", "Roebul", "Wroble"];
const TAKES = SAID.flatMap((name) =>
  [1, 2, 3].map((n) => [
    `${name}.${n}`,
    `This is Sakura. It’s a Japanese folk song about cherry blossoms in the spring. Paige ${name} sings it with a jazz band.`,
  ]),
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
