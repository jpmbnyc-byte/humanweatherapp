/**
 * Locks letters on the phone, before anything is sent. The passphrase never leaves this
 * device, so a lost passphrase cannot be recovered by anyone.
 */
import type { SkyLetter, SkyReading } from "./engine.js";

export type Kept = { letters: SkyLetter[]; readings: SkyReading[]; gone: Record<string, number> };
type Sealed = { v: 1; salt: string; iv: string; data: string };

const ROUNDS = 600_000;
const b64 = (u: Uint8Array) => {
  let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
};
const un64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export type Key = { key: CryptoKey; salt: string };

export async function makeKey(passphrase: string, salt?: string): Promise<Key> {
  const s = salt ? un64(salt) : crypto.getRandomValues(new Uint8Array(16));
  const base = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(passphrase.normalize("NFKC")),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt: s, iterations: ROUNDS },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
  return { key, salt: b64(s) };
}

export const saltOf = (blob: string): string => (JSON.parse(blob) as Sealed).salt;

export async function seal(k: Key, what: Kept): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    k.key,
    new TextEncoder().encode(JSON.stringify(what)),
  );
  return JSON.stringify({
    v: 1,
    salt: k.salt,
    iv: b64(iv),
    data: b64(new Uint8Array(data)),
  } satisfies Sealed);
}

/** Throws when the passphrase is wrong. */
export async function open(k: Key, blob: string): Promise<Kept> {
  const s = JSON.parse(blob) as Sealed;
  const raw = await crypto.subtle.decrypt({ name: "AES-GCM", iv: un64(s.iv) }, k.key, un64(s.data));
  const got = JSON.parse(new TextDecoder().decode(raw)) as Partial<Kept>;
  return { letters: got.letters ?? [], readings: got.readings ?? [], gone: got.gone ?? {} };
}

/** Joins two phones. Anything let go on either one stays gone. */
export function join(a: Kept, b: Kept): Kept {
  const gone = { ...b.gone, ...a.gone };
  const letters = new Map<string, SkyLetter>();
  for (const l of [...b.letters, ...a.letters]) if (!gone[l.id]) letters.set(l.id, l);
  const readings = new Map<number, SkyReading>();
  for (const r of [...b.readings, ...a.readings]) readings.set(r.t, r);
  return {
    letters: [...letters.values()].sort((x, y) => x.t - y.t),
    readings: [...readings.values()].sort((x, y) => x.t - y.t).slice(-400),
    gone,
  };
}
