import { idbGetJson } from "./idb";

export type Found = { name: string; region: string; lat: number; lon: number; zone: string };
/** `device`: it found itself. `chosen`: the person said so. `guess`: neither, so never kept. */
export type Place = Found & { kind: "device" | "chosen" | "guess" };
export type Why = "blocked" | "unknown" | "slow";
export type Located = { place: Place } | { why: Why };

const KEY = "hw-place-1";
const ASKED = "hw-place-asked";
const clock = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

export function savedPlace(): Place | null {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || "null") as Place | null;
    return p && Number.isFinite(p.lat) && Number.isFinite(p.lon) && p.kind !== "guess" ? p : null;
  } catch {
    return null;
  }
}
export function savePlace(p: Place) {
  try {
    if (p.kind !== "guess") localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // a private window keeps nothing, and the place still works until it closes
  }
}
/** Browsers stop trusting a page that keeps asking, so it asks by itself only once. */
export function askedBefore() {
  try {
    const was = localStorage.getItem(ASKED) === "1";
    localStorage.setItem(ASKED, "1");
    return was;
  } catch {
    return false;
  }
}

async function look(query: string, ms = 9000) {
  const res = await fetch(`/api/place?${query}`, { signal: AbortSignal.timeout(ms) });
  if (!res.ok) throw new Error(`Looking up a place answered ${res.status}`);
  return (await res.json()) as {
    place?: Found | null;
    places?: Found[];
    osm?: boolean;
    close?: boolean;
  };
}
/**
 * Places matching what somebody typed. 1 asks further afield when our own list has nothing, 2 asks
 * anyway. `close` means these are only near to what was typed.
 */
export async function searchPlaces(typed: string, more: 0 | 1 | 2 = 0) {
  const r = await look(`q=${encodeURIComponent(typed)}${more ? `&more=${more}` : ""}`, 12000);
  return { places: r.places ?? [], osm: !!r.osm, close: !!r.close };
}
/** The town at a point. The point is rounded to about half a mile before it leaves the device. */
export async function nameOf(lat: number, lon: number): Promise<Found> {
  const at = { name: "Here", region: "", lat, lon, zone: clock() };
  try {
    const { place } = await look(`near=${lat.toFixed(2)},${lon.toFixed(2)}`);
    return place ? { ...place, lat, lon } : at;
  } catch {
    return at;
  }
}
export async function guessPlace(): Promise<Place> {
  const zone = clock();
  try {
    const { place } = await look(`guess=${encodeURIComponent(zone)}`);
    if (place) return { ...place, kind: "guess" };
  } catch {
    // offline: the clock alone says roughly how far round the world this is
  }
  const lon = Math.max(-180, Math.min(180, -new Date().getTimezoneOffset() / 4));
  return { name: "Here", region: "", lat: 40, lon, zone, kind: "guess" };
}

const ask = (o: PositionOptions) =>
  new Promise<GeolocationPosition>((yes, no) =>
    navigator.geolocation.getCurrentPosition(yes, no, o),
  );

/** Asks the device where it is. A laptop can take far longer than a phone, so it gets two goes. */
export async function locateDevice(): Promise<Located> {
  if (typeof navigator === "undefined" || !navigator.geolocation) return { why: "unknown" };
  let pos: GeolocationPosition;
  try {
    pos = await ask({ timeout: 15000, maximumAge: 300000 });
  } catch (first) {
    if ((first as GeolocationPositionError).code === 1) return { why: "blocked" };
    try {
      pos = await ask({ enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
    } catch (second) {
      const code = (second as GeolocationPositionError).code;
      return { why: code === 1 ? "blocked" : code === 3 ? "slow" : "unknown" };
    }
  }
  const { latitude, longitude } = pos.coords;
  return { place: { ...(await nameOf(latitude, longitude)), kind: "device" } };
}
/** "granted", "denied", "prompt", or null where the browser will not say. */
export async function permission(): Promise<PermissionState | null> {
  try {
    return (await navigator.permissions.query({ name: "geolocation" })).state;
  } catch {
    return null;
  }
}

/**
 * The place an earlier version kept. When a device could not be found, that version wrote down the
 * middle of New York as if it were the answer and never asked again. That one is let go of here.
 */
export async function placeFromBefore(): Promise<Place | null> {
  const old = await idbGetJson<{ lat: number; lon: number }>("hw-geo").catch(() => null);
  if (!old || !Number.isFinite(old.lat) || !Number.isFinite(old.lon)) return null;
  if (old.lat === 40.7128 && old.lon === -74.006) return null;
  return { ...(await nameOf(old.lat, old.lon)), kind: "device" };
}

/** Far enough apart to be worth a new name: about two miles. */
export const moved = (a: Found, b: Found) =>
  Math.hypot(a.lat - b.lat, (a.lon - b.lon) * Math.cos((a.lat * Math.PI) / 180)) > 0.03;
