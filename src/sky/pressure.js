import { contours } from "d3-contour";

/**
 * The pressure map a person moves with a finger.
 *
 * Read like a real weather map: lines packed close together mean wind. Sideways changes
 * the pressure (dark and low, or bright and high). Up and down changes the wind.
 */
const W = 44,
  H = 52;
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const LOW = [
  [38, 8, 30],
  [70, 14, 44],
  [104, 24, 58],
];
const HIGH = [
  [122, 28, 44],
  [232, 96, 62],
  [255, 196, 112],
];
const ease = (t) => t * t * (3 - 2 * t);

/** Paints one map. `ring` is null for a kept day, which shows the air alone. */
function paint(c, w, h, x, y, px, py, t, ring) {
  const wind = (y + 1) / 2,
    asp = h / w,
    field = new Float64Array(W * H);
  // low pressure sinks at the ring, high pressure rises
  const lift = 1.7 * Math.max(-1, Math.min(1, x * 2.2));
  // the air itself: slow swells, pulled around the place you are holding
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const u = i / (W - 1),
        v = j / (H - 1),
        du = u - px,
        dv = (v - py) * asp,
        d = Math.hypot(du, dv);
      const turn = (x < 0 ? 1 : -1) * wind * 1.5 * Math.exp(-d * 2.6),
        cs = Math.cos(turn),
        sn = Math.sin(turn);
      const a = px + du * cs - dv * sn,
        b = py * asp + du * sn + dv * cs;
      const n =
        Math.sin(a * 5.1 + t * 0.5 + Math.sin(b * 3.3 - t * 0.3) * 1.2) +
        Math.sin(b * 4.2 - t * 0.42 + Math.cos(a * 3.7 + t * 0.2)) +
        0.5 * Math.sin((a + b) * 9 + t * 0.8) * wind;
      field[j * W + i] = lift * Math.exp(-d * d * 3.4) + n * (0.16 + 0.2 * wind);
    }
  const k = Math.round(6 + wind * 13),
    levels = Array.from({ length: k }, (_, i) => -1.9 + (i / (k - 1)) * 3.8);
  const p = ease((x + 1) / 2),
    ramp = [0, 1, 2].map((i) => mix(LOW[i], HIGH[i], p));
  const tone = (q) => {
    const s = q < 0.5 ? mix(ramp[0], ramp[1], q * 2) : mix(ramp[1], ramp[2], q * 2 - 1);
    return `rgb(${s})`;
  };
  c.fillStyle = tone(0);
  c.fillRect(0, 0, w, h);
  const sx = w / (W - 1),
    sy = h / (H - 1);
  c.lineWidth = 1.1;
  c.strokeStyle = `rgba(255,226,204,${0.3 + 0.3 * wind})`;
  contours()
    .size([W, H])
    .thresholds(levels)(field)
    .forEach((g, i) => {
      c.beginPath();
      for (const poly of g.coordinates)
        for (const ring of poly) {
          ring.forEach(([a, b], n) => c[n ? "lineTo" : "moveTo"]((a - 0.5) * sx, (b - 0.5) * sy));
          c.closePath();
        }
      c.fillStyle = tone(Math.min(1, (i + 1) / k));
      c.fill();
      c.stroke();
    });
  if (!ring) return;
  const held = ring.held;
  const mx = px * w,
    my = py * h;
  c.beginPath();
  c.arc(mx, my, held ? 30 : 25, 0, 7);
  c.fillStyle = "#4a0c1c";
  c.fill();
  c.lineWidth = 2.5;
  c.strokeStyle = "#fff1ea";
  c.stroke();
  c.fillStyle = "#fff1ea";
  c.font = "600 14px Archivo, system-ui, sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(x < -0.3 ? "Low" : x > 0.3 ? "High" : "", mx, my + 1);
  if (Math.abs(x) <= 0.3) {
    c.beginPath();
    c.arc(mx, my, 5, 0, 7);
    c.fill();
  }
}

