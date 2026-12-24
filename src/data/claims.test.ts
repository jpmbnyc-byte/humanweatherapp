import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** HW_HARNESS.md: "No medical claims anywhere." This keeps them from coming back. */
const CLAIMS =
  /cortisol|adrenaline|vagal|serotonin|melatonin|vitamin d|biomarker|antihypertensive|hba1c|glucose|dna repair|killer cell|peer-review|clinically|blood pressure -|p<0\.0|mitochondri|anticancer/i;

/** JP's own published essays are his to edit. */
const SKIP = [/presets\.ts$/, /\.test\.tsx?$/];

function files(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.tsx?$/.test(name) && !SKIP.some(rx => rx.test(path)) ? [path] : [];
  });
}

describe('no medical claims', () => {
  it.each(files('src'))('%s', path => {
    expect(readFileSync(path, 'utf8').match(CLAIMS)?.[0]).toBeUndefined();
  });
});
