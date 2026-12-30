/**
 * For one build only: records a few takes of the lines that still need a good one, so the best can
 * be picked and kept in public/host. The app does not use these. Goes away with the next change.
 */
import { copyFile, mkdir, stat, writeFile } from "node:fs/promises";
import { LINES } from "../src/sky/host.js";
import { readAloud } from "../src/sky/hostVoice.js";

const OUT = "public/host-takes",
  KEEP = "node_modules/.cache/host-takes",
  key = process.env.DEEPGRAM_API_KEY,
  words = (start) => LINES.find((l) => l.id.startsWith(start)).words;
const TAKES = [
  ["arirang", words("high-restless"), "Arirang", "Ah-ree-rahng"],
  ["sakura", words("high-clear"), "Sakura", "Sah-koo-rah"],
  ["dvorak", words("night-heavy"), "Dvořák", "Duh-vor-zhahk"],
].flatMap(([n, t, name, said]) => [
  [`${n}-plain-1`, t],
  [`${n}-plain-2`, t],
  [`${n}-said-1`, t.replaceAll(name, said)],
  [`${n}-said-2`, t.replaceAll(name, said)],
]);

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
