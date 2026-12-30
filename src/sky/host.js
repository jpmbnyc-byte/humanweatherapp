import { PLAYERS, introduce } from "./players.js";
import { TONES } from "./tones.js";

/**
 * The host, out loud. The words are the ones on the screen, read by a computer voice called
 * Sasha, from Deepgram. They are made when the site is built (scripts/host-voice.mjs).
 *
 * The host is never in the way of the music. If a line is not here in time, the music starts.
 */
export const VOICE = "flux-sasha-en";

/** Changes when the words or the voice change, so an old reading is never played by mistake. */
const stamp = (t) => {
  let h = 5381;
  for (const c of VOICE + t) h = ((h * 33) ^ c.codePointAt(0)) >>> 0;
  return h.toString(36);
};
const line = (id, words) => ({ id: `${id}-${stamp(words)}`, words });

const pieces = Object.entries(PLAYERS).flatMap(([room, list]) =>
  list.map((q) => [q.src, line(`${room}-${q.w}`, introduce(q))]),
);
const byPiece = new Map(pieces),
  byTone = new Map(TONES.map((t) => [t[0], line(t[0], t[4])]));

export const LINES = [...byPiece.values(), ...byTone.values()];
export const pieceLine = (q) => byPiece.get(q.src);
export const toneLine = (id) => byTone.get(id);

const KEY = "hw-host-1";
let on = true,
  here = false; // whether her voice has been heard from yet
try {
  on = localStorage.getItem(KEY) !== "quiet";
} catch {
  /* private browsing, or the server */
}
const kept = new Map(); // id: a promise of a file, or null when there is none to be had

export const HOST = {
  on: () => on,
  here: () => here,
  set(v) {
    on = v;
    try {
      localStorage.setItem(KEY, v ? "speaking" : "quiet");
    } catch {
      /* it lasts until the page closes */
    }
  },
  /** Fetch a line before it is wanted, so it starts with the tap. */
  ready(l) {
    if (!on || !l) return Promise.resolve(null);
    if (!kept.has(l.id)) {
      const get = (at) =>
        fetch(at)
          .then((r) => (r.ok && /^audio/.test(r.headers.get("content-type") || "") ? r.blob() : null))
          .catch(() => null);
      // made with the site, or else made now by the server
      const got = get(`/host/${l.id}.mp3`)
        .then((b) => b || get(`/api/host/${l.id}`))
        .then((b) => (b ? URL.createObjectURL(b) : null))
        .then((url) => {
          if (url) here = true;
          else kept.delete(l.id);
          return url;
        });
      kept.set(l.id, got);
    }
    return kept.get(l.id);
  },
  /** For the player: a way to get this line, or nothing when the host is quiet. */
  clip: (l) => (on && l ? () => HOST.ready(l) : null),
};
