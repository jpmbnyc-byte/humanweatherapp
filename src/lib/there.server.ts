import "@tanstack/react-start/server-only";
import { SPOTS } from "../sky/commands.js";

export type There = { f: number; words: string; cloud: number; rain: boolean };
type Forecast = {
  properties?: {
    timeseries?: {
      time: string;
      data: {
        instant: {
          details: { air_temperature?: number; cloud_area_fraction?: number; wind_speed?: number };
        };
        next_1_hours?: { summary?: { symbol_code?: string } };
      };
    }[];
  };
};

/** MET Norway's name for the sky, in a few plain words. */
export function inWords(code: string, cloud: number): string {
  const c = code.replace(/_(day|night|polartwilight)$/, "");
  if (/thunder/.test(c)) return "thunder";
  const how = /^light/.test(c) ? "light " : /^heavy/.test(c) ? "heavy " : "";
  if (/sleet/.test(c)) return `${how}sleet`;
  if (/snow/.test(c)) return `${how}snow`;
  if (/rain/.test(c)) return `${how}rain`;
  if (/fog/.test(c)) return "fog";
  if (cloud > 0.8) return "cloud all over";
  if (cloud > 0.4) return "some cloud";
  return cloud > 0.12 ? "a little cloud" : "clear";
}

export function readForecast(f: Forecast, now = Date.now()): There | null {
  const list = f.properties?.timeseries ?? [];
  const at = list.filter((x) => Date.parse(x.time) <= now).pop() ?? list[0];
  const d = at?.data.instant.details;
  if (typeof d?.air_temperature !== "number") return null;
  const cloud = (d.cloud_area_fraction ?? 0) / 100;
  const code = at.data.next_1_hours?.summary?.symbol_code ?? "";
  return {
    f: Math.round(d.air_temperature * 1.8 + 32),
    words: inWords(code, cloud),
    cloud,
    rain: /rain|sleet|thunder/.test(code),
  };
}

const kept = new Map<string, { at: number; now: There | null }>();
const HOUR = 3_600_000;

/** The weather at one of the ten places, asked for at most once an hour each. */
export async function weatherThere(id: string): Promise<There | null> {
  const s = Object.hasOwn(SPOTS, id) ? SPOTS[id] : undefined;
  if (!s) return null;
  const old = kept.get(id);
  if (old && Date.now() - old.at < HOUR) return old.now;
  try {
    const res = await fetch(
      `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${s[2].toFixed(2)}&lon=${s[3].toFixed(2)}`,
      {
        // MET Norway asks every app to say who it is
        headers: { "user-agent": "HumanWeather/1.0 https://www.humanweather.social" },
        signal: AbortSignal.timeout(6000),
      },
    );
    if (!res.ok) throw new Error(`MET Norway answered ${res.status}`);
    const now = readForecast((await res.json()) as Forecast);
    kept.set(id, { at: Date.now(), now });
    return now;
  } catch (err) {
    console.error("[there]", err instanceof Error ? err.message : err);
    // try again in five minutes
    kept.set(id, { at: Date.now() - HOUR + 300_000, now: old?.now ?? null });
    return old?.now ?? null;
  }
}
