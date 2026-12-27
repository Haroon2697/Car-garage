/* ---------- driving ---------- */
let driving = false;
const keys = {},
  car2 = { x: 0, z: 0, h: 0, vx: 0, vz: 0, steer: 0, u: 0 };
function setDrive(v) {
  driving = v;
  document.body.classList.toggle('driving', v);
  const b = $('#take');
  b.setAttribute('aria-pressed', v);
  b.textContent = v ? 'Hand it back' : 'Take the wheel';
  for (const k in keys) keys[k] = false;
  setStick(0);
  if (!v && tilting) setTilt(false);
  if (v) {
    scrollTo(0, lerp(anchors[5][0], anchors[5][1], 0.5));
    car2.x = car2.z = car2.vx = car2.vz = car2.h = car2.steer = 0;
    placeCones();
    resetLap();
    skidN = 0;
    skid.count = 0;
    if (!running) {
      running = true;
      rpm = 2500;
      audio();
      label();
    }
    b.blur();
  }
}
for (const t of ['wheel', 'touchmove'])
  addEventListener(
    t,
    e => {
      if (driving) e.preventDefault();
    },
    { passive: false }
  );
$('#take').onclick = () => setDrive(!driving);
const MAP = {
  ArrowUp: 'g',
  KeyW: 'g',
  ArrowDown: 'b',
  KeyS: 'b',
  ArrowLeft: 'l',
  KeyA: 'l',
  ArrowRight: 'r',
  KeyD: 'r',
  Space: 'h'
};
addEventListener('keydown', e => {
  if (!driving) return;
  if (e.code === 'Escape') return setDrive(false);
  const k = MAP[e.code];
  if (k) {
    e.preventDefault();
    keys[k] = true;
  }
});
addEventListener('keyup', e => {
  const k = MAP[e.code];
  if (k) keys[k] = false;
});
addEventListener('blur', () => {
  for (const k in keys) keys[k] = false;
});
/* steering: a slide stick under the thumb, or the phone itself */
let stickX = 0,
  tiltX = 0,
  tilting = false,
  zero = null,
  heard = false;
const stick = $('#stick'),
  tiltB = $('#tilt'),
  note = $('#tiltnote');
