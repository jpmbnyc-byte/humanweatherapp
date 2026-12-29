/**
 * Makes src/lib/places.data.ts, the list the app looks places up in.
 *
 *   npm i --prefix /some/empty/folder cities.json all-the-cities zipcodes
 *   node scripts/places.mjs /some/empty/folder
 *
 * Places and populations are GeoNames (CC BY 4.0). ZIP codes are from the zipcodes package (BSD).
 */
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { brotliCompressSync, constants } from "node:zlib";

const need = createRequire(`${process.argv[2]}/x.js`);
const plain = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const people = new Map();
const around = new Map();
for (const c of need("all-the-cities")) {
  const [lon, lat] = c.loc.coordinates;
  const k = `${plain(c.name)}|${c.country}`;
  if (!people.has(k)) people.set(k, []);
  people.get(k).push([lat, lon, c.population]);
  const g = `${c.country}|${lat.toFixed(1)}|${lon.toFixed(1)}`;
  if (!around.has(g)) around.set(g, []);
  around.get(g).push({ name: c.name, lat, lon, people: c.population });
}
/** Its size, and the name people know it by: the newer list has a few, like "Ballitoville", nobody uses. */
function known(c) {
  const same = (people.get(`${plain(c.name)}|${c.country}`) ?? []).filter(
    (p) => Math.abs(p[0] - c.lat) < 0.2 && Math.abs(p[1] - c.lng) < 0.2,
  );
  if (same.length) return [c.name, Math.max(...same.map((p) => p[2]))];
  const g = `${c.country}|${(+c.lat).toFixed(1)}|${(+c.lng).toFixed(1)}`;
  const was = (around.get(g) ?? []).find(
    (o) =>
      Math.abs(o.lat - c.lat) < 0.01 &&
      Math.abs(o.lon - c.lng) < 0.01 &&
      (plain(c.name).startsWith(plain(o.name)) || plain(o.name).startsWith(plain(c.name))),
  );
  return was ? [was.name, was.people] : [c.name, 0];
}
const cities = need("cities.json")
  .map((c) => {
    const [name, size] = known(c);
    return [name, c.country, c.admin1, (+c.lat).toFixed(2), (+c.lng).toFixed(2), size];
  })
  .sort((a, b) => b[5] - a[5]);
const states = need("cities.json/admin1.json").map((a) => [a.code, a.name]);
const zips = Object.values(need("zipcodes").codes)
  .filter((z) => z.country === "US" && /^\d{5}$/.test(z.zip) && z.latitude && z.longitude)
  // army and navy post offices have codes too, spread across the world
  .filter((z) => !/^A[AEP]$/.test(z.state) && !/^[AFD]PO$/i.test(z.city))
  .map((z) => [z.zip, z.city, z.state, (+z.latitude).toFixed(2), (+z.longitude).toFixed(2)]);

const text = [cities, states, zips].map((t) => t.map((r) => r.join("\t")).join("\n")).join("\n\n");
const packed = brotliCompressSync(text, {
  params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_LGWIN]: 24 },
}).toString("base64");
writeFileSync(
  new URL("../src/lib/places.data.ts", import.meta.url),
  `// Made by scripts/places.mjs. Places: GeoNames, CC BY 4.0.\nexport const PLACES = "${packed}";\n`,
);
console.log(cities.length, "places", states.length, "regions", zips.length, "ZIP codes", packed.length, "bytes");