/** A day that was looked in on, as a still map. The same moment always draws the same way. */
export function stillMap(cv, { x, y, t }, w = cv.clientWidth, h = cv.clientHeight, scale = 2) {
  if (!w || !h) return;
  cv.width = w * scale;
  cv.height = h * scale;
  const c = cv.getContext("2d");
  c.setTransform(scale, 0, 0, scale, 0, 0);
  paint(c, w, h, x, y, 0.2 + (x + 1) * 0.3, 0.22 + (1 - y) * 0.28, ((t / 6e4) % 997) / 9, null);
}

export function pressureMap(cv, at, onMove) {
  const c = cv.getContext("2d");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const cur = { ...at };
  let target = { ...at },
    held = false,
    clock = 0,
    last = 0,
    w = 0,
    h = 0,
    raf = 0;

  // the ring travels inside this frame, clear of the title above it
  const frame = () => {
    const top = cv.parentElement.querySelector("h1").offsetHeight + 40;
    return { l: 36, r: w - 36, t: top, b: h - 40 };
  };
  const size = () => {
    const b = cv.getBoundingClientRect(),
      r = Math.min(2, devicePixelRatio || 1);
    w = b.width;
    h = b.height;
    cv.width = w * r;
    cv.height = h * r;
    c.setTransform(r, 0, 0, r, 0, 0);
  };

  function draw() {
    const { x, y } = cur,
      f = frame();
    paint(
      c,
      w,
      h,
      x,
      y,
      (f.l + ((x + 1) / 2) * (f.r - f.l)) / w,
      (f.t + ((1 - y) / 2) * (f.b - f.t)) / h,
      clock,
      { held },
    );
  }

  // labels fade when the ring comes near them
  const aside = () => {
    const f = frame(),
      mx = f.l + ((target.x + 1) / 2) * (f.r - f.l),
      my = f.t + ((1 - target.y) / 2) * (f.b - f.t);
    cv.parentElement.querySelectorAll(".ax").forEach((el) => {
      const cx =
          el.classList.contains("up") || el.classList.contains("dn")
            ? w / 2
            : el.offsetLeft + el.offsetWidth / 2,
        cy = el.offsetTop + el.offsetHeight / 2;
      el.style.opacity =
        Math.abs(cx - mx) < el.offsetWidth / 2 + 32 && Math.abs(cy - my) < 46 ? 0 : 1;
    });
  };
  const place = (e) => {
    const b = cv.getBoundingClientRect(),
      f = frame();
    set(
      ((e.clientX - b.left - f.l) / (f.r - f.l)) * 2 - 1,
      1 - ((e.clientY - b.top - f.t) / (f.b - f.t)) * 2,
      true,
    );
  };
  function set(x, y, tell) {
    target = { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)) };
    if (calm.matches) {
      Object.assign(cur, target);
      draw();
    }
    aside();
    if (tell) onMove(target.x, target.y);
  }
  cv.onpointerdown = (e) => {
    held = true;
    try {
      cv.setPointerCapture(e.pointerId);
    } catch {
      /* synthetic pointer */
    }
    place(e);
  };
  cv.onpointermove = (e) => {
    if (held) place(e);
  };
  cv.onpointerup = cv.onpointercancel = () => {
    held = false;
    if (calm.matches) draw();
  };

  const loop = (now) => {
    if (!cv.isConnected) return stop();
    if (now - last > 32) {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      cur.x += (target.x - cur.x) * Math.min(1, dt * 7);
      cur.y += (target.y - cur.y) * Math.min(1, dt * 7);
      clock += dt * (0.12 + ((cur.y + 1) / 2) ** 2 * 1.5);
      draw();
    }
    raf = requestAnimationFrame(loop);
  };
  const watch = new ResizeObserver(() => {
    if (!cv.isConnected) return;
    size();
    aside();
    draw();
  });
  function stop() {
    cancelAnimationFrame(raf);
    watch.disconnect();
  }
  size();
  watch.observe(cv);
  draw();
  if (!calm.matches) raf = requestAnimationFrame(loop);
  return { set, stop };
}
