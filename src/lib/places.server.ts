import "@tanstack/react-start/server-only";
import { brotliDecompressSync } from "node:zlib";
import tzOf from "@photostructure/tz-lookup";

/** Somewhere a person can be. `region` is the rest of its name, as in "New York, United States". */
export type Found = { name: string; region: string; lat: number; lon: number; zone: string };

type City = [
  name: string,
  country: string,
  state: string,
  lat: number,
  lon: number,
  people: number,
];
type Zip = [city: string, state: string, lat: number, lon: number];
type Book = { cities: City[]; keys: string[]; states: Map<string, string>; zips: Map<string, Zip> };

const LETTERS: Record<string, string> = {
  ø: "o",
  ł: "l",
  đ: "d",
  ð: "d",
  þ: "th",
  ß: "ss",
  æ: "ae",
  œ: "oe",
  ı: "i",
};
/** Lower case, no accents, single spaces: "São Paulo" and "sao paulo" are the same place. */
export const plain = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[øłđðþßæœı]/g, (c) => LETTERS[c])
    .replace(/['’`.]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\bsaint\b/g, "st")
    .trim();

let book: Promise<Book> | undefined;
const open = () =>
  (book ??= import("./places.data").then(({ PLACES }) => {
    const [a, b, c] = brotliDecompressSync(Buffer.from(PLACES, "base64"))
      .toString()
      .split("\n\n")
      .map((t) => t.split("\n").map((l) => l.split("\t")));
    const cities = a.map((r): City => [r[0], r[1], r[2], +r[3], +r[4], +r[5]]);
    return {
      cities,
      keys: cities.map((x) => plain(x[0])),
      states: new Map(b.map((r) => [r[0], r[1]])),
      zips: new Map(c.map((r) => [r[0], [r[1], r[2], +r[3], +r[4]]])),
    };
  }));

const land = new Intl.DisplayNames("en", { type: "region" });
const country = (code: string) => {
  try {
    return land.of(code) ?? code;
  } catch {
    return code;
  }
};
const zoneAt = (lat: number, lon: number) => {
  try {
    return tzOf(lat, lon);
  } catch {
    return "UTC";
  }
};
const found = (b: Book, name: string, cc: string, st: string, lat: number, lon: number): Found => ({
  name,
  region: [...new Set([b.states.get(`${cc}.${st}`), country(cc)])]
    .filter((x) => x && x !== name)
    .join(", "),
  lat,
  lon,
  zone: zoneAt(lat, lon),
});

/** The post office counts Puerto Rico and the other territories as states. */
const zipPlace = (b: Book, [city, st]: Zip, lat: number, lon: number) =>
  /^(PR|GU|VI|AS|MP)$/.test(st)
    ? found(b, city, st, "", lat, lon)
    : found(b, city, "US", st, lat, lon);

const SHORT: Record<string, string> = {
  nyc: "new york city",
  ny: "new york city",
  la: "los angeles",
  sf: "san francisco",
  philly: "philadelphia",
  joburg: "johannesburg",
};
const LANDS: Record<string, string> = {
  usa: "US",
  america: "US",
  uk: "GB",
  england: "GB",
  scotland: "GB",
  wales: "GB",
  britain: "GB",
  uae: "AE",
  holland: "NL",
  turkey: "TR",
  "ivory coast": "CI",
  "south korea": "KR",
  "czech republic": "CZ",
  "cape verde": "CV",
};

/** Does "ny", "new york" or "usa" describe where this city is? */
function isIn(b: Book, c: City, rest: string) {
  if (!rest) return true;
  const state = plain(b.states.get(`${c[1]}.${c[2]}`) ?? "");
  const nation = plain(country(c[1]));
  const one = (w: string) =>
    LANDS[w] === c[1] ||
    w === c[1].toLowerCase() ||
    w === c[2].toLowerCase() ||
    (w.length > 2 && (state.startsWith(w) || nation.startsWith(w)));
  if (one(rest)) return true;
  // "ny usa", "kwazulu natal south africa"
  const words = rest.split(" ");
  return words.some(
    (_, i) => i > 0 && one(words.slice(0, i).join(" ")) && one(words.slice(i).join(" ")),
  );
}

/** Up to six places for what somebody typed: a city, a city and where it is, or a US ZIP code. */
export async function find(typed: string): Promise<Found[]> {
  const b = await open();
  const zip = /^\s*(\d{5})(-\d{4})?\s*$/.exec(typed)?.[1];
  if (zip) {
    const z = b.zips.get(zip);
    return z ? [zipPlace(b, z, z[2], z[3])] : [];
  }
  const parts = typed.split(",").map(plain).filter(Boolean);
  if (!parts.length || parts[0].length < 2) return [];
  const tries: [string, string][] = [];
  if (parts.length > 1) tries.push([parts[0], parts.slice(1).join(" ")]);
  else {
    const w = parts[0].split(" ");
    for (let i = w.length; i > 0; i--) tries.push([w.slice(0, i).join(" "), w.slice(i).join(" ")]);
  }
  for (const [said, rest] of tries) {
    const name = SHORT[said] ?? said;
    const hits: [number, City][] = [];
    for (let i = 0; i < b.keys.length; i++) {
      const k = b.keys[i];
      if (!k.startsWith(name) || !isIn(b, b.cities[i], rest)) continue;
      const people = Math.log10(b.cities[i][5] + 10);
      hits.push([people + (k === name ? 2 : k[name.length] === " " ? 1 : 0), b.cities[i]]);
    }
    if (!hits.length) continue;
    const out: Found[] = [];
    for (const [, c] of hits.sort((x, y) => y[0] - x[0])) {
      const f = found(b, c[0], c[1], c[2], c[3], c[4]);
      if (!out.some((o) => o.name === f.name && o.region === f.region)) out.push(f);
      if (out.length === 6) break;
    }
    return out;
  }
  return [];
}

const km = (a: number, b: number, c: number, d: number) =>
  Math.hypot(
    (a - c) * 111.2,
    (((b - d + 540) % 360) - 180) * 111.3 * Math.cos((a * Math.PI) / 180),
  );

/** The town a point is in, or null out at sea and far from anywhere. */
export async function nearest(lat: number, lon: number): Promise<Found | null> {
  const b = await open();
  // The post office knows Brooklyn from New York, which most maps do not.
  let zip: Zip | undefined,
    least = 12;
  for (const z of b.zips.values()) {
    if (Math.abs(z[2] - lat) > 0.12) continue;
    const d = km(lat, lon, z[2], z[3]);
    if (d < least) [least, zip] = [d, z];
  }
  if (zip) return zipPlace(b, zip, lat, lon);
  // A big city reaches further from its middle than a village does.
  let best: City | undefined,
    score = Infinity;
  for (const c of b.cities) {
    if (Math.abs(c[3] - lat) > 0.6) continue;
    const d = km(lat, lon, c[3], c[4]);
    if (d > 60) continue;
    const s = (d + 0.5) / (1.5 + Math.sqrt(c[5] / 9000));
    if (s < score) [score, best] = [s, c];
  }
  return best ? found(b, best[0], best[1], best[2], lat, lon) : null;
}

const names = new Map<string, string | null>();
/** One name for a time zone that has had several, like Calcutta and Kolkata. */
function same(zone: string) {
  if (!names.has(zone))
    try {
      names.set(zone, new Intl.DateTimeFormat("en", { timeZone: zone }).resolvedOptions().timeZone);
    } catch {
      names.set(zone, null);
    }
  return names.get(zone);
}

/** The biggest city keeping this clock: the best guess when nothing else is known. */
export async function biggestIn(zone: string): Promise<Found | null> {
  const b = await open();
  const z = same(zone);
  const c = z && b.cities.slice(0, 40000).find((x) => same(zoneAt(x[3], x[4])) === z);
  return c ? found(b, c[0], c[1], c[2], c[3], c[4]) : null;
}

/** Whether two places tell the same time in winter and in summer. */
function sameClock(a: string, b: string) {
  const year = new Date().getUTCFullYear();
  return [0, 6].every((m) => {
    const at = (timeZone: string) =>
      new Date(Date.UTC(year, m, 15)).toLocaleString("en", { timeZone });
    return at(a) === at(b);
  });
}

/** Where a visitor probably is, from the host's own reading of the connection. Nothing is kept. */
export async function guess(h: Headers, zone: string): Promise<Found | null> {
  const lat = parseFloat(h.get("x-vercel-ip-latitude") ?? ""),
    lon = parseFloat(h.get("x-vercel-ip-longitude") ?? "");
  if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
    const f = await nearest(+lat.toFixed(2), +lon.toFixed(2));
    // a connection routed through another country tells a different time from the device
    try {
      if (f && (!zone || sameClock(f.zone, zone))) return f;
    } catch {
      return f;
    }
  }
  return zone ? biggestIn(zone) : null;
}

const asked = new Map<string, Found[]>();
let next = 0;
/** For the villages, and the names in other languages, that our own list does not have. */
export async function findElsewhere(typed: string): Promise<Found[]> {
  const q = typed.trim().slice(0, 80);
  const old = asked.get(q.toLowerCase());
  if (old) return old;
  // OpenStreetMap asks for no more than one question a second
  const wait = Math.max(0, next - Date.now());
  if (wait > 4000) return [];
  next = Date.now() + wait + 1100;
  await new Promise((r) => setTimeout(r, wait));
  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&addressdetails=1&accept-language=en&q=${encodeURIComponent(q)}`,
    {
      headers: { "user-agent": "HumanWeather/1.0 https://www.humanweather.social" },
      signal: AbortSignal.timeout(6000),
    },
  );
  if (!res.ok) throw new Error(`OpenStreetMap answered ${res.status}`);
  const list = (await res.json()) as {
    name?: string;
    display_name: string;
    lat: string;
    lon: string;
    category?: string;
    type?: string;
    address?: Record<string, string>;
  }[];
  const out: Found[] = [];
  for (const x of list) {
    if (x.category !== "place" && x.category !== "boundary") continue;
    const a = x.address ?? {};
    const name =
      // a postcode from another country is shown as the town it belongs to
      (x.type === "postcode" && (a.city ?? a.town ?? a.village)) ||
      x.name ||
      x.display_name.split(",")[0];
    const lat = +(+x.lat).toFixed(2),
      lon = +(+x.lon).toFixed(2);
    const region = [a.state ?? a.county, a.country].filter((r) => r && r !== name).join(", ");
    if (!out.some((o) => o.name === name && o.region === region))
      out.push({ name, region, lat, lon, zone: zoneAt(lat, lon) });
  }
  if (asked.size > 500) asked.clear();
  asked.set(q.toLowerCase(), out);
  return out;
}
