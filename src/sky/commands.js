import * as A from "astronomy-engine";
import { SOUND } from "./sound.js";
import { SKY } from "./skydata.js";
import { COMMANDS } from "./commandsdata.js";

const D = Math.PI / 180;
/**
 * Where each was said, as the Gospels tell it. Tradition names the spot, so these are close, not
 * exact. phrase, short name, latitude, longitude, land, x and y on the map, side its name sits on
 */
export const SPOTS = {
  north: [
    "near Caesarea Philippi, under Mount Hermon",
    "Under Mount Hermon",
    33.248,
    35.694,
    "peak",
    214,
    30,
    1,
  ],
  mountain: ["on a mountain in Galilee", "A mountain in Galilee", 32.85, 35.35, "peak", 150, 82, 0],
  hill: ["on a hillside in Galilee", "The hillside", 32.881, 35.556, "hill", 186, 112, 0],
  shore: ["by the Sea of Galilee", "The lakeshore", 32.873, 35.56, "lake", 196, 134, 0],
  lake: ["crossing the Sea of Galilee", "Across the lake", 32.82, 35.62, "lake", 226, 128, 1],
  towns: ["in the towns of Galilee", "The towns", 32.8, 35.4, "hill", 168, 162, 0],
  road: ["on the road to Jerusalem", "The road south", 31.95, 35.5, "road", 208, 262, 1],
  temple: ["at the Temple in Jerusalem", "The Temple", 31.778, 35.2354, "city", 152, 330, 0],
  olives: ["on the Mount of Olives", "Mount of Olives", 31.779, 35.245, "trees", 176, 326, 1],
  upper: ["in an upper room in Jerusalem", "The upper room", 31.7717, 35.229, "city", 146, 352, 0],
};
/** Who reads each Gospel. */
export const READERS = {
  mat: "Michael Packard",
  luk: "Fr. Richard Zeile",
  jhn: "Simon Wainwright",
};
const TZ = "Asia/Jerusalem";
const WAY = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"];
const cap = (t) => t[0].toUpperCase() + t.slice(1);
const mod = (a) => (((a % 360) + 540) % 360) - 180;

/**
 * Miles and first bearing along the shortest way round. The earth is a little flat at the poles, so
 * the miles are Lambert's, good to a few yards. A plain ball would be out by up to twenty miles.
 */
export function way(la1, lo1, la2, lo2) {
  const a = la1 * D,
    b = la2 * D,
    d = (lo2 - lo1) * D;
  const c = Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b) * Math.cos(d);
  const turn =
    Math.atan2(
      Math.sin(d) * Math.cos(b),
      Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(d),
    ) / D;
  let miles = Math.acos(Math.min(1, Math.max(-1, c))) * 3958.8;
  const f = 1 / 298.257223563,
    u = Math.atan((1 - f) * Math.tan(a)),
    v = Math.atan((1 - f) * Math.tan(b)),
    p = (u + v) / 2,
    q = (v - u) / 2,
    h = Math.sin(q) ** 2 + Math.cos(u) * Math.cos(v) * Math.sin(d / 2) ** 2,
    r = 2 * Math.asin(Math.min(1, Math.sqrt(h)));
  // the correction has nothing to hold on to right here, or exactly on the far side of the world
  if (r > 1e-6 && r < 3.1) {
    const x = ((r - Math.sin(r)) * (Math.sin(p) * Math.cos(q)) ** 2) / Math.cos(r / 2) ** 2,
      y = ((r + Math.sin(r)) * (Math.cos(p) * Math.sin(q)) ** 2) / Math.sin(r / 2) ** 2;
    miles = 3963.19059 * (r - (f / 2) * (x + y));
  }
  return { miles, turn: (turn + 360) % 360 };
}

/** Whether a place measures its roads in miles. Everywhere else it is kilometers and Celsius. */
export const inMiles = (region, language = "") =>
  region
    ? /(United States|United Kingdom|Puerto Rico|Guam|Virgin Islands|Samoa|Mariana Islands|Liberia|Myanmar[^,]*)$/.test(
        region,
      )
    : /-(US|GB|LR|MM|PR)$/i.test(language);

/** "5,710 miles", rounded to ten once it is far enough that a town is wider than the difference. */
export function measure(miles, us) {
  const n = us ? miles : miles * 1.609344,
    x = n < 20 ? Math.max(1, Math.round(n)) : Math.round(n / 10) * 10;
  return `${x.toLocaleString("en-US")} ${us ? "mile" : "kilometer"}${x === 1 ? "" : "s"}`;
}

