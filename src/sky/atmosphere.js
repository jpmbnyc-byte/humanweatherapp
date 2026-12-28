// Each keyframe holds the zenith, middle sky, horizon, reflection and solar disc.
const dawn = [
  [-9, "909ec8", "b2b9da", "d1cce0", "adbad2", "ede4d9"],
  [-5, "aebfdf", "ced7ed", "f1e0de", "cbd6e9", "f6ded1"],
  [0, "c4d9f2", "e2e8f7", "ffe2ce", "e1e8f4", "ffc982"],
  [5, "cfE5fb", "e7f1fc", "fff1df", "eaf2fa", "f4bd63"],
  [16, "d4ebff", "e6f4ff", "fffaf1", "eaf4ff", "efb855"],
  [38, "d6ecff", "f0f8ff", "fffefa", "eff7ff", "f4bc56"],
];
const evening = [
  [-9, "9999c8", "b5b1d8", "d7c4db", "adb4d7", "f5ddd6"],
  [-5, "acaddb", "d3c2e1", "f3c2bb", "c6bed8", "ffe1ba"],
  [0, "b7bfdf", "f0d6da", "ffb27f", "e9d3cf", "ffd698"],
  [5, "bfd5ee", "f3e4dc", "ffcf98", "ebded9", "fba764"],
  [16, "d2e5f8", "f4f1eb", "ffedce", "eef2f6", "f3b651"],
  dawn[5],
];
const air = {
  cloud: ["b0bece", "d0dae3", "e7e9eb", "d4dee6", "ede9dd"],
  rain: ["899eb6", "b0c1d1", "d0d8e0", "aabbca", "d6dce3"],
  fog: ["cbd3dc", "e0e6eb", "f0f1ef", "e3e7eb", "f5f4e9"],
  snow: ["c4d6ec", "e5eef9", "ffffff", "e9f3ff", "fffaf0"],
};
const rgb = (s) => s.match(/../g).map((h) => parseInt(h, 16));
const mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
const hex = (a) =>
  "#" + a.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("");
const clamp = (x) => Math.max(0, Math.min(1, x));
function ramp(frames, alt) {
  const i = frames.findIndex((f) => f[0] >= alt);
  const b = frames[i < 0 ? frames.length - 1 : Math.max(1, i)],
    a = frames[frames.indexOf(b) - 1];
  const t = clamp((alt - a[0]) / (b[0] - a[0]));
  return a
    .slice(1)
    .map((s, j) => mix(rgb(s), rgb(b[j + 1]), t * t * (3 - 2 * t)));
}
export function palette(alt, eveningWeight, sample) {
  const pm = ramp(evening, alt),
    cover = clamp((sample?.cloud ?? 0) / 100),
    code = sample?.symbol || "";
  const kind = /snow/.test(code)
    ? "snow"
    : /fog/.test(code)
      ? "fog"
      : /rain|sleet|thunder/.test(code)
        ? "rain"
        : "cloud";
  const strength = kind === "cloud" ? cover * 0.88 : Math.max(0.78, cover);
  const colors = ramp(dawn, alt).map((v, i) => {
    const clear = mix(v, pm[i], clamp(eveningWeight));
    const muted = mix(rgb(air[kind][i]), rgb("8796b5"), clamp(-alt / 12) * 0.6);
    return hex(mix(clear, muted, strength));
  });
  return {
    colors,
    veil: 1 - strength * 0.66,
    night: hex(
      mix(
        rgb("172742"),
        rgb(eveningWeight > 0.5 ? "5c5079" : "425e88"),
        clamp((alt + 18) / 9) * (1 - 0.55 * cover),
      ),
    ),
  };
}
export function forecastAt(f, d) {
  const windowMs = f?.source === "meteoblue" ? 10800000 : 3600000;
  const list = f?.hours ?? [];
  const right = list.findIndex((h) => h.time >= +d);
  const a = right < 0 ? list.at(-1) : list[right - 1],
    b = list[right];
  if (a && b && b.time - a.time <= windowMs) {
    const t = (+d - a.time) / (b.time - a.time);
    return { ...(t < 0.5 ? a : b), cloud: a.cloud + (b.cloud - a.cloud) * t };
  }
  return [a, b].find((h) => h && Math.abs(h.time - d) <= windowMs / 2);
}
const stored = new Map();
export function weatherFor(id) {
  if (!id) return Promise.resolve(null);
  const prior = stored.get(id);
  if (prior?.until > Date.now()) return prior.promise;
  const item = { until: Date.now() + 900000 };
  item.promise = fetch("/api/there?sky=" + encodeURIComponent(id))
    .then((r) => (r.ok ? r.json() : null))
    .then((x) => x?.weather ?? null)
    .catch(() => null);
  stored.set(id, item);
  return item.promise;
}
