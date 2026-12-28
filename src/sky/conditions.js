const showers = [
  [1, 4, "Quadrantids"],
  [4, 22, "Lyrids"],
  [5, 6, "Eta Aquariids"],
  [8, 13, "Perseids"],
  [10, 21, "Orionids"],
  [11, 17, "Leonids"],
  [12, 14, "Geminids"],
  [12, 22, "Ursids"],
];
export function nextShower(date) {
  const today = (date.getUTCMonth() + 1) * 100 + date.getUTCDate();
  const [m, d, name] =
    showers.find(([m, d]) => 100 * m + d >= today) ?? showers[0];
  return (
    name +
    " · around " +
    new Date(Date.UTC(2000, m - 1, d)).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    })
  );
}
export function cloudAt(weather, d) {
  const span = weather?.source === "meteoblue" ? 5400000 : 1800000;
  let nearest;
  for (const h of weather?.hours ?? []) {
    if (
      Math.abs(h.time - d) <= span &&
      (!nearest || Math.abs(h.time - d) < Math.abs(nearest.time - d))
    )
      nearest = h;
  }
  return nearest?.cloud;
}
export function attachFeeds(dialog, placeId, stamp, start, when, onWeather) {
  const q = (s) => dialog.querySelector(s);
  const box = q("#skyReports"),
    forecast = q("#skyForecast"),
    cloud = q("#cloudLayer"),
    link = q("#cloudSource");
  const controller = new AbortController();
  dialog.addEventListener("close", () => controller.abort(), { once: true });
  let weather,
    active = start;
  function display(d) {
    active = d;
    if (!weather) return;
    const cover = cloudAt(weather, d);
    forecast.textContent =
      cover == null
        ? "No forecast for this hour."
        : Math.round(cover) + "% cloud cover forecast";
  }
  q("#shower").textContent = nextShower(start);
  fetch("/api/there?sky=" + encodeURIComponent(placeId), {
    signal: controller.signal,
  })
    .then((r) => {
      if (!r.ok) throw Error();
      return r.json();
    })
    .then((data) => {
      if (!box.isConnected || controller.signal.aborted) return;
      weather = data.weather;
      if (weather) {
        link.textContent = weather.source;
        link.href =
          weather.source === "meteoblue"
            ? "https://www.meteoblue.com/"
            : "https://api.met.no/weatherapi/locationforecast/2.0/documentation";
        let blocks = "";
        for (let i = 0; i < 24; i++) {
          const amount = cloudAt(weather, when(i * 30 + 15));
          if (amount != null)
            blocks +=
              '<rect x="' +
              (6 + (i * 308) / 24) +
              '" width="12.9" height="146" fill="currentColor" opacity="' +
              amount * 0.002 +
              '"/>';
        }
        cloud.innerHTML = blocks;
        display(active);
        onWeather(weather);
      } else
        forecast.textContent = placeId
          ? "Cloud forecast unavailable."
          : "Choose a named place for clouds.";
      q("#solar").textContent = data.solar
        ? "X-ray peak " +
          data.solar.peak +
          " · " +
          stamp(new Date(data.solar.time))
        : "Solar report unavailable.";
      q("#fire").textContent = data.fireball
        ? "Global fireball record · " + stamp(new Date(data.fireball.time))
        : "Fireball archive unavailable.";
    })
    .catch(() => {
      if (box.isConnected && !controller.signal.aborted) {
        forecast.textContent = "Forecast offline. The chart still works.";
        q("#solar").textContent = "Reports unavailable.";
        q("#fire").textContent = "";
      }
    });
  return display;
}

// Prefer the clearer forecast, then the higher altitude for tied samples.
export function clearest(samples, weather) {
  let choice = null;
  for (const point of samples) {
    if (point.sun >= -6 || point.altitude < 10) continue;
    const cloud = cloudAt(weather, point.date);
    if (cloud == null || cloud > 65) continue;
    if (
      !choice ||
      cloud < choice.cloud ||
      (cloud === choice.cloud && point.altitude > choice.altitude)
    )
      choice = { ...point, cloud };
  }
  return choice;
}
