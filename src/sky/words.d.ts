export type Word = { w: string; x: number; y: number; means: string };
export const WORDS: Word[];
export function nearest(x: number, y: number, n?: number): Word[];
export function find(w: string): Word | undefined;
export function groupOf(x: number, y: number): "clear" | "restless" | "heavy";
export function windOf(y: number): string;
export function pressureOf(x: number): string;
export const LEAN: string[];
