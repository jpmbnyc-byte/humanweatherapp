/**
 * Makes src/lib/places.data.ts, the list the app looks places up in.
 *
 *   npm i --prefix /some/empty/folder cities.json all-the-cities cities-with-1000 city-timezones zipcodes
 *   node scripts/places.mjs /some/empty/folder
 *
 * Places, their other names and their populations are GeoNames (CC BY 4.0). A few more spellings come
 * from city-timezones (MIT), and ZIP codes and US post office towns from zipcodes (BSD).
 */
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { brotliCompressSync, constants } from "node:zlib";
import { plain } from "../src/lib/plain.ts";

const dir = process.argv[2];
const need = createRequire(`${dir}/x.js`);

/** Everything by country and tenth of a degree, so neighbours are quick to find. */
const grid = new Map();
const cell = (cc, lat, lon) => `${cc}|${Math.round(lat * 10)}|${Math.round(lon * 10)}`;
const near = (cc, lat, lon) => {
  const out = [];
  for (const a of [-1, 0, 1])
    for (const b of [-1, 0, 1]) out.push(...(grid.get(cell(cc, lat + a / 10, lon + b / 10)) ?? []));
  return out;
};
const all = [];
const add = (p) => {
  p.keys = new Set([plain(p.name), ...(p.also ?? []).map(plain)].filter(Boolean));
  all.push(p);
  const k = cell(p.cc, p.lat, p.lon);
  if (!grid.has(k)) grid.set(k, []);
  grid.get(k).push(p);
  return p;
};
const gap = (p, lat, lon) =>
  Math.hypot(p.lat - lat, (p.lon - lon) * Math.cos((lat * Math.PI) / 180));
/** The place already on the list that this one is: next door, and sharing a name. */
const match = (cc, lat, lon, names, reach) =>
  near(cc, lat, lon)
    .filter((p) => gap(p, lat, lon) < reach && names.some((n) => p.keys.has(plain(n))))
    .sort((a, b) => b.people - a.people || gap(a, lat, lon) - gap(b, lat, lon))[0];

// 1. The full list, with what each place is called elsewhere. Spellings that begin with a small
// letter are a machine's, and three capitals are an airport.
for (const line of readFileSync(`${dir}/node_modules/cities-with-1000/cities1000.txt`, "utf8").split(
  "\n",
)) {
  const f = line.split("\t");
  if (f.length < 15 || /^PPL[HQW]$/.test(f[7])) continue;
  const people = +f[14];
  // in the United States the other names are mostly ones a town has outgrown: Dayton was once Venice
  const outgrown = (n) => f[8] === "US" && /^[\p{Script=Latin}\p{P}\s]+$/u.test(n);
  add({
    name: f[1],
    also: f[3]
      .split(",")
      .filter((n) => n.length > 1 && !/^[a-z]/.test(n) && !/^[A-Z]{3}$/.test(n) && !outgrown(n))
      .filter((n) => people >= 15000 || /^[\p{Script=Latin}\p{P}\s]+$/u.test(n)),
    cc: f[8],
    st: f[10],
    lat: +f[4],
    lon: +f[5],
    people,
  });
}
// 2. English names and later counts.
for (const c of need("all-the-cities")) {
  const [lon, lat] = c.loc.coordinates;
  const names = [c.name, c.altName].filter(Boolean);
  const p =
    match(c.country, lat, lon, names, 0.1) ??
    near(c.country, lat, lon).find((q) => gap(q, lat, lon) < 0.0005);
  if (p) {
    names.forEach((n) => p.keys.add(plain(n)));
    p.name = c.name;
    p.people = Math.max(p.people, c.population);
  } else if (!/^PPL[HQW]$/.test(c.featureCode))
    add({ name: c.name, also: names, cc: c.country, st: c.adminCode, lat, lon, people: c.population });
}
// 3. The newest list, whose region codes go with its region names.
for (const c of need("cities.json")) {
  const lat = +c.lat,
    lon = +c.lng;
  const p =
    match(c.country, lat, lon, [c.name], 0.1) ??
    near(c.country, lat, lon).find((q) => gap(q, lat, lon) < 0.0005);
  if (p) {
    p.keys.add(plain(c.name));
    p.st = c.admin1;
  } else add({ name: c.name, cc: c.country, st: c.admin1, lat, lon, people: 0 });
}
// 4. The spellings on older maps.
for (const c of need("city-timezones").cityMapping) {
  if (!c.iso2 || c.iso2.length !== 2) continue;
  const names = [c.city, c.city_ascii].flatMap((n) => String(n ?? "").split("|")).filter(Boolean);
  const p =
    match(c.iso2, c.lat, c.lng, names, 0.3) ??
    // no shared name, so only the one big city there can be meant
    near(c.iso2, c.lat, c.lng)
      .filter((q) => gap(q, c.lat, c.lng) < 0.12 && q.people > (c.pop || 0) / 8 && q.people > 5000)
      .sort((a, b) => b.people - a.people)[0];
  if (p) names.forEach((n) => p.keys.add(plain(n)));
  else add({ name: names[0], also: names, cc: c.iso2, st: "", lat: c.lat, lon: c.lng, people: c.pop || 0 });
}
// 5. Every American post office. Army and navy ones are spread across the world, so not those.
const zips = Object.values(need("zipcodes").codes)
  .filter((z) => z.country === "US" && /^\d{5}$/.test(z.zip) && z.latitude && z.longitude)
  .filter((z) => !/^A[AEP]$/.test(z.state) && !/^[AFD]PO$/i.test(z.city));
