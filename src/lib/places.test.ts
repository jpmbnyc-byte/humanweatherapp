import { describe, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-start/server-only", () => ({}));
import { biggestIn, find, findClose, guess, nearest, slips, suggest } from "./places.server";

const first = async (q: string) => {
  const f = (await find(q))[0];
  return f ? `${f.name}, ${f.region} [${f.zone}]` : null;
};

describe("finding a place", () => {
  it.each([
    ["11216", "Brooklyn, New York, United States [America/New_York]"],
    ["11216-1234", "Brooklyn, New York, United States [America/New_York]"],
    ["07002", "Bayonne, New Jersey, United States [America/New_York]"],
    ["96813", "Honolulu, Hawaii, United States [Pacific/Honolulu]"],
    ["00901", "San Juan, Puerto Rico [America/Puerto_Rico]"],
    ["brooklyn", "Brooklyn, New York, United States [America/New_York]"],
    ["Bayonne", "Bayonne, New Jersey, United States [America/New_York]"],
    ["bayonne france", "Bayonne, New Aquitaine, France [Europe/Paris]"],
    ["Springfield, IL", "Springfield, Illinois, United States [America/Chicago]"],
    ["portland maine", "Portland, Maine, United States [America/New_York]"],
    ["new york", "New York, United States [America/New_York]"],
    ["nyc", "New York, United States [America/New_York]"],
    ["london", "London, England, United Kingdom [Europe/London]"],
    ["london ontario", "London, Ontario, Canada [America/Toronto]"],
    ["paris", "Paris, Île-de-France, France [Europe/Paris]"],
    ["sao paulo", "São Paulo, Brazil [America/Sao_Paulo]"],
    ["Ballito", "Ballito, KwaZulu-Natal, South Africa [Africa/Johannesburg]"],
    ["cape town south africa", "Cape Town, Western Cape, South Africa [Africa/Johannesburg]"],
    ["port au prince", "Port-au-Prince, Ouest, Haiti [America/Port-au-Prince]"],
    ["Kathmandu", "Kathmandu, Bagmati Province, Nepal [Asia/Kathmandu]"],
    ["auckland", "Auckland, New Zealand [Pacific/Auckland]"],
    ["tromso norway", "Tromsø, Troms, Norway [Europe/Oslo]"],
    ["lodz", "Łódź, Łódź Voivodeship, Poland [Europe/Warsaw]"],
    ["st louis", "St. Louis, Missouri, United States [America/Chicago]"],
    ["cologne", "Cologne, North Rhine-Westphalia, Germany [Europe/Berlin]"],
    ["köln", "Cologne, North Rhine-Westphalia, Germany [Europe/Berlin]"],
    ["geneva", "Geneva, Switzerland [Europe/Zurich]"],
    ["seville", "Seville, Andalusia, Spain [Europe/Madrid]"],
    ["venice", "Venice, Veneto, Italy [Europe/Rome]"],
    ["harlem", "Harlem, New York, United States [America/New_York]"],
    ["bombay", "Mumbai, Maharashtra, India [Asia/Kolkata]"],
    ["東京", "Tokyo, Japan [Asia/Tokyo]"],
    ["Москва", "Moscow, Russia [Europe/Moscow]"],
    ["ft. worth", "Fort Worth, Texas, United States [America/Chicago]"],
    ["mt vernon, ny", "Mount Vernon, New York, United States [America/New_York]"],
    ["redding, ct", "Redding, Connecticut, United States [America/New_York]"],
    ["glen mills pa", "Glen Mills, Pennsylvania, United States [America/New_York]"],
    ["tokyo", "Tokyo, Japan [Asia/Tokyo]"],
  ])("%s", async (q, want) => {
    expect(await first(q)).toBe(want);
  });
  it("says so when there is no such place", async () => {
    expect(await find("zzqqx")).toEqual([]);
    expect(await find("00000")).toEqual([]);
    expect(await find(" , ")).toEqual([]);
  });
});

describe("a slip of the finger", () => {
  it.each([
    ["Johanesburg", "Johannesburg"],
    ["Philadelpia", "Philadelphia"],
    ["Brookyln", "Brooklyn"],
    ["Cincinatti, Ohio", "Cincinnati"],
    ["Balito", "Ballito"],
  ])("%s", async (q, name) => {
    expect((await suggest(q)).places.map((p) => p.name)).toContain(name);
  });
  it("leaves a right answer alone", async () => {
    expect((await suggest("Firenze")).places.map((p) => p.name)).toEqual(["Florence"]);
    expect((await suggest("11216")).places).toHaveLength(1);
  });
  it("does not stretch to anything", async () => {
    expect(await findClose("xqzzyplonk")).toEqual([]);
    expect(await findClose("00000")).toEqual([]);
    expect(slips("brookyln", "brooklyn", 2)).toBe(1);
    expect(slips("abc", "xyzabc", 2)).toBe(3);
  });
});

describe("naming where a device is", () => {
  it.each([
    [40.68, -73.95, "Brooklyn"],
    [40.71, -73.95, "Brooklyn"],
    [40.59, -73.96, "Brooklyn"],
    [40.76, -73.98, "New York"],
    [40.67, -74.11, "Bayonne"],
    [40.85, -73.88, "Bronx"],
    [-29.54, 31.21, "Ballito"],
    [-29.86, 31.02, "Durban"],
    [51.51, -0.13, "London"],
    [48.86, 2.35, "Paris"],
    [6.45, 3.39, "Lagos"],
    [35.68, 139.69, "Tokyo"],
    [-33.87, 151.21, "Sydney"],
    [69.65, 18.96, "Tromsø"],
  ])("%s, %s is %s", async (lat, lon, name) => {
    expect((await nearest(lat, lon))?.name).toBe(name);
  });
  it("makes nothing up out at sea", async () => {
    expect(await nearest(0, -30)).toBeNull();
  });
});

describe("a guess, before anyone has said", () => {
  const from = (lat: string, lon: string) =>
    new Headers({ "x-vercel-ip-latitude": lat, "x-vercel-ip-longitude": lon });
  it("goes by the connection", async () => {
    expect((await guess(from("40.65", "-73.95"), "America/New_York"))?.name).toBe("Brooklyn");
  });
  it("trusts the device's clock over a connection routed through another country", async () => {
    expect((await guess(from("52.37", "4.89"), "Africa/Lagos"))?.name).toBe("Lagos");
  });
  it("goes by the clock when that is all there is", async () => {
    expect((await biggestIn("Africa/Johannesburg"))?.region).toContain("South Africa");
    expect((await biggestIn("Asia/Calcutta"))?.region).toContain("India");
    expect(await guess(new Headers(), "Not/AZone")).toBeNull();
  });
});