/** Degrees between magnetic and true north at a place, from NOAA's World Magnetic Model. */
export async function drifting(lat, lon, date = new Date()) {
  try {
    const m = await import("geomagnetism");
    const { model } = m.default ?? m;
    return model(date, { allowOutOfBoundsModel: true }).point([lat, lon]).decl || 0;
  } catch {
    return 0;
  }
}

/** The command for a calendar day. */
export const ofDay = (y, m, d) => COMMANDS[((Date.UTC(y, m - 1, d) / 864e5) * 29) % 48];

export function commands(ctx) {
  const { $, all, on, go, say, save, esc, skin, part, host, now, dkey, place, breath } = ctx;
  const S = () => ctx.state();
  /** From where the person is to one of the ten places, and how sure we are of the first half. */
  const from = (s) => {
    const h = place(),
      sure = h.kind === "device" || h.kind === "chosen",
      known = sure || h.name !== "Here",
      us = inMiles(h.region, navigator.language),
      w = way(h.lat, h.lon, s[2], s[3]);
    return {
      ...w,
      sure,
      known,
      us,
      near: sure && w.miles < 1,
      far: `${sure ? "" : "about "}${measure(w.miles, us)} ${WAY[Math.round(w.turn / 45) % 8]}`,
      town: h.name === "Here" ? "where you are" : h.name,
      name: `${sure ? "" : "near "}${h.name === "Here" ? "where you are" : h.name}`,
    };
  };
  const placeButton = (words) => `<button class="at" data-place>${esc(words)}</button>`;
  const got = () => (S().cmd ||= {});
  let cur = null,
    spot = "",
    by = "place";
  const there = (d, o) => new Intl.DateTimeFormat("en-US", { timeZone: TZ, ...o }).format(d);
  const body = (n, d, la, lo) => {
    const o = new A.Observer(la, lo, 0),
      e = A.Equator(n, d, o, true, true),
      h = A.Horizon(d, o, e.ra, e.dec, "normal");
    return { az: h.azimuth, alt: h.altitude };
  };
  /** One a day, a different one each day for forty-eight days, then round again. */
  const today = () => {
    const [m, d, y] = dkey(now()).split("/").map(Number);
    return ofDay(y, m, d);
  };
  const receive = () => {
    const rest = COMMANDS.filter((c) => !got()[c.n] && c !== cur);
    const from = rest.length ? rest : COMMANDS.filter((c) => c !== cur);
    open(from[Math.floor(Math.random() * from.length)]);
  };
  const open = (c) => {
    cur = c;
    if (SOUND.kind() === "read") SOUND.stop();
    go("command");
    $("#main").scrollTop = 0;
  };
  const row = (c, first, second) =>
    `<button class="door cmd" data-c="${c.n}"><b>${esc(first)}</b><span>${esc(second)}</span>${got()[c.n] ? '<i role="img" aria-label="Received"></i>' : ""}</button>`;

  function map() {
    const n = Object.keys(got()).length;
    const lights = Object.entries(SPOTS).map(([k, s]) => {
      const list = COMMANDS.filter((c) => c.at === k),
        have = list.filter((c) => got()[c.n]).length,
        r = 3.5 + Math.sqrt(list.length) * 1.7,
        C = 2 * Math.PI * (r + 4);
      return { k, s, list, have, r, C };
    });
    // names stand in two columns, so each is easy to touch, with a line to its light
    const rows = { 0: [], 1: [] };
    for (const l of lights) rows[l.s[7]].push(l);
    const yOf = (side, i) => (side ? [30, 116, 236, 330][i] : [40, 92, 144, 196, 304, 356][i]);
    let lines = "",
      names = "";
    for (const side of [0, 1])
      rows[side]
        .sort((a, b) => a.s[6] - b.s[6])
        .forEach((l, i) => {
          const y = yOf(side, i),
            x = side ? 250 : 112;
          lines += `<path d="M${x} ${y}L${l.s[5] + (side ? l.r + 5 : -l.r - 5)} ${l.s[6]}"/>`;
          names += `<button class="${side ? "rt" : "lf"}" style="top:${(y / 390) * 100}%" data-at="${l.k}" aria-pressed="${spot === l.k}"><b>${l.s[1]}</b><span>${l.have} of ${l.list.length}</span></button>`;
        });
    return `<div class="land"><svg viewBox="0 0 360 390" role="img" aria-label="A map from Mount Hermon to Jerusalem, with a light at each place. ${n} of 48 received."><g class="wat"><path d="M66 -4C72 40 74 70 66 96C52 104 60 118 50 150C40 200 30 250 14 300L-4 344V-4Z"/><path d="M200 116C212 108 226 114 227 130C228 148 218 166 209 164C200 160 194 134 200 116Z"/><path d="M196 326C206 322 214 330 212 350L208 394H188C190 370 188 342 196 326Z"/></g><path class="riv" d="M216 34C210 60 222 84 212 110M210 164C204 184 216 200 208 222S210 268 204 290S206 312 202 326"/><g class="lead">${lines}</g>${lights
      .map(
        (l) =>
          `<g transform="translate(${l.s[5]} ${l.s[6]})"${spot === l.k ? ' class="on"' : ""}><circle class="gl" r="${l.r}"/><circle class="rg" r="${l.r + 4}" transform="rotate(-90)" stroke-dasharray="${((l.have / l.list.length) * l.C).toFixed(1)} ${l.C.toFixed(1)}"/></g>`,
      )
      .join("")}</svg>${names}</div>`;
  }

  const V = {
    commands() {
      const n = Object.keys(got()).length;
      const listed = COMMANDS.filter((c) => c.at === spot);
      const f = from(SPOTS[spot || "olives"]);
      return {
        skin: skin(),
        html: `<div><h1>The Word</h1><p>The commands of Jesus. Forty-eight things he told people to do, each kept at the place where he said it.</p><p class="s">${f.known ? `Measured from ${placeButton(f.name)}${f.sure ? "" : ", which is a guess"}` : `${placeButton("Set your place")} to see how far each one is`}.</p></div><button class="today" id="td"><span>Today</span><b>${esc(today().name)}</b></button><button class="go" id="one">Receive one</button>${n ? `<p class="s ctr">${n === 48 ? "You have received all forty-eight." : `${n} of 48 received`}</p>` : ""}<div class="row" role="group" aria-label="Show them"><button data-by="place" aria-pressed="${by === "place"}">By place</button><button data-by="now" aria-pressed="${by === "now"}">By the moment</button></div>${
          by === "place"
            ? `${map()}<div id="ls">${spot ? `<h2>${SPOTS[spot][1]}</h2>${f.known ? `<p class="s">${f.near ? "You are there." : cap(`${f.far} of ${f.town}.`)}</p>` : ""}<div class="doors">${listed.map((c) => row(c, c.name, c.ref)).join("")}</div>` : '<p class="s ctr">Tap a name to see what was said there.</p>'}</div>`
            : `<div class="doors">${COMMANDS.map((c) => row(c, c.hint, c.name)).join("")}</div>`
        }<p class="s" style="font-size:14px">The places are the ones tradition names. The readings are by ${Object.values(
          READERS,
        )
          .join(", ")
          .replace(
            /, (?=[^,]*$)/,
            " and ",
          )}, who gave them freely to <a href="https://librivox.org" target="_blank" rel="noopener">LibriVox</a>. Weather from <a href="https://www.met.no/en" target="_blank" rel="noopener">MET Norway</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.</p>`,
        after() {
          $("#one").onclick = receive;
          on("[data-by]", (e) => ((by = e.dataset.by), go("commands")));
          on("[data-at]", (e) => {
            spot = e.dataset.at;
            go("commands");
            const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
            $("#ls").scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
          });
          on("[data-c]", (e) => open(COMMANDS[e.dataset.c - 1]));
        },
      };
    },

    command() {
      if (!cur) return V.commands();
      const c = cur,
        s = SPOTS[c.at],
        w = from(s),
        near = w.near;
      const compass = w.known && "DeviceOrientationEvent" in window && "ontouchstart" in window;
      // the Temple itself is gone
      const nowAt = c.at === "temple" ? "in Jerusalem, where the Temple stood" : s[0];
      // each word lights as the reader says it
      const at = c.end;
      const verse = c.verse
        .split(" ")
        .map((x, i) => `<span data-w="${c.w[i]}">${esc(x)}</span>`)
        .join(" ");
      return {
        skin: "night",
        html: `<div class="cmdv" data-step="turn"><button class="t back" data-go="commands">The Word</button><canvas id="hz" tabindex="0" role="img" aria-label="The horizon around you${w.known ? ", with a light toward the place" : ""}"></canvas><div id="turn"><h1>${near ? "You are there" : w.known ? cap(w.far) : "How far is it from you?"}</h1><p>Jesus said this ${s[0]}.${near ? "" : w.known ? ` The light on the horizon is the way there from ${placeButton(w.name)}.${w.sure ? "" : " That is a guess, so tap it to set your place."}` : " Set your place, and the horizon will show you the way there."}</p><div class="${compass || !w.known ? "g2" : ""}" style="margin-top:16px">${w.known ? "" : '<button class="go" data-place>Set your place</button>'}${compass ? '<button class="go" id="cp">Turn to face it</button>' : ""}<button class="${compass || !w.known ? "" : "go"}" id="gt">Go there now</button></div><p class="s ctr" id="hn">${compass || !w.known ? "" : "Or drag the horizon until the light is in front of you."}</p></div><div id="word" hidden><p class="s" id="wx">${there(now(), { hour: "numeric", minute: "2-digit" }).replace(/\s?[AP]M/, "")} ${partThere()} ${nowAt}.</p><h1 class="cw" tabindex="-1" id="cw"><span data-w="0">${esc(c.name)}</span></h1><p class="vs">${verse}</p><p class="s" id="rf">${c.ref}, King James Version. Read by ${READERS[c.book]}.</p><div class="g2" id="pl2"><button class="go" id="hr">Hear it</button><button id="rd">Read it</button></div></div><div id="rest" hidden><p>${esc(c.when)}</p><p>${esc(c.do)}</p>${breath.orb("orb", "Begin three breaths")}<p class="s ctr">Three breaths, if you want them.</p><div class="g2"><button id="ch">Read the chapter</button><button id="ag">Hear it again</button></div><button class="go" id="nx">Receive another</button></div></div>`,
        after() {
          const box = $(".cmdv"),
            hz = scene($("#hz"), c, w, () => arrive());
          let here = false,
            heard = false;
          const arrive = () => {
            if (here) return;
            here = true;
            box.dataset.step = "there";
            hz.go();
            $("#turn").hidden = true;
            $("#word").hidden = false;
            $("#hz").setAttribute("aria-label", `The sky ${s[0]}, as it is now`);
            $("#cw").focus({ preventScroll: true });
            if (host.there)
              host
                .there(c.at)
                .then((x) => {
                  if (!x || !$("#wx")) return;
                  $("#wx").textContent = $("#wx").textContent.replace(
                    /\.$/,
                    `. ${w.us ? x.f : Math.round((x.f - 32) / 1.8)} degrees, ${x.words}.`,
                  );
                  hz.weather(x);
                })
                .catch(() => {});
          };
          const spans = all(".cmdv [data-w]");
          const show = (t) => spans.forEach((x) => x.classList.toggle("lit", +x.dataset.w <= t));
          // a long verse moves up, so the line being read is never under the edge
          const keep = () => {
            const line = [...spans].filter((x) => x.classList.contains("lit")).pop(),
              main = $("#main"),
              under =
                line.getBoundingClientRect().bottom + 44 - main.getBoundingClientRect().bottom;
            if (line !== kept && under > 0) {
              const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
              main.scrollTo({
                top: main.scrollTop + under + 60,
                behavior: calm ? "auto" : "smooth",
              });
            }
            kept = line;
          };
          let kept = null;
          const finish = () => {
            if (heard || !box.isConnected) return;
            heard = true;
            show(1e9);
            box.dataset.step = "done";
            $("#pl2").hidden = true;
            $("#rest").hidden = false;
            got()[c.n] ||= +now();
            save();
          };
          const src = `${host.commands || "/commands/"}${String(c.n).padStart(2, "0")}.mp3?v=3`;
          SOUND.ready(src);
          const play = () => {
            heard = false;
            show(0);
            box.dataset.step = "word";
            $("#pl2").hidden = true;
            $("#rest").hidden = true;
            $("#main").scrollTop = 0;
            const p = SOUND.read(src, c.name);
            const follow = () => {
              if (!box.isConnected) return void (SOUND.kind() === "read" && SOUND.stop());
              if (SOUND.kind() !== "read") return finish();
              show(SOUND.place());
              keep();
              // the last word is out, the sound may take its time to fade
              if (SOUND.place() > at + 1.2) return (finish(), void watch());
              requestAnimationFrame(follow);
            };
            p.then(() => requestAnimationFrame(follow)).catch((e) => {
              if (e && e.name === "AbortError") return;
              SOUND.stop();
              finish();
              say("The reading did not load, so here are the words.");
            });
          };
          // leaving the page while the last note fades stops it
          const watch = () => {
            if (SOUND.kind() !== "read") return;
            if (!box.isConnected) return SOUND.stop();
            setTimeout(watch, 300);
          };
          $("#gt").onclick = arrive;
          $("#hr").onclick = play;
          $("#ag").onclick = play;
          $("#rd").onclick = finish;
          $("#nx").onclick = receive;
          $("#ch").onclick = () => {
            S().bible = { ...(S().bible || {}), book: c.book, chap: c.chap };
            save();
            go("bible");
          };
          if (compass)
            $("#cp").onclick = async () => {
              const ok = await hz.compass();
              if (!$("#hn")) return;
              $("#hn").textContent = ok
                ? "Hold your phone flat and turn slowly until the light is in front of you."
                : "Your phone kept its compass to itself. Drag the horizon instead.";
            };
          $("#orb").onclick = () => {
            $("#orb").onclick = null;
            breath.run($("#orb"), [5, 5], 30, () => {
              if ($("#orb")) $("#orb b").textContent = "Amen";
              if ($("#orb")) $("#orb span").textContent = "";
            });
          };
        },
      };

      function partThere() {
        const h = +there(now(), { hour: "numeric", hourCycle: "h23" });
        return h < 12
          ? "in the morning"
          : h < 17
            ? "in the afternoon"
            : h < 21
              ? "in the evening"
              : "at night";
      }
    },
  };

  /** Your horizon with a light on it, then the sky over the place itself, as it is this minute. */
  function scene(cv, c, w, reached) {
    const s = SPOTS[c.at],
      bearing = w.turn,
      known = w.known,
      g = cv.getContext("2d"),
      calm = matchMedia("(prefers-reduced-motion: reduce)").matches,
      d = now(),
      sun = body("Sun", d, s[2], s[3]),
      moon = body("Moon", d, s[2], s[3]),
      phase = A.MoonPhase(d);
    // look toward whatever is lighting the place
    const face = sun.alt > -10 ? sun.az : moon.alt > 4 ? moon.az : 180;
    let az = bearing - 78,
      aim = null,
      held = null,
      mix = 0,
      gone = 0,
      still = 0,
      wx = null,
      t0 = performance.now();
    const seed = c.n * 7.31;
    const hum = (x) =>
      Math.sin(x * 1.7 + seed) * 0.5 +
      Math.sin(x * 3.9 + seed * 2) * 0.28 +
      Math.sin(x * 9.1) * 0.12;
    const lst = (A.SiderealTime(d) * 15 + s[3]) * D,
      la = s[2] * D;
    const stars = SKY.stars
      .map(([ra, dec, m]) => {
        const h = lst - ra * 15 * D,
          x = dec * D;
        return {
          alt: Math.asin(Math.sin(la) * Math.sin(x) + Math.cos(la) * Math.cos(x) * Math.cos(h)) / D,
          az:
            Math.atan2(
              -Math.sin(h) * Math.cos(x),
              Math.sin(x) * Math.cos(la) - Math.cos(x) * Math.sin(la) * Math.cos(h),
            ) / D,
          m,
        };
      })
      .filter((x) => x.alt > 0);
    const step = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a)));
    const rgb = (a, b, t) => `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * t)).join()})`;
    const day = step(-8, 14, sun.alt),
      glow = Math.max(0, 1 - Math.abs(sun.alt - 1) / 13);

    function yours(w, h) {
      const hy = h * 0.7,
        k = w / 62;
      const bg = g.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#0b1222");
      bg.addColorStop(0.7, "#1c2b4d");
      bg.addColorStop(0.71, "#0c1324");
      bg.addColorStop(1, "#10192e");
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      const x = w / 2 + mod(bearing - az) * k,
        near = Math.max(0, 1 - Math.abs(mod(bearing - az)) / 40);
      const L = g.createRadialGradient(x, hy, 0, x, hy, h * (0.42 + near * 0.35));
      L.addColorStop(0, `rgba(255,226,160,${0.75 + near * 0.25})`);
      L.addColorStop(0.2, `rgba(244,190,110,${0.3 + near * 0.25})`);
      L.addColorStop(1, "rgba(244,190,110,0)");
      if (known) {
        g.save();
        g.beginPath();
        g.rect(0, 0, w, hy + 2);
        g.clip();
        g.fillStyle = L;
        g.fillRect(0, 0, w, h);
        g.restore();
      }
      g.fillStyle = "#0a101f";
      g.beginPath();
      g.moveTo(0, h);
      for (let i = 0; i <= w; i += 4) g.lineTo(i, hy - 5 + hum((az + (i - w / 2) / k) / 9) * 9);
      g.lineTo(w, h);
      g.fill();
      g.font = "600 13px Archivo, system-ui, sans-serif";
      g.textAlign = "center";
      for (let a = 0; a < 360; a += 15) {
        const q = w / 2 + mod(a - az) * k;
        if (q < -30 || q > w + 30) continue;
        g.fillStyle = a % 45 ? "#5b6b88" : "#c9d2e2";
        g.fillRect(q - 0.5, hy + 16, 1, a % 45 ? 6 : 11);
        if (a % 45 === 0)
          g.fillText(
            WAY[a / 45].replace(/^./, (z) => z.toUpperCase()),
            q,
            hy + 45,
          );
      }
      // which way to turn, when the light is out of sight
      const off = mod(bearing - az);
      if (known && Math.abs(off) > 27) {
        const r = off > 0;
        g.fillStyle = "#f4e6bd";
        g.textAlign = r ? "right" : "left";
        g.fillText(r ? "Turn right  →" : "←  Turn left", r ? w - 18 : 18, 28);
      }
    }

    function theirs(w, h, t) {
      const k = w / 64,
        hy = h * 0.76,
        cloud = wx ? wx.cloud : 0.15;
      const top = rgb([7, 11, 24], [58, 118, 190], day),
        low = rgb([26, 38, 70], [186, 214, 232], day);
      const bg = g.createLinearGradient(0, 0, 0, hy);
      bg.addColorStop(0, top);
      bg.addColorStop(1, low);
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      if (glow > 0) {
        const G = g.createLinearGradient(0, hy * 0.25, 0, hy);
        G.addColorStop(0, "rgba(240,120,60,0)");
        G.addColorStop(1, `rgba(250,140,60,${0.85 * glow})`);
        g.fillStyle = G;
        g.fillRect(0, 0, w, h);
      }
      const at = (b) => [
        w / 2 + mod(b.az - face) * k * Math.cos(Math.min(70, Math.max(0, b.alt)) * D),
        hy - Math.min(b.alt, 35) * k * (hy / (42 * k)),
      ];
      if (day < 0.75) {
        g.fillStyle = "#fbf4e2";
        for (const q of stars) {
          const [x, y] = [w / 2 + mod(q.az - face) * k, hy - q.alt * k * 1.15];
          if (x < 0 || x > w || y < 0) continue;
          g.globalAlpha = Math.min(1, 1.2 - 0.17 * q.m) * (1 - day / 0.75) * (1 - cloud * 0.8);
          g.beginPath();
          g.arc(x, y, Math.max(0.5, 2.3 - 0.4 * q.m), 0, 7);
          g.fill();
        }
        g.globalAlpha = 1;
      }
      const orb = (b, r, col, halo) => {
        g.globalAlpha = 1 - Math.max(0, cloud - 0.3);
        const [x, y] = at(b),
          H = g.createRadialGradient(x, y, r * 0.6, x, y, r * 6);
        H.addColorStop(0, halo + "99");
        H.addColorStop(1, halo + "00");
        g.fillStyle = H;
        g.fillRect(0, 0, w, h);
        g.fillStyle = col;
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.fill();
        g.globalAlpha = 1;
        return x;
      };
      let lx = w / 2;
      if (moon.alt > 2 && day < 0.9 && Math.abs(mod(moon.az - face)) < 34) {
        const [x, y] = at(moon);
        lx = orb(moon, 13, "#33415e", "#f4e6bd");
        g.save();
        g.beginPath();
        g.arc(x, y, 13, 0, 7);
        g.clip();
        g.globalAlpha = 1 - Math.max(0, cloud - 0.3);
        g.fillStyle = "#f7ebc8";
        const q = Math.cos(phase * D) * 13,
          wax = phase < 180;
        g.beginPath();
        g.arc(x, y, 13, -Math.PI / 2, Math.PI / 2, !wax);
        g.ellipse(x, y, Math.abs(q), 13, 0, Math.PI / 2, -Math.PI / 2, wax ? q > 0 : q < 0);
        g.fill();
        g.restore();
      }
      if (sun.alt > -3) lx = orb(sun, 19, rgb([255, 196, 110], [255, 246, 214], day), "#ffd98a");
      // cloud, as much as there is
      if (cloud > 0.2) {
        g.fillStyle = rgb([70, 80, 105], [238, 240, 244], Math.max(day, glow * 0.5));
        for (let i = 0; i < Math.round(cloud * 11); i++) {
          const x = ((i * 137 + seed * 40 + (calm ? 0 : t * (2 + (i % 3)))) % (w + 240)) - 120,
            y = 22 + ((i * 53) % (hy * 0.5));
          g.globalAlpha = 0.1 + cloud * 0.12;
          g.beginPath();
          for (let j = 0; j < 4; j++) {
            const rx = 44 - Math.abs(j - 1.5) * 9;
            g.moveTo(x + j * 26 - 39 + rx, y + (j % 2) * 5);
            g.ellipse(x + j * 26 - 39, y + (j % 2) * 5, rx, 9 + (i % 3) * 3, 0, 0, 7);
          }
          g.fill();
        }
        g.globalAlpha = 1;
      }
      const lit = Math.max(day * 0.8, glow * 0.35);
      const far = rgb([20, 30, 56], [104, 128, 150], lit),
        midc = rgb([13, 20, 38], [84, 98, 78], lit),
        nearc = rgb([9, 14, 27], [52, 56, 40], lit);
      const ridge = (y, amp, f, col, o = 0) => {
        g.fillStyle = col;
        g.beginPath();
        g.moveTo(0, h);
        for (let i = 0; i <= w; i += 4) g.lineTo(i, y - (hum(i / f + o) + 0.6) * amp);
        g.lineTo(w, h);
        g.fill();
      };
      const kind = s[4];
      if (kind === "peak") {
        g.fillStyle = far;
        g.beginPath();
        g.moveTo(w * -0.05, h);
        g.lineTo(w * 0.12, hy - 26);
        g.quadraticCurveTo(w * 0.42, hy - 108, w * 0.52, hy - 104);
        g.quadraticCurveTo(w * 0.66, hy - 92, w * 1.06, hy - 8);
        g.lineTo(w * 1.06, h);
        g.fill();
        ridge(hy + 8, 17, 46, midc, 2);
        ridge(hy + 40, 14, 60, nearc, 5);
      } else if (kind === "lake") {
        ridge(hy - 4, 20, 58, far);
        const W = g.createLinearGradient(0, hy - 4, 0, h);
        W.addColorStop(0, rgb([30, 44, 76], [132, 170, 190], Math.max(day, glow * 0.6)));
        W.addColorStop(1, rgb([12, 19, 36], [44, 92, 124], day));
        g.fillStyle = W;
        g.fillRect(0, hy - 4, w, h);
        g.strokeStyle = sun.alt > -3 ? "#ffe0a0" : "#f4e6bd";
        g.lineCap = "round";
        for (let i = 0; i < 26; i++) {
          const y = hy + 2 + (i / 26) ** 1.4 * (h - hy),
            sw = (calm ? 0 : Math.sin(t * 1.3 + i * 2.1)) * 7,
            len = 5 + i * 1.5;
          g.globalAlpha =
            (0.55 - i * 0.012) * (1 - cloud * 0.6) * (sun.alt > -6 || moon.alt > 2 ? 1 : 0.15);
          g.lineWidth = 1.4 + i * 0.05;
          g.beginPath();
          g.moveTo(lx + sw + Math.sin(i * 5) * (4 + i) - len, y);
          g.lineTo(lx + sw + Math.sin(i * 5) * (4 + i) + len, y);
          g.stroke();
        }
        g.globalAlpha = 1;
      } else if (kind === "city") {
        ridge(hy - 4, 16, 70, far);
        g.fillStyle = midc;
        for (let i = 0, x = -8; x < w; i++) {
          const bw = 16 + ((i * 37) % 26),
            bh = 16 + ((i * 53 + c.n * 11) % 34);
          g.fillRect(x, hy + 14 - bh, bw, h);
          x += bw - 1;
        }
        g.fillStyle = "#ffcf85";
        g.globalAlpha = 1 - Math.min(1, day * 1.3);
        for (let i = 0; i < 15; i++)
          g.fillRect((i * 71 + 23) % w, hy + 10 + ((i * 29) % 16), 2.6, 4);
        g.globalAlpha = 1;
        ridge(hy + 44, 9, 80, nearc, 3);
      } else {
        ridge(hy - 6, 24, 62, far);
        ridge(hy + 16, 20, 82, midc, 3);
        if (kind === "road") {
          g.fillStyle = rgb([44, 52, 74], [196, 178, 138], lit);
          g.beginPath();
          g.moveTo(w * 0.53, hy + 4);
          g.bezierCurveTo(w * 0.7, hy + 20, w * 0.28, hy + 34, w * 0.36, h);
          g.lineTo(w * 0.7, h);
          g.bezierCurveTo(w * 0.48, hy + 36, w * 0.76, hy + 20, w * 0.545, hy + 4);
          g.fill();
        } else ridge(hy + 46, 12, 70, nearc, 6);
        if (kind === "trees")
          for (let i = 0; i < 9; i++) {
            const x = ((i * 61 + 18) % (w + 20)) - 10,
              y = hy + 34 + ((i * 23) % 24),
              r = 13 + (i % 3) * 5;
            g.fillStyle = nearc;
            g.fillRect(x - 2, y - 6, 4, 22);
            for (let j = -1; j < 2; j++) {
              g.beginPath();
              g.arc(x + j * r * 0.7, y - 12 - (j ? 0 : 6), r * 0.72, 0, 7);
              g.fill();
            }
          }
      }
      if (wx && wx.rain) {
        g.strokeStyle = "rgba(220,230,245,.4)";
        g.lineWidth = 1;
        g.beginPath();
        for (let i = 0; i < 70; i++) {
          const x = (i * 97) % w,
            y = (i * 61 + (calm ? 0 : t * 420)) % h;
          g.moveTo(x, y);
          g.lineTo(x - 2, y + 11);
        }
        g.stroke();
      }
    }

    function draw(t) {
      if (!cv.isConnected) return stop();
      const w = cv.clientWidth,
        h = cv.clientHeight,
        r = Math.min(2, devicePixelRatio || 1);
      if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) {
        cv.width = Math.round(w * r);
        cv.height = Math.round(h * r);
      }
      g.setTransform(r, 0, 0, r, 0, 0);
      const T = (t - t0) / 1000;
      if (aim !== null) az += mod(aim - az) * 0.14;
      if (!gone) {
        // three quarters of a second in front of you counts as facing it
        if (known && Math.abs(mod(bearing - az)) < 5 && held === null) still ||= t;
        else still = 0;
        if (still && t - still > 750) reached();
      }
      if (gone) mix = calm ? 1 : Math.min(1, (t - gone) / 1800);
      if (mix < 1) {
        if (gone) {
          az += mod(bearing - az) * 0.1;
          aim = null;
        }
        yours(w, h);
      }
      if (mix > 0) {
        g.save();
        // the light opens into the place
        if (mix < 1) {
          const e = mix * mix * (3 - 2 * mix);
          g.beginPath();
          g.arc(w / 2, h * 0.7, e * Math.hypot(w, h), 0, 7);
          g.clip();
        }
        theirs(w, h, T);
        g.restore();
      }
      const f = g.createLinearGradient(0, h - 34, 0, h);
      f.addColorStop(0, "#10192e00");
      f.addColorStop(1, "#10192e");
      g.fillStyle = f;
      g.fillRect(0, h - 34, w, 34);
      if (calm && mix === 1 && !dirty) return void (run = 0);
      dirty = false;
      run = requestAnimationFrame(draw);
    }
    let dirty = true,
      run = 0;
    const wake = () => {
      dirty = true;
      if (!run) run = requestAnimationFrame(draw);
    };
    const turned = (e) => {
      const q =
        typeof e.webkitCompassHeading === "number"
          ? e.webkitCompassHeading
          : e.absolute && e.alpha !== null
            ? 360 - e.alpha
            : null;
      if (q === null || held !== null) return;
      seen = true;
      // a compass points to magnetic north, and the way there is reckoned from true north
      aim = q + drift;
    };
    let seen = false,
      drift = 0;
    const KINDS = ["deviceorientationabsolute", "deviceorientation"];
    const stop = () => {
      cancelAnimationFrame(run);
      KINDS.forEach((k) => removeEventListener(k, turned));
    };
    cv.onpointerdown = (e) => {
      if (gone) return;
      held = [e.clientX, az];
      aim = null;
      cv.setPointerCapture(e.pointerId);
    };
    cv.onpointermove = (e) => {
      if (held) az = held[1] - ((e.clientX - held[0]) * 62) / cv.clientWidth;
    };
    cv.onpointerup = cv.onpointercancel = () => (held = null);
    cv.onkeydown = (e) => {
      const q = { ArrowLeft: -6, ArrowRight: 6 }[e.key];
      if (!q || gone) return;
      e.preventDefault();
      az += q;
    };
    run = requestAnimationFrame(draw);
    return {
      go() {
        gone = performance.now();
        KINDS.forEach((k) => removeEventListener(k, turned));
        wake();
      },
      weather(x) {
        wx = x;
        wake();
      },
      async compass() {
        try {
          const Q = window.DeviceOrientationEvent;
          if (Q.requestPermission && (await Q.requestPermission()) !== "granted") return false;
        } catch {
          return false;
        }
        drift = await drifting(place().lat, place().lon);
        KINDS.forEach((k) => addEventListener(k, turned));
        await new Promise((r) => setTimeout(r, 900));
        return seen;
      },
    };
  }
  /** A new place moves the light and the miles, but never interrupts someone who is already there. */
  const moved = (view) => {
    if (view === "commands" || $('.cmdv[data-step="turn"]')) go(view);
  };
  return { views: V, today, open, moved, forget: () => ((cur = null), (spot = "")) };
}
