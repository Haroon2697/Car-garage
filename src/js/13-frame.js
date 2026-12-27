/* ---------- drag to look ---------- */
let drag = null,
  orbit = 0,
  orbitNow = 0;
addEventListener('pointerdown', e => {
  if (!driving && !e.target.closest('button,a,nav')) drag = e.clientX;
});
addEventListener('pointerup', () => (drag = null));
addEventListener('pointercancel', () => (drag = null));
addEventListener('pointermove', e => {
  if (drag !== null) {
    orbit -= (e.clientX - drag) * 0.008;
    drag = e.clientX;
  }
});

const V = new T.Vector3(),
  proj = p => {
    V.copy(p).project(cam);
    return [((V.x + 1) / 2) * W, ((1 - V.y) / 2) * H];
  };

/* ---------- frame ---------- */
const setText = (el, v) => {
  v = String(v);
  if (el.textContent !== v) el.textContent = v;
};
const pose = K(0.3, 0.2, 14, 0, 0.6, 0),
  camPos = new T.Vector3(8, 3, 8),
  camTgt = new T.Vector3(),
  want = new T.Vector3(),
  wantT = new T.Vector3();
let geared = 0,
  last = performance.now(),
  lastY = scrollY,
  wheelA = 0,
  dist = 0,
  crank = 0,
  scan = -2.8,
  kmhNow = 0,
  born = 0,
  spent = 0,
  count = 0,
  quick = 0,
  driveW = 0,
  lastFire = -1,
  shown = -1;