const setStick = v => {
  stickX = clamp(v, -1, 1);
  stick.style.setProperty('--x', stickX);
  stick.setAttribute('aria-valuenow', Math.round(stickX * 100));
};
const slide = e => {
  const r = stick.getBoundingClientRect();
  setStick((e.clientX - r.left - r.width / 2) / (r.width / 2 - 30));
};
stick.addEventListener('pointerdown', e => {
  e.preventDefault();
  stick.setPointerCapture(e.pointerId);
  slide(e);
});
stick.addEventListener('pointermove', e => {
  if (stick.hasPointerCapture(e.pointerId)) slide(e);
});
for (const v of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'])
  stick.addEventListener(v, () => setStick(0));
stick.addEventListener('contextmenu', e => e.preventDefault());
const angle = () => (screen.orientation && screen.orientation.angle) ?? window.orientation ?? 0;
function leaned(e) {
  if (e.beta === null || e.gamma === null) return;
  heard = true;
  const a = angle(),
    v = a === 90 ? e.beta : a === 270 || a === -90 ? -e.beta : e.gamma;
  if (zero === null) zero = v; /* however it is being held now is straight ahead */
  const d = v - zero;
  tiltX = clamp((Math.sign(d) * Math.max(0, Math.abs(d) - 2)) / 24, -1, 1);
  if (driving && !stickX) {
    stick.style.setProperty('--x', tiltX);
  }
}
function setTilt(v) {
  tilting = v;
  zero = null;
  tiltX = 0;
  heard = false;
  setStick(0);
  tiltB.setAttribute('aria-pressed', v);
  tiltB.textContent = v ? 'Tilt is on' : 'Tilt to steer';
  note.textContent = '';
  removeEventListener('deviceorientation', leaned);
  if (!v) return;
  addEventListener('deviceorientation', leaned);
  setTimeout(() => {
    if (tilting && !heard) {
      setTilt(false);
      note.textContent = 'No tilt readings from this device. Use the stick.';
    }
  }, 1500);
}
tiltB.hidden = !(window.DeviceOrientationEvent && matchMedia('(pointer: coarse)').matches);
if (matchMedia('(pointer: coarse)').matches)
  $('#drive .cap p').textContent =
    'Knock down cones or race a lap through the gates. Slide the stick to steer, or tilt your phone.';
tiltB.onclick = async () => {
  if (tilting) return setTilt(false);
  try {
    if (
      typeof DeviceOrientationEvent.requestPermission === 'function' &&
      (await DeviceOrientationEvent.requestPermission()) !== 'granted'
    ) {
      note.textContent = 'Motion access was not allowed. Use the stick.';
      return;
    }
  } catch (e) {
    note.textContent = 'Motion access is not available here. Use the stick.';
    return;
  }
  setTilt(true);
};
addEventListener('orientationchange', () => (zero = null));
for (const b of document.querySelectorAll('#pad button')) {
  const k = b.dataset.k;
  b.addEventListener('pointerdown', e => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    keys[k] = true;
  });
  for (const v of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(v, () => (keys[k] = false));
  b.addEventListener('contextmenu', e => e.preventDefault());
}
function physics(dt) {
  const c = car2,
    fx = Math.cos(c.h),
    fz = -Math.sin(c.h),
    rx = Math.sin(c.h),
    rz = Math.cos(c.h);
  let u = c.vx * fx + c.vz * fz,
    lat = c.vx * rx + c.vz * rz;
  c.steer +=
    ((clamp((keys.l ? 1 : 0) - (keys.r ? 1 : 0) - stickX - tiltX, -1, 1) * 0.55) / (1 + Math.abs(u) * 0.05) - c.steer) *
    (1 - Math.exp(-dt * 7));
  if (keys.g) u += 10 * dt;
  if (keys.b) u -= (u > 0 ? 18 : 6) * dt;
  u *= Math.exp(-dt * (keys.g || keys.b ? 0.25 : 0.9));
  u = clamp(u, -6, 22);
  lat *= Math.exp(-dt * (keys.h ? 1.1 : 6));
  c.h += (u / 2.62) * Math.tan(c.steer) * dt * (keys.h ? 1.6 : 1);
  c.vx = fx * u + rx * lat;
  c.vz = fz * u + rz * lat;
  c.x += c.vx * dt;
  c.z += c.vz * dt;
  c.u = u;
  const d = Math.hypot(c.x, c.z);
  if (d > 29) {
    c.x *= 29 / d;
    c.z *= 29 / d;
    c.vx *= -0.35;
    c.vz *= -0.35;
  }
  lapStep(c, dt);
  if ((Math.abs(lat) > 1.6 || (keys.h && Math.abs(u) > 4)) && dt)
    for (const s of [-0.8, 0.8]) {
      dummy.position.set(c.x - fx * 1.34 + rx * s, 0.006, c.z - fz * 1.34 + rz * s);
      dummy.rotation.y = c.h;
      dummy.updateMatrix();
      skid.setMatrixAt(skidN % SK, dummy.matrix);
      skidN++;
      skid.count = Math.min(SK, skidN);
      skid.instanceMatrix.needsUpdate = true;
    }
  for (const o of cones) {
    const m = o.userData,
      dx = o.position.x - c.x,
      dz = o.position.z - c.z,
      lx = dx * fx + dz * fz,
      lz = dx * rx + dz * rz;
    if (Math.abs(lx) < 2.5 && Math.abs(lz) < 1.2 && o.position.y < 0.9 && Math.hypot(c.vx, c.vz) > 0.6) {
      m.v.set(
        c.vx * 1.15 + rx * Math.sign(lz) * 3 + fx * Math.sign(lx),
        2.5 + Math.abs(u) * 0.12,
        c.vz * 1.15 + rz * Math.sign(lz) * 3 + fz * Math.sign(lx)
      );
      m.spin.set(Math.random() * 8 - 4, Math.random() * 6 - 3, Math.random() * 8 - 4);
      if (!m.hit) {
        m.hit = true;
        $('#cones').textContent = ++hits + ' of 30 cones' + (hits === 30 ? '. All down.' : '');
      }
    }
    if (m.hit) {
      m.v.y -= 14 * dt;
      o.position.addScaledVector(m.v, dt);
      if (o.position.y <= 0) {
        o.position.y = 0;
        m.v.y *= -0.35;
        m.v.x *= Math.exp(-dt * 3);
        m.v.z *= Math.exp(-dt * 3);
        o.rotation.x += (HP - o.rotation.x) * (1 - Math.exp(-dt * 6));
        m.spin.multiplyScalar(Math.exp(-dt * 8));
      }
      o.rotation.x += m.spin.x * dt;
      o.rotation.y += m.spin.y * dt;
      o.rotation.z += m.spin.z * dt;
    }
  }
}
