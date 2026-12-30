/**
 * Plays the finished pieces and the plain tones.
 *
 * Everything goes through one ordinary audio element. An iPhone keeps playing that with the
 * ring switch on silent and the screen locked, which it does not do for sound a page makes
 * live. An iPhone also ignores volume set by a page, so every fade is inside the file.
 */
const PIECE = 200; // seconds. Three pieces are ten minutes exactly.
const ROOMS = ["first", "high", "lamp", "night"];
const PATIENCE = 12; // seconds a song from elsewhere may take before the next one is tried
const WAIT = 4; // seconds of quiet the host gets before the music goes on without her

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
    instead = null,
    missed = 0,
    clock = 0,
    hush = "",
    after = null,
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
      artist: queue[at].by || "Human Weather",
      artwork: [{ src: icon, sizes: "512x512", type: "image/png" }],
    });
  };
  // Songs come from somebody else's computer, so one that will not start is passed over. After
  // two in a row the room plays its own music, and nobody is left sitting in silence.
  const watch = () => {
    clearTimeout(clock);
    if (queue[at] && queue[at].line) return;
    if (kind === "song") clock = setTimeout(pass, PATIENCE * 1000);
  };
  // A line from the host goes in front of what it introduces. It is the same entry with no
  // length of its own, so the name, the room and the time left all read as the music's.
  const introduced = (list) =>
    list.flatMap((q) => {
      if (!q.say) return [q];
      const { say, ...music } = q;
      return [{ ...music, src: "", s: 0, line: say }, music];
    });
  // Puts on whatever is next. An iPhone only lets a page start sound from a tap, so while a line
  // is being fetched the same player runs a few seconds of silence. If the line comes, she
  // speaks. If it does not, the silence runs out and the music starts.
  function put() {
    const q = queue[at];
    if (!q.line) {
      // have the next line ready before this piece ends, in case the screen is locked by then
      if (queue[at + 1] && queue[at + 1].line) queue[at + 1].line();
      return (el.src = q.src);
    }
    hush ||= silence(WAIT);
    el.src = hush;
    q.line().then((url) => {
      if (queue[at] !== q || el.src !== hush) return;
      if (!url) return over();
      const paused = el.paused && el.currentTime > 0;
      el.src = url;
      if (!paused) el.play().catch(() => {});
    });
  }
  // from the host to the music
  function over() {
    if (!queue[at] || !queue[at].line) return;
    at++;
    waiting = true;
    put();
    el.play().catch(() => kind === "song" || stop());
    watch();
    tell("next");
  }
  function pass() {
    clearTimeout(clock);
    if (queue[at] && queue[at].line) return over();
    if (kind !== "song" || !queue.length) return;
    missed++;
    let word = "next";
    if (missed > 1 || at + 1 >= queue.length) {
      queue = instead;
      kind = "room";
      at = missed = 0;
      word = "lost";
    } else at++;
    waiting = true;
    put();
    el.play().catch(() => {});
    label();
    watch();
    tell(word);
  }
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
      put();
      // a song that fails is passed over below; anything else stops here
      el.play().catch(() => kind === "song" || stop());
      label();
      watch();
      tell("next");
    };
    el.onerror = () => {
      if (kind === "say") return stop();
      if (kind === "song" || (queue[at] && queue[at].line)) pass();
    };
    el.onwaiting = () => ((waiting = true), watch(), tell("state"));
    el.onplaying = () => {
      waiting = false;
      if (!queue[at] || !queue[at].line) missed = 0;
      clearTimeout(clock);
      tell("state");
    };
    el.onpause = () => {
      clearTimeout(clock);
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
    clearTimeout(clock);
    el.pause();
    el.removeAttribute("src");
    el.load();
    quiet();
    if ("mediaSession" in navigator) navigator.mediaSession.metadata = null;
    tell("state");
    said();
  }
  const said = () => {
    const f = after;
    after = null;
    if (f) f();
  };
  // must be called straight from a tap, with nothing awaited before it
  function start(k, id, list) {
    setup();
    if (id === key && el.paused && el.currentTime > 0) return el.play();
    if (k !== "tone") quiet();
    said();
    kind = k;
    key = id;
    queue = introduced(list);
    at = 0;
    waiting = true;
    missed = 0;
    put();
    label();
    watch();
    return el.play();
  }
  const pieces = (room, word, minutes, names) => {
    const from = ROOMS.indexOf(room);
    return Array.from({ length: Math.round((minutes * 60) / PIECE) }, (_, i) => {
      const r = ROOMS[(from + i) % 4];
      return {
        src: `${SOUND.base}${r}-${word}.mp3`,
        title: names[r] || "Human Weather",
        room: r,
      };
    });
  };

  return {
    /** One room, then the same weather in the rooms that follow it through the day. */
    play(room, word, minutes, file, names = {}) {
      if (file) {
        endAt = Date.now() + minutes * 6e4;
        return start("file", file + minutes, [{ src: file, title: "Your track", room }]);
      }
      return start("room", [room, word, minutes].join(), pieces(room, word, minutes, names));
    },
    /** People playing. `word` and the rest are for the room's own music, if they can't be reached. */
    sing(room, songs, word, minutes, names = {}) {
      instead = pieces(room, word, minutes, names);
      const id = ["sing", room, minutes, ...songs.map((q) => q.title)].join();
      return start(
        "song",
        id,
        songs,
      ).catch((e) => {
        // a missing song is dealt with in pass(); only a phone holding the sound back is passed on
        if (e && e.name === "NotAllowedError") throw e;
      });
    },
    /** A plain note, or two notes a little apart, one for each ear. */
    tone(id, left, right, minutes, title, say = null) {
      const k = id + minutes;
      if (k === key && el && el.paused && el.currentTime > 0) return el.play();
      const src = toneFile(left, right, minutes * 60);
      const p = start("tone", k, [{ src, title, id, s: minutes * 60, say }]);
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
    /**
     * The host on her own, when no music follows. She does not talk over anything, or take the
     * place of a piece that is paused. `then` runs once, when she is done or has nothing to say.
     */
    say(src, title, then) {
      if (!src || queue.length) return then();
      const p = start("say", src, [{ src, title }]);
      after = then;
      p.catch(() => kind === "say" && stop());
    },
    /** Go straight to the music. Does nothing when the host is not speaking. */
    skip: () => over(),
    stop,
    base: "/music/",
    on: () => !!(el && queue.length && !el.paused && !el.ended),
    kind: () => (queue.length ? kind : ""),
    room: () => ((kind === "room" || kind === "song") && queue[at] ? queue[at].room : ""),
    /** The piece playing now, or null. */
    song: () => (kind === "song" && queue[at] ? queue[at] : null),
    toneId: () => (kind === "tone" && queue[at] ? queue[at].id : ""),
    waiting: () => waiting,
    left() {
      if (!queue.length) return 0;
      if (kind === "file") return Math.max(0, endAt - Date.now());
      if (kind === "song" || kind === "tone") {
        const played = queue[at].line ? 0 : el.currentTime;
        return Math.max(0, queue.slice(at).reduce((n, q) => n + q.s, 0) - played) * 1000;
      }
      const each = PIECE;
      return Math.max(0, ((queue.length - at) * each - el.currentTime) * 1000);
    },
    listen: (f) => (tell = f),
    element: () => el,
  };
})();

/** Nothing, for a few seconds, as a file. */
function silence(seconds, rate = 8000) {
  const n = rate * seconds,
    buf = new ArrayBuffer(44 + n * 2),
    v = new DataView(buf);
  [0x52494646, 36 + n * 2, 0x57415645, 0x666d7420, 16, 0x10001, rate, rate * 2, 0x100002, 0x64617461, n * 2]
    // names read forwards and numbers backwards, which is how this kind of file is written
    .forEach((x, i) => v.setUint32(i * 4, x, ![0, 2, 3, 9].includes(i)));
  return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
}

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
