/* ---------- engine start and sound ---------- */
const startB = $('#start'),
  muteB = $('#mute');
/* ---------- engine sound: rendered from the firing order, not played from a tone generator ----------
   Every cylinder sends its own pressure pulse down an exhaust pipe. Loops are rendered at four engine
   speeds when sound is first switched on, then pitched and cross-faded as the revs move. */
const RPMS = [900, 1600, 2600, 3800, 5200, 7000];
/* Each speed is rendered twice, on the throttle and off it, because an engine that is pulling
   sounds hard and sharp and one that is coasting sounds soft and lumpy. */
function renderLoop(sr, prof, rpm, on) {
  const cycle = 120 / rpm,
    cycles = Math.max(4, Math.round(1.1 / cycle)),
    N = Math.round(cycles * cycle * sr),
    n = prof.order.length;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const own = prof.order.map(() => ({ a: 1 + rnd() * 0.22, t: rnd() * 0.014 })); /* no two cylinders are alike */
  const exA = new Float32Array(N),
    exB = new Float32Array(N),
    air = new Float32Array(N),
    noise = new Float32Array(N),
    tick = new Float32Array(N);
  for (let i = 0; i < N; i++) noise[i] = rnd();
  const load = Math.min(1, rpm / 6000),
    lump = on ? 0.14 : 0.42;
  for (let c = 0; c < cycles; c++)
    for (let k = 0; k < n; k++) {
      const cyl = prof.order[k],
        o = own[k],
        at = Math.round((c + k / n + ((o.t + rnd() * 0.006) / n) * 2) * cycle * sr),
        amp = o.a * (1 + rnd() * lump);
      const out = prof.bank[k] ? exB : exA,
        dur = Math.min(cycle * 0.42, 0.021 - 0.009 * load),
        L = Math.round(dur * sr);
      for (let j = 0; j < L * 3; j++) {
        const x = j / L,
          i = (((at + j) % N) + N) % N;
        const blow = x * 7 * Math.exp(1 - x * 7),
          suck = -0.34 * Math.exp(-(x - 0.55) * (x - 0.55) * 18); /* blow-down, then the return wave */
        out[i] +=
          amp *
          (blow +
            suck +
            noise[(i * 3 + cyl * 977) % N] * (on ? 0.16 + 0.3 * load : 0.08 + 0.1 * load) * Math.exp(-x * 3.4));
        air[i] += noise[(i + cyl * 131) % N] * Math.exp(-x * 2.2) * 0.5;
      }
      /* the valve gear: a small dry click beside every firing, out of step with it */
      for (let j = 0, m = Math.round(0.0022 * sr); j < m; j++) {
        const i = (((at + Math.round((cycle / n) * 0.43 * sr) + j) % N) + N) % N;
        tick[i] += noise[(i * 7 + cyl * 389) % N] * Math.exp((-j / m) * 5) * (0.6 + rnd() * 0.4);
      }
    }
  /* filters run over the loop twice and keep the second pass, so the seam cannot click */
  const filt = (src, type, f, q) => {
    const w = (2 * Math.PI * f) / sr,
      al = Math.sin(w) / (2 * q),
      cs = Math.cos(w);
    let b0, b1, b2;
    if (type === 'bp') {
      b0 = al;
      b1 = 0;
      b2 = -al;
    } else if (type === 'lp') {
      b1 = 1 - cs;
      b0 = b2 = b1 / 2;
    } else {
      b0 = b2 = (1 + cs) / 2;
      b1 = -(1 + cs);
    }
    const a0 = 1 + al,
      a1 = -2 * cs,
      a2 = 1 - al,
      out = new Float32Array(N);
    let x1 = 0,
      x2 = 0,
      y1 = 0,
      y2 = 0;
    for (let p = 0; p < 2; p++)
      for (let i = 0; i < N; i++) {
        const x = src[i],
          y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
        x2 = x1;
        x1 = x;
        y2 = y1;
        y1 = y;
        out[i] = y;
      }
    return out;
  };
  const pipe = (src, ms, fb) => {
    const D = Math.round((ms / 1000) * sr),
      out = new Float32Array(N);
    let lp = 0;
    for (let p = 0; p < 3; p++)
      for (let i = 0; i < N; i++) {
        lp += (out[(i - D + N) % N] - lp) * 0.45;
        out[i] = src[i] - fb * lp;
      }
    return out;
  };
  const a = pipe(exA, prof.pipe, 0.55),
    b = pipe(exB, prof.pipe * 1.31, 0.55),
    mix = new Float32Array(N);
  for (let i = 0; i < N; i++) mix[i] = a[i] + b[i];
  const body = filt(mix, 'bp', prof.res[0], 1.6),
    bark = filt(mix, 'bp', prof.res[1], 2.2),
    edge = filt(mix, 'bp', prof.res[2], 1.8),
    low = filt(mix, 'lp', prof.res[0] * 2.2, 0.8),
    hiss = filt(air, 'bp', 1500 + rpm * 0.25, 0.9),
    valve = filt(tick, 'bp', 3300, 1.4),
    out = new Float32Array(N);
  for (let i = 0; i < N; i++)
    out[i] =
      low[i] * (on ? 0.7 : 0.95) +
      body[i] * 1.6 +
      bark[i] * (0.8 + load) * (on ? 1 : 0.45) +
      edge[i] * (0.35 + load * 1.1) * prof.bright * (on ? 1 : 0.2) +
      hiss[i] * load * (on ? 0.35 : 0.12);
  const hp = filt(out, 'hp', 32, 0.7);
  let pk = 0;
  for (let i = 0; i < N; i++) pk = Math.max(pk, Math.abs(hp[i]));
  /* the clicks are loud against a slow engine and lost under a fast one */
  for (let i = 0; i < N; i++)
    hp[i] = Math.tanh((hp[i] / pk) * (on ? 2.4 : 1.7)) * 0.8 + valve[i] * 0.05 * (1 - load * 0.7);
  return hp;
}
/* the loops are rendered off the main thread so the page never freezes; if that is refused, one per tick */
function renderer() {
  let w = null;
  const wait = new Map();
  let id = 0;
  const here = m => setTimeout(() => wait.get(m.id)(renderLoop(m.sr, m.prof, m.rpm, m.on)), 0);
  try {
    const src =
      'const RPMS=0;' +
      renderLoop.toString() +
      ';onmessage=e=>{const m=e.data,d=renderLoop(m.sr,m.prof,m.rpm,m.on);postMessage({id:m.id,d},[d.buffer])}';
    const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
    w = new Worker(url);
    w.onmessage = e => {
      const f = wait.get(e.data.id);
      wait.delete(e.data.id);
      if (f) f(e.data.d);
    };
    const asked = new Map();
    w.onerror = () => {
      w = null;
      for (const m of asked.values()) if (wait.has(m.id)) here(m);
    };
    return (m, done) => {
      m.id = ++id;
      wait.set(m.id, done);
      if (w) {
        asked.set(m.id, m);
        w.postMessage(m);
      } else here(m);
    };
  } catch (e) {
    return (m, done) => {
      m.id = ++id;
      wait.set(m.id, done);
      here(m);
    };
  }
}
function engineAudio(ac) {
  const master = ac.createGain(),
    duck = ac.createGain(),
    tone = ac.createBiquadFilter(),
    comp = ac.createDynamicsCompressor(),
    room = ac.createConvolver(),
    wet = ac.createGain(),
    low = ac.createBiquadFilter();
  master.gain.value = 0;
  tone.type = 'lowpass';
  tone.frequency.value = 2500;
  low.type = 'lowshelf';
  low.frequency.value = 140;
  low.gain.value = 5;
  const ir = ac.createBuffer(2, Math.round(ac.sampleRate * 0.7), ac.sampleRate); /* the studio's own echo */
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2);
  }
  room.buffer = ir;
  wet.gain.value = 0.16;
  tone.connect(low).connect(duck);
  duck.connect(comp);
  duck.connect(room).connect(wet).connect(comp);
  comp.connect(master).connect(ac.destination);
  const made = new Map(),
    render = renderer();
  let voices = [],
    current = null,
    turbo = false,
    lastLoad = 0,
    popAt = 0,
    spool = 0,
    wander = 0,
    was = 0;
  const hiss = ac.createBuffer(1, Math.round(ac.sampleRate * 0.5), ac.sampleRate);
  {
    const d = hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function burst(t, freq, len, vol, type = 'bandpass', q = 1.1) {
    const s = ac.createBufferSource(),
      f = ac.createBiquadFilter(),
      g = ac.createGain();
    s.buffer = hiss;
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    s.connect(f).connect(g).connect(tone);
    s.start(t, Math.random() * 0.2, len + 0.02);
  }
  /* turbochargers: a thin whistle that winds up under load */
  const air = ac.createBufferSource(),
    band = ac.createBiquadFilter(),
    airG = ac.createGain(),
    whine = ac.createOscillator(),
    whineG = ac.createGain();
  air.buffer = hiss;
  air.loop = true;
  band.type = 'bandpass';
  band.Q.value = 14;
  airG.gain.value = 0;
  whineG.gain.value = 0;
  air.connect(band).connect(airG).connect(comp);
  whine.connect(whineG).connect(comp);
  air.start();
  whine.start();
  /* a short drop in level: the ignition cut of a gear change or the rev limiter */
  const cut = (depth, len) => {
    const t = ac.currentTime,
      g = duck.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(depth, t + 0.012);
    g.linearRampToValueAtTime(1, t + len);
  };
  return {
    use(id, prof) {
      if (current === id) return;
      current = id;
      turbo = !!prof.turbo;
      spool = 0;
      for (const v of voices) {
        v.g.disconnect();
        if (v.s) v.s.stop();
      }
      let set = made.get(id);
      if (!set) {
        set = [];
        const p = {
          order: prof.order,
          bank: prof.order.map(prof.bankB),
          res: prof.res,
          pipe: prof.pipe,
          bright: prof.bright
        };
        /* the speeds heard first are asked for first */
        for (const k of [0, 1, 2, 3, 4, 5])
          for (const on of [false, true]) {
            const v = { k, on, buf: null, want: [] };
            set.push(v);
            render({ sr: ac.sampleRate, prof: p, rpm: RPMS[k], on }, d => {
              const b = ac.createBuffer(1, d.length, ac.sampleRate);
              b.getChannelData(0).set(d);
              v.buf = b;
              v.want.splice(0).forEach(f => f());
            });
          }
        made.set(id, set);
      }
      voices = set.map(v => {
        const o = { k: v.k, on: v.on, s: null, g: ac.createGain() };
        o.g.gain.value = 0;
        o.g.connect(tone);
        const go = () => {
          if (current !== id || o.s) return;
          o.s = ac.createBufferSource();
          o.s.buffer = v.buf;
          o.s.loop = true;
          o.s.connect(o.g);
          o.s.start(0, Math.random() * v.buf.duration);
        };
        if (v.buf) go();
        else v.want.push(go);
        return o;
      });
    },
    /* the starter motor turning the engine over before it catches */
    crank() {
      const t = ac.currentTime;
      for (let k = 0; k < 9; k++) {
        burst(t + k * 0.115, 190 + (k % 2) * 60, 0.085, 1.1);
        burst(t + k * 0.115 + 0.02, 1900, 0.05, 0.22);
      }
    },
    /* gear change: the note breaks for a moment and the exhaust thumps */
    shift() {
      const t = ac.currentTime;
      cut(0.18, 0.13);
      burst(t + 0.05, 130, 0.11, 1.6, 'lowpass');
      burst(t + 0.07, 900, 0.05, 0.5);
      if (turbo && spool > 0.3) burst(t + 0.04, 3200, 0.22, 0.35 * spool, 'highpass', 0.7);
    },
    limit() {
      cut(0.3, 0.06);
      if (Math.random() < 0.5) burst(ac.currentTime + 0.01, 500 + Math.random() * 700, 0.04, 0.6);
    },
    set(rpm, load, on) {
      const t = ac.currentTime,
        dt = Math.min(0.1, Math.max(0, t - was));
      was = t;
      let i = 0;
      while (i < RPMS.length - 2 && rpm > RPMS[i + 1]) i++;
      const x = Math.min(1, Math.max(0, Math.log(Math.max(1, rpm) / RPMS[i]) / Math.log(RPMS[i + 1] / RPMS[i]))),
        pull = Math.sin((Math.min(1, Math.max(0, load * 1.15)) * Math.PI) / 2),
        coast = Math.cos((Math.min(1, Math.max(0, load * 1.15)) * Math.PI) / 2);
      /* no engine holds perfectly still */
      wander += ((Math.random() - 0.5) * (rpm < 1400 ? 0.05 : 0.012) - wander) * Math.min(1, dt * 9);
      for (const v of voices) {
        const w = v.k === i ? Math.cos((x * Math.PI) / 2) : v.k === i + 1 ? Math.sin((x * Math.PI) / 2) : 0;
        v.g.gain.setTargetAtTime(w * (v.on ? pull : coast), t, 0.035);
        if (v.s) v.s.playbackRate.setTargetAtTime(Math.max(0.25, (rpm / RPMS[v.k]) * (1 + wander)), t, 0.025);
      }
      tone.frequency.setTargetAtTime(900 + rpm * 0.55 + load * 3200, t, 0.06);
      const vol = on ? 0.17 + load * 0.18 + Math.min(1, rpm / 7400) * 0.14 : 0;
      master.gain.setTargetAtTime(vol, t, 0.07);
      spool += ((turbo ? load * Math.min(1, Math.max(0, (rpm - 1800) / 3600)) : 0) - spool) * Math.min(1, dt * 2.4);
      const f = 1800 + spool * 4200;
      band.frequency.setTargetAtTime(f, t, 0.05);
      whine.frequency.setTargetAtTime(f * 1.004, t, 0.05);
      airG.gain.setTargetAtTime(spool * spool * 0.9, t, 0.08);
      whineG.gain.setTargetAtTime(spool * spool * 0.012, t, 0.08);
      /* lifting off: the turbos let their pressure go, and the exhaust crackles at high revs */
      if (on && lastLoad > 0.6 && load < 0.3) {
        if (rpm > 3600) popAt = t + 0.9;
        if (spool > 0.35) {
          burst(t, 3600, 0.34, 0.7 * spool, 'highpass', 0.7);
          burst(t + 0.09, 2400, 0.2, 0.4 * spool);
        }
      }
      if (on && t < popAt && load < 0.3 && Math.random() < 0.13)
        burst(t + Math.random() * 0.03, 350 + Math.random() * 900, 0.05 + Math.random() * 0.05, 0.9);
      lastLoad = load;
    }
  };
}
function audio() {
  if (ac) {
    ac.resume();
    return;
  }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    sfx = engineAudio(ac);
    sfx.use(cur.info.id, cur.info.motor);
    ac.resume();
  } catch (e) {
    console.error(e);
  }
}
function label() {
  const on = ac && !muted;
  muteB.textContent = on ? 'Sound on' : 'Sound off';
  muteB.setAttribute('aria-pressed', !!on);
}
muteB.onclick = () => {
  if (!ac) {
    audio();
    muted = false;
  } else muted = !muted;
  label();
};
let heldAt = 0;
const press = v => {
  if (v && !holding) heldAt = performance.now();
  holding = v;
  if (v) {
    audio();
    label();
  }
};
startB.addEventListener('pointerdown', e => {
  startB.setPointerCapture(e.pointerId);
  press(true);
});
for (const v of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur', 'keyup'])
  startB.addEventListener(v, () => press(false));
startB.addEventListener('keydown', e => {
  if (e.key === ' ' || e.key === 'Enter') {
    e.preventDefault();
    press(true);
  }
});
startB.addEventListener('contextmenu', e => e.preventDefault());
