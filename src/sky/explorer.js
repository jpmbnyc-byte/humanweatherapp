import { attachFeeds, clearest } from "./conditions.js";
import * as A from "astronomy-engine";

const names = [
  "Sun",
  "Moon",
  "Mercury",
  "Venus",
  "Mars",
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
];
const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
const bearing = (az) =>
  directions[Math.round(az / 45) % 8] + " · " + (Math.round(az) % 360) + "°";
export function reading(body, date, observer) {
  const eq = (n) => A.Equator(n, date, observer, true, true);
  const selected = eq(body);
  const horizon = (e) => A.Horizon(date, observer, e.ra, e.dec, "normal");
  const { azimuth, altitude } = horizon(selected);
  const sun = body === "Sun" ? altitude : horizon(eq("Sun")).altitude;
  const other = body === "Moon" ? "Jupiter" : "Moon";
  const distance = A.AngleBetween(selected.vec, eq(other).vec);
  return { azimuth, altitude, sun, other, distance };
}

export function explore(
  dialog,
  body,
  date,
  observer,
  place,
  fmt,
  placeId = "",
  expand,
) {
  const q = (s) => dialog.querySelector(s);
  const stamp = (d) =>
    fmt(d, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    });
  dialog.setAttribute("aria-label", "Explore the sky");
  dialog.innerHTML = `<div class="observatory">
 <div class="row"><span class="s" id="siteName"></span><button class="t" id="finish">Done</button></div>
 <select aria-label="Celestial object">${names.map((n) => "<option>" + n + "</option>").join("")}</select>
 <div class="s" id="instant"></div>
 <svg viewBox="0 0 320 180" role="img" aria-label="Altitude over the next twelve hours. Shading shows daylight.">
 <defs><linearGradient id="daylight"></linearGradient></defs>
 <rect width="320" height="146" fill="url(#daylight)"/>
 <g id="atmosphere"></g>
 <g id="cloudLayer"></g>
 <g stroke="currentColor" opacity=".24" stroke-dasharray="3 4"><path d="M0 14H320M0 47H320M0 113H320"/></g>
 <path stroke="currentColor" opacity=".6" d="M0 80H320"/>
 <g fill="currentColor" font-size="11"><text x="4" y="11">+90°</text><text x="4" y="76">Horizon</text><text x="4" y="144">−90°</text>
 <text x="6" y="166">Start</text><text x="160" y="166" text-anchor="middle">+6h</text><text x="314" y="166" text-anchor="end">+12h</text></g>
 <path id="trail" fill="none" stroke="var(--acc)" stroke-width="2"/>
 <path id="cursor" stroke="currentColor" opacity=".5"/><circle id="bodyDot" r="6" fill="var(--acc)" stroke="var(--bg)" stroke-width="2"/>
 </svg>
 <input aria-label="Minutes from selected time" type="range" min="0" max="720" value="0" step="5">
 <div class="row"><button class="t" id="run">Play 12 hours</button><button class="t" id="reset">Reset</button></div>
 <div class="row"><strong id="height"></strong><span id="bearing"></span></div>
 <div class="s"><span id="skyForecast">Checking cloud cover…</span> <a target="_blank" rel="noopener noreferrer" id="cloudSource"></a></div>
 <button class="t" id="clearTime" hidden></button><button class="t" id="peak"></button><p id="guide"></p><p class="s" id="other"></p>
 <section id="skyReports">
 <div class="s">Annual meteor guide</div><strong id="shower"></strong>
 <p class="s">Typical peak dates vary. <a href="https://www.amsmeteors.org/meteor-showers/meteor-shower-calendar/" target="_blank" rel="noopener noreferrer">Check this year’s calendar ↗</a></p>
 <div class="s">Latest reports · independent of replay</div>
 <p id="solar"></p><p class="s">NOAA GOES · Solar activity</p>
 <p id="fire"></p><p class="s">NASA/JPL · Reports may be delayed</p>
 </section>
 <details><summary>How this works</summary><p class="s">Calculated on this device with Astronomy Engine. The line follows the selected object. Warm shading marks daylight. Bearings use true north. Highest points use 15-minute samples in this window. After dark starts when the Sun is 6° below the horizon. Cool shading shows forecast cloud cover where available. Clouds do not change the altitude calculation. Terrain and light pollution are excluded. Clearest sample compares 15-minute steps after dark, at least 10° up with ≤65% cloud. Weather is from meteoblue or MET Norway (CC BY 4.0), asked for by a square about seven miles across, and rounded to percentages.</p></details></div>`;
  const select = q("select"),
    slider = q("input"),
    play = q("#run");
  select.value = body;
  q("#siteName").textContent = place;
  const when = (t) => new Date(+date + t * 60000);
  const y = (h) => 80 - (h * 66) / 90;
  let forecast;
  const showWeather = attachFeeds(
    dialog,
    placeId,
    stamp,
    date,
    when,
    (data) => {
      forecast = data;
      updateChoice();
    },
  );
  let samples = [];
  function updateChoice() {
    const best = clearest(samples, forecast);
    const link = q("#clearTime");
    link.hidden = !best;
    link.textContent = best
      ? "Clearest · " +
        stamp(best.date) +
        " · " +
        Math.round(best.cloud) +
        "% cloud"
      : "";
    link.onclick = () => {
      if (best) {
        stop();
        slider.value = best.minute;
        paint();
      }
    };
  }
  let timer;
  function stop() {
    clearInterval(timer);
    timer = null;
    play.textContent = "Play 12 hours";
  }
  function paint() {
    const t = +slider.value,
      d = when(t),
      n = select.value;
    const { azimuth, altitude, sun, other, distance } = reading(n, d, observer);
    showWeather(d);
    const x = 6 + (t / 720) * 308;
    q("#cursor").setAttribute("d", "M" + x + " 0V146");
    q("#bodyDot").setAttribute("cx", x);
    q("#bodyDot").setAttribute("cy", y(altitude));
    q("#instant").textContent = stamp(d);
    slider.setAttribute("aria-valuetext", stamp(d));
    q("#height").textContent =
      Math.abs(altitude).toFixed(1) + "° " + (altitude < 0 ? "below" : "above");
    q("#bearing").textContent = bearing(azimuth);
    q("#guide").textContent =
      n === "Sun"
        ? "Track daylight on the chart. Never look directly at the Sun."
        : altitude < 0
          ? n + " is below the horizon."
          : sun >= 0
            ? "Daylight may obscure " + n + "."
            : n === "Neptune" || n === "Uranus"
              ? "Above the horizon. Optical aid is usually needed."
              : "Face " +
                directions[Math.round(azimuth / 45) % 8] +
                ". Look about " +
                Math.round(altitude) +
                "° above the horizon.";
    q("#other").textContent =
      n === "Sun"
        ? "Solar altitude is measured from the horizon."
        : distance.toFixed(2) +
          "° from the " +
          (other === "Moon" ? "Moon" : "planet Jupiter") +
          " · angular separation";
  }
  function chart() {
    stop();
    let peak = null;
    samples = [];
    let stars = "";
    let path = "",
      stops = "";
    for (let i = 0; i <= 48; i++) {
      const a = reading(select.value, when(i * 15), observer);
      samples.push({ ...a, date: when(i * 15), minute: i * 15 });
      if (a.sun < -6)
        stars +=
          '<circle cx="' +
          (6 + (i * 308) / 48) +
          '" cy="' +
          (7 + ((i * 37) % 64)) +
          '" r="' +
          (i % 5 === 0 ? 1.2 : 0.6) +
          '" opacity=".48" fill="currentColor"/>';
      if (
        (select.value === "Sun" || a.sun < -6) &&
        a.altitude > 0 &&
        (!peak || a.altitude > peak.height)
      ) {
        peak = { height: a.altitude, minute: i * 15 };
      }
      path += (i ? "L" : "M") + (6 + (i * 308) / 48) + " " + y(a.altitude);
      stops +=
        '<stop offset="' +
        i / 48 +
        '" stop-color="#e99b39" stop-opacity="' +
        (a.sun > 0 ? 0.28 : 0) +
        '"/>';
    }
    q("#atmosphere").innerHTML = stars;
    updateChoice();
    const jump = q("#peak");
    jump.hidden = !peak;
    jump.textContent = peak
      ? (select.value === "Sun" ? "Highest Sun" : "Highest after dark") +
        " · " +
        stamp(when(peak.minute))
      : "";
    jump.onclick = () => {
      if (peak) {
        stop();
        slider.value = peak.minute;
        paint();
      }
    };
    q("#trail").setAttribute("d", path);
    q("#daylight").innerHTML = stops;
    paint();
  }
  if (expand) {
    const graphic = q("svg");
    graphic.setAttribute("role", "button");
    graphic.setAttribute("tabindex", "0");
    graphic.setAttribute("aria-label", "Open the sky at this time. " + graphic.getAttribute("aria-label"));
    graphic.onclick = () => { stop(); expand(when(+slider.value), select.value); };
    graphic.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); graphic.onclick(); }
    };
  }
  select.onchange = chart;
  slider.oninput = () => {
    stop();
    paint();
  };
  q("#reset").onclick = () => {
    stop();
    slider.value = 0;
    paint();
  };
  play.onclick = () => {
    if (timer) return stop();
    if (+slider.value === 720) slider.value = 0;
    play.textContent = "Pause";
    timer = setInterval(() => {
      if (!dialog.open || !slider.isConnected) return stop();
      slider.value = +slider.value + 5;
      paint();
      if (+slider.value >= 720) stop();
    }, 90);
  };
  q("#finish").onclick = () => dialog.close();
  dialog.addEventListener("close", stop, { once: true });
  chart();
  dialog.showModal();
  dialog.scrollTop = 0;
}
