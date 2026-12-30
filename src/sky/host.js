import { PLAYERS, introduce } from "./players.js";
import { TONES } from "./tones.js";

/**
 * The host, out loud. The words are the ones on the screen, read by a computer voice called
 * Sasha, from Deepgram. The recordings are in public/host, one for each line, so nothing
 * outside is needed to play them. After changing any words, run scripts/host-voice.mjs.
 *
 * The host is never in the way of the music. If a line is not here in time, the music starts.
 */
export const VOICE = "flux-sasha-en";

/** Names the voice gets wrong as written, spelled the way they are said. The screen keeps the real ones. */
const SAID = { Wroble: "Rohbel", Arirang: "Ah-ree-rahng" };
export const aloud = (t) => Object.entries(SAID).reduce((x, [a, b]) => x.replaceAll(a, b), t);

/**
 * Changes when the words, the voice or the way a name is said change. It is part of the file's name,
 * so a phone that kept an old reading never plays it by mistake. Never put a new reading in an old file.
 */
const stamp = (t) => {
  let h = 5381;
  for (const c of VOICE + t) h = ((h * 33) ^ c.codePointAt(0)) >>> 0;
  return h.toString(36);
};
const line = (id, words) => ({ id: `${id}-${stamp(aloud(words))}`, words });

const pieces = Object.entries(PLAYERS).flatMap(([room, list]) =>
  list.map((q) => [q.src, line(`${room}-${q.w}`, introduce(q))]),
);
const byPiece = new Map(pieces),
  byTone = new Map(TONES.map((t) => [t[0], line(t[0], t[4])]));

/** Before a breath, and before a color fills the screen: the times nobody is reading. */
const byBreath = new Map(
    [
      ["heavy", "We’ll breathe in for five, and out for five. Follow the circle, or close your eyes and count. Let whatever is under you hold you."],
      ["restless", "We’ll breathe in for four, and out for seven. Follow the circle, or close your eyes and count. Let the breath out take its time."],
      ["clear", "We’ll breathe in for six, and out for eight. Follow the circle, or close your eyes and count. There’s nothing to fix here."],
    ].map(([w, t]) => [w, line(`breathe-${w}`, t)]),
  );
export const colorLine = line(
  "color",
  "The color will fill your screen. Turn the brightness up, and the lights down. Tap when you’re done.",
);
export const breathLine = (w) => byBreath.get(w);

export const LINES = [...byPiece.values(), ...byTone.values(), ...byBreath.values(), colorLine];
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
const got = new Map(); // id: a file that is here now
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
      const coming = fetch(`/host/${l.id}.mp3`)
        .then((r) => (r.ok && /^audio/.test(r.headers.get("content-type") || "") ? r.blob() : null))
        .catch(() => null)
        .then((b) => (b ? URL.createObjectURL(b) : null))
        .then((url) => {
          if (url) got.set(l.id, url), (here = true);
          else kept.delete(l.id);
          return url;
        });
      kept.set(l.id, coming);
    }
    return kept.get(l.id);
  },
  /** A line that has already arrived, for the times when waiting would be worse than quiet. */
  now: (l) => (on && l && got.get(l.id)) || "",
  /** For the player: a way to get this line, or nothing when the host is quiet. */
  clip: (l) => (on && l ? () => HOST.ready(l) : null),
};
