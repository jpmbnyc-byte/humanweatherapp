import type { Piece } from "./players.js";
export type Line = { id: string; words: string };
export const VOICE: string;
export const LINES: Line[];
export function aloud(words: string): string;
export function pieceLine(piece: Piece): Line | undefined;
export function breathLine(weather: string): Line | undefined;
export const colorLine: Line;
export function toneLine(id: string): Line | undefined;
