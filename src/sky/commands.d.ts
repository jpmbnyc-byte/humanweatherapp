export const SPOTS: Record<
  string,
  [string, string, number, number, string, number, number, number]
>;
export function way(
  la1: number,
  lo1: number,
  la2: number,
  lo2: number,
): { miles: number; turn: number };
export function ofDay(y: number, m: number, d: number): { n: number; name: string };
export const READERS: Record<string, string>;
export function inMiles(region: string, language?: string): boolean;
export function measure(miles: number, us: boolean): string;
export function drifting(lat: number, lon: number, date?: Date): Promise<number>;
