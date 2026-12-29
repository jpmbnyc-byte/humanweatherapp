import "@tanstack/react-start/server-only";

/** "40.7,-73.9": a square about seven miles across, which is as closely as the weather is asked for. */
export function square(at: string): string | null {
  const m = /^(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)$/.exec(at);
  if (!m || Math.abs(+m[1]) > 90 || Math.abs(+m[2]) > 180) return null;
  return m
    .slice(1)
    .map((n) => (Math.round(+n * 10) / 10 || 0).toFixed(1))
    .join(",");
}
const cache = new Map<string, { until: number; value: Promise<unknown> }>();
function cached(key: string, minutes: number, load: () => Promise<unknown>) {
  const old = cache.get(key);
  if (old && old.until > Date.now()) return old.value;
  const item = {
    until: Date.now() + minutes * 60000,
    value: load().catch(() => {
      item.until = Date.now() + 300000;
      return null;
    }),
  };
  if (cache.size > 600) cache.delete(cache.keys().next().value!);
  cache.set(key, item);
  return item.value;
}
async function get(url: string) {
  const res = await fetch(url, {
    headers: {
      "user-agent": "HumanWeather/1.0 https://www.humanweather.social",
    },
    signal: AbortSignal.timeout(4000),
  });
  if (!res.ok) throw Error("Feed unavailable");
  return res.json();
}
type Sample = { time: number; cloud: number; symbol?: string };
function forecast(source: string, samples: Sample[]) {
  const hours = samples.filter(
    (s) =>
      Number.isFinite(s.time) &&
      Math.abs(s.time - Date.now()) < 36 * 3600000 &&
      Number.isFinite(s.cloud) &&
      s.cloud >= 0 &&
      s.cloud <= 100,
  );
  if (!hours.length) throw Error("No forecast");
  return { source, hours };
}
async function clouds(id: string) {
  const [lat, lon] = id.split(",");
  const query = "lat=" + lat + "&lon=" + lon;
  const key = process.env.METEOBLUE_API_KEY;
  if (key) {
    const mb = await cached("mb:" + id, 360, async () => {
      const data = (
        await get(
          "https://my.meteoblue.com/packages/clouds-3h?" +
            query +
            "&format=json&timeformat=unixtime&apikey=" +
            encodeURIComponent(key),
        )
      ).data_3h;
      return forecast(
        "meteoblue",
        data.time.map((t: number, i: number) => ({
          time: t * 1000,
          cloud: data.totalcloudcover[i],
        })),
      );
    });
    if (mb) return mb;
  }
  return cached("met:" + id, 60, async () => {
    const data = await get("https://api.met.no/weatherapi/locationforecast/2.0/compact?" + query);
    return forecast(
      "MET Norway",
      data.properties.timeseries.map(
        (x: {
          time: string;
          data: {
            instant: { details: { cloud_area_fraction: number } };
            next_1_hours?: { summary?: { symbol_code?: string } };
          };
        }) => ({
          time: Date.parse(x.time),
          cloud: x.data.instant.details.cloud_area_fraction,
          symbol: x.data.next_1_hours?.summary?.symbol_code,
        }),
      ),
    );
  });
}
export async function skyFeeds(at: string) {
  const id = square(at);
  const [weather, solar, fireball] = await Promise.all([
    id ? clouds(id) : null,
    cached("solar", 10, async () => {
      const [f] = await get(
        "https://services.swpc.noaa.gov/json/goes/primary/xray-flares-latest.json",
      );
      if (!Number.isFinite(Date.parse(f.max_time)) || !/^[ABCMX][0-9.]+$/.test(f.max_class))
        throw Error();
      return { time: f.max_time, peak: f.max_class };
    }),
    cached("fire", 720, async () => {
      const f = await get("https://ssd-api.jpl.nasa.gov/fireball.api?limit=1");
      const time = Date.parse(f.data[0][f.fields.indexOf("date")].replace(" ", "T") + "Z");
      if (!Number.isFinite(time)) throw Error();
      return { time };
    }),
  ]);
  return { weather, solar, fireball };
}
