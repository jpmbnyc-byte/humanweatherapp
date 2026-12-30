import type { Piece } from "./players.js";
export type Line = { id: string; words: string };
export const VOICE: string;
export const LINES: Line[];
export function pieceLine(piece: Piece): Line | undefined;
export function toneLine(id: string): Line | undefined;