cam.layers.enable(1);
function frame(now) {
  requestAnimationFrame(frame);
  const raw = Math.min(0.1, (now - last) / 1000);
  last = now;
  born += raw;
  const y = scrollY,
    k = reduce ? 1 : 1 - Math.exp(-raw * 8),
    dy = y - lastY;
  lastY = y;
  if (!document.hidden && born > 1.2) {
    spent += raw;
    if (++count === 30) {
      const ms = (spent / 30) * 1000;
      count = spent = 0;
      if (ms > 21) {
        quick = 0;
        if (sharp() > 0.75) {
          scale *= ms > 33 ? 0.72 : 0.85;
          size();
        } else if (ms > 33) reflect = false;
      } else if (ms < 17.5 && scale < 1) {
        if (++quick >= 6) {
          quick = 0;
          scale = Math.min(1, scale * 1.1);
          size();
        }
      } else quick = 0;
    }
  }
  {
    const f = y > anchors[anchors.length - 1][1] + innerHeight - 60;
    document.body.classList.toggle('atfoot', f);
  }
  if (y > anchors[anchors.length - 1][1] + innerHeight) {
    count = spent = 0;
    if (gate.hidden === false) openGate(false);
    return;
  }
  /* where are we */
  let i = 0;
  while (i < sections.length - 1 && y > anchors[i + 1][0] - innerHeight * 0.5) i++;
  let j = 0;
  while (j < sections.length - 1 && y > anchors[j + 1][0]) j++;
  const prog = q => clamp((y - anchors[q][0]) / Math.max(1, anchors[q][1] - anchors[q][0]));
  const mix =
    j < sections.length - 1 ? smooth(clamp((y - anchors[j][1]) / Math.max(1, anchors[j + 1][0] - anchors[j][1]))) : 0;
  let shot = SHOTS[j](prog(j));
  if (mix) {
    const b = SHOTS[j + 1](0);
    shot = shot.map((v, n) => lerp(v, b[n], mix));
  }
  for (let n = 0; n < 8; n++) pose[n] += (shot[n] - pose[n]) * (born < 2.5 && !reduce ? 1 - Math.exp(-raw * 2.2) : k);
  if (Math.abs(dy) > 2 && i !== 6) orbit *= Math.exp(-raw * 3);
  orbitNow += (orbit - orbitNow) * k;
  const during = q => (i === q ? 1 : 0);

  /* engine start */
  if (holding && !running) {
    charge = Math.min(1, (now - heldAt) / 1100);
    if (charge === 1) {
      running = true;
      rpm = 4200;
      kick = 1;
      if (sfx && !muted) sfx.crank();
      startB.lastChild.textContent = 'Hold to rev';
    }
  } else charge = Math.max(0, charge - raw * 3);
  startB.firstChild.style.transform = `scaleX(${running ? 0 : charge})`;
  const target = !running
    ? holding
      ? 250 + charge * 200
      : 0
    : holding
      ? 7400
      : during(5)
        ? 1100 + Math.abs(car2.u % 7.4) * 850 + Math.abs(car2.u) * 40
        : during(2)
          ? 1200 + (kmhNow % 75) * 70 + kmhNow * 6
          : 900;
  rpm += (target - rpm) * (1 - Math.exp(-raw * (holding ? 2.2 : 4)));
  kick *= Math.exp(-raw * 3);
  /* held flat out it bounces off the limiter */
  if (running && holding) {
    if (rpm > 6800) rpm += raw * 3800;
    if (rpm > 7300) {
      rpm = 6850;
      if (sfx) sfx.limit();
    }
  }
  {
    const g = during(2) ? Math.floor(kmhNow / 75) : during(5) && driving ? Math.floor(Math.abs(car2.u) / 7.4) : 0;
    if (g > geared && running && !holding) {
      if (sfx && !muted) sfx.shift();
      rpm = Math.max(900, rpm * 0.68);
    }
    geared = g;
  }
  if (i === 0) {
    setText($('#rpm'), Math.round(rpm / 10) * 10);
    $('#rpmbar').style.clipPath = `inset(0 ${100 - clamp(rpm / 8000) * 100}% 0 0)`;
  }

  /* speed run */
  const sp = prog(2),
    goal = i === 2 ? smooth(clamp(sp / 0.6)) * cur.info.top : 0;
  kmhNow += (goal - kmhNow) * (1 - Math.exp(-raw * 3));
  setText($('#kmh'), Math.round(kmhNow));
  const pace = kmhNow / cur.info.top;
  dist += reduce ? 0 : pace * raw * 24;
  sweep.uDist.value = dist;
  sweep.uAmt.value = clamp(pace * 1.6) * during(2) * 0.7;
  if (sfx)
    try {
      const thr =
        holding && running
          ? 1
          : kick > 0.3
            ? 0.8
            : driving
              ? keys.g
                ? 1
                : 0.12
              : i === 2
                ? clamp((goal - kmhNow) / 40 + pace * 0.35)
                : 0.15;
      sfx.set(Math.max(500, rpm), thr, !muted && running && !document.hidden);
    } catch (e) {
      console.error(e);
      sfx = null;
    }
  const moving = i === 2;
  floorU.uRoad.value += ((moving ? 1 : 0) - floorU.uRoad.value) * (1 - Math.exp(-raw * 6));
  floorU.uDist.value = dist;
  rushM.opacity = clamp(pace * 2.2) * 0.9 * (moving ? 1 : 0);
  rush.visible = rushM.opacity > 0.02;
  if (rush.visible) {
    const l = Math.hypot(cam.position.x, cam.position.z) || 1,
      cx = cam.position.x / l,
      cz = cam.position.z / l;
    rush.children.forEach((g, q) => {
      g.position.x = ((((q * 5 - dist) % 50) + 50) % 50) - 25;
      g.children.forEach((o, n) => {
        o.visible = n ? g.position.x * cx + o.position.z * cz < 1.2 : g.position.x * cx < 2;
      });
    });
  }
  /* car position: free while driving, otherwise parked at the centre */
  if (i === 5 && driving) {
    const n = Math.ceil(raw / 0.025);
    for (let q = 0; q < n; q++) physics(raw / n);
  } else {
    if (driving) setDrive(false);
    car2.x *= 1 - k;
    car2.z *= 1 - k;
    car2.u *= 1 - k;
    car2.vx = car2.vz = 0;
    car2.steer *= 1 - k;
    car2.h += (Math.round(car2.h / TAU) * TAU - car2.h) * k;
  }
  if (i === 5) setText($('#dkmh'), Math.round(Math.abs(car2.u) * 13.6));
  car.position.set(car2.x, 0, car2.z);
  car.rotation.y = car2.h;
  for (const f of cur.front) f.rotation.y = car2.steer;
  if (!reduce) wheelA -= raw * (pace * 24 + (car2.u / 0.352) * 0.5);
  cur.wheels.forEach(w => (w.rotation.z = wheelA));
  const shake = reduce ? 0 : running ? 0.0016 + (rpm / 7400) * 0.004 + kick * 0.012 : charge * 0.006;
  body.position.y = Math.sin(now * 0.09) * shake + Math.sin(now * 0.021) * pace * 0.006;
  body.rotation.x = Math.sin(now * 0.047) * shake * 0.5;
  shadow.position.set(car2.x, 0.004, car2.z);
  shadow.rotation.z = car2.h;
  {
    const d = cur.info,
      L = (d.len * MM) / 2,
      Wd = (d.wid * MM) / 2,
      h = cur.head,
      [ty, tz] = SIG[at].tail,
      on = running && i !== 3 && i !== 4 ? 1 : 0,
      brake = during(5) && keys.b ? 1 : 0,
      back = -(cam.position.x - car2.x) * Math.cos(car2.h) + (cam.position.z - car2.z) * Math.sin(car2.h);
    throws.position.set(car2.x, 0, car2.z);
    throws.rotation.y = car2.h;
    beams.forEach((b, n) => {
      b.position.x = L + 1.9;
      b.position.z = (n ? 1 : -1) * (h ? Math.abs(h[2]) : Wd * 0.65);
      b.material.opacity += (on * 0.3 - b.material.opacity) * k;
    });
    wash.position.x = -L - 0.7;
    wash.material.opacity += (on * (0.2 + brake * 0.4) - wash.material.opacity) * k;
    tails.forEach((g, n) => {
      g.position.set(-L * 0.985, ty * heightOf(d), (n ? 1 : -1) * tz * Wd);
    });
    glow.opacity += (on * (0.45 + brake * 0.5) * clamp(back / 3) - glow.opacity) * k;
  }

  /* lights */
  const lit = running ? 1 : 0;
  flare.opacity += (lit * (j === 3 || j === 4 ? 0.15 : 0.6) - flare.opacity) * k;
  MAT.lights.emissiveIntensity = lit * 1.8;
  MAT.lights.opacity = 0.45 + lit * 0.35;
  MAT.tex_shiny.emissiveIntensity = 0.35 + lit * (0.7 + (keys.b ? 2 : 0));
  if (cur.lamps)
    for (const l of cur.lamps) l.m.emissiveIntensity = l.rear ? 0.25 + lit * (0.5 + (keys.b ? 2 : 0)) : lit * 1.6;
  /* lamps: on in turn at the start, dimmed for the x-ray so the engine stands out */
  dim += ((i === 3 ? 0.22 : 1) - dim) * (1 - Math.exp(-raw * 4));
  mood += ((i === 1 ? 1 : 0) - mood) * (reduce ? 1 : 1 - Math.exp(-raw * 3));
  for (const l of lamps) {
    const q = reduce ? 1 : clamp((born - 0.25 - l.group * 0.35) * 3),
      flick = q > 0 && q < 1 && Math.random() < 0.3 ? 0.25 : 1;
    l.m.color
      .copy(l.c)
      .lerp(TINTC, mood * 0.7)
      .multiplyScalar(q * flick * dim);
  }
  sigTags(y, prog(1), i);
  columns.rotation.y = moving ? dist * 0.012 : 0;
  ceil.visible = cam.position.y < 5.2;
  /* the room opens out while driving so no lamp stands on the track */
  {
    const w = 1 + driveW * 1.35;
    studio.scale.set(w, 1, w);
  }

  /* x-ray and engine */
  const ep = prog(3);
  scan +=
    ((i === 3 ? lerp(-2.8, 2.8, smooth(clamp(ep / 0.3))) : -2.8) - scan) * (1 - Math.exp(-raw * (i === 3 ? 5 : 12)));
  scanA.constant = -scan;
  scanB.constant = scan;
  const xr = scan > -2.6;
  for (const g of cur.ghosts) g.visible = xr;
  cur.engine.eng.visible = xr;
  ring.visible = xr && scan < 2.6;
  ring.position.x = scan;
  if (xr) {
    crank += reduce ? 0 : raw * 2.4 + Math.abs(dy) * 0.012;
    const m = cur.info.motor,
      n_ = m.order.length,
      E_ = cur.engine;
    for (const q of E_.pistons) {
      const z = 0.34 + 0.085 * Math.cos(crank + q.phase);
      q.p.position.z = z;
      q.rod.position.z = z / 2;
      q.rod.scale.z = z;
    }
    E_.pulley.rotation.x = crank;
    const beat = (TAU * 2) / n_,
      step = Math.floor(crank / beat),
      n = m.order[((step % n_) + n_) % n_],
      age = (crank / beat) % 1;
    for (const h of E_.heads) h.m.emissiveIntensity = h.n === n ? 2.6 * (1 - age) : 0;
    const hd = E_.heads.find(q => q.n === n);
    if (hd) {
      hd.m.userData.p ??= new T.Vector3();
      E_.light.intensity = 1.6 * (1 - age);
      E_.light.position.set(0, 0.3, 0);
    }
    if (step !== lastFire) {
      lastFire = step;
      orderEls.forEach(el => el.classList.toggle('on', +el.textContent === n));
    }
  }

  /* floor */
  floorU.uGrid.value += ((i === 4 ? 1 : 0) - floorU.uGrid.value) * k;
  shadow.visible = i !== 4;
  coneG.visible = skid.visible = i === 5;
  lapG.visible = driving;

  /* camera */
  let [az, el, r, tx_, ty, tz, sx, sy] = pose;
  {
    const m = cur.info.motor,
      w = j === 3 ? 1 - mix : j === 2 ? mix : 0;
    if (w) {
      if (m.front) az = lerp(az, Math.PI - az, w);
      tx_ = lerp(tx_, tx_ + (m.at[0] + 1.74) * (tx_ < -0.3 ? 1 : clamp(-tx_ / 0.3)), w);
    }
  }
  const aspect = W / H,
    far = tall ? Math.max(1, (i === 4 ? 0.98 : 1.05) / aspect) : Math.max(1, 1.45 / aspect);
  const a = az + orbitNow,
    d = r * far * 0.84;
  wantT.set(tx_, ty, tz);
  want.set(tx_ + Math.cos(el) * Math.cos(a) * d, ty + Math.sin(el) * d, tz + Math.cos(el) * Math.sin(a) * d);
  driveW += ((i === 5 && driving ? 1 : 0) - driveW) * k;
  if (driveW > 0.001) {
    const fx = Math.cos(car2.h),
      fz = -Math.sin(car2.h),
      b = tall ? 13 : 9.5;
    want.lerp(V.set(car2.x - fx * b, tall ? 4.6 : 2.7, car2.z - fz * b), driveW);
    wantT.lerp(V.set(car2.x + fx * 3, 1.1, car2.z + fz * 3), driveW);
  }
  camPos.copy(want);
  camTgt.copy(wantT);
  cam.position.copy(camPos);
  cam.lookAt(camTgt);
  const ox = tall ? 0 : -sx * W * (1 - driveW),
    oy =
      (tall ? (i === 5 && !driving ? 0.02 : i === 1 ? 0.02 : H <= 640 && i === 0 ? 0.22 : Math.max(sy, 0.09)) : sy) *
      H *
      (1 - driveW * 0.5);
  cam.setViewOffset(W, H, ox, oy, W, H);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();

  /* page */
  copies.forEach((c, q) => {
    const top = anchors[q][0],
      bot = anchors[q][1],
      away = Math.max(top - y, y - bot, 0),
      op = 1 - clamp((away / innerHeight - 0.1) / 0.3);
    if (c.style.opacity !== '' + op) c.style.opacity = op;
    c.style.visibility = op ? 'visible' : 'hidden';
  });
  ui(i, y, prog);
  cam.updateMatrixWorld();
  const showDims = i === 4 ? clamp(1 - Math.abs(el - 1.553) / 0.12) : 0;
  for (const [p, q, l, s] of dims) {
    l.style.opacity = s.style.opacity = showDims;
    if (showDims) {
      const [ax, ay] = proj(p),
        [bx, by] = proj(q);
      l.style.width = Math.hypot(bx - ax, by - ay) + 'px';
      l.style.transform = `translate(${ax}px,${ay}px) rotate(${Math.atan2(by - ay, bx - ax)}rad)`;
      s.style.transform = `translate(${(ax + bx) / 2}px,${(ay + by) / 2}px) translate(-50%,-50%) rotate(${tall && Math.abs(by - ay) > Math.abs(bx - ax) ? -90 : 0}deg)`;
    }
  }

  /* two passes: mirrored for the reflection, then the floor and the real scene */
  R.clear();
  if (reflect) {
    world.scale.y = -1;
    floor.visible = false;
    const s = shadow.visible;
    shadow.visible = false;
    throws.visible = false;
    ring.visible = false;
    cam.layers.set(0);
    R.render(scene, cam);
    cam.layers.enable(1);
    R.clearDepth();
    world.scale.y = 1;
    floor.visible = true;
    shadow.visible = s;
    throws.visible = true;
    ring.visible = xr && scan < 2.6;
  }
  R.render(scene, cam);
}
