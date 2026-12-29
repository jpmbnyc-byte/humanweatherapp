import { palette, weatherFor, forecastAt } from "./atmosphere.js";
import { explore } from "./explorer.js";
import * as A from "astronomy-engine";
import { SKY } from "./skydata.js";
import { SCRIPTURE } from "./scripture.js";
import { VOICES, from as songsFrom, session } from "./songs.js";
import { SOUND } from "./sound.js";
import { find, groupOf, LEAN, nearest, pressureOf, windOf } from "./words.js";
import { pressureMap } from "./pressure.js";
import { rooms } from "./rooms.js";
import { commands } from "./commands.js";

const D = Math.PI / 180;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const SCENE = {
  bridge:
    "M39.7 485.4L48.3 470.6L56.1 457.8L63.2 446.1L71.2 435.3L79.2 425.4L87.9 418.7L95.3 411.0L104.2 407.0L112.1 402.0L120.9 398.7L128.6 397.8L135.4 397.5L143.7 400.1L151.4 402.3L160.3 405.9L168.1 410.7L175.2 417.6L184.3 426.0L191.7 435.6L199.9 445.7L208.5 458.4L215.5 471.5L224.0 486.7M46.4 476.2L54.9 464.2L61.9 454.9L69.4 445.0L77.2 437.1L86.5 429.9L94.7 423.5L102.4 419.1L110.1 415.2L118.6 413.5L126.0 411.6L133.2 411.4L142.3 412.8L150.6 413.5L157.8 417.3L165.1 421.2L173.4 425.9L181.2 433.6L189.3 440.4L197.8 450.3L205.2 459.4L214.1 471.3M50.6 468.6L55.6 462.0M61.7 449.6L68.8 446.7M73.4 432.5L79.5 434.9M86.2 419.6L91.1 425.0M97.8 410.1L104.8 418.3M110.0 403.2L116.3 412.5M122.7 399.5L128.7 411.7M133.8 397.9L139.3 411.8M145.2 399.3L151.5 413.9M157.7 404.2L163.1 419.4M169.3 412.8L175.1 428.8M182.2 423.4L187.6 438.5M193.8 437.3L200.6 452.9M205.9 454.9L211.3 467.0M-4.3 463.6L8.7 463.2L19.3 464.4L32.2 462.8L44.3 462.4L56.4 464.0L69.0 463.3L80.0 462.5L91.9 463.0L104.6 462.9L116.3 461.7L129.2 462.9L141.4 462.4L153.4 462.1L164.4 461.5L176.6 460.4L188.1 460.7L200.6 461.3L213.9 460.6L225.9 461.4L238.0 460.1L248.8 459.7L260.8 459.5L273.6 460.5L286.1 459.6L297.8 460.0L308.8 459.6L322.4 459.6L334.1 458.9L345.2 459.2L357.5 459.1L370.7 458.2L381.8 459.0L394.4 457.4M-4.7 468.4L8.8 469.4L19.5 469.2L33.0 468.7L44.0 468.4L55.6 467.2L69.2 468.2L80.5 468.5L92.4 468.2L105.1 466.8L116.2 466.8L128.2 467.2L140.3 466.7L152.1 467.4L164.6 466.4L177.1 467.0L188.8 466.8L201.0 466.0L213.1 464.9L225.0 465.0L236.3 465.9L248.7 465.1L261.7 465.1L273.1 464.9L285.6 465.1L296.8 464.6L309.1 463.9L322.1 464.1L333.8 464.4L346.5 463.6L358.0 463.6L369.9 463.7L381.9 463.2L394.0 463.8M76.4 439.5L76.8 446.4L76.1 455.7L76.6 462.3M89.3 426.5L89.2 438.3L89.2 451.2L90.5 463.7M103.4 418.3L104.3 432.3L104.7 448.8L103.5 463.8M117.8 412.7L118.9 430.1L117.4 446.1L118.0 462.7M131.5 410.7L132.4 427.5L132.1 445.6L131.1 462.7M146.2 412.8L145.2 430.4L146.5 447.1L145.3 462.6M159.2 418.4L159.6 432.3L159.9 448.7L160.6 462.6M173.4 427.4L174.1 439.1L173.3 450.1L174.3 462.9M187.2 439.6L188.2 447.4L187.3 455.6L187.2 463.7M7.9 466.7L8.1 474.1L7.6 479.0L8.0 485.5M21.3 466.4L21.2 472.8L21.7 479.3L22.5 485.6M250.0 466.4L249.7 472.5L249.6 478.8L250.4 486.1M275.4 467.0L276.8 472.6L276.6 479.5L276.0 486.6M303.8 467.0L304.3 474.2L303.7 480.3L304.4 486.2M333.8 466.7L333.2 472.7L333.2 480.1L333.6 485.4M365.3 467.6L366.7 473.6L365.6 479.2L365.6 485.9",
  sea: "M-3.5 486.3L7.7 485.2L20.9 485.3L32.1 485.7L43.9 486.4L57.2 485.6L68.6 485.6L80.5 485.8L91.9 485.4L104.0 486.7L116.6 485.5L129.4 486.9L140.6 485.4L152.2 485.3L164.6 485.3L176.4 485.6L189.1 486.7L201.5 485.8L212.9 486.0L224.9 485.7L236.4 485.6L250.1 485.3L261.3 486.2L274.0 485.5L285.0 485.5L297.3 485.9L310.4 486.6L322.3 485.1L332.9 486.4L346.5 486.0L358.0 485.1L369.7 486.8L382.5 486.6L394.9 485.5M9.4 499.9L21.6 500.8L34.9 500.1L45.5 500.8L57.7 499.7L69.1 499.8M100.0 498.0L112.3 498.0L124.8 497.6L137.8 497.8L150.6 497.1L163.9 497.5L177.3 498.1L190.5 498.3M230.4 501.7L241.8 500.7L254.9 500.4L266.4 501.3L277.2 501.6L290.7 501.2L302.4 501.6L313.4 501.0L326.0 501.6L338.5 501.6L350.2 501.7M44.3 514.3L55.7 513.2L67.8 513.7L80.0 514.6L93.0 514.2L105.3 514.3L117.3 513.1L130.1 514.4L141.8 514.1L154.3 513.2M200.4 515.6L211.2 515.6L224.4 515.5L236.4 516.9L248.0 515.8L260.0 516.3M300.5 515.2L314.3 514.2L327.4 514.6L342.4 514.6L356.1 514.1L369.2 514.6M20.3 530.3L32.8 529.6L45.0 529.9L57.4 529.3L70.7 529.5M120.9 532.8L131.9 531.9L146.0 532.8L158.1 531.6L170.4 532.8L183.1 532.1L195.7 532.0L209.9 531.3L222.4 532.0L235.2 532.4L246.8 532.7L260.0 531.1M309.1 531.0L321.9 530.6L333.4 530.7L345.7 531.6L357.1 531.5L370.6 530.3M70.8 548.4L84.7 547.6L97.8 547.8L112.9 548.2L125.7 547.9L139.6 547.2M209.3 548.6L221.8 548.8L234.0 547.6L246.7 547.4L258.7 548.8L271.8 548.6L283.6 548.7L296.3 548.1L308.2 547.2L320.4 547.9",
};
const CAUSE = ["Someone", "Work", "Money", "My body", "The news", "The season", "I can’t say"];
const TO = [
  ["God", "Dear God,"],
  ["Future me", "Dear future me,"],
  ["My body", "Dear body,"],
];
const SPOTS = { Head: 10.3, Throat: 21.1, Chest: 32.2, Core: 43.6, Pelvis: 55.4 };
const NUM = [
  "No",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
];
const HOURS = {
  first: { room: "First Light", prayer: "Morning", key: "morning" },
  high: { room: "High Sun", prayer: "Midday", key: "midday" },
  lamp: { room: "Lamplight", prayer: "Evening", key: "evening" },
  night: { room: "Night Watch", prayer: "Night", key: "night" },
};
const FAITH = {
  heavy: [
    "Come unto me, all ye that labor and are heavy laden, and I will give you rest.",
    "Matthew 11:28",
  ],
  restless: ["You do not have to cool down by force. The heat moves when it is witnessed."],
  clear: ["Stillness is not absence. It is the threshold before the first true mark."],
};

/**
 * Draws the whole app into `root`. `host` connects it to the live site:
 *   key       where this browser keeps things
 *   figure    address of the figure picture
 *   member()  { active, until, lifetime, price, signedIn } or null
 *   checkout(), redeem(code), account(), forget(letter), wipe(), onKeep()
 *   oldMarks(), bible()   what the earlier rooms left on this phone, and the Bible library
 *   preview   shows the tools that are only for trying things out
 */
