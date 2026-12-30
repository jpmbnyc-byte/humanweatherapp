export type Hour = "first" | "high" | "lamp" | "night";
export type Weather = "heavy" | "restless" | "clear";
export type Piece = { w: Weather; title: string; by: string; s: number; src: string; host: string };
export const PLAYERS: Record<Hour, Piece[]>;
export function introduce(piece: Piece): string;
export function programme(room: Hour, w: Weather, minutes: number): (Piece & { room: Hour })[];
