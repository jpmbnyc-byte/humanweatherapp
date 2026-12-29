/**
 * Plays the finished pieces and the plain tones.
 *
 * Everything goes through one ordinary audio element. An iPhone keeps playing that with the
 * ring switch on silent and the screen locked, which it does not do for sound a page makes
 * live. An iPhone also ignores volume set by a page, so every fade is inside the file.
 */
const PIECE = 200; // seconds. Three pieces are ten minutes exactly.
const ROOMS = ["first", "high", "lamp", "night"];

export const SOUND = (() => {
  let el,
    queue = [],
    at = 0,
    key = "",
    kind = "",
    made = "",
    near = { src: "", url: "" },
    endAt = 0,
    waiting = false,
    tell = () => {};

  const quiet = () => {
    if (made) URL.revokeObjectURL(made);
    made = "";
  };
  const label = () => {
    if (!("mediaSession" in navigator) || !queue[at]) return;
    const icon = "/icon-512.png";
    navigator.mediaSession.metadata = new MediaMetadata({
      title: queue[at].title,
      artist: "Human Weather",
      artwork: [{ src: icon, sizes: "512x512", type: "image/png" }],
    });
  };
  function setup() {
    if (el) return;
    el = new Audio();
    el.preload = "auto";
    el.setAttribute("playsinline", "");
    try {
      // iPhone, iOS 17 and later: this is music, not a ringtone
      if (navigator.audioSession) navigator.audioSession.type = "playback";
    } catch {
      /* older browsers */
    }
    el.onended = () => {
      if (kind === "file" && Date.now() < endAt) return void el.play().catch(() => {});
      if (at + 1 >= queue.length) return stop();
      at++;
      el.src = queue[at].src;
      el.play().catch(() => stop());
      label();
      tell("next");
    };
    el.onwaiting = () => ((waiting = true), tell("state"));
    el.onplaying = () => ((waiting = false), tell("state"));
    el.onpause = () => {
      if (!el.ended) tell("state");
    };
    if ("mediaSession" in navigator) {
      const act = (n, f) => {
        try {
          navigator.mediaSession.setActionHandler(n, f);
        } catch {
          /* not offered here */
        }
      };
      act("play", () => queue.length && el.play().catch(() => {}));
      act("pause", () => el.pause());
      act("stop", () => stop());
    }
  }
  function stop() {
    if (!el || !queue.length) return;
    queue = [];
    at = 0;
    key = kind = "";
    waiting = false;
    el.pause();
    el.removeAttribute("src");
    el.load();
    quiet();
    if ("mediaSession" in navigator) navigator.mediaSession.metadata = null;
    tell("state");
  }
  // must be called straight from a tap, with nothing awaited before it
  function start(k, id, list) {
    setup();
    if (id === key && el.paused && el.currentTime > 0) return el.play();
    if (k !== "tone") quiet();
    kind = k;
    key = id;
    queue = list;
    at = 0;
    waiting = true;
    el.src = queue[0].src;
    label();
    return el.play();
  }

  return {
    /** One room, then the same weather in the rooms that follow it through the day. */
    play(room, word, minutes, file, names = {}) {
      if (file) {
        endAt = Date.now() + minutes * 6e4;
        return start("file", file + minutes, [{ src: file, title: "Your track", room }]);
      }
      const from = ROOMS.indexOf(room);
      return start(
        "room",
        [room, word, minutes].join(),
        Array.from({ length: Math.round((minutes * 60) / PIECE) }, (_, i) => {
          const r = ROOMS[(from + i) % 4];
          return {
            src: `${SOUND.base}${r}-${word}.mp3`,
            title: names[r] || "Human Weather",
            room: r,
          };
        }),
      );
    },
    /** A plain note, or two notes a little apart, one for each ear. */
    tone(id, left, right, minutes, title) {
      const k = id + minutes;
      if (k === key && el && el.paused && el.currentTime > 0) return el.play();
      const src = toneFile(left, right, minutes * 60);
      const p = start("tone", k, [{ src, title, id }]);
      quiet();
      made = src;
      return p;
    },
    /** An essay read aloud. It keeps its place when paused. */
    essay: (src, title) => start("essay", src, [{ src, title }]),
    /** Fetch a reading before it is asked for, so it starts with the tap. */
    ready(src) {
      if (near.src === src) return;
      if (near.url && kind !== "read") URL.revokeObjectURL(near.url);
      const mine = (near = { src, url: "" });
      fetch(src)
        .then((r) => (r.ok ? r.blob() : null))
        .then((b) => {
          if (b && near === mine) mine.url = URL.createObjectURL(b);
        })
        .catch(() => {});
    },
    /** One command, read aloud. */
    read: (src, title) =>
      start("read", src, [{ src: (near.src === src && near.url) || src, title }]),
    pause: () => el && el.pause(),
    resume: () => queue.length && el.play().catch(() => {}),
    title: () => (queue[at] ? queue[at].title : ""),
    /** Where the reading is, in seconds. Zero when something else is playing. */
    place: () => ((kind === "essay" || kind === "read") && queue.length ? el.currentTime || 0 : 0),
    seek: (s) => {
      if (kind === "essay" && queue.length) el.currentTime = s;
    },
    stop,
    base: "/music/",
    on: () => !!(el && queue.length && !el.paused && !el.ended),
    kind: () => (queue.length ? kind : ""),
    room: () => (kind === "room" && queue[at] ? queue[at].room : ""),
    toneId: () => (kind === "tone" && queue[at] ? queue[at].id : ""),
    waiting: () => waiting,
    left() {
      if (!queue.length) return 0;
      if (kind === "file") return Math.max(0, endAt - Date.now());
      const each = kind === "tone" && el.duration > 0 ? el.duration : PIECE;
      return Math.max(0, ((queue.length - at) * each - el.currentTime) * 1000);
    },
    listen: (f) => (tell = f),
    element: () => el,
  };
})();

/** One continuous file, so there is never a seam. Fades in and out by itself. */
export function toneFile(left, right, seconds, rate = 8000) {
  const n = rate * seconds,
    buf = new ArrayBuffer(44 + n * 4),
    v = new DataView(buf);
  const text = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  text(0, "RIFF");
  v.setUint32(4, 36 + n * 4, true);
  text(8, "WAVEfmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 2, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 4, true);
  v.setUint16(32, 4, true);
  v.setUint16(34, 16, true);
  text(36, "data");
  v.setUint32(40, n * 4, true);
  // both notes fit a whole number of times into two seconds, so the pattern can be copied
  const loop = rate * 2,
    one = new Int16Array(loop * 2),
    out = new Int16Array(buf, 44);
  const wave = (f, i) => {
    const a = (2 * Math.PI * f * i) / rate;
    return Math.sin(a) + 0.18 * Math.sin(2 * a) + 0.06 * Math.sin(3 * a);
  };
  for (let i = 0; i < loop; i++) {
    one[i * 2] = wave(left, i) * 9000;
    one[i * 2 + 1] = wave(right, i) * 9000;
  }
  for (let o = 0; o < out.length; o += one.length)
    out.set(one.subarray(0, Math.min(one.length, out.length - o)), o);
  const fade = (len, from) => {
    for (let i = 0; i < len; i++) {
      const g = Math.sin(((i / len) * Math.PI) / 2) ** 2,
        j = from ? n - 1 - i : i;
      out[j * 2] *= g;
      out[j * 2 + 1] *= g;
    }
  };
  fade(rate * 3, false);
  fade(rate * 8, true);
  return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
}