export function mountSky(root, host = {}) {
  root.classList.add("sky-app");
  root.setAttribute("data-no-site-gesture", "");
  root.innerHTML =
    '<div class="shell"><header class="mast"><button class="brand" id="brand" aria-label="Human Weather, about"><span class="wm" aria-hidden="true"><b>HUMAN</b><i>Weather</i><b>.</b></span><span>About</span></button><div class="bar" id="bar" role="group" aria-label="Music"><button id="mb"><svg aria-hidden="true" width="26" height="26" viewBox="0 0 26 26"><circle cx="13" cy="13" r="12.25" fill="none" stroke="currentColor" stroke-width="1.5"/><path fill="currentColor" d=""/></svg><b></b><span></span></button><button id="mr"></button></div></header><main id="main" tabindex="-1"></main><div id="say" role="status" hidden></div><nav id="nav" aria-label="Main"></nav></div><dialog id="dlg" aria-label="Place and hour"></dialog>';
  const $ = (q) => root.querySelector(q),
    all = (q) => root.querySelectorAll(q);
  const FIG = host.figure || "/sky/figure.jpg";
  // Until somebody says, or the device does, the clock is the only clue to where this is.
  let here = {
    name: "Here",
    region: "",
    lat: 40,
    lon: Math.max(-180, Math.min(180, -new Date().getTimezoneOffset() / 4)),
    zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    kind: "looking",
  };
  // what a person keeps lives only in this browser
  const KEY = host.key || "hw-sky-1";
  const FRESH = {
    marks: {},
    word: "",
    to: 0,
    draft: "",
    letters: [],
    readings: [],
    gone: {},
    mins: 20,
  };
  let S = { ...FRESH, letters: [], readings: [], marks: {} };
  try {
    S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch (e) {}
  // earlier versions had a few set places. Someone who picked one keeps it as their own.
  const picked = {
    brooklyn: ["Crown Heights", "Brooklyn, New York", 40.6694, -73.9422, "America/New_York"],
    ballito: ["Ballito", "KwaZulu-Natal, South Africa", -29.539, 31.2144, "Africa/Johannesburg"],
    atacama: ["Atacama", "Chile", -22.91, -68.2, "America/Santiago"],
    bayonne: ["Bayonne", "New Jersey, United States", 40.6687, -74.1143, "America/New_York"],
  }[S.place];
  delete S.place;
  let canSave = true;
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
      canSave = true;
    } catch (e) {
      canSave = false;
    }
  };

  let shift = 0,
    view = "sky",
    open = null,
    psalm = 0,
    raf = 0,
    file = null,
    fileName = "",
    pick = "",
    at = null,
    gone = false,
    essay = null;
  const now = () => new Date(Date.now() + shift),
    P = () => [here.name, here.lat, here.lon, here.zone],
    obs = () => new A.Observer(P()[1], P()[2], 0);
  const fmt = (d, o) => new Intl.DateTimeFormat("en-US", { timeZone: P()[3], ...o }).format(d);
  // the words on the place button: a guess never passes itself off as an answer
  const where = () =>
    here.kind === "looking"
      ? "Finding you"
      : here.name === "Here"
        ? here.kind === "guess"
          ? "Set your place"
          : "Here"
        : (here.kind === "guess" ? "Near " : "") + here.name;
  const clock = (d) => fmt(d, { hour: "numeric", minute: "2-digit" }).replace(/\s?[AP]M/, "");
  const hr = (d) => +fmt(d, { hour: "numeric", hourCycle: "h23" }),
    mod = (d) => hr(d) * 60 + +fmt(d, { minute: "numeric" });
  const part = (d) => {
    const h = hr(d);
    return h < 12
      ? "in the morning"
      : h < 17
        ? "in the afternoon"
        : h < 21
          ? "in the evening"
          : "at night";
  };
  const dkey = (d) => fmt(d, { year: "numeric", month: "2-digit", day: "2-digit" });
  const day = (d) => fmt(d, { month: "long", day: "numeric" });
  const altaz = (body, d) => {
    const e = A.Equator(body, d, obs(), true, true),
      h = A.Horizon(d, obs(), e.ra, e.dec, "normal");
    return [h.azimuth, h.altitude];
  };
  const midnight = (d) => new Date(d - mod(d) * 6e4);
  const rs = (body, dir, from, n = 1) => {
    const t = A.SearchRiseSet(body, obs(), dir, from, n);
    return t && t.date;
  };
  // Rising and setting are found either side of the middle of the day, so they belong to the same
  // day even where the sun goes down after midnight. Near the poles it may do neither.
  function sun(d = now()) {
    const noon = A.SearchHourAngle("Sun", obs(), 0, midnight(d)).time.date,
      rise = rs("Sun", 1, noon, -0.5),
      set = rs("Sun", -1, noon, 0.5),
      all = rise && set ? "" : altaz("Sun", noon)[1] > 0 && !rise === !set ? "up" : "down";
    return {
      alt: altaz("Sun", d)[1],
      rise: rise || new Date(noon - 432e5),
      set: set || new Date(+noon + 432e5),
      noon,
      all,
    };
  }
  function hour(d = now()) {
    const s = sun(d),
      am = d < s.noon;
    if (s.alt < -12) return "night";
    return am
      ? s.alt < 14 && d - s.rise < 9e6
        ? "first"
        : "high"
      : s.alt < 10 && s.set - d < 54e5
        ? "lamp"
        : "high";
  }
  const skin = (d = now()) => {
    const a = sun(d).alt;
    return a > 4 ? "day" : a > -9 ? "dusk" : "night";
  };
  // this library runs about 40 seconds late against published almanac times
  const phaseAt = (deg, d, lim) => {
    const t = A.SearchMoonPhase(deg, d, lim);
    return t && new Date(t.date - 4e4 - 5e3);
  };
  function moon(d = now()) {
    const p = A.MoonPhase(d),
      lit = Math.round(A.Illumination("Moon", d).phase_fraction * 100);
    let best = null;
    for (const [deg, name] of [
      [0, "new"],
      [180, "full"],
    ])
      for (const lim of [6, -6]) {
        const t = phaseAt(deg, d, lim);
        if (t && (!best || Math.abs(t - d) < Math.abs(best[0] - d))) best = [t, name];
      }
    let words;
    if (best) {
      const n = Math.round((midnight(best[0]) - midnight(d)) / 864e5);
      words =
        n === 0
          ? `${best[1]} tonight`
          : `${NUM[Math.abs(n)].toLowerCase()} night${Math.abs(n) > 1 ? "s" : ""} ${n > 0 ? "from" : "past"} ${best[1]}`;
    } else
      words =
        p < 180
          ? p < 90
            ? "a waxing crescent"
            : "waxing toward full"
          : p < 270
            ? "waning from full"
            : "a waning crescent";
    return { p, lit, words };
  }
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  const list = (a) =>
    a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
  const inPlace = () => (P()[0] === "Here" ? "" : " in " + P()[0]);
  const marked = () => Object.keys(SPOTS).filter((k) => S.marks[k]);
  function moonPath(p, r) {
    const k = Math.cos(p * D),
      x = Math.abs(k) * r,
      w = p < 180;
    return `M0 ${-r}A${r} ${r} 0 0 ${w ? 1 : 0} 0 ${r}A${x} ${r} 0 0 ${w ? (k > 0 ? 0 : 1) : k > 0 ? 1 : 0} 0 ${-r}Z`;
  }

  function say(text, act, fn) {
    const el = $("#say");
    el.innerHTML = `<span>${esc(text)}</span>` + (act ? `<button>${act}</button>` : "");
    el.hidden = false;
    el.onclick = () => (el.hidden = true);
    clearTimeout(say.t);
    say.t = setTimeout(() => (el.hidden = true), 6000);
    if (act)
      el.querySelector("button").onclick = () => {
        el.hidden = true;
        fn();
      };
  }
  const on = (sel, fn, ev = "click") =>
    all("#main " + sel).forEach((e) => e.addEventListener(ev, () => fn(e)));

  // Free and paid are always told apart. Nothing a person already kept is ever closed to them.
  const isOpen = () => !host.isOpen || host.isOpen();
  const soon = () => {
    const t = host.trialLine && host.trialLine();
    return t ? `<button class="t" data-go="member">${esc(t)}</button>` : "";
  };
  const kept = (what) =>
    `<div class="card"><h2>${what}</h2><p>Your free week has ended. This part is kept for members.</p><button class="t" data-go="member">See membership</button></div>`;

  const V = {
    sky() {
      const d = now(),
        s = sun(d),
        k = skin(d),
        h = HOURS[hour(d)],
        m = moon(d);
      const wd = fmt(d, { weekday: "long" });
      const ask = `<section class="ask"><button id="exploreSky" aria-label="Expand sky" title="Expand sky"><svg width="19" height="19" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/></svg></button><h1>What is your weather right now?</h1><button class="go" data-go="look">Look in</button><button class="today" id="td"><span>Today, from Jesus</span><b>${esc(K.today().name)}</b></button><div class="three"><button class="t" data-go="listen">Listen</button>${essay ? '<button class="t" data-go="essay">Essay</button>' : ""}<button class="t" data-go="scripture">Scripture</button><button class="t" data-go="rooms">Rooms</button></div>${soon()}</section>`;
      if (k === "night") {
        const up = altaz("Moon", d)[1] > 0,
          r = up ? null : rs("Moon", 1, d, 1);
        return {
          skin: k,
          cls: "sky",
          html: `<canvas id="cv" role="img" aria-label="The real stars over ${P()[0] === "Here" ? "you" : P()[0]} at this hour. ${up ? "The moon is up, " + m.words + "." : "The moon is down."}"></canvas><header style="pointer-events:none"><button class="pl" id="pl" style="pointer-events:auto" aria-label="${where()}, change place or hour">${where()}</button><p class="s">${wd}, ${clock(d)} ${part(d)}</p>${up ? "" : `<p class="s">${r ? "The moon rises at " + clock(r) : "No moon tonight"}</p>`}</header><div class="scene" style="pointer-events:none"></div>${ask}`,
          after: () => stars(d, m),
        };
      }
      const left = (s.set - d) / 36e5,
        half = Math.round(left * 2) / 2;
      const line =
        s.all === "up"
          ? "The sun stays up tonight"
          : s.all === "down"
            ? "The sun does not rise today"
            : d < s.rise
          ? "The light is on its way"
          : d > s.set
            ? `The sun is down. The moon is ${m.words}`
            : left < 0.4
              ? "The last of the light"
              : half < 1
                ? "Half an hour of light left"
                : half === 1
                  ? "An hour of light left"
                  : half === 1.5
                    ? "An hour and a half of light left"
                    : `${NUM[Math.floor(half)]}${half % 1 ? " and a half" : ""} hours of light left`;
      return {
        skin: k,
        cls: "sky",
        html: `<header><div class="top"><span class="num">${fmt(d, { day: "numeric" })}</span><div style="text-align:right"><p>${wd}, ${fmt(d, { month: "long" })}</p><button class="pl" id="pl" aria-label="${where()}, change place or hour">${where()}</button><p>${clock(d)} ${part(d)}</p></div></div><h2 style="padding-top:14px">${line}</h2>${s.all ? "" : `<p class="ud">Up ${clock(s.rise)}. Down ${clock(s.set)}.</p>`}</header>${dayScene(d, s, k)}${ask}`,
      };
    },
    look() {
      return {
        skin: "heat",
        cls: "look",
        html: `<div class="air"><canvas id="air" tabindex="0" role="img" aria-label="A pressure map. Drag to move it, or use the arrow keys."></canvas><h1>Move the air to match yours</h1><span class="ax up">A lot going on</span><span class="ax dn">Quiet</span><span class="ax lf">Hard</span><span class="ax rt">Easy</span></div>
<section class="said"><div aria-live="polite"><h2 id="wd"></h2><p id="mn"></p></div><div class="chips" id="near" role="group" aria-label="Or a word close to it"></div>
<div class="slid" id="slid" hidden><label for="sx">Hard to easy</label><input type="range" id="sx" min="-100" max="100" step="5"><label for="sy">Quiet to a lot going on</label><input type="range" id="sy" min="-100" max="100" step="5"></div>
<button class="go" id="this" disabled>Drag the map first</button><div class="row"><button class="t" id="use">Use sliders</button><button class="t" id="why" style="justify-content:flex-end">About this map</button></div></section>`,
        after() {
          const near = $("#near"),
            btn = $("#this");
          const show = () => {
            if (!at) {
              $("#wd").textContent = "What is it like in there?";
              $("#mn").textContent =
                "Drag the ring. Up when a lot is going on, left when it is hard.";
              near.innerHTML = "";
              return;
            }
            const w = find(at.w);
            $("#wd").textContent = cap(w.w);
            $("#mn").textContent = w.means;
            near.innerHTML = nearest(at.x, at.y)
              .map(
                (k) =>
                  `<button data-k="${k.w}" aria-pressed="${k.w === at.w}">${cap(k.w)}</button>`,
              )
              .join("");
            near.scrollLeft = 0;
            near.querySelectorAll("button").forEach((b) => {
              b.onclick = () => {
                const pick = find(b.dataset.k);
                at.w = pick.w;
                $("#wd").textContent = cap(pick.w);
                $("#mn").textContent = pick.means;
                near
                  .querySelectorAll("button")
                  .forEach((o) => o.setAttribute("aria-pressed", o === b));
              };
            });
            btn.disabled = false;
            btn.textContent = "This is it";
            $("#sx").value = at.x * 100;
            $("#sy").value = at.y * 100;
          };
          const moved = (x, y) => {
            const w = nearest(x, y, 1)[0].w;
            if (at && w !== at.w && navigator.vibrate) navigator.vibrate(8);
            const same = at && w === at.near;
            at = { x, y, near: w, w: same ? at.w : w };
            if (!same || !near.children.length) show();
          };
          // Reveal suggestions after the first gesture so the map stays under the pointer.
          const air = $("#air");
          air.addEventListener("pointerdown", () => {
            if (!near.children.length) near.classList.add("waiting");
          });
          const reveal = () => near.classList.remove("waiting");
          for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) {
            air.addEventListener(event, reveal);
          }
          const map = pressureMap($("#air"), at || { x: 0, y: -0.1 }, moved);
          const to = (x, y) => {
            x = Math.max(-1, Math.min(1, x));
            y = Math.max(-1, Math.min(1, y));
            map.set(x, y);
            moved(x, y);
          };
          $("#air").onkeydown = (e) => {
            const k = {
              ArrowLeft: [-0.1, 0],
              ArrowRight: [0.1, 0],
              ArrowUp: [0, 0.1],
              ArrowDown: [0, -0.1],
            }[e.key];
            if (!k) return;
            e.preventDefault();
            to((at ? at.x : 0) + k[0], (at ? at.y : 0) + k[1]);
          };
          $("#sx").oninput = $("#sy").oninput = () =>
            to($("#sx").value / 100, $("#sy").value / 100);
          $("#use").onclick = () => {
            const s = $("#slid");
            s.hidden = !s.hidden;
            $("#use").textContent = s.hidden ? "Use sliders" : "Hide sliders";
          };
          $("#why").onclick = () => {
            const g = $("#dlg");
            g.setAttribute("aria-label", "Where this comes from");
            g.innerHTML =
              '<div><h2>Where this comes from</h2><p>The map asks two things. How easy does it feel, and how much is going on? The psychologist James Russell set feelings along those two lines in 1980, and a good deal of work on naming feelings has used them since.</p><p>The weather, the fifty words and what each one means are ours. Where a word sits is a judgment, not a measurement. If a different word is truer, take that one.</p><button class="go" id="ok">Done</button></div>';
            g.showModal();
            $("#ok").onclick = () => g.close();
          };
          btn.onclick = () => go("where");
          show();
        },
      };
    },
    where() {
      if (!at) return V.look();
      const m = marked();
      return {
        skin: "heat",
        html: `<h1>${cap(at.w)}. Where do you notice it?</h1><div class="body">${Object.entries(
          SPOTS,
        )
          .map(
            ([n, y]) =>
              `<button data-spot="${n}" aria-pressed="${!!S.marks[n]}" style="top:${y}%">${n}</button>`,
          )
          .join(
            "",
          )}<p class="cnt" role="status">${m.length ? `${NUM[m.length]} place${m.length > 1 ? "s" : ""} marked.` : "Nowhere is an answer too."}</p><div class="fig" id="fig"><img src="${FIG}" alt="A standing figure" draggable="false">${Object.entries(
          SPOTS,
        )
          .map(
            ([n, y]) =>
              `<i class="a ${S.marks[n] ? "on" : ""}" data-f="${n}" style="top:${y}%"></i><i class="c ${S.marks[n] ? "on" : ""}" data-f="${n}" style="top:${y}%"></i>`,
          )
          .join("")}</div></div>
<h2>What brought it in?</h2><div class="wrap" role="group" aria-label="What brought it in">${CAUSE.map((c) => `<button data-c="${c}" aria-pressed="${at.c === c}">${c}</button>`).join("")}</div>
<button class="go" id="read">See the conditions</button>`,
        after() {
          const flip = (n) => {
            S.marks[n] = !S.marks[n];
            save();
            $(`[data-spot="${n}"]`).setAttribute("aria-pressed", !!S.marks[n]);
            all(`[data-f="${n}"]`).forEach((i) => i.classList.toggle("on", S.marks[n]));
            const c = marked().length;
            $(".cnt").textContent = c
              ? `${NUM[c]} place${c > 1 ? "s" : ""} marked.`
              : "Nowhere is an answer too.";
            if (navigator.vibrate) navigator.vibrate(12);
          };
          on("[data-spot]", (e) => flip(e.dataset.spot));
          $("#fig").onclick = (e) => {
            const b = $("#fig").getBoundingClientRect(),
              y = ((e.clientY - b.top) / b.height) * 100,
              n = Object.entries(SPOTS).sort((p, q) => Math.abs(p[1] - y) - Math.abs(q[1] - y))[0];
            if (Math.abs(n[1] - y) < 9) flip(n[0]);
          };
          on("[data-c]", (e) => {
            at.c = at.c === e.dataset.c ? "" : e.dataset.c;
            all("[data-c]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.c === at.c));
          });
          $("#read").onclick = () => {
            S.word = groupOf(at.x, at.y);
            S.readings.push({
              t: +now(),
              m: marked(),
              w: S.word,
              k: at.w,
              x: +at.x.toFixed(2),
              y: +at.y.toFixed(2),
              c: at.c || "",
            });
            S.readings = S.readings.slice(-400);
            S.marks = {};
            at = null;
            save();
            host.onKeep && host.onKeep();
            go("conditions");
          };
        },
      };
    },
    conditions() {
      const i = S.readings.length - 1,
        last = S.readings[i];
      if (!last) return V.look();
      const m = last.m,
        d = new Date(last.t),
        f = FAITH[last.w],
        lo = m.map((x) => x.toLowerCase()),
        word = last.k || last.w,
        K = find(word);
      const before = [...S.readings.slice(0, i)]
        .reverse()
        .find((q) => dkey(new Date(q.t)) !== dkey(d));
      const air = last.k
        ? `${cap(windOf(last.y))}, ${pressureOf(last.x)}, at ${clock(d)} ${part(d)}${inPlace()}.`
        : `Marked at ${clock(d)} ${part(d)}${inPlace()}.`;
      const why = !last.c
        ? ""
        : last.c === "I can’t say"
          ? " You could not say what brought it in."
          : ` It came in with ${last.c === "My body" ? "your body" : last.c.toLowerCase()}.`;
      return {
        skin: "heat",
        html: `<h1>${cap(word)}</h1><div class="r"><p class="s">Felt</p><p>${K ? K.means : cap(word) + "."}${lo.length ? " You notice it in the " + list(lo) + "." : ""}</p></div><div class="r"><p class="s">Fact</p><p>${air}${why}</p></div><div class="r"><p class="s">Faith</p><p>${f[0]}</p>${f[1] ? `<p class="s" style="font:inherit;margin-top:6px">${f[1]}</p>` : ""}</div>${before ? `<p class="s">The last time you looked, on ${day(new Date(before.t))}, it was ${before.k || before.w}.</p>` : ""}${LEAN.includes(word) ? `<p class="lean">If this is more than weather, talk to someone tonight. In the United States you can call or text <a href="tel:988">988</a> at any hour. Anywhere else, <a href="https://findahelpline.com" target="_blank" rel="noopener">find a line near you</a>.</p>` : ""}<p class="push">You named it. That is enough for now.</p><button class="go" data-go="sky">Leave it be</button><div class="row"><button data-go="write" style="padding:0">Write</button><button data-go="listen" style="padding:0">Listen</button><button data-go="scripture" style="padding:0">Scripture</button></div>`,
      };
    },
    write() {
      if (open) {
        const l = S.letters.find((x) => x.id === open);
        if (l) {
          const d = new Date(l.t);
          return {
            skin: "book" + l.to,
            html: `<h1>${day(d)}${d.getFullYear() === now().getFullYear() ? "" : ", " + fmt(d, { year: "numeric" })}</h1><p class="s">The moon was ${moon(d).words}.</p><div class="pg"><p style="font-size:26px;line-height:1.15">${l.old ? "From the Tender" : TO[l.to][1]}</p><p class="txt">${esc(l.x)}</p></div><button class="go" id="new">Answer it today</button><button id="del">Let this letter go</button>`,
            after() {
              on("#new", () => {
                S.to = l.to;
                open = null;
                save();
                go("write");
              });
              on("#del", () => {
                const back = host.forget && host.forget(l);
                S.gone = { ...S.gone, [l.id]: Date.now() };
                S.letters = S.letters.filter((x) => x !== l);
                save();
                open = null;
                host.onKeep && host.onKeep();
                go("almanac");
                say("The letter is gone.", "Bring it back", () => {
                  if (back) back();
                  // a fresh id, since the old one is already let go on every phone
                  l.id = "l" + Date.now();
                  if (host.onKeep) setTimeout(host.onKeep);
                  S.letters.push(l);
                  S.letters.sort((a, b) => a.t - b.t);
                  save();
                  go("almanac");
                });
              });
            },
          };
        }
      }
      if (!isOpen() && S.letters.length && !S.draft.trim())
        return {
          skin: "book" + S.to,
          html: `<h1>Your letters are still here</h1><p>You can read every one, and let any of them go.</p><button class="go" data-go="almanac">Open the Almanac</button>${kept("Write another")}`,
        };
      const d = now();
      return {
        skin: "book" + S.to,
        html: `<h1>Who is this letter to?</h1><div class="row">${TO.map((x, i) => `<button data-to="${i}" aria-pressed="${S.to === i}" style="padding:0 4px">${x[0]}</button>`).join("")}</div><div class="pg"><p style="font-size:14px;color:#566079">${day(d)}. The moon is ${moon(d).words}.</p><label for="letter">${TO[S.to][1]}</label><textarea id="letter" placeholder="Start with the first true sentence.">${esc(S.draft)}</textarea></div><p class="s">${host.privacy ? host.privacy() : "Nobody reads this. It stays in this browser, and the app does not score it or interpret it."}</p><div style="display:grid;grid-template-columns:110px 1fr;gap:8px"><button id="drop">Let it go</button><button class="go" id="keep">Keep this letter</button></div>`,
        after() {
          const t = $("#letter");
          t.addEventListener("input", () => {
            S.draft = t.value;
            save();
          });
          on("[data-to]", (e) => {
            S.to = +e.dataset.to;
            save();
            root.dataset.skin = "book" + S.to;
            all("[data-to]").forEach((b) => b.setAttribute("aria-pressed", b === e));
            $(".pg label").textContent = TO[S.to][1];
          });
          on("#drop", () => {
            const x = S.draft;
            if (!x.trim()) return say("The page is already empty.");
            S.draft = t.value = "";
            save();
            say("Gone.", "Bring it back", () => {
              S.draft = x;
              save();
              go("write");
            });
          });
          on("#keep", () => {
            if (!S.draft.trim()) {
              t.focus();
              return say("Write one true sentence first.");
            }
            S.letters.push({ id: "l" + Date.now(), t: +now(), to: S.to, x: S.draft });
            const x = S.draft;
            S.draft = "";
            save();
            if (!canSave) {
              S.letters.pop();
              S.draft = x;
              return say(
                "This browser would not save it. Copy your letter before you close the page.",
              );
            }
            host.onKeep && host.onKeep();
            go("almanac");
            say("Kept.");
          });
        },
      };
    },
    almanac() {
      const d = now(),
        start = phaseAt(0, d, -31),
        next = phaseAt(0, d, 31),
        n0 = midnight(start),
        r = 12.5;
      const days = [];
      for (let i = 0; i < 31; i++) {
        const x = new Date(+n0 + i * 864e5 + 756e5);
        if (dkey(x) === dkey(next)) break;
        days.push(x);
      }
      const today = dkey(d),
        by = {};
      S.letters.forEach((l) => (by[dkey(new Date(l.t))] ||= []).push(l));
      const rd = new Set(S.readings.map((x) => dkey(new Date(x.t))));
      const old = isOpen() && [...S.letters].reverse().find((l) => d - l.t > 5 * 864e5),
        until = Math.round((midnight(next) - midnight(d)) / 864e5);
      const sk = skin(d),
        lit = { day: "#ffc95c", dusk: "#ffe6c4", night: "#f4e6bd" }[sk],
        dark = { day: "#14204a", dusk: "#2a0d3a", night: "#24324e" }[sk];
      const cell = (x) => {
        const k = dkey(x),
          ls = by[k],
          t = k === today,
          past = x <= d || t;
        const inner = `<svg aria-hidden="true" width="36" height="36" viewBox="-18 -18 36 36" style="opacity:${past ? 1 : 0.5}"><circle r="17" fill="none" stroke="${ls ? "currentColor" : "none"}" stroke-width="1.5"/><circle r="${r}" fill="${dark}"/><path d="${moonPath(A.MoonPhase(x), r)}" fill="${lit}"/></svg><span style="${t ? "font-weight:700" : ""}">${t ? "Today" : fmt(x, { day: "numeric" })}${rd.has(k) ? " •" : ""}</span>`;
        return ls
          ? `<button data-l="${ls[ls.length - 1].id}" aria-label="Open the letter from ${day(x)}">${inner}</button>`
          : `<div>${inner}</div>`;
      };
      return {
        skin: sk,
        html: `${old ? `<h1>On ${day(new Date(old.t))} you wrote a letter. Read it again?</h1><button class="t" data-l="${old.id}">Open it</button>` : S.letters.length ? `<h1>${NUM[S.letters.length] || S.letters.length} letter${S.letters.length > 1 ? "s" : ""} kept so far</h1>` : `<h1>Your first letter will put a ring on this moon</h1>`}<div class="cal">${days.map(cell).join("")}</div><p class="s">A ring is a letter. A dot is a day you looked in.</p>${until <= 10 ? `<section class="card"><h2>A book can begin on the next one</h2><p>New moon, ${day(next)}, ${clock(next)} ${part(next)}.</p><a class="b t" href="https://letters.noparade.store/shop/">See the Letters journals</a></section>` : `<p>The next new moon is ${day(next)}, ${clock(next)} ${part(next)}.</p>`}${
          S.letters.length
            ? `<h2>Every letter</h2><ul>${[...S.letters]
                .reverse()
                .map(
                  (l) =>
                    `<li><button class="t" data-l="${l.id}">${day(new Date(l.t))}, ${l.old ? "from the Tender" : "to " + (TO[l.to][0] === "God" ? "God" : TO[l.to][0].toLowerCase())}</button></li>`,
                )
                .join("")}</ul>`
            : `<button class="go" data-go="write">Write one now</button>`
        }${
          S.readings.length
            ? `<h2>Lately</h2><ul>${[...S.readings]
                .reverse()
                .slice(0, 7)
                .map((q) => `<li>${day(new Date(q.t))}, ${q.k || q.w}</li>`)
                .join("")}</ul>`
            : ""
        }<button data-go="member">${host.memberLabel ? host.memberLabel() : "Membership"}</button>`,
        after() {
          on("[data-l]", (e) => {
            open = e.dataset.l;
            go("write", true);
          });
        },
      };
    },
    listen() {
      const song = ["room", "song", "file"].includes(SOUND.kind());
      if (!isOpen() && !song)
        return {
          skin: skin(),
          html: `<h1>${HOURS[pick || hour()].room}</h1>${kept("The four music rooms")}<button data-go="scripture">Read Scripture instead</button><button class="t" data-go="rooms">More rooms</button>`,
        };
      const h = (song && SOUND.room()) || pick || hour(),
        H = HOURS[h],
        w = S.word || "clear",
        pl = song && SOUND.on(),
        v = VOICES[h],
        // what is on, or what will be: the room's voice, or its own music
        sung = !!v && (song ? SOUND.kind() === "song" : !!S.voice),
        one = SOUND.song();
      return {
        skin: skin(),
        html: `<h1>${H.room}</h1><p class="s">Music for ${H.key === "midday" ? "midday" : "the " + H.key}. <span id="st"></span></p>${
          v
            ? R.set("Sound", "snd", [["", "Instruments"], ["v", v.name]], sung ? "v" : "")
            : '<p class="s">This is the quiet room. The other three also have voices: soul, a jazz soprano and operatic tenors.</p>'
        }${R.player(pl, "room")}${
          sung
            ? `<p class="now ctr">${one ? `<b>${one.title}</b><span>${one.en ? one.en + ". " : ""}${one.by}, ${one.year}</span>` : `<span>${v.line}</span>`}</p>`
            : ""
        }${R.set(
          "Length",
          "min",
          [10, 20, 40].map((n) => [n, n + " min"]),
          S.mins,
        )}${R.set(
          "Weather",
          "w",
          ["heavy", "restless", "clear"].map((x) => [x, cap(x)]),
          w,
        )}<div><p class="s lb">Room</p><div class="g2" role="group" aria-label="Room">${Object.entries(
          HOURS,
        )
          .map(([k, x]) => `<button data-room="${k}" aria-pressed="${k === h}">${x.room}<small>${x.prayer}${VOICES[k] ? ", " + VOICES[k].name.toLowerCase() : ""}</small></button>`)
          .join(
            "",
          )}</div></div>${
          sung
            ? `<section><h2>The songbook</h2><p>${v.about}</p><div class="doors book">${v.songs
                .map(
                  (q, i) =>
                    `<button class="door" data-song="${i}" ${one && one.title === q.title ? 'aria-current="true"' : ""}><b>${q.title}</b><span>${q.en ? q.en + ". " : ""}${q.by}, ${q.year}</span></button>`,
                )
                .join("")}</div><p class="s" style="font-size:14px">These recordings are about a hundred years old, so you will hear the crackle. They belong to everyone now, and they play from the <a href="https://archive.org" target="_blank" rel="noopener">Internet Archive</a>.</p></section>`
            : ""
        }${host.preview ? `<button class="t" id="own">${file ? "Playing your file: " + esc(fileName) + ". Remove it" : "Try your own track in this room"}</button><input type="file" id="f" accept="audio/*" hidden aria-label="Choose an audio file">` : ""}<button class="t" data-go="rooms">More rooms</button>`,
        after() {
          const start = playRoom,
            again = (room) => {
              if (pl) start(room);
              go("listen");
            };
          V.listen.st = () => {
            const e = $("#st");
            if (e)
              e.textContent = song
                ? R.left()
                : sung
                  ? "It plays a few songs, then stops."
                  : "It plays, then fades to silence.";
          };
          V.listen.st();
          on("#pp", () => {
            pick = h;
            pl ? SOUND.stop() : start(h);
            go("listen");
          });
          on("[data-snd]", (e) => {
            S.voice = !!e.dataset.snd;
            save();
            if (!pl) SOUND.stop();
            pick = h;
            again(h);
          });
          on("[data-song]", (e) => {
            S.voice = true;
            save();
            pick = h;
            sing(h, songsFrom(h, +e.dataset.song, S.mins));
            go("listen");
          });
          on("[data-min]", (e) => {
            S.mins = +e.dataset.min;
            save();
            again(h);
          });
          on("[data-w]", (e) => {
            S.word = e.dataset.w;
            save();
            again(h);
          });
          on("[data-room]", (e) => {
            pick = e.dataset.room;
            if (!pl) SOUND.stop();
            again(pick);
          });
          on("#own", () => {
            if (file) {
              SOUND.stop();
              URL.revokeObjectURL(file);
              file = null;
              go("listen");
            } else $("#f").click();
          });
          on(
            "#f",
            (e) => {
              const x = e.files[0];
              if (!x) return;
              file = URL.createObjectURL(x);
              fileName = x.name;
              start(h);
              go("listen");
            },
            "change",
          );
        },
      };
    },
    scripture() {
      const h = HOURS[hour()],
        L = SCRIPTURE[h.key],
        p = L[psalm] || L[0];
      return {
        skin: skin(),
        html: `<h1>Scripture for ${h.key === "midday" ? "midday" : "the " + h.key}</h1><div class="chips">${L.map((x, i) => `<button data-p="${i}" aria-pressed="${x === p}">${x.ref}</button>`).join("")}</div><div class="vs">${p.v.map(([n, t]) => `<p style="margin-bottom:12px"><sup>${n}</sup>${esc(t)}</p>`).join("")}</div><p class="s">King James Version</p><button class="go" data-go="write">Write back</button><button class="t" data-go="commands">The commands of Jesus</button><button class="t" data-go="bible">Open the whole Bible</button>`,
        after() {
          on("[data-p]", (e) => {
            psalm = +e.dataset.p;
            go("scripture");
          });
        },
      };
    },
    about() {
      const door = (href, name, line) =>
        `<a class="door" href="${href}" target="_blank" rel="noopener"><b>${name}</b><span>${line}</span></a>`;
      return {
        skin: "portrait",
        html: `<section class="who"><span class="author-label">Who writes it</span><div class="author"><svg aria-hidden="true" width="0" height="0" style="position:absolute;overflow:hidden"><defs><filter id="author-paper" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -0.3 -1 -2.7 2.7 0"/></filter></defs></svg><img src="/sky/jean-bobo-portrait.jpg" alt="Illustration of Jean Bobo" width="1254" height="1254"></div><h1>Jean Bobo</h1><p class="s byline">Bayonne, New Jersey &nbsp; / &nbsp; Crown Heights, Brooklyn</p><p>Jean comes from sales operations, a world of pipelines and forecasts. He asks the inner life the same questions business asks of its relationships. How close are we, actually? How direct? How sustained?</p><p>He is a Christian, a believer in Christ who was raised Catholic. He is also a writer who thinks the wellness industry has left out the very people who need it most. Human Weather is built for them.</p></section><a class="b go" href="https://www.humanweather.press/journal" target="_blank" rel="noopener">Read his essays</a><section class="social-links" aria-label="Instagram">
          <h2>Instagram</h2>
          <a href="https://www.instagram.com/jpmbxp/" target="_blank" rel="noopener noreferrer">@jpmbxp</a>
          <a href="https://www.instagram.com/humanweathersocial/" target="_blank" rel="noopener noreferrer">@humanweathersocial</a>
        </section><h2><i>The emotional climate of modern life.</i></h2><p>One question, asked in more than one place. What is your weather right now?</p><section><h2>Where it lives</h2><div class="doors"><button class="door" data-go="rooms"><b>The app</b><span>You are here. The sky, the map, letters and the rooms.</span></button>${door("https://www.humanweather.press/", "The Press", "The essays, in seven series")}<button class="door" data-go="commands"><b>The commands</b><span>Forty-eight things Jesus told people to do, read aloud</span></button>${door("https://letters.noparade.store/", "Letters", "Paper journals, one for each kind of letter")}</div></section><p class="s">© Jean Bobo 2026</p>`,
      };
    },
    essay() {
      if (!essay) return V.sky();
      const e = essay;
      return {
        skin: skin(),
        html: `<p class="s lb">${esc(e.series)}</p><h1>${esc(e.title)}</h1>${e.about ? `<p>${esc(e.about)}</p>` : ""}<p class="s">Jean Bobo. ${esc(e.date)}.${e.minutes ? ` ${e.minutes} minutes.` : ""}</p>${e.audio ? `<section class="hear" aria-label="${esc(e.audio.label)}"><button id="ep"></button><div><div class="hl"><b>${esc(e.audio.label)}</b><span id="et"></span></div><input type="range" id="es" min="0" max="${e.audio.seconds}" step="1" value="0" aria-label="Place in the recording"></div></section>` : ""}${e.opening.length ? `<div class="vs">${e.opening.map((p) => `<p style="margin-bottom:12px">${esc(p)}</p>`).join("")}</div>` : ""}<a class="b go" href="${esc(e.url)}" target="_blank" rel="noopener">${e.free ? "Read the rest" : "Read it at the Press"}</a><p class="s">${e.free ? "Free at Human Weather Press." : "For members of Human Weather Press."}</p>`,
        after() {
          V.essay.st = null;
          if (!e.audio) return;
          const b = $("#ep"),
            bar = $("#es"),
            mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`,
            mine = () => SOUND.kind() === "essay",
            on = () => mine() && SOUND.on();
          let was = null,
            held = false;
          V.essay.st = () => {
            if (!b.isConnected) return;
            const s = SOUND.place();
            if (was !== on()) {
              was = on();
              b.setAttribute("aria-label", was ? "Pause" : "Play");
              b.innerHTML = `<svg aria-hidden="true" width="26" height="26" viewBox="0 0 44 44" fill="currentColor"><path d="${was ? "M11 7h8v30h-8zM25 7h8v30h-8z" : "M13 6l25 16-25 16z"}"/></svg>`;
            }
            if (!held) bar.value = s;
            $("#et").textContent =
              on() && SOUND.waiting()
                ? "One moment"
                : `${mmss(held ? +bar.value : s)} of ${mmss(e.audio.seconds)}`;
          };
          V.essay.st();
          b.onclick = () => {
            on() ? SOUND.pause() : SOUND.essay(e.audio.src, e.title).catch(R.failed);
            V.essay.st();
          };
          bar.oninput = () => {
            held = true;
            V.essay.st();
          };
          bar.onchange = () => {
            held = false;
            const to = +bar.value;
            if (!mine()) SOUND.essay(e.audio.src, e.title).catch(R.failed);
            SOUND.seek(to);
            V.essay.st();
          };
        },
      };
    },
    member() {
      const M = (host.member && host.member()) || { price: "$60" };
      const acct =
        host.account && (!host.canSignIn || host.canSignIn())
          ? `<button class="t" id="acct">${M.signedIn ? "Signed in as " + esc(M.signedIn) : "Already a member? Sign in"}</button>`
          : "";
      const list = (a) => `<ul>${a.map((x) => `<li>${x}</li>`).join("")}</ul>`;
      const extra = (host.memberExtra && host.memberExtra()) || "";
      const top = M.active
        ? `<h1>You are a member</h1><p>${M.lifetime ? "For good." : M.until ? `Everything here is open until ${esc(M.until)}.` : "Everything here is open."}</p>`
        : `${M.trialEnds ? `<h1>Your free week</h1><p>Everything is open until ${esc(M.trialEnds)}. There is no card on file, and nothing is charged when it ends.</p>` : "<h1>Keep every letter</h1>"}<h2>Always free</h2>${list(["The sky where you are", "Looking in, and the conditions", "Scripture for the hour", "Your first letter, and every letter you have already kept", "The commands of Jesus and the whole Bible", "The walks and your Daymarks"])}<h2>With membership</h2>${list(["As many letters as you want to keep", "The four music rooms", "Their three voices, and a songbook of forty-one old recordings", "Breath, tones and color", "The morning, midday and evening pause", "The Almanac’s reminder to read an old letter again", ...(extra ? [extra] : [])])}<div class="card"><h2>${esc(M.price)} a year</h2><p>One payment. It does not renew by itself.</p></div><button class="go" id="buy">Become a member</button><p class="s">With every essay at <a href="https://humanweather.press/subscribe">Human Weather Press</a>, $96 a year.</p>`;
      return {
        skin: skin(),
        html: `${top}${acct}${!M.active && host.redeem ? '<form id="code" class="row" style="grid-template-columns:1fr auto;grid-auto-flow:row"><input id="cd" aria-label="Access code" placeholder="Access code" autocomplete="off" autocapitalize="characters" maxlength="24"><button>Use it</button></form>' : ""}<button class="t" data-go="rooms">See the rooms</button><p class="s" style="font-size:14px">The songs with voices are old recordings that belong to everyone, played from the <a href="https://archive.org" target="_blank" rel="noopener">Internet Archive</a>. The rest of the music is ours, played on the <a href="https://github.com/gleitz/midi-js-soundfonts" target="_blank" rel="noopener">FluidR3 instruments</a>, <a href="https://creativecommons.org/licenses/by/3.0/us/" target="_blank" rel="noopener">CC BY 3.0</a>.</p>`,
        after() {
          on("#buy", () =>
            host.checkout ? host.checkout() : say("In this build, everything is open."),
          );
          on("#acct", () => host.account(api));
          const f = $("#code");
          if (f)
            f.onsubmit = async (e) => {
              e.preventDefault();
              const v = $("#cd").value.trim();
              if (!v) return $("#cd").focus();
              const q = await host.redeem(v);
              if (gone) return;
              say(q.message);
              if (q.ok) go("member");
            };
        },
      };
    },
  };

  const R = rooms({
    root,
    $,
    all,
    on,
    go,
    say,
    save,
    esc,
    cap,
    list,
    host,
    skin,
    hour,
    HOURS,
    kept,
    isOpen,
    day,
    clock,
    part,
    dkey,
    sun,
    now,
    state: () => S,
    view: () => view,
    openLetter(id) {
      open = id;
      go("write", true);
    },
  });
  const K = commands({
    $,
    all,
    on,
    go,
    say,
    save,
    esc,
    skin,
    part,
    host,
    now,
    dkey,
    place: () => here,
    breath: { orb: R.orb, run: R.breathe },
    state: () => S,
  });
  Object.assign(V, R.views, K.views);
  SOUND.listen((what) => {
    if (gone) return;
    if (what === "lost")
      say("The old recordings are not answering, so the room is playing its own music.");
    paint();
    if (view === "listen" || view === "tones") go(view);
    // in place, so the slider is not taken from under a finger
    if (view === "essay" && V.essay.st) V.essay.st();
  });

  function dayScene(d, s, k) {
    const H = 486,
      a = [],
      span = s.set - s.rise,
      top = altaz("Sun", s.noon)[1],
      q = Math.min(8, 205 / Math.max(top, 1)),
      X = (t) => 40 + ((t - s.rise) / span) * 310;
    for (let t = +s.rise - 12e5; t <= +s.set + 12e5; t += 9e5)
      a.push(`${X(t).toFixed(1)},${(H - 12 - altaz("Sun", new Date(t))[1] * q).toFixed(1)}`);
    const sx = Math.max(-20, Math.min(410, X(+d))),
      dusk = k === "dusk",
      sy = dusk
        ? H - 12 - Math.max(0, s.alt) * q + 64 * Math.min(1, Math.max(0, (4 - s.alt) / 5))
        : H - 12 - s.alt * q,
      bay = Math.hypot(P()[1] - 40.6687, P()[2] + 74.1143) < 0.08;
    return `<svg class="scene" viewBox="0 232 390 322" preserveAspectRatio="xMidYMid meet" role="img" aria-label="The sun’s path today: ${s.all ? "" : `up at ${clock(s.rise)}, `}highest at ${clock(s.noon)}${s.all ? "" : `, down at ${clock(s.set)}`}"><defs>
      <linearGradient id="hzMist" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="var(--air)" stop-opacity="0"/>
        <stop offset=".52" stop-color="var(--air)" stop-opacity=".3"/>
        <stop offset=".77" stop-color="var(--rim)" stop-opacity=".54"/>
        <stop offset=".84" stop-color="var(--rim)" stop-opacity=".32"/>
        <stop offset="1" stop-color="var(--water)" stop-opacity="0"/>
      </linearGradient>
      <radialGradient id="hzLight">
        <stop stop-color="var(--disc)" stop-opacity=".50"/>
        <stop offset=".4" stop-color="var(--rim)" stop-opacity=".67"/>
        <stop offset="1" stop-color="var(--rim)" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect x="-2000" y="225" width="4400" height="340" fill="url(#hzMist)"/>
    <ellipse cx="${sx}" cy="${Math.min(H,sy)}" rx="208" ry="102" fill="url(#hzLight)" opacity="var(--veil)"/>
    <ellipse cx="${sx}" cy="${H+24}" rx="142" ry="22" fill="url(#hzLight)" opacity="calc(var(--veil) * .44)"/>
    <clipPath id="hz"><rect x="-400" y="0" width="1200" height="${H}"/></clipPath><polyline points="${a.join(" ")}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2 6" stroke-linecap="round" clip-path="url(#hz)"/><circle cx="${sx}" cy="${sy}" r="${40 + 12 * Math.max(0, Math.min(1, (4 - s.alt) / 4))}" fill="var(--disc)" opacity="var(--veil)" clip-path="url(#hz)"/><g fill="none" stroke="currentColor" stroke-width="${dusk ? 2.6 : 1.8}" stroke-linecap="round" stroke-linejoin="round">${bay ? `<path d="${SCENE.bridge}"/>` : ""}<path d="M-400 ${H}H800"/></g><path d="${SCENE.sea}" fill="none" stroke="#456796" stroke-width="2" stroke-linecap="round"/>${dusk ? "" : `${Math.abs(sx - X(+s.noon)) > 92 ? `<text class="lab" x="${X(+s.noon)}" y="${H - 24 - top * q}" text-anchor="middle">Noon, ${clock(s.noon)}</text>` : ""}${s.all ? "" : `<text class="lab" x="8" y="438">Up</text><text class="lab" x="8" y="455">${clock(s.rise)}</text>`}${!s.all && (sx < 285 || sy < 380) ? `<text class="lab" x="382" y="438" text-anchor="end">Down</text><text class="lab" x="382" y="455" text-anchor="end">${clock(s.set)}</text>` : ""}`}</svg>`;
  }

  // A separate modal keeps the underlying sky and its scroll/pan state intact.
  let panorama = null;
  function immerse(start, target, camera) {
    if (panorama) return;
    const panel = document.createElement("dialog");
    panorama = panel;
    panel.className = "sky-window";
    panel.setAttribute("aria-label", "Immersive sky");
    panel.innerHTML = `<div class="sky-stage"></div>
      <div class="sky-tools"><strong></strong><button type="button">Done</button></div>
      <div class="sky-time"><output></output>
      <input type="range" min="-720" max="720" step="5" value="0" aria-label="Explore the sky by time">
      <div><button type="button">Reset</button><button type="button">Details</button></div></div>`;
    root.append(panel);
    const lens = { zoom: 1 };
    const stage = panel.querySelector(".sky-stage");
    const range = panel.querySelector("input");
    const [done, reset, details] = panel.querySelectorAll("button");
    panel.querySelector("strong").textContent = P()[0];
    let current = start, release, frame;
    const original = $("#dlg");
    function inspect(name) {
      if (original.open) {
        panel.close();
        const picker = original.querySelector("select");
        if (picker) {
          picker.value = name;
          picker.dispatchEvent(new Event("change"));
        }
        return;
      }
      openSky(name, current);
    }
    function render() {
      release?.();
      release = null;
      current = new Date(+start + Number(range.value) * 60000);
      const k = skin(current);
      panel.dataset.phase = k;
      panel.dataset.instant = +current;
      tone(panel,current);
      const label = fmt(current, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
      panel.querySelector("output").textContent = label;
      range.setAttribute("aria-valuetext", label);
      if (k === "night") {
        stage.innerHTML = '<canvas aria-label="Drag to look around the sky"></canvas>';
        release = stars(current, moon(current), stage.firstChild, inspect, lens.camera || camera, target, lens);
      } else {
        const s = sun(current);
        stage.innerHTML = s.rise && s.set
          ? dayScene(current, s, k).replaceAll("hz", "wideHorizon")
          : '<p>Sun altitude ' + Math.round(s.alt) + '°</p>';
      }
    }
    function dispose() {
      cancelAnimationFrame(frame);
      release?.();
      panel.remove();
      panorama = null;
    }
    panel.addEventListener("close", dispose, { once: true });
    done.onclick = () => panel.close();
    details.onclick = () => inspect(target || (panel.dataset.phase === "night" ? "Moon" : "Sun"));
    range.oninput = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(render);
    };
    reset.onclick = () => { lens.zoom = 1; lens.camera = null; range.value = "0"; range.oninput(); };
    panel.showModal();
    render();
  }

  // the weather is asked for by a square about seven miles across, never by an exact spot
  const forecastId = () =>
    here.name === "Here" && here.kind !== "device"
      ? ""
      : [here.lat, here.lon].map((n) => (Math.round(n * 10) / 10 || 0).toFixed(1)).join(",");
  let skyWeather = null, weatherPlace = null, skyDate;
  function tone(node,d) {
    const s = sun(d);
    // Blend across local solar noon rather than switching by wall-clock hour.
    const weight = Math.max(0, Math.min(1, 0.5 + (d-s.noon)/7200000));
    const {colors,veil,night} = palette(s.alt,weight,forecastAt(skyWeather,d));
    ["zenith","air","rim","water","disc"].forEach((key,i)=>node.style.setProperty("--"+key,colors[i]));
    node.style.setProperty("--veil",veil);
    node.style.setProperty("--night-air",night);

  }
  function updateAtmosphere(d) {
    skyDate=d;
    const id=forecastId();
    if(weatherPlace!==id){skyWeather=null;weatherPlace=id;}
    tone(root,d);
    weatherFor(id).then(f=>{
      if(gone||weatherPlace!==id||skyDate!==d||f===skyWeather)return;
      skyWeather=f;
      tone(root,d);
      tint();
      if(panorama)tone(panorama,new Date(Number(panorama.dataset.instant)));
    });
  }
  function openSky(name, d) {
    const id = forecastId();
    explore($("#dlg"), name, d, obs(), P()[0], fmt, id, (t, n) => {
      if (panorama) { $("#dlg").close(); return; }
      immerse(t, n);
    });
  }
  function stars(d, m, wide, inspect, camera, target, lens = { zoom: 1 }) {
    const cv = wide || $("#cv"),
      c = cv.getContext("2d"),
      still = matchMedia("(prefers-reduced-motion: reduce)"),
      lat = P()[1] * D;
    const lst = (A.SiderealTime(d) * 15 + P()[2]) * D;
    const hor = (ra, dec) => {
      const h = lst - ra * 15 * D,
        x = dec * D,
        al = Math.asin(Math.sin(lat) * Math.sin(x) + Math.cos(lat) * Math.cos(x) * Math.cos(h)),
        az = Math.atan2(
          -Math.sin(h) * Math.cos(x),
          Math.sin(x) * Math.cos(lat) - Math.cos(x) * Math.sin(lat) * Math.cos(h),
        );
      return [az, al];
    };
    const targets = [];
    let tap;
    const st = SKY.stars.map(([r, e, g]) => [...hor(r, e), g]).filter((x) => x[1] > 0);
    const ln = SKY.lines.map(([id, q]) => [
      SKY.names[id],
      q.map((s) => s.map(([r, e]) => hor(r, e))),
    ]);
    const pl = ["Venus", "Mars", "Jupiter", "Saturn"]
      .map((n) => [n, ...altaz(n, d).map((x) => x * D)])
      .filter((x) => x[2] > 0.05);
    const mo = altaz("Moon", d).map((x) => x * D),
      up = mo[1] > 0.02,
      // a short phone has less sky, so the moon starts nearer the middle of it
      low = root.clientHeight < 720;
    let a0 = up ? mo[0] : Math.PI,
      l0 = up
        ? Math.max(15 * D, Math.min((low ? 57 : 48) * D, mo[1] - (low ? 13 : 22) * D))
        : 40 * D,
      t0 = performance.now(),
      w,
      h,
      drag = null,
      touched = false;
    if (wide) {
      const focus = target ? altaz(target, d).map(x => x * D) : null;
      [a0, l0] = camera || (focus && focus[1] > 0 ? focus : up ? mo : [Math.PI, 40 * D]);
      touched = true;
    }
    let footerHeight = 0;
    const size = () => {
      footerHeight = wide ? 0 : $(".ask").offsetHeight;
      const b = cv.getBoundingClientRect(),
        r = Math.min(2, devicePixelRatio || 1);
      w = b.width;
      h = b.height;
      cv.width = w * r;
      cv.height = h * r;
      c.setTransform(r, 0, 0, r, 0, 0);
    };
    const draw = () => {
      const az =
          a0 + (touched || still.matches ? 0 : 9 * D * Math.sin((performance.now() - t0) / 26000)),
        k = (wide ? Math.max(280, Math.min(w, h)) : Math.max(w, 340)) * 1.02 * lens.zoom,
        sl = Math.sin(l0),
        cl = Math.cos(l0);
      const pr = (z, l) => {
        const u = z - az,
          cc = sl * Math.sin(l) + cl * Math.cos(l) * Math.cos(u);
        if (cc < 0.05) return null;
        const q = 2 / (1 + cc);
        return [
          w / 2 + q * Math.cos(l) * Math.sin(u) * k,
          h * 0.45 - q * (cl * Math.sin(l) - sl * Math.cos(l) * Math.cos(u)) * k,
        ];
      };
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#0a101f");
      g.addColorStop(0.55, (wide ? panorama : root)?.style.getPropertyValue("--night-air") || "#13203a");
      g.addColorStop(1, "#10192e");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      targets.length = 0;
      const M = up && pr(...mo),
        R = 32 * Math.sqrt(lens.zoom),
        lim = wide ? h - 43 : Math.max(0, h - footerHeight - 8),
        tags = [];
      c.save();
      c.beginPath();
      c.rect(0, 0, w, lim);
      c.clip();
      c.strokeStyle = "#5f7396";
      c.lineWidth = 0.8;
      c.font = "500 14px Archivo, system-ui, sans-serif";
      c.beginPath();
      for (const [nm, ss] of ln) {
        let sx = 0,
          sy = 0,
          n = 0,
          all = true;
        for (const s of ss) {
          let pen = false;
          for (const [z, l] of s) {
            const q = l > 0 && pr(z, l);
            if (!q) {
              pen = false;
              all = false;
              continue;
            }
            pen ? c.lineTo(...q) : c.moveTo(...q);
            pen = true;
            sx += q[0];
            sy += q[1];
            n++;
          }
        }
        if (nm && n && all) tags.push([nm, sx / n, sy / n]);
      }
      c.stroke();
      c.restore();
      c.font = "500 14px Archivo, system-ui, sans-serif";
      c.fillStyle = "#fbf4e2";
      for (const [z, l, mg] of st) {
        const q = pr(z, l);
        if (!q || q[0] < -4 || q[0] > w + 4 || q[1] < -4 || q[1] > h) continue;
        c.globalAlpha = Math.min(1, Math.max(0.35, 1.15 - 0.15 * mg));
        c.beginPath();
        c.arc(q[0], q[1], Math.max(0.5, 2.6 - 0.45 * mg), 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
      const sh = c.createLinearGradient(0, 0, 0, 150);
      sh.addColorStop(0, "#0b1222");
      sh.addColorStop(0.62, "#0b1222e6");
      sh.addColorStop(1, "#0b122200");
      c.fillStyle = sh;
      c.fillRect(0, 0, w, 150);
      const used = [];
      const free = (x, y, wd) =>
        x > 12 &&
        x + wd < w - 12 &&
        y > (wide ? 45 : 128) &&
        y < lim &&
        !used.some((u) => Math.abs(u[1] - y) < 20 && x < u[0] + u[2] + 8 && u[0] < x + wd + 8);
      const tag = (t, x, y, col) => {
        const wd = c.measureText(t).width;
        if (!free(x, y, wd)) return;
        used.push([x, y, wd]);
        c.fillStyle = col;
        c.fillText(t, x, y);
      };
      if (M) {
        c.save();
        c.translate(...M);
        c.shadowColor = "rgba(244,230,189,.7)";
        c.shadowBlur = 40;
        c.fillStyle = "#33415e";
        c.beginPath();
        c.arc(0, 0, R, 0, 7);
        c.fill();
        c.shadowBlur = 24;
        c.fillStyle = "#f7ebc8";
        c.rotate(P()[1] < 0 ? Math.PI : 0);
        c.fill(new Path2D(moonPath(m.p, R)));
        c.restore();
        for (let i = -1; i < 2; i++) used.push([M[0] - R, M[1] + i * 20, 2 * R]);
        const s = "Moon, " + m.words,
          wd = c.measureText(s).width;
        tag(
          s,
          M[0] + R + 12 + wd < w - 12 ? M[0] + R + 12 : Math.max(14, M[0] - wd / 2),
          M[0] + R + 12 + wd < w - 12 ? M[1] - 8 : M[1] + R + 22,
          "#f4e6bd",
        );
      }
      if (M) targets.push(["Moon", ...M]);
      for (const [n, z, l] of pl) {
        const q = pr(z, l);
        if (!q) continue;
        targets.push([n, ...q]);
        c.fillStyle = "#ffd9a0";
        c.beginPath();
        c.arc(q[0], q[1], 3.6, 0, 7);
        c.fill();
        tag(n, q[0] + 9, q[1] + 5, "#ffd9a0");
      }
      for (const [n, x, y] of tags) tag(n, x + 16, y, "#b4c0d6");
      const dir = [
        "north",
        "northeast",
        "east",
        "southeast",
        "south",
        "southwest",
        "west",
        "northwest",
      ][Math.round(((((az / D) % 360) + 360) % 360) / 45) % 8];
      c.fillStyle = "#c9d2e2";
      if (wide) c.fillText(`${dir} · ${lens.zoom.toFixed(1)}× · Drag or pinch`, 22, lim + 22);
    };
    size();
    const resize = () => {
      if (cv.isConnected) { size(); draw(); }
    };
    if (!wide) stars.rs = resize;
    addEventListener("resize", resize);
    const pointers = new Map();
    const spread = () => {
      const [a, b] = pointers.values();
      return Math.max(1, Math.hypot(a[0]-b[0], a[1]-b[1]));
    };
    const magnify = (ratio) => {
      lens.zoom = Math.max(0.75, Math.min(3, lens.zoom * ratio));
      draw();
    };
    if (wide) cv.onwheel = (event) => {
      event.preventDefault();
      magnify(Math.exp(-event.deltaY * 0.002));
    };
    cv.onpointerdown = (e) => {
      a0 += touched || still.matches ? 0 : 9 * D * Math.sin((performance.now() - t0) / 26000);
      touched = true;
      drag = [e.clientX, e.clientY];
      pointers.set(e.pointerId, drag);
      tap = pointers.size === 1 ? drag : null;
      cv.setPointerCapture(e.pointerId);
    };
    cv.onpointermove = (e) => {
      if (!drag || !pointers.has(e.pointerId)) return;
      const previous = pointers.size === 2 ? spread() : 0;
      pointers.set(e.pointerId, [e.clientX,e.clientY]);
      if (pointers.size > 1) {
        if (wide && previous) magnify(spread()/previous);
        return;
      }
      if (tap && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) > 8) tap = null;
      a0 -= ((e.clientX - drag[0]) / w) * 1.1 / lens.zoom;
      l0 = Math.max(12 * D, Math.min(78 * D, l0 + ((e.clientY - drag[1]) / w) * 1.1 / lens.zoom));
      if (wide) lens.camera = [a0,l0];
      drag = [e.clientX, e.clientY];
      draw();
    };
    cv.onpointercancel = () => { pointers.clear(); drag = tap = null; };
    cv.onpointerup = (e) => {
      pointers.delete(e.pointerId);
      drag = pointers.values().next().value || null;
      if (!tap) return;
      tap = null;
      const box = cv.getBoundingClientRect();
      const distance = ([, x, y]) => Math.hypot(e.clientX - box.left - x, e.clientY - box.top - y);
      const hit = targets.slice().sort((a, b) => distance(a) - distance(b))[0];
      if (hit && distance(hit) <= (hit[0] === "Moon" ? 32 * Math.sqrt(lens.zoom) : 23)) {
        if (wide) inspect(hit[0]);
        else openSky(hit[0], d);
      } else if (!wide) immerse(d, null, up && Math.abs(mo[0]-a0) < 0.18 && Math.abs(mo[1]-l0) < 0.45 ? mo : [a0, l0]);
    };
    if (wide) {
      draw();
      return () => removeEventListener("resize", resize);
    }
    let lastT = 0;
    const loop = (t) => {
      if (!cv.isConnected) return removeEventListener("resize", stars.rs);
      if (t - lastT > 60) {
        lastT = t;
        if (!drag && !panorama) draw();
      }
      raf = requestAnimationFrame(loop);
    };
    draw();
    raf = requestAnimationFrame(loop);
  }

  function go(v, keepOpen) {
    if (gone) return;
    if (panorama) panorama.close();
    if (v === "reading") v = "conditions";
    if (!V[v]) v = "sky";
    if (v === "conditions" && !S.readings.length) v = "look";
    if (v === "where" && !at) v = "look";
    if (v !== "write" || !keepOpen) if (v !== view || !keepOpen) open = keepOpen ? open : null;
    const wash = root.querySelector(".wash");
    if (wash) wash.click();
    const same = v === view;
    // an old notice does not follow someone to the next screen
    if (!same) $("#say").hidden = true;
    view = v;
    cancelAnimationFrame(raf);
    if (stars.rs) removeEventListener("resize", stars.rs);
    const o = V[v](),
      m = $("#main"),
      y = m.scrollTop;
    m.className = o.cls || "";
    root.dataset.skin = o.skin;
    if (v === "sky") updateAtmosphere(now());
    tint();
    m.innerHTML = o.html;
    m.scrollTop = same ? y : 0;
    on("[data-go]", (e) => {
      if (e.dataset.go === "listen") pick = "";
      go(e.dataset.go);
    });
    on("#pl", () => sheet());
    on("[data-place]", () => sheet(true));
    on("#exploreSky", () => immerse(now()));
    on("#td", () => K.open(K.today()));
    if (o.after) o.after();
    if (v === "sky") {
      const image = $("#cv") || $("svg.scene");
      if (image) {
        image.setAttribute("role", "button");
        image.setAttribute("tabindex", "0");
        image.setAttribute("aria-label", "Expand sky. " + image.getAttribute("aria-label"));
        if (image.id !== "cv") image.onclick = () => immerse(now());
        image.onkeydown = (e) => {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); immerse(now()); }
        };
      }
    }
    const tab =
      {
        conditions: "look",
        where: "look",
        listen: "sky",
        scripture: "sky",
        essay: "sky",
        rooms: "sky",
        command: "commands",
        about: "sky",
        breathe: "sky",
        pause: "sky",
        tones: "sky",
        color: "sky",
        walks: "sky",
        bible: "sky",
        daymarks: "sky",
        daymark: "sky",
        member: "almanac",
      }[v] || v;
    paint();
    $("#nav").innerHTML = ["sky", "look", "commands", "write", "almanac"]
      .map(
        (n) => `<button data-n="${n}" ${tab === n ? 'aria-current="page"' : ""}>${cap(n)}</button>`,
      )
      .join("");
    all("[data-n]").forEach((b) => (b.onclick = () => go(b.dataset.n)));
    if (!same) {
      m.focus({ preventScroll: true });
      try {
        if (location.hash.slice(1) !== v) location.hash = v;
      } catch (e) {}
    }
  }
  $("#brand").onclick = () => go("about");

  const NAMES = Object.fromEntries(Object.entries(HOURS).map(([k, x]) => [k, x.room]));
  const sing = (room, songs) =>
    SOUND.sing(room, songs, S.word || "clear", S.mins, NAMES).catch(R.failed);
  const playRoom = (room) =>
    S.voice && VOICES[room] && !file
      ? sing(room, session(room, S.word || "clear", S.mins))
      : SOUND.play(room, S.word || "clear", S.mins, file, NAMES).catch(R.failed);
  // Under the name, on every screen: the music for this hour, or whatever is playing. It is changed
  // in place, so a button is never swapped out from under a finger.
  function paint() {
    const k = SOUND.kind(),
      one = SOUND.song(),
      music = k === "room" || k === "song" || k === "file",
      other = k === "essay" || k === "tone",
      on = SOUND.on() && (music || other),
      h = HOURS[(music && SOUND.room()) || hour()],
      time = h.key === "midday" ? "midday" : "the " + h.key;
    const [name, note, act] = music
      ? [
          k === "file" ? "Your track" : one ? one.title : h.room,
          !on
            ? "Paused"
            : SOUND.waiting()
              ? "Starting"
              : `${one ? one.by : "Playing"}, ${Math.max(1, Math.round(SOUND.left() / 6e4))} min left`,
          on ? "Stop the music" : "Go on playing",
        ]
      : other
        ? [SOUND.title(), on ? "Playing" : "Paused", on ? (k === "essay" ? "Pause" : "Stop") : "Go on playing"]
        : [`Play music for ${time}`, "", ""];
    const b = $("#mb"),
      put = (e, t) => e.textContent !== t && (e.textContent = t);
    put(b.querySelector("b"), name);
    put(b.querySelector("span"), note);
    b.querySelector("path").setAttribute(
      "d",
      on ? "M9 8h3v10h-3zM14 8h3v10h-3z" : "M10.5 7.8l8 5.2-8 5.2z",
    );
    if (act) b.setAttribute("aria-label", `${act}. ${name}, ${note}`);
    else b.removeAttribute("aria-label");
    const to = k === "essay" ? "essay" : k === "tone" ? "tones" : "listen";
    put($("#mr"), other ? "Open" : "All music");
    $("#mr").hidden = view === to;
    $("#mr").onclick = () => go(to);
    b.onclick = () => {
      if (on) k === "essay" ? SOUND.pause() : SOUND.stop();
      else if (music || other) SOUND.resume();
      else if (!isOpen()) return go("listen");
      else playRoom((pick = hour()));
      if (view === "listen") go("listen");
    };
  }
  const edge = document.documentElement.style;
  const tint = () => {
    edge.setProperty("--hw-edge", getComputedStyle(root).getPropertyValue("--bg").trim());
    const t = document.querySelector("meta[name=theme-color]");
    if (t) {
      const key = view === "sky" && root.dataset.skin !== "night" ? "--zenith" : "--bg";
      t.content = getComputedStyle(root).getPropertyValue(key).trim();
    }
  };
  // The hour belongs to the sky. Opened from the commands, it asks only for the place.
  function sheet(only) {
    const g = $("#dlg"),
      title = only ? "Your place" : "Place and hour",
      back = only ? view : "sky";
    g.setAttribute("aria-label", title);
    const how = {
      device: "Found by this device.",
      chosen: "The place you chose.",
      guess: "This is a guess. Set your place below.",
      looking: "Looking for you.",
    }[here.kind];
    g.innerHTML = `<div class="ph"><h2 tabindex="-1" autofocus>${title}</h2>
<p class="s">${here.name === "Here" ? "" : `<b>${esc([here.name, here.region].filter(Boolean).join(", "))}</b><br>`}${how}</p>
<form id="pf"><label for="pq">City, or US ZIP code</label><div class="find"><input id="pq" type="text" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" maxlength="80"><button class="go">Find</button></div></form>
<p class="s" id="ps" role="status" hidden></p><div id="pr" class="hits" role="group" aria-label="Places found"></div>
<button id="me">Use my location</button>
${only ? '<button class="go" id="ok" style="min-height:48px">Done</button>' : `<label for="hr" id="hl"></label><input type="range" id="hr" min="0" max="1439" step="5" value="${mod(now())}"><div class="g2"><button id="nw">Back to now</button><button class="go" id="ok" style="min-height:48px">Done</button></div><button class="t" id="wipe">Erase everything kept here</button>`}<p class="s fine">Places: GeoNames, CC BY 4.0</p></div>`;
    const lab = () =>
      !only &&
      ($("#hl").textContent =
        (Math.abs(shift) < 1000 ? "Now, " : "Looking ahead or back to ") +
        clock(now()) +
        " " +
        part(now()));
    lab();
    if (!g.open) g.showModal();
    const pq = $("#pq"),
      hits = $("#pr"),
      note = (t) => {
        $("#ps").textContent = t;
        $("#ps").hidden = !t;
      };
    const settle = (name) => {
      shift = 0;
      g.close();
      go(back);
      const over = name === "Here" ? "where you are" : name;
      say(only ? `Measured from ${over} now.` : `This is the sky over ${over}.`);
    };
    const pick = (p) => {
      host.choose(p);
      api.setHere({ ...p, kind: "chosen" });
      settle(p.name);
    };
    let turn = 0,
      soonest,
      found = [];
    const seek = async (more) => {
      const mine = ++turn,
        q = pq.value.trim();
      if (q.length < 2) {
        found = [];
        hits.innerHTML = "";
        note("");
        return;
      }
      try {
        if (more) note("Looking.");
        const r = await host.search(q, more);
        if (mine !== turn || !pq.isConnected) return;
        found = r.places;
        hits.innerHTML =
          found
            .map(
              (p, i) =>
                `<button data-hit="${i}"><b>${esc(p.name)}</b><span>${esc(p.region)}</span></button>`,
            )
            .join("") +
          (r.osm
            ? '<p class="s fine">© OpenStreetMap contributors</p>'
            : more < 2 && !/^\d{0,4}$/.test(q)
              ? `<button class="wide" id="wd2">${found.length ? "Not here?" : "Not on our list."} Search every town and village</button>`
              : "");
        hits
          .querySelectorAll("[data-hit]")
          .forEach((b) => (b.onclick = () => pick(found[+b.dataset.hit])));
        if ($("#wd2")) $("#wd2").onclick = () => seek(2);
        note(
          found.length
            ? r.close
              ? "Nothing spelled quite like that. Did you mean one of these?"
              : ""
            : !more
              ? ""
              : /^[\d\s-]+$/.test(q)
                ? "That ZIP code is not on our list. Try the name of the city."
                : "Nothing by that name. Check the spelling, or add the state or country.",
        );
        return !r.close;
      } catch {
        if (mine === turn && pq.isConnected)
          note("That could not be looked up. Check your connection and try again.");
      }
    };
    pq.oninput = () => {
      clearTimeout(soonest);
      soonest = setTimeout(() => seek(0), 220);
    };
    $("#pf").onsubmit = async (e) => {
      e.preventDefault();
      clearTimeout(soonest);
      // one answer is the answer. More than one is theirs to choose from.
      if ((await seek(1)) && found.length === 1) pick(found[0]);
      else if (found.length) pq.blur();
    };
    const system = /Android/.test(navigator.userAgent)
      ? " On Android, check that Location is switched on for the phone too."
      : /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints < 2
        ? " On a Mac, also look in System Settings, Privacy & Security, Location Services, and turn on your browser."
        : "";
    $("#me").onclick = async (e) => {
      const b = e.currentTarget;
      b.disabled = true;
      b.textContent = "Finding you";
      note("If your browser asks, allow location. A computer can take half a minute.");
      const r = await host.locate();
      if (!b.isConnected || !g.open) return;
      if (r.place) {
        api.setHere(r.place);
        return settle(r.place.name);
      }
      b.disabled = false;
      b.textContent = "Use my location";
      note(
        {
          blocked: `Location is turned off for this site. Type your city or ZIP code above, or allow location in your browser’s settings.${system}`,
          slow: "Your device took too long to answer. Try once more, or type your city or ZIP code above.",
          unknown: `Your device could not work out where it is. Type your city or ZIP code above.${system}`,
        }[r.why],
      );
    };
    $("#ok").onclick = () => g.close();
    if (only) return;
    $("#hr").oninput = (e) => {
      shift = 0;
      shift = (+e.target.value - mod(now())) * 6e4;
      lab();
      go("sky");
    };
    $("#nw").onclick = () => {
      shift = 0;
      $("#hr").value = mod(now());
      lab();
      go("sky");
    };
    $("#wipe").onclick = (e) => {
      if (e.target.dataset.sure) {
        S = { ...FRESH, marks: {}, letters: [], readings: [] };
        at = null;
        if (host.wipe) host.wipe();
        R.forget();
        K.forget();
        save();
        g.close();
        go("sky");
        say("Everything kept here is erased.");
      } else {
        e.target.dataset.sure = 1;
        e.target.textContent = "Tap again to erase every letter and every day you looked in";
      }
    };
  }
  const onHash = () => {
    const h = location.hash.slice(1);
    if (h !== view && (V[h] || !h)) go(h || "sky");
  };
  addEventListener("hashchange", onHash);
  let mark = "";
  const timers = [
    setInterval(() => {
      paint();
      if (V[view].st) V[view].st();
    }, 1000),
    setInterval(() => {
      const k = clock(now());
      if (k === mark) return;
      mark = k;
      if(view==="sky" && !panorama && root.dataset.skin==="night")updateAtmosphere(now());
      if (view === "sky" && !panorama && !$("#dlg").open && (skin() !== "night" || root.dataset.skin !== skin()))
        go("sky");
    }, 5000),
  ];
  // never redraw under someone who is typing or listening
  const busy = () =>
    panorama || SOUND.on() ||
    $("#dlg").open ||
    (root.contains(document.activeElement) &&
      /^(TEXTAREA|INPUT)$/.test(document.activeElement.tagName));
  // a link straight to the essay waits for it to arrive
  let wanted = location.hash.slice(1);
  const api = {
    say,
    go,
    refresh() {
      if (["sky", "member", "almanac", "listen", "write"].includes(view) && !busy()) go(view);
    },
    setHere(p) {
      let zone = p.zone;
      try {
        new Intl.DateTimeFormat("en", { timeZone: zone });
      } catch {
        zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      }
      const clean = (t) => String(t || "").replace(/[<>&"]/g, "");
      const was = here;
      here = { ...p, name: clean(p.name) || "Here", region: clean(p.region), zone };
      if (panorama || $("#dlg").open) return;
      if (["name", "lat", "lon", "zone", "kind"].every((k) => was[k] === here[k])) return;
      if (view === "sky") go("sky");
      else if (view === "commands" || view === "command") K.moved(view);
    },
    setEssay(e) {
      essay = e;
      if (view === "sky" && !panorama && !$("#dlg").open) go("sky");
      else if (wanted === "essay") go("essay");
      wanted = "";
    },
    read: () => S,
    replace(next) {
      S = { ...S, ...next };
      save();
      if (view === "almanac") go(view);
      return canSave;
    },
    dialog: $("#dlg"),
    destroy() {
      gone = true;
      edge.removeProperty("--hw-edge");
      panorama?.close();
      removeEventListener("hashchange", onHash);
      if (stars.rs) removeEventListener("resize", stars.rs);
      timers.forEach(clearInterval);
      cancelAnimationFrame(raf);
      SOUND.stop();
      root.innerHTML = "";
    },
  };
  if (picked && host.choose) {
    const [name, region, lat, lon, zone] = picked;
    save();
    host.choose({ name, region, lat, lon, zone });
  }
  go(location.hash.slice(1) || "sky");
  return api;
}
