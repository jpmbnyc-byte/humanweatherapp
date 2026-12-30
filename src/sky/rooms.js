import { SOUND } from "./sound.js";
import { stillMap } from "./pressure.js";
import { SCRIPTURE } from "./scripture.js";

/** In and out, in seconds. Nothing is held. */
export const BREATH = {
  heavy: [5, 5, "Let whatever is under you hold you."],
  restless: [
    4,
    7,
    "Let the breath out take longer than the breath in, the way a kettle comes off the boil.",
  ],
  clear: [6, 8, "There is nothing to fix here."],
};
/** id, name, left, right, what a host would say before putting it on */
export const TONES = [
  ["n396", "Low", 396, 396, "This is the low one. It’s a single note, close to the G above middle C, and it doesn’t change. You can hum along with it."],
  ["n432", "Middle", 432, 432, "This one is an A. It sits a hair under the A an orchestra tunes to."],
  ["n528", "Bright", 528, 528, "This one is close to the C above middle C. It’s one clear note, start to finish."],
  ["n639", "High", 639, 639, "This is the highest note here, a little under an E. It’s thin, so you may want the volume low."],
  ["p2", "Slowest", 180, 182.5, "You’ll want headphones. Each ear gets its own low note, and the two are almost the same. Where they meet you’ll hear a swell, two or three times a second."],
  ["p6", "Slow", 180, 186, "You’ll want headphones. Each ear gets its own low note, a little apart, and together they make a pulse of about six a second."],
  ["p10", "Even", 180, 190, "You’ll want headphones. The two notes are further apart here, so the pulse is quicker, about ten a second. It’s more of a flutter."],
  ["p20", "Quick", 180, 200, "You’ll want headphones. This is the widest gap, twenty a second. It stops sounding like a pulse and starts to sound rough, like a low hum."],
];
export const COLORS = [
  ["dawn", "Dawn", "#ffa25c", "The first half hour of sun."],
  ["noon", "Noon", "#ffd91f", "Noon, indoors."],
  ["rose", "Rose", "#ff6156", "Light through closed eyelids."],
  ["rain", "After rain", "#38a0ff", "The sky once it has cleared."],
  ["dusk", "Last light", "#b073ff", "The last color before dark."],
  ["leaf", "Leaves", "#35d273", "For a day with no trees in it."],
];
/**
 * Bright to dim and back, in seconds for the whole trip. A screen that flashes more than three
 * times a second can bring on a seizure, and red is the worst for it. The quickest here is one
 * trip in three seconds. Do not go faster.
 */
export const SWELL = [
  [12, "Slow"],
  [6, "Even"],
  [3, "Quick"],
];
export const WALKS = [
  [
    "Twenty minutes outside",
    "Twenty minutes, any day",
    "Sit where you can see soil and branches. Touch the ground if you can. There is no goal.",
  ],
  [
    "Late light walk",
    "Two hours, late in the afternoon",
    "The Japanese word komorebi means sunlight coming through leaves. Go and look for it.",
  ],
  ["Broadleaf walk", "Two hours", "Oak and birch, at an easy pace. Go slower than you meant to."],
  [
    "Mixed grove walk",
    "Two hours, with someone",
    "A steady walk through mixed trees, slow enough to talk.",
  ],
  ["Cedar camp", "Three days, two nights", "Wake with the mist. Sleep when the trees go dark."],
  [
    "Evergreen week",
    "Seven days, if you have them",
    "Pine, fir and long shadows. The slowest one here.",
  ],
];
const PAUSE = {
  first: ["Morning", "Before the day asks for anything, stop here for a minute."],
  high: ["Midday", "The day is open. Stop in it for a minute."],
  lamp: ["Evening", "The light is going. You can put the day down where you are."],
  night: ["Night", "Nothing has to be finished tonight."],
};
const PLACE = { heavy: [-0.45, -0.6], restless: [-0.2, 0.55], clear: [0.6, -0.2] };
export const spot = (q) =>
  q.x === undefined
    ? { x: (PLACE[q.w] || PLACE.clear)[0], y: (PLACE[q.w] || PLACE.clear)[1], t: q.t }
    : q;

