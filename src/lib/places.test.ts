import { describe, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-start/server-only", () => ({}));
import { biggestIn, find, guess, nearest } from "./places.server";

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
    ["new york", "New York City, New York, United States [America/New_York]"],
    ["nyc", "New York City, New York, United States [America/New_York]"],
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
