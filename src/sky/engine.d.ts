import type { Found, Located, Place } from "@/lib/place";
export type SkyLetter = {
  id: string;
  t: number;
  to: number;
  x: string;
  /** Set when the letter was first kept in the Tender. */
  old?: string;
};
export type SkyReading = {
  t: number;
  m: string[];
  w: string;
  k?: string;
  x?: number;
  y?: number;
  c?: string;
};
export type SkyState = {
  letters: SkyLetter[];
  readings: SkyReading[];
  gone?: Record<string, number>;
} & Record<string, unknown>;

export type SkyEssay = {
  title: string;
  series: string;
  about: string;
  date: string;
  minutes: number | null;
  url: string;
  /** The recording the Press offers with it, when there is one. */
  audio?: { src: string; seconds: number; label: string };
  free: boolean;
  opening: string[];
};

export type SkyMember = {
  active: boolean;
  until: string | null;
  lifetime: boolean;
  price: string;
  signedIn?: string | null;
  /** Set while the free week is running, as a day a person would say. */
  trialEnds?: string | null;
};

export type SkyHost = {
  key?: string;
  figure?: string;
  /** True when the live site will supply the visitor's own place. */
  here?: boolean;
  preview?: boolean;
  member?: () => SkyMember | null;
  memberExtra?: () => string;
  memberLabel?: () => string;
  privacy?: () => string;
  checkout?: () => void;
  redeem?: (code: string) => Promise<{ ok: boolean; message: string }>;
  /** Daymarks made on the earlier map, still on this phone. */
  /** The weather now at one of the places the commands were given. */
  there?: (
    at: string,
  ) => Promise<{ f: number; words: string; cloud: number; rain: boolean } | null>;
  oldMarks?: () => Promise<
    { date: Date; name: string; draw: (cv: HTMLCanvasElement, w?: number, h?: number) => void }[]
  >;
  bible?: () => Promise<unknown>;
  account?: (api: SkyApi) => void;
  canSignIn?: () => boolean;
  /** False once the free week is over and there is no membership. */
  isOpen?: () => boolean;
  trialLine?: () => string | null;
  /** Asks the device where it is, and says why if it could not. */
  locate?: () => Promise<Located>;
  choose?: (place: Found) => void;
  search?: (
    typed: string,
    more?: 0 | 1 | 2,
  ) => Promise<{ places: Found[]; osm: boolean; close: boolean }>;
  /** Lets go of the original copy, and returns a way to bring it back. */
  forget?: (letter: SkyLetter) => (() => void) | void;
  wipe?: () => void;
  onKeep?: () => void;
};

export type SkyApi = {
  say: (text: string, action?: string, run?: () => void) => void;
  go: (view: string) => void;
  refresh: () => void;
  setHere: (place: Place) => void;
  setEssay: (essay: SkyEssay) => void;
  read: () => SkyState;
  replace: (next: Partial<SkyState>) => boolean;
  dialog: HTMLDialogElement;
  destroy: () => void;
};

export function mountSky(root: HTMLElement, host?: SkyHost): SkyApi;
