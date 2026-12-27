/* ---------- the garage ---------- */
const built = [];
let cur = null,
  at = 0,
  ready = false;
/* On the web the other cars are separate files (cars/<id>.js), fetched only when someone asks for one.
   The single-file build carries them inside the page instead. */
const fetching = {};
const carData = id => {
  const el = document.getElementById('car-' + id);
  return el ? JSON.parse(el.textContent) : window.CARDATA && window.CARDATA[id];
};
function fetchCar(id) {
  if (window.CARDATA && window.CARDATA[id]) return Promise.resolve();
  const show = p => {
    for (const b of carButtons(INFO.findIndex(c => c.id === id))) b.style.setProperty('--p', p.toFixed(3));
  };
  /* on the website the loader reports how far the download is; otherwise a plain script tag does it */
  if (window.BOOT)
    return (fetching[id] ??= window.BOOT.car(id, show).catch(e => {
      delete fetching[id];
      throw e;
    }));
  return (fetching[id] ??= new Promise((ok, no) => {
    const t = document.createElement('script');
    t.src = `cars/${id}.js`;
    t.onload = ok;
    t.onerror = () => {
      delete fetching[id];
      t.remove();
      no(new Error('cars/' + id + '.js did not load'));
    };
    document.head.appendChild(t);
  }));
}
let wanted = 0;
const carButtons = i => [...garages.map(g => g.children[i]), $('#line').children[i]].filter(Boolean);
function busy(i, v) {
  for (const b of carButtons(i)) b.setAttribute('aria-busy', v);
}
function buildCar(i) {
  const info = INFO[i];
  let o;
  if (i === 0) {
    const by = {};
    o = makeRig(CAR, m => MAT[m.mat]);
    o.lamps = null;
    o.head = [2.1, 0.66, 0.68];
  } else {
    const src = carData(info.id);
    if (!src) return null;
    const data = window.carDecode(src.bin, src.meta),
      carLamps = [];
    o = makeRig(data, otherMats(data, carLamps));
    o.lamps = carLamps;
    o.head = data.head;
  }
  o.info = info;
  o.engine = buildEngine(info.motor);
  o.engine.eng.position.set(info.motor.at[0], info.motor.at[1], 0);
  body.add(o.engine.eng);
  return o;
}
const garages = [...document.querySelectorAll('.garage')];
garages.forEach(g =>
  INFO.forEach((info, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = info.tab;
    b.onclick = () => choose(i);
    g.appendChild(b);
    /* pointing at a name starts its download a moment early */
    if (i)
      for (const ev of ['pointerenter', 'focus', 'touchstart'])
        b.addEventListener(
          ev,
          () => {
            if (window.SPLIT) fetchCar(info.id).catch(() => {});
          },
          { passive: true }
        );
  })
);
const dimEls = [0, 1, 2].map(() => {
  const l = document.createElement('div'),
    s = document.createElement('div');
  l.className = 'dimline';
  s.className = 'dimtxt';
  $('#dims').append(l, s);
  return [l, s];
});
let dims = [],
  orderEls = [];
function choose(i) {
  wanted = i;
  let next = built[i];
  if (!next && window.SPLIT && i > 0 && !carData(INFO[i].id)) {
    busy(i, true);
    fetchCar(INFO[i].id).then(
      () => {
        busy(i, false);
        if (wanted === i) choose(i);
      },
      e => {
        console.error(e);
        busy(i, false);
        for (const b of carButtons(i)) b.title = 'Could not load this car. Check your connection and press again.';
      }
    );
    return;
  }
  if (!next) {
    try {
      next = buildCar(i);
    } catch (e) {
      console.error(e);
      return;
    }
    if (!next) {
      if (!ready) addEventListener('load', () => choose(i), { once: true });
      return;
    }
    built[i] = next;
  }
  if (cur) {
    cur.rig.visible = false;
    cur.engine.eng.visible = false;
    for (const g of cur.ghosts) g.visible = false;
  }
  cur = next;
  at = i;
  cur.rig.visible = true;
  const d = cur.info,
    h = cur.head;
  for (const { f, side } of flares) {
    f.visible = !!h;
    if (h) f.position.set(h[0], h[1], side * Math.abs(h[2]));
  }
  document.querySelectorAll('.cn').forEach(e => (e.textContent = d.name));
  $('header b').innerHTML = `${d.tab} <em>fan project</em>`;
  document.title = `${d.tab} - Car Garage`;
  canvas.setAttribute('aria-label', `Three dimensional ${d.brand} ${d.name} in a dark studio`);
  $('#stanceh').textContent = SIG[i].head;
  $('#stancep').textContent = SIG[i].text;
  TINTC.setHex(SIG[i].tint);
  $('#topv').textContent = d.top;
  $('#engh').textContent = d.heading;
  $('#engb').textContent = d.blurb;
  const ord = $('#order');
  ord.textContent = '';
  orderEls = d.motor.order.map(n => {
    const b = document.createElement('b');
    b.textContent = n;
    ord.appendChild(b);
    return b;
  });
  ord.setAttribute('aria-label', 'Firing order ' + d.motor.order.join(' '));
  const fmt = n => n.toLocaleString('en-US') + ' mm';
  $('#figs').innerHTML = [['power', d.power], d.sprint, ['wheelbase', fmt(d.wb)], ['height', d.height]]
    .map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`)
    .join('');
  const L = (d.len * MM) / 2,
    Wd = (d.wid * MM) / 2,
    B = (d.wb * MM) / 2;
  dims = [
    [[-L, 0, Wd + 0.48], [L, 0, Wd + 0.48], fmt(d.len) + ' long'],
    [[L + 0.45, 0, -Wd - 0.09], [L + 0.45, 0, Wd + 0.09], fmt(d.wid) + ' wide'],
    [[-B - 0.03, 0, -Wd - 0.48], [B - 0.03, 0, -Wd - 0.48], fmt(d.wb) + ' wheelbase']
  ].map(([a, b, t], k) => {
    const [l, s] = dimEls[k];
    s.textContent = t;
    return [new T.Vector3(...a), new T.Vector3(...b), l, s];
  });
  const c = d.credit,
    link = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  garages.forEach(g => [...g.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i)));
  try {
    localStorage.setItem('car', i);
  } catch (e) {}
  ord.style.setProperty('--cols', d.motor.order.length > 8 ? 6 : d.motor.order.length);
  if (ready) {
    [...$('#line').children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    words[0].textContent = d.tab;
    words[1].textContent = SIG[i].word;
    gearShown = -1;
  }
  if (sfx) sfx.use(d.id, d.motor);
  if (ready) {
    pick(d.paint);
    kick = 0.8;
    if (running) rpm = Math.max(rpm, 3200);
  }
}