export function rooms(ctx) {
  const {
    $,
    all,
    on,
    go,
    say,
    save,
    esc,
    cap,
    host,
    skin,
    hour,
    HOURS,
    kept,
    isOpen,
    day,
    clock,
    part,
  } = ctx;
  const S = () => ctx.state();
  let word = "",
    mins = 3,
    tone = "n432",
    toneMins = 5,
    color = "dawn",
    swell = 6,
    pick = null,
    old = null,
    bible = null,
    awake = null;
  const back = '<button class="t back" data-go="rooms">All rooms</button>';
  const row = (id, name, line) =>
    `<button class="door" data-go="${id}"><b>${name}</b><span>${line}</span></button>`;
  const set = (label, attr, items, now) =>
    `<div><p class="s lb">${label}</p><div class="row" role="group" aria-label="${label}">${items.map(([k, n]) => `<button data-${attr}="${k}" aria-pressed="${String(k) === String(now)}" style="padding:0">${n}</button>`).join("")}</div></div>`;

  // keeps the screen lit while something slow is on it
  const stayAwake = async () => {
    try {
      awake = await navigator.wakeLock.request("screen");
    } catch {
      awake = null;
    }
  };
  const letSleep = () => {
    if (awake) awake.release().catch(() => {});
    awake = null;
  };

  /** Runs a breath on a shape until `total` seconds have passed or it leaves the page. */
  function breathe(box, [i, o], total, done, tick) {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches,
      t0 = performance.now(),
      label = box.querySelector("b"),
      count = box.querySelector("span"),
      shapes = box.querySelectorAll("i");
    let was = "",
      off = false;
    stayAwake();
    const loop = (now) => {
      if (off || !box.isConnected) return end();
      const t = (now - t0) / 1000,
        c = t % (i + o),
        into = c < i,
        q = into ? c / i : 1 - (c - i) / o,
        e = 0.5 - Math.cos(q * Math.PI) / 2;
      // finish on an out breath, never halfway through one
      if (t >= Math.ceil(total / (i + o)) * (i + o)) {
        end();
        return done();
      }
      if (!calm)
        shapes.forEach(
          (s, k) =>
            (s.style.transform = `scale(${(0.5 + e * 0.5 * (1 - k * 0.06)).toFixed(4)}) rotate(${(e * 10 + k * 14).toFixed(2)}deg)`),
        );
      const n = Math.ceil(into ? i - c : i + o - c),
        w = into ? "In" : "Out";
      if (w + n !== was) {
        was = w + n;
        label.textContent = w;
        count.textContent = n;
        if (tick) tick(total - t);
      }
      requestAnimationFrame(loop);
    };
    const end = () => {
      if (!off) letSleep();
      off = true;
    };
    requestAnimationFrame(loop);
    return end;
  }
  const orb = (id, name) =>
    `<button class="orb" id="${id}" aria-label="${name}">${[0, 1, 2].map(() => "<i></i>").join("")}<em><b aria-live="off">Begin</b><span></span></em></button>`;

  const locked = (title, what) => ({ skin: skin(), html: `${back}<h1>${title}</h1>${kept(what)}` });

  const V = {
    rooms() {
      const h = HOURS[hour()];
      return {
        skin: skin(),
        html: `<h1>Rooms</h1><div class="doors">${[
          row("listen", h.room, "Music for the hour you are in"),
          row("commands", "The commands", "Forty-eight, each where Jesus said it"),
          row("breathe", "Breathe", "One, three or five minutes"),
          row("pause", h.prayer + " pause", "Three breaths and a verse"),
          row("tones", "Tones", "One steady note, or two close together"),
          row("color", "Color", "The whole screen, one color"),
          row("walks", "Walks", "Six ways to go outside"),
          row("daymarks", "Daymarks", "The air on each day you looked in"),
          row("bible", "The whole Bible", "Any book, in many languages"),
          row("about", "About Human Weather", "Where else it lives, and who writes it"),
        ].join("")}</div>`,
      };
    },

    breathe() {
      if (!isOpen()) return locked("Breathe", "The breathing room");
      const w = word || S().word || "clear",
        b = BREATH[w];
      return {
        skin: skin(),
        html: `${back}<h1>Breathe</h1><p id="bl">${b[2]}</p>${orb("orb", "Begin breathing")}<p class="s ctr" id="bs">In for ${b[0]}, out for ${b[1]}.</p>${set(
          "Weather",
          "bw",
          Object.keys(BREATH).map((k) => [k, cap(k)]),
          w,
        )}${set(
          "Minutes",
          "bm",
          [1, 3, 5].map((n) => [n, n]),
          mins,
        )}`,
        after() {
          let end = null;
          $("#orb").onclick = () => {
            if (end) {
              end();
              return go("breathe");
            }
            SOUND.kind() === "tone" && SOUND.stop();
            $("#orb").setAttribute("aria-label", "Stop breathing");
            end = breathe(
              $("#orb"),
              b,
              mins * 60,
              () => {
                go("breathe");
                say("That is all. Stay as long as you like.");
              },
              (left) => {
                const m = Math.ceil(left / 60);
                if ($("#bs"))
                  $("#bs").textContent =
                    left > 60
                      ? `About ${m} minutes left. Tap to stop.`
                      : "Less than a minute left. Tap to stop.";
              },
            );
          };
          on("[data-bw]", (e) => ((word = e.dataset.bw), go("breathe")));
          on("[data-bm]", (e) => ((mins = +e.dataset.bm), go("breathe")));
        },
      };
    },

    pause() {
      const k = hour(),
        [name, line] = PAUSE[k],
        list = SCRIPTURE[HOURS[k].key],
        p = list[Math.floor(+ctx.now() / 864e5) % list.length];
      if (!isOpen()) return locked(name + " pause", "The morning, midday and evening pause");
      return {
        skin: skin(),
        html: `${back}<h1>${line}</h1>${orb("orb", "Begin three breaths")}<p class="s ctr" id="bs">Three breaths, then a verse.</p>`,
        after() {
          $("#orb").onclick = () => {
            $("#orb").onclick = null;
            $("#bs").textContent = "";
            breathe($("#orb"), [5, 5], 30, () => {
              const m = $("#main");
              m.innerHTML = `${back}<h1>${esc(p.ref)}</h1><div class="vs">${p.v
                .map(([n, t]) => `<p style="margin-bottom:12px"><sup>${n}</sup>${esc(t)}</p>`)
                .join(
                  "",
                )}</div><p class="s">King James Version</p><button class="go push" data-go="sky">Go on</button>`;
              m.scrollTop = 0;
              on("[data-go]", (e) => go(e.dataset.go));
            });
          };
        },
      };
    },

    tones() {
      if (!isOpen() && SOUND.kind() !== "tone") return locked("Tones", "The tones");
      const playing = SOUND.kind() === "tone" && SOUND.on(),
        id = (playing && SOUND.toneId()) || tone,
        T = TONES.find((x) => x[0] === id);
      const chips = (list) =>
        `<div class="g4">${list.map((x) => `<button data-tone="${x[0]}" aria-pressed="${x[0] === id}">${x[1]}</button>`).join("")}</div>`;
      return {
        skin: skin(),
        html: `${back}<h1>Tones</h1><div class="host"><p class="s lb">Your host</p><p>${T[4]}</p></div>${player(playing, "tone")}<p class="s ctr" id="ts"></p><div><p class="s lb">One note</p>${chips(TONES.slice(0, 4))}</div><div><p class="s lb">Two notes, for headphones</p>${chips(TONES.slice(4))}</div>${set(
          "Length",
          "tm",
          [2, 5, 10].map((n) => [n, n + " min"]),
          toneMins,
        )}`,
        after() {
          V.tones.st = () => {
            const e = $("#ts");
            if (e)
              e.textContent =
                SOUND.kind() === "tone" ? left() : "It fades in, and fades out by itself.";
          };
          V.tones.st();
          const start = () =>
            SOUND.tone(T0()[0], T0()[2], T0()[3], toneMins, T0()[1] + " tone").catch(failed);
          const T0 = () => TONES.find((x) => x[0] === tone);
          $("#tp").onclick = () => {
            tone = id;
            SOUND.kind() === "tone" && SOUND.on() ? SOUND.stop() : start();
            go("tones");
          };
          on("[data-tone]", (e) => {
            tone = e.dataset.tone;
            if (playing) start();
            go("tones");
          });
          on("[data-tm]", (e) => {
            toneMins = +e.dataset.tm;
            tone = id;
            if (playing) start();
            go("tones");
          });
        },
      };
    },

    color() {
      if (!isOpen()) return locked("Color", "The color room");
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      return {
        skin: skin(),
        html: `${back}<h1>Color</h1><p>Turn the brightness up and the lights down. ${still ? "Your device is set to reduce motion, so the color holds still." : "The color goes from bright to dim and comes back, over and over, and it never flashes."} Tap it when you’re done.</p>${still ? "" : set("Pace", "sw", SWELL, swell)}<div class="g2 sw">${COLORS.map(
          ([k, n, c, l]) =>
            `<button data-color="${k}" style="--c:${c};--t:#1c1206"><b>${n}</b><span>${l}</span></button>`,
        ).join("")}</div>`,
        after() {
          on("[data-sw]", (e) => {
            swell = +e.dataset.sw;
            go("color");
          });
          on("[data-color]", (e) => {
            color = e.dataset.color;
            const c = COLORS.find((x) => x[0] === color),
              w = document.createElement("button");
            w.className = "wash";
            w.style.background = c[2];
            w.setAttribute("aria-label", `${c[1]}. Tap to come back.`);
            w.innerHTML = `<i style="animation-duration:${swell / 2}s"></i><span>Tap to come back</span>`;
            const bar = document.querySelector("meta[name=theme-color]"),
              was = bar && bar.content;
            if (bar) bar.content = c[2];
            w.onclick = () => {
              w.remove();
              letSleep();
              if (bar) bar.content = was;
              e.focus();
            };
            ctx.root.append(w);
            w.focus();
            stayAwake();
          });
        },
      };
    },

    walks() {
      const s = ctx.sun(),
        d = ctx.now(),
        m = Math.round((s.set - d) / 6e4);
      const light =
        s.all === "up"
          ? "The sun stays up all day and all night here."
          : s.all === "down"
          ? "The sun does not rise here today."
          : d < s.rise
          ? `The sun comes up at ${clock(s.rise)}.`
          : m <= 0
            ? `The sun is down. It comes up again in the morning.`
            : `The sun goes down at ${clock(s.set)}. You have ${m < 60 ? `${m} minute${m > 1 ? "s" : ""}` : `about ${Math.round(m / 60)} hour${Math.round(m / 60) > 1 ? "s" : ""}`} of light.`;
      return {
        skin: skin(),
        html: `${back}<h1>Walks</h1><p>${light}</p><ul class="walks">${WALKS.map(([n, t, l]) => `<li><h2>${n}</h2><p class="s">${t}</p><p>${l}</p></li>`).join("")}</ul>`,
      };
    },

    daymarks() {
      const list = [...S().readings].reverse().slice(0, 90);
      if (!old && host.oldMarks) {
        old = [];
        host
          .oldMarks()
          .then((a) => {
            old = a;
            if (a.length && ctx.view() === "daymarks") go("daymarks");
          })
          .catch(() => {});
      }
      const tile = (attr, d, name) =>
        `<button class="tile" ${attr}><canvas aria-hidden="true"></canvas><b>${esc(name)}</b><span>${day(d)}</span></button>`;
      return {
        skin: skin(),
        html: `${back}<h1>Daymarks</h1>${
          list.length
            ? `<p>The air as you set it, each time you looked in.</p><div class="tiles">${list.map((q, i) => tile(`data-q="${i}"`, new Date(q.t), cap(q.k || q.w))).join("")}</div>`
            : '<p>Each time you look in, the air you set is kept here as a small map.</p><button class="go" data-go="look">Look in</button>'
        }${
          old && old.length
            ? `<h2>From before</h2><p class="s">The marks you made on the old map.</p><div class="tiles">${old.map((o, i) => tile(`data-o="${i}"`, o.date, o.name)).join("")}</div>`
            : ""
        }`,
        after() {
          all("#main [data-q]").forEach((b) =>
            stillMap(b.querySelector("canvas"), spot(list[b.dataset.q])),
          );
          all("#main [data-o]").forEach((b) => old[b.dataset.o].draw(b.querySelector("canvas")));
          on("[data-q]", (e) => ((pick = list[e.dataset.q]), go("daymark")));
          on("[data-o]", (e) => ((pick = old[e.dataset.o]), go("daymark")));
        },
      };
    },

    daymark() {
      if (!pick) return V.daymarks();
      const q = pick,
        was = !!q.draw,
        d = was ? q.date : new Date(q.t),
        name = was ? q.name : cap(q.k || q.w),
        m = was ? [] : q.m || [],
        key = ctx.dkey(d),
        letter = S().letters.find((l) => ctx.dkey(new Date(l.t)) === key);
      return {
        skin: skin(),
        html: `<button class="t back" data-go="daymarks">All Daymarks</button><canvas class="big" id="big" role="img" aria-label="${was ? "The mark you made that day" : "The air you set that day"}"></canvas><div><h1>${esc(name)}</h1><p>${day(d)}${was ? "" : `, at ${clock(d)} ${part(d)}`}.${m.length ? ` You noticed it in the ${ctx.list(m.map((x) => x.toLowerCase()))}.` : ""}</p></div><div class="g2">${letter ? `<button id="lt">That day’s letter</button>` : ""}<button id="sv">Save the picture</button></div>`,
        after() {
          was ? q.draw($("#big")) : stillMap($("#big"), spot(q));
          if (letter) $("#lt").onclick = () => ctx.openLetter(letter.id);
          $("#sv").onclick = async () => {
            const c = document.createElement("canvas");
            if (was) q.draw(c, 1080, 1350);
            else {
              stillMap(c, spot(q), 432, 540, 2.5);
              const g = c.getContext("2d");
              g.fillStyle = "#4a0c1c";
              g.fillRect(0, 452, 432, 88);
              g.fillStyle = "#fff1ea";
              g.font = "400 34px Newsreader, Georgia, serif";
              g.fillText(name, 24, 497);
              g.font = "500 14px Archivo, system-ui, sans-serif";
              g.fillText(`${day(d)}. Human Weather`, 24, 521);
            }
            const r = await savePicture(c, `daymark-${key.replace(/\//g, "-")}.png`);
            if (r) say(r);
          };
        },
      };
    },

    bible() {
      const at = { lang: "eng", text: "", book: "psa", chap: 23, ...(S().bible || {}) };
      return {
        skin: skin(),
        html: `${back}<h1>The Bible</h1><div class="g2 sel" id="sl" hidden><label>Book<select id="bk"></select></label><label>Chapter<select id="ch"></select></label><label>Language<select id="lg"></select></label><label>Translation<select id="tr"></select></label></div><div class="vs bib" id="bt" aria-live="polite"><p class="s">Opening it.</p></div><div class="row" id="pn" hidden><button id="pv">Back</button><button id="nx">Next</button></div><p class="s" id="cr"></p>`,
        async after() {
          const box = $("#bt"),
            here = () => box.isConnected;
          const fill = (id, items, v) =>
            ($(id).innerHTML = items
              .map(
                ([k, n]) =>
                  `<option value="${esc(k)}" ${String(k) === String(v) ? "selected" : ""}>${esc(n)}</option>`,
              )
              .join(""));
          const keep = () => {
            S().bible = at;
            save();
          };
          const show = async () => {
            box.innerHTML = '<p class="s">Opening it.</p>';
            $("#pn").hidden = true;
            try {
              bible ||= await host.bible();
              if (!here()) return;
              const r = await bible(at);
              if (!here()) return;
              Object.assign(at, r.at);
              keep();
              fill("#lg", r.languages, at.lang);
              fill("#tr", r.texts, at.text);
              fill("#bk", r.books, at.book);
              fill(
                "#ch",
                Array.from({ length: r.chapters }, (_, i) => [i + 1, i + 1]),
                at.chap,
              );
              box.innerHTML = r.html;
              $("#cr").innerHTML = r.credit;
              $("#cr")
                .querySelectorAll("a")
                .forEach((a) => ((a.target = "_blank"), (a.rel = "noopener")));
              $("#pn").hidden = $("#sl").hidden = false;
              $("#pv").disabled = at.chap < 2;
              $("#nx").disabled = at.chap >= r.chapters;
            } catch {
              if (!here()) return;
              bible = null;
              box.innerHTML =
                '<p>It did not open. Check your connection.</p><button class="go again" id="ag">Try again</button>';
              $("#ag").onclick = show;
            }
          };
          const move = (n) => {
            at.chap += n;
            $("#main").scrollTop = 0;
            show();
          };
          $("#lg").onchange = (e) => ((at.lang = e.target.value), (at.text = ""), show());
          $("#tr").onchange = (e) => ((at.text = e.target.value), show());
          $("#bk").onchange = (e) => ((at.book = e.target.value), (at.chap = 1), show());
          $("#ch").onchange = (e) => ((at.chap = +e.target.value), show());
          $("#pv").onclick = () => move(-1);
          $("#nx").onclick = () => move(1);
          if (!host.bible) {
            box.innerHTML = "<p>The whole Bible opens in the app itself, not in this build.</p>";
            return;
          }
          await show();
        },
      };
    },
  };

  const failed = (e) => {
    // a newer tap replaced this one
    if (e && e.name === "AbortError") return;
    SOUND.stop();
    say(
      e && e.name === "NotAllowedError"
        ? "Your phone held the sound back. Tap play once more."
        : "The sound did not load. Check your connection, then tap play.",
    );
  };
  const left = () => {
    if (SOUND.waiting() && SOUND.on()) return "One moment.";
    const s = Math.ceil(SOUND.left() / 1000),
      t = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} left`;
    return SOUND.on() ? t + ", then silence" : "Paused. " + t;
  };
  const player = (pl, name) =>
    `<button class="pulse ${pl ? "playing" : ""} ${name}" id="${name === "tone" ? "tp" : "pp"}" aria-label="${pl ? "Stop" : "Play"}">${[0, 1, 2, 3].map((k) => `<i style="--k:${k}"></i>`).join("")}<svg aria-hidden="true" width="44" height="44" viewBox="0 0 44 44" fill="currentColor">${pl ? '<path d="M12 8h7v28h-7zM25 8h7v28h-7z"/>' : '<path d="M14 7l23 15-23 15z"/>'}</svg></button>`;

  return {
    views: V,
    orb,
    breathe,
    player,
    left,
    failed,
    set,
    forget: () => ((old = null), (pick = null)),
    letSleep,
  };
}

/** The share sheet on a phone, a download anywhere else. */
async function savePicture(cv, name) {
  const blob = await new Promise((r) => cv.toBlob(r, "image/png"));
  if (!blob) return "That picture could not be made.";
  const file = new File([blob], name, { type: "image/png" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return "";
    } catch (e) {
      if (e.name === "AbortError") return "";
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return "Saved to your downloads.";
}
