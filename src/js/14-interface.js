/* ---------- navbar: the chapters are gears ---------- */
const GEARS = ['N', '1', '2', '3', '4', '5', '6'],
  SPOT = [
    [150, 115],
    [50, 40],
    [50, 190],
    [150, 40],
    [150, 190],
    [250, 40],
    [250, 190]
  ];
const SLOTS = 'M50 40V190M150 40V190M250 40V190M50 115H250';
const shiftB = $('#shift'),
  gate = $('#gate'),
  knob = $('#knob'),
  leds = $('#leds');
const goTo = i =>
  scrollTo({
    top: i ? lerp(anchors[i][0], anchors[i][1], i === 2 || i === 3 ? 0.05 : 0.3) : 0,
    behavior: reduce ? 'auto' : 'smooth'
  });
gate.querySelector('svg').innerHTML = `<path class="rim" d="${SLOTS}"/><path class="slot" d="${SLOTS}"/>`;
const gearB = sections.map((s, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'gear' + (SPOT[i][1] > 115 ? ' low' : '');
  b.style.left = SPOT[i][0] / 3 + '%';
  b.style.top = SPOT[i][1] / 2.3 + '%';
  b.innerHTML = `<i>${GEARS[i]}</i><small>${s.dataset.name}</small>`;
  b.setAttribute('aria-label', `${s.dataset.name}, ${i ? 'gear ' + i : 'neutral'}`);
  b.onclick = () => {
    move(i);
    setTimeout(
      () => {
        openGate(false);
        goTo(i);
      },
      reduce ? 0 : 420
    );
  };
  gate.querySelector('.box').insertBefore(b, knob);
  return b;
});
let knobAt = 0;
function move(to) {
  const a = SPOT[knobAt],
    b = SPOT[to],
    box = gate.querySelector('.box'),
    px = p => `translate(${(p[0] / 300) * box.clientWidth}px,${(p[1] / 230) * box.clientHeight}px)`;
  /* the lever can only travel along the slots: out to the middle lane, across, then in */
  const path = [a, [a[0], 115], [b[0], 115], b].map(p => ({ transform: px(p) }));
  knob.textContent = GEARS[to];
  knob.style.transform = px(b);
  if (knobAt !== to && !reduce) knob.animate(path, { duration: 380, easing: 'ease-in-out' });
  knobAt = to;
}
function openGate(v) {
  gate.hidden = !v;
  shiftB.setAttribute('aria-expanded', v);
  if (v) {
    const i = knobAt;
    knobAt = i;
    move(i);
    gearB[i].focus({ preventScroll: true });
  }
}
shiftB.onclick = () => openGate(gate.hidden);
addEventListener('keydown', e => {
  if (e.key === 'Escape' && !gate.hidden) {
    openGate(false);
    shiftB.focus();
  }
});
addEventListener('pointerdown', e => {
  if (!gate.hidden && !gate.contains(e.target) && !shiftB.contains(e.target)) openGate(false);
});
addEventListener(
  'wheel',
  () => {
    if (!gate.hidden) openGate(false);
  },
  { passive: true }
);
for (let n = 0; n < 28; n++) {
  const l = document.createElement('i');
  l.style.setProperty('--l', n < 16 ? '#39e27a' : n < 23 ? '#ffc21a' : '#ff3b30');
  leds.appendChild(l);
}
let lit_ = -1;

