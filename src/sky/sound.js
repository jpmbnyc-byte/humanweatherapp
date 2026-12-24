// Sketch sound: a small generative player that stands in until the finished tracks exist.
// To use a finished track for a room, give it in TRACKS, e.g. {"lamplight-clear": "music/lamplight-clear.mp3"}.
export const SOUND = (() => {
  const TRACKS = {};
  const ROOMS = {
    first: {
      bpm: 60,
      chords: [
        [50, 57, 61, 64, 69],
        [47, 54, 57, 61, 66],
        [43, 50, 54, 57, 62],
        [45, 52, 57, 59, 64],
      ],
      brush: 0,
      horn: 0.25,
    },
    high: {
      bpm: 82,
      chords: [
        [48, 55, 59, 64, 67],
        [45, 52, 55, 60, 64],
        [50, 57, 60, 65, 69],
        [43, 53, 57, 59, 64],
      ],
      brush: 1,
      horn: 0.15,
    },
    lamp: {
      bpm: 70,
      chords: [
        [43, 50, 54, 57, 62],
        [42, 49, 52, 57, 61],
        [47, 54, 57, 62, 66],
        [45, 52, 55, 59, 64],
      ],
      brush: 0.6,
      horn: 0.45,
    },
    night: {
      bpm: 54,
      chords: [
        [46, 53, 56, 61, 65],
        [42, 49, 53, 58, 61],
        [51, 54, 58, 61, 65],
        [41, 51, 57, 60, 63],
      ],
      brush: 0,
      horn: 0.5,
    },
  };
  let ctx,
    master,
    wet,
    timer,
    next = 0,
    beat = 0,
    room,
    word,
    el,
    endAt = 0,
    noise;
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  function setup() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const n = ctx.sampleRate * 4,
      ir = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
    }
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const nd = noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const comp = ctx.createDynamicsCompressor();
    comp.connect(ctx.destination);
    const rev = ctx.createConvolver();
    rev.buffer = ir;
    const rg = ctx.createGain();
    rg.gain.value = 0.5;
    rev.connect(rg);
    rg.connect(comp);
    wet = { rev, comp };
  }
  function voice(type, f, t, dur, vol, atk, cut) {
    const o = ctx.createOscillator(),
      g = ctx.createGain(),
      l = ctx.createBiquadFilter();
    o.type = type;
    o.frequency.value = f;
    l.type = "lowpass";
    l.frequency.value = cut;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + atk);
    g.gain.setTargetAtTime(0.0001, t + Math.max(atk, dur * 0.55), dur * 0.22);
    o.connect(l);
    l.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur * 1.9);
    return o;
  }
  function step(t, spb) {
    const R = ROOMS[room],
      bar = Math.floor(beat / 4),
      b = beat % 4,
      ch = R.chords[Math.floor(bar / 2) % 4];
    const up = word === "clear" ? 12 : 0,
      few = word === "heavy";
    if (beat % 8 === 0)
      ch.forEach((m, i) =>
        voice("triangle", hz(m + (i ? 12 : 0)), t, spb * 9, 0.035, spb * 2, 700),
      );
    if (b === 0) voice("sine", hz(ch[0] - 0), t, spb * 3.4, 0.16, 0.03, 500);
    if (few ? beat % 8 === 0 : b === 0 || Math.random() < 0.28)
      ch.slice(1).forEach((m, i) => {
        voice("sine", hz(m + 12), t + i * 0.035, 2.6, 0.06, 0.008, 2400);
        voice("sine", hz(m + 24), t + i * 0.035, 0.6, 0.012, 0.004, 4000);
      });
    if (!few && Math.random() < 0.3)
      voice(
        "sine",
        hz(ch[1 + Math.floor(Math.random() * 4)] + 12 + up),
        t + spb / 2,
        2,
        0.05,
        0.008,
        2600,
      );
    if (word === "restless") voice("sine", hz(ch[1]), t, 0.7, 0.05, 0.01, 900);
    if (b === 2 && Math.random() < R.horn * (few ? 0.5 : 1)) {
      const o = voice(
          "sawtooth",
          hz(ch[2 + Math.floor(Math.random() * 3)] + (few ? 0 : 12)),
          t,
          spb * 5,
          0.03,
          0.5,
          900,
        ),
        v = ctx.createOscillator(),
        vg = ctx.createGain();
      v.frequency.value = 5;
      vg.gain.value = 3;
      v.connect(vg);
      vg.connect(o.frequency);
      v.start(t + 0.6);
      v.stop(t + spb * 9);
    }
    if (R.brush && !few && b % 2 === 1) {
      const s = ctx.createBufferSource(),
        g = ctx.createGain(),
        f = ctx.createBiquadFilter();
      s.buffer = noise;
      f.type = "highpass";
      f.frequency.value = 5000;
      g.gain.setValueAtTime(0.02 * R.brush, t);
      g.gain.exponentialRampToValueAtTime(0.0002, t + 0.22);
      s.connect(f);
      f.connect(g);
      g.connect(master);
      s.start(t);
      s.stop(t + 0.25);
    }
    beat++;
  }
  function tick() {
    const spb = 60 / (ROOMS[room].bpm * (word === "heavy" ? 0.85 : 1));
    if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
    while (next < ctx.currentTime + 1.5) {
      step(next, spb);
      next += spb;
    }
  }
  function stop(fade = 1.2) {
    clearInterval(timer);
    timer = 0;
    endAt = 0;
    if (el) {
      el.pause();
      el = null;
    }
    if (master) {
      const m = master;
      m.gain.cancelScheduledValues(ctx.currentTime);
      m.gain.setTargetAtTime(0, ctx.currentTime, fade / 4);
      setTimeout(() => m.disconnect(), fade * 1000 + 300);
      master = null;
    }
  }
  return {
    play(r, w, minutes, file) {
      if (!ctx) setup();
      ctx.resume();
      stop(0.6);
      room = r;
      word = w;
      beat = 0;
      next = 0;
      endAt = Date.now() + minutes * 6e4;
      const src = file || TRACKS[r + "-" + w];
      if (src) {
        el = new Audio(src);
        el.loop = true;
        return el.play();
      }
      master = ctx.createGain();
      master.connect(wet.comp);
      master.connect(wet.rev);
      const t = ctx.currentTime,
        end = t + minutes * 60,
        fade = Math.min(60, minutes * 30);
      master.gain.setValueAtTime(0, t);
      master.gain.linearRampToValueAtTime(0.9, t + 3);
      master.gain.setValueAtTime(0.9, end - fade);
      master.gain.linearRampToValueAtTime(0, end);
      tick();
      timer = setInterval(tick, 400);
      return Promise.resolve();
    },
    stop,
    left: () => Math.max(0, endAt - Date.now()),
    on: () => endAt > Date.now(),
    // finished files fade over the last minute; called once a second by the page
    second() {
      if (endAt && Date.now() >= endAt) stop();
      else if (el) el.volume = Math.min(1, (endAt - Date.now()) / 6e4);
    },
    meter() {
      return master ? master.gain.value : el ? el.volume : 0;
    },
  };
})();
