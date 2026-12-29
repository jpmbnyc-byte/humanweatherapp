import "@tanstack/react-start/server-only";
import { brotliDecompressSync } from "node:zlib";
import tzOf from "@photostructure/tz-lookup";
import { plain } from "./plain";

export { plain };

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
type Book = {
  /** biggest first */
  cities: City[];
  /** every name of every city, in order, each with the city it belongs to */
  names: string[];
  whose: Int32Array;
  states: Map<string, string>;
  zips: Map<string, Zip>;
};

let book: Promise<Book> | undefined;
const open = () =>
  (book ??= import("./places.data").then(({ PLACES }) => {
    const [a, b, c, d] = brotliDecompressSync(Buffer.from(PLACES, "base64"))
      .toString()
      .split("\n\n")
      .map((t) => t.split("\n"));
    const whose = new Int32Array(d.length);
    const names = d.map((l, i) => {
      const t = l.lastIndexOf("\t");
      whose[i] = parseInt(l.slice(t + 1), 36);
      return l.slice(0, t);
    });
    const row = (l: string) => l.split("\t");
    return {
      cities: a.map((l): City => {
        const r = row(l);
        return [r[0], r[1], r[2], +r[3], +r[4], +r[5]];
      }),
      names,
      whose,
      states: new Map(b.map((l) => row(l) as [string, string])),
      zips: new Map(
        c.map((l) => {
          const r = row(l);
          return [r[0], [r[1], r[2], +r[3], +r[4]]];
        }),
      ),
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
  "united states of america": "US",
  "northern ireland": "GB",
  burma: "MM",
  deutschland: "DE",
  espana: "ES",
  italia: "IT",
  brasil: "BR",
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

/** Where names beginning with this start in the list. */
function start(names: string[], q: string) {
  let lo = 0,
    hi = names.length;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (names[m] < q) lo = m + 1;
    else hi = m;
  }
  return lo;
}

/** How many letters are wrong, missing, extra or swapped, giving up past `most`. */
export function slips(a: string, b: string, most: number): number {
  if (Math.abs(a.length - b.length) > most) return most + 1;
  let two: number[] = [],
    one = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let least = i;
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(one[j] + 1, row[j - 1] + 1, one[j - 1] + same);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        v = Math.min(v, two[j - 2] + 1);
      row.push(v);
      if (v < least) least = v;
    }
    if (least > most) return most + 1;
    two = one;
    one = row;
  }
  return one[b.length];
}

/** Ways to read what was typed: "paris france" is Paris in France, or somewhere called Paris France. */
function readings(typed: string): [string, string][] {
  const parts = typed.split(",").map(plain).filter(Boolean);
  if (!parts.length || parts[0].length < 2) return [];
  if (parts.length > 1) return [[parts[0], parts.slice(1).join(" ")]];
  const w = parts[0].split(" ");
  return w.map((_, i): [string, string] => {
    const n = w.length - i;
    return [w.slice(0, n).join(" "), w.slice(n).join(" ")];
  });
}

const MOST = 8;
function best(b: Book, scores: Map<number, number>): Found[] {
  const out: Found[] = [];
  for (const [i] of [...scores].sort((x, y) => y[1] - x[1])) {
    const c = b.cities[i];
    const f = found(b, c[0], c[1], c[2], c[3], c[4]);
    if (!out.some((o) => o.name === f.name && o.region === f.region)) out.push(f);
    if (out.length === MOST) break;
  }
  return out;
}

/** Places for what somebody typed: a city, a city and where it is, or a US ZIP code. */
export const find = async (typed: string) => (await search(typed)).places;

async function search(typed: string): Promise<{ places: Found[]; exact: boolean }> {
  const b = await open();
  const zip = /^\s*(\d{5})(-\d{4})?\s*$/.exec(typed)?.[1];
  if (zip) {
    const z = b.zips.get(zip);
    return { places: z ? [zipPlace(b, z, z[2], z[3])] : [], exact: true };
  }
  for (const [said, rest] of readings(typed)) {
    const name = SHORT[said] ?? said;
    const scores = new Map<number, number>();
    let exact = false;
    for (let n = start(b.names, name); n < b.names.length && b.names[n].startsWith(name); n++) {
      const i = b.whose[n],
        k = b.names[n];
      if (rest && !isIn(b, b.cities[i], rest)) continue;
      exact ||= k === name;
      // the name it goes by now counts for more than one it once had
      const s =
        Math.log10(b.cities[i][5] + 10) +
        (k === name ? 2 : k[name.length] === " " ? 1 : 0) -
        (k === plain(b.cities[i][0]) ? 0 : 0.7);
      if (s > (scores.get(i) ?? 0)) scores.set(i, s);
    }
    if (scores.size) return { places: best(b, scores), exact };
  }
  return { places: [], exact: false };
}

/** For a slip of the finger: "Johanesburg", "Philadelpia". Only places big enough to be meant. */
export async function findClose(typed: string): Promise<Found[]> {
  if (/\d/.test(typed)) return [];
  const b = await open();
  for (const [name, rest] of readings(typed)) {
    if (name.length < 4) continue;
    const most = name.length < 7 ? 1 : 2;
    const scores = new Map<number, number>();
    let least = most;
    for (let n = 0; n < b.names.length; n++) {
      const i = b.whose[n],
        k = b.names[n];
      if (b.cities[i][5] < 5000 || Math.abs(k.length - name.length) > most) continue;
      // only by the name it has now: Amman was called Philadelphia once
      if (k !== plain(b.cities[i][0])) continue;
      const d = slips(name, k, most);
      if (d > least || (rest && !isIn(b, b.cities[i], rest))) continue;
      if (d < least) {
        least = d;
        scores.clear();
      }
      // people nearly always get the first letter right
      const s = Math.log10(b.cities[i][5]) - (k[0] === name[0] ? 0 : 2);
      if (s > (scores.get(i) ?? -9)) scores.set(i, s);
    }
    if (scores.size) return best(b, scores).slice(0, 5);
  }
  return [];
}

/** What to show: what was typed, and where that is only the start of a few names, what was meant. */
export async function suggest(typed: string): Promise<{ places: Found[]; close: boolean }> {
  const { places, exact } = await search(typed);
  if (exact || places.length > 3) return { places, close: false };
  const others = (await findClose(typed)).filter(
    (o) => !places.some((p) => p.name === o.name && p.region === o.region),
  );
  return { places: [...places, ...others].slice(0, MOST), close: !places.length };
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