/* ---------- words behind the car, headline motion ---------- */
const WORDS = ['', 'Tail', 'Flat out', 'Engine', 'On paper', 'Drive', 'Paint'];
const words = sections.map(() => {
  const b = document.createElement('b');
  $('#words').appendChild(b);
  return b;
});
function split(h) {
  h.setAttribute('aria-label', h.textContent);
  let n = 0;
  const walk = node => {
    for (const c of [...node.childNodes]) {
      if (c.nodeType === 1) {
        if (c.classList.contains('w')) c.replaceWith(c.textContent);
        else if (c.tagName !== 'BR') walk(c);
      }
    }
    node.normalize();
    for (const c of [...node.childNodes])
      if (c.nodeType === 3) {
        const f = document.createDocumentFragment();
        for (const part of c.textContent.split(/(\s+)/)) {
          if (!part) continue;
          if (!part.trim()) {
            f.append(part);
            continue;
          }
          const w = document.createElement('span');
          w.className = 'w';
          w.setAttribute('aria-hidden', 'true');
          for (const ch of part) {
            const l = document.createElement('span');
            l.className = 'l';
            l.textContent = ch;
            l.style.setProperty('--n', n++);
            w.appendChild(l);
          }
          f.appendChild(w);
        }
        c.replaceWith(f);
      }
  };
  walk(h);
}
function play(i) {
  const cap = copies[i],
    h = cap.querySelector('h1,h2');
  split(h);
  h.classList.remove('go');
  cap.classList.remove('play');
  void cap.offsetWidth;
  h.classList.add('go');
  cap.classList.add('play');
  if (sections[i].id === 'plan')
    for (const dd of cap.querySelectorAll('dd')) {
      const full = dd.dataset.v || (dd.dataset.v = dd.textContent),
        m = full.match(/^([\d,.]+)(.*)$/);
      if (!m || reduce) continue;
      const end = +m[1].replace(/,/g, ''),
        dec = (m[1].split('.')[1] || '').length,
        t0 = performance.now();
      const tick = t => {
        const q = clamp((t - t0) / 900),
          v = end * (1 - Math.pow(1 - q, 3));
        dd.textContent =
          q < 1 ? v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + m[2] : full;
        if (q < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
}
let gearShown = -1;
/* pointers pinned to the car: a dot on the part, a line that draws itself, and a label */
let mood = 0;
const tagEls = [0, 1].map(() => {
  const g = document.createElement('div');
  g.className = 'tag';
  g.innerHTML = '<i></i><s></s><b></b>';
  $('#tags').appendChild(g);
  return g;
});
const tv = new T.Vector3();
function sigTags(y, p, i) {
  const d = cur.info,
    L = (d.len * MM) / 2,
    Wd = (d.wid * MM) / 2,
    Ht = heightOf(d);
  SIG[at].tags.forEach(([x, h, z, text, from, to], k) => {
    const g = tagEls[k],
      [dot, line, label] = g.children;
    const q = i === 1 ? clamp((p - from) / 0.08) * clamp((to - p) / 0.06) : 0;
    g.style.opacity = q > 0 ? 1 : 0;
    if (q <= 0) return;
    const [sx, sy] = proj(tv.set(x * L, h * Ht, z * Wd));
    if (label.textContent !== text) label.textContent = text;
    /* the label goes up and towards the side of the screen with room; never off it */
    const w = label.offsetWidth,
      lx = clamp(sx + (k ? -1 : 1) * (tall ? 30 : 110) - w / 2, 12, W - w - 12),
      ly = clamp(sy - (tall ? 90 : 120) - k * 40, 76, H - 60);
    const ex = clamp(sx, lx + 10, lx + w - 10),
      ey = ly + label.offsetHeight,
      len = Math.hypot(ex - sx, ey - sy);
    dot.style.transform = `translate(${sx}px,${sy}px) scale(${clamp(q * 2)})`;
    line.style.transform = `translate(${sx}px,${sy}px) rotate(${Math.atan2(ey - sy, ex - sx)}rad)`;
    line.style.width = len * clamp(q * 1.4) + 'px';
    label.style.transform = `translate(${lx}px,${ly}px)`;
    label.style.opacity = clamp(q * 2 - 1);
  });
}
function ui(i, y, prog) {
  if (i !== gearShown) {
    gearShown = i;
    $('#shift i').textContent = GEARS[i];
    const s = $('#shift span');
    s.innerHTML = `<b class="in">${sections[i].dataset.name}</b>`;
    const d = $('#shift circle');
    d.setAttribute('cx', SPOT[i][0]);
    d.setAttribute('cy', SPOT[i][1]);
    gearB.forEach((b, q) => b.setAttribute('aria-current', q === i));
    if (gate.hidden) knobAt = i;
    play(i);
  }
  const total = anchors[anchors.length - 1][1],
    on = Math.round(clamp(y / total) * 28);
  if (on !== lit_) {
    lit_ = on;
    [...leds.children].forEach((l, n) => l.classList.toggle('on', n < on));
    leds.classList.toggle('limit', on >= 28 && y < total + innerHeight * 0.3);
  }
  words.forEach((w, q) => {
    const top = anchors[q][0],
      bot = anchors[q][1],
      away = Math.max(top - y, y - bot, 0),
      op = q === 3 ? 0 : clamp(1 - away / (innerHeight * 0.45));
    if (w._o !== op) {
      w._o = op;
      w.style.opacity = op;
    }
    if (op) {
      const t = clamp((y - top + innerHeight * 0.5) / (bot - top + innerHeight)),
        ww = w.offsetWidth;
      w.style.transform = `translate3d(${reduce ? (innerWidth - ww) / 2 : lerp(innerWidth * 0.45, innerWidth * 0.55 - ww, t)}px,0,0)`;
    }
  });
}
