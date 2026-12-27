/* ---------- a timed lap: six gates on a ring outside the cones, taken in order ---------- */
const lapG = new T.Group();
world.add(lapG);
lapG.visible = false;
const GATES = [0, 1, 2, 3, 4, 5].map(n => {
  const a = ((n + 0.5) / 6) * TAU,
    mat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3 }),
    g = new T.Group();
  for (const r of [20, 26]) {
    const p = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 2.2, 10), mat);
    p.position.set(Math.cos(a) * r, 1.1, Math.sin(a) * r);
    g.add(p);
  }
  const line = new T.Mesh(new T.BoxGeometry(6, 0.02, 0.2), mat);
  line.position.set(Math.cos(a) * 23, 0.02, Math.sin(a) * 23);
  line.rotation.y = -a;
  g.add(line);
  lapG.add(g);
  return { a, mat };
});
/* an arrow on screen, above the car, that turns towards the next gate even when it is behind you */
const arrow = $('#arrow');
let gateN = 0,
  lapT = 0,
  timing = false,
  best = 0,
  wasAng = 0;
try {
  best = +localStorage.getItem('lap') || 0;
} catch (e) {}
const wrap = v => Math.atan2(Math.sin(v), Math.cos(v)),
  asSeconds = t => t.toFixed(1) + ' s';
function aim() {
  GATES.forEach((g, n) => {
    g.mat.color.setHex(n === gateN ? 0xff3b30 : 0xffffff);
    g.mat.opacity = n === gateN ? 1 : 0.3;
  });
}
const lapSay = t => {
  $('#lapmsg').textContent = t;
};
function resetLap() {
  gateN = 0;
  lapT = 0;
  timing = false;
  wasAng = 0;
  aim();
  $('#laptime').textContent = '';
  lapSay(best ? `Best lap ${asSeconds(best)}. Cross the red gate to start.` : 'Cross the red gate to start a lap.');
}
function lapStep(c, dt) {
  const ang = Math.atan2(c.z, c.x),
    r = Math.hypot(c.x, c.z),
    g = GATES[gateN],
    before = wrap(wasAng - g.a),
    now = wrap(ang - g.a);
  wasAng = ang;
  if (timing) lapT += dt;
  if (r > 19.6 && r < 26.4 && Math.abs(before) < 0.6 && Math.abs(now) < 0.6 && before < 0 !== now < 0) {
    if (gateN === 0) {
      if (timing) {
        const rec = !best || lapT < best;
        if (rec) {
          best = lapT;
          try {
            localStorage.setItem('lap', best.toFixed(2));
          } catch (e) {}
        }
        lapSay(rec ? `Lap ${asSeconds(lapT)}, your best so far.` : `Lap ${asSeconds(lapT)}. Best ${asSeconds(best)}.`);
      } else lapSay('');
      timing = true;
      lapT = 0;
    } else if (gateN === 1) lapSay('');
    gateN = (gateN + 1) % 6;
    aim();
  }
  if (timing) setText($('#laptime'), `${asSeconds(lapT)}, gate ${gateN || 6} of 6`);
  const t = GATES[gateN].a,
    dx = Math.cos(t) * 23 - c.x,
    dz = Math.sin(t) * 23 - c.z,
    h = Math.atan2(-dz, dx);
  arrow.style.transform = `rotate(${-wrap(h - c.h)}rad)`;
}