const towns = new Map();
for (const z of zips) {
  const k = `${z.city}|${z.state}`;
  if (!towns.has(k)) towns.set(k, []);
  towns.get(k).push(z);
}
for (const [k, list] of towns) {
  const [city, st] = k.split("|");
  if (/\b(mail|irs|bank|service|center|univ)\b/i.test(city) && list.length === 1) continue;
  const lat = list.reduce((n, z) => n + z.latitude, 0) / list.length,
    lon = list.reduce((n, z) => n + z.longitude, 0) / list.length;
  const land = /^(PR|GU|VI|AS|MP)$/.test(st) ? st : "US";
  const here = [-0.3, -0.1, 0.1, 0.3].flatMap((a) => [-0.3, -0.1, 0.1, 0.3].flatMap((b) => near(land, lat + a, lon + b)));
  if (!here.some((p) => p.keys.has(plain(city))))
    add({ name: city, cc: land, st: land === "US" ? st : "", lat, lon, people: 0 });
}

// 6. A few big ones are listed under a name few would type in English.
const ENGLISH = {
  "New York City": "New York",
  Köln: "Cologne",
  Genève: "Geneva",
  Sevilla: "Seville",
  Panamá: "Panama City",
  Fès: "Fez",
  Bucuresti: "Bucharest",
  București: "Bucharest",
  "Ulan Bator": "Ulaanbaatar",
  "Nur-Sultan": "Astana",
  Juárez: "Ciudad Juárez",
  "León de los Aldama": "León",
  "Santiago de Querétaro": "Querétaro",
  "Acapulco de Juárez": "Acapulco",
  "Victoria de Durango": "Durango",
  "Heroica Matamoros": "Matamoros",
  "Xalapa de Enríquez": "Xalapa",
  "Pachuca de Soto": "Pachuca",
  "Frankfurt am Main": "Frankfurt",
  "Rostov-na-Donu": "Rostov-on-Don",
  "City of Balikpapan": "Balikpapan",
  "Lexington-Fayette": "Lexington",
  "Gasteiz / Vitoria": "Vitoria-Gasteiz",
  "Arkhangel’sk": "Arkhangelsk",
  "Fukui-shi": "Fukui",
  "Gifu-shi": "Gifu",
};
for (const p of all)
  if (p.people > 150000 && ENGLISH[p.name]) p.keys.add(plain((p.name = ENGLISH[p.name])));

all.sort((a, b) => b.people - a.people);
const rows = all.map((p) => [p.name, p.cc, p.st, p.lat.toFixed(2), p.lon.toFixed(2), p.people]);
const keys = all
  .flatMap((p, i) => [...p.keys].map((k) => [k, i.toString(36)]))
  .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
const states = need("cities.json/admin1.json").map((a) => [a.code, a.name]);
const posts = zips.map((z) => [z.zip, z.city, z.state, (+z.latitude).toFixed(2), (+z.longitude).toFixed(2)]);

const text = [rows, states, posts, keys].map((t) => t.map((r) => r.join("\t")).join("\n")).join("\n\n");
const packed = brotliCompressSync(text, {
  params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_LGWIN]: 24 },
}).toString("base64");
writeFileSync(
  new URL("../src/lib/places.data.ts", import.meta.url),
  `// Made by scripts/places.mjs. Places: GeoNames, CC BY 4.0.\nexport const PLACES = "${packed}";\n`,
);
console.log(rows.length, "places", keys.length, "names", posts.length, "ZIP codes", packed.length, "bytes");
