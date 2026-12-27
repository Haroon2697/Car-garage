/* ---------- chapters and camera ---------- */
const sections = [...document.querySelectorAll('main section')],
  copies = sections.map(s => s.querySelector('.pin'));
/* az, el, distance, target xyz, shift x, shift y */
const K = (az, el, r, x, y, z, sx = 0, sy = 0) => [az, el, r, x, y, z, sx, sy];
const path = (keys, p) => {
  const n = keys.length - 1,
    i = Math.min(n - 1, Math.floor(p * n)),
    t = smooth(clamp(p * n - i));
  return keys[i].map((v, k) => lerp(v, keys[i + 1][k], t));
};
let tall = false;
/* one moment per car: its own words, camera move, studio light and two pointers.
   tag = [x as part of half length, y as part of height, z as part of half width, label, from, to, label offset x, y] */
const SIG = [
  {
    word: 'Tail',
    tail: [0.55, 0.62],
    head: 'Engine out\nthe back.',
    text: 'The flat-six sits behind the rear wheels, so the weight presses on the tyres that drive.',
    tint: 0xff5a4a,
    wide: [
      K(2.2, 0.12, 7.4, -1, 0.7, 0, 0.14, -0.02),
      K(2.7, 0.42, 5.8, -1.7, 0.85, 0, 0.12, -0.04),
      K(3.1, 0.14, 7.2, -1.5, 0.72, 0, 0.08, -0.08)
    ],
    tall: [
      K(2.2, 0.14, 9, -0.8, 0.6, 0, 0, 0.08),
      K(2.7, 0.42, 7.6, -1.5, 0.8, 0, 0, 0.08),
      K(3.1, 0.15, 7.4, -1.6, 0.7, 0, 0, 0.08)
    ],
    tags: [
      [-0.86, 0.7, 0.0, 'Engine under this lid', 0.22, 0.72],
      [-0.98, 0.55, 0.6, 'Slim tail lights', 0.62, 1]
    ]
  },
  {
    word: 'Wing',
    tail: [0.55, 0.68],
    head: 'The wing is part\nof the body.',
    text: 'The rear wing rises out of the bodywork and runs the full width of the tail.',
    tint: 0xffa347,
    wide: [
      K(2.0, 0.04, 7.6, -1.2, 0.6, 0, 0.14, -0.02),
      K(2.55, 0.3, 6, -1.8, 0.9, 0, 0.12, -0.04),
      K(3.1, 0.12, 6.8, -1.8, 0.8, 0, 0.08, -0.08)
    ],
    tall: [
      K(2.0, 0.05, 8.4, -1, 0.55, 0, 0, 0.08),
      K(2.55, 0.32, 8, -1.7, 0.8, 0, 0, 0.08),
      K(3.1, 0.14, 7.4, -1.8, 0.75, 0, 0, 0.08)
    ],
    tags: [
      [-0.97, 1.02, 0.55, 'Fixed rear wing', 0.2, 0.75],
      [-1, 0.34, 0, 'Three exhausts in the middle', 0.68, 1]
    ]
  },
  {
    word: 'Nose',
    tail: [0.6, 0.62],
    head: 'The nose arrives\nfirst.',
    text: 'Two tall openings run from the bonnet almost down to the road, feeding air to the engine and brakes.',
    tint: 0x58b4ff,
    wide: [
      K(0.85, 0.02, 7, 1.5, 0.55, 0, 0.16, -0.02),
      K(0.12, 0.04, 6.2, 2, 0.6, 0, 0.14, -0.06),
      K(-0.55, 0.2, 6.8, 1.6, 0.6, 0, 0.14, -0.04)
    ],
    tall: [
      K(0.85, 0.04, 9, 1.2, 0.55, 0, 0, 0.08),
      K(0.12, 0.06, 7.6, 2, 0.55, 0, 0, 0.08),
      K(-0.55, 0.22, 8.6, 1.4, 0.6, 0, 0, 0.08)
    ],
    tags: [
      [1, 0.45, 0.14, 'Tall twin grille', 0.2, 0.8],
      [0.98, 0.13, -0.62, 'Front splitter', 0.5, 0.95]
    ]
  },
  {
    word: 'Rear',
    tail: [0.6, 0.62],
    head: 'Under the\ntail.',
    text: 'A deep diffuser and a set of fins take up the lower half of the back.',
    tint: 0xffd23f,
    wide: [
      K(3.14, 0.01, 6, -2, 0.55, 0, 0.1, -0.06),
      K(2.65, 0.1, 6.2, -1.9, 0.6, 0, 0.13, -0.04),
      K(2.25, 0.34, 7.6, -1.2, 0.7, 0, 0.14, -0.02)
    ],
    tall: [
      K(3.14, 0.02, 7.6, -2, 0.55, 0, 0, 0.08),
      K(2.65, 0.12, 8, -1.8, 0.6, 0, 0, 0.08),
      K(2.25, 0.36, 9.4, -1, 0.65, 0, 0, 0.08)
    ],
    tags: [
      [-0.99, 0.2, 0.4, 'Rear diffuser', 0.05, 0.6],
      [-1, 0.45, 0, 'Exhausts in the centre', 0.3, 0.72]
    ]
  }
];
const TINTC = new T.Color();
const SHOTS = [
  p => path([K(0.62, 0.045, 10, 0, 1.25, 0, 0.13, 0), K(0.95, 0.05, 9, 0, 1.05, 0, 0.13, 0)], p),
  p => {
    const c = SIG[at];
    if (!tall) return path(c.wide, p);
    const v = path(c.tall, p);
    v[2] *= lerp(1, 0.86, clamp(p * 2));
    return v;
  },
  p =>
    path(
      [
        K(1.57, 0.07, 9.5, 0, 0.6, 0, 0.04, 0.02),
        K(1.7, 0.09, 9.5, 0, 0.6, 0, 0.04, 0.02),
        K(2.75, 0.2, 9, 0, 0.7, 0, 0.08, 0),
        K(0.45, 0.1, 8.5, 0, 0.6, 0, 0.08, 0)
      ],
      p
    ),
  p =>
    path(
      [
        K(1.75, 0.2, 9.5, -0.2, 0.6, 0, 0.14, 0),
        K(1.95, 0.3, 8.2, -0.7, 0.6, 0, 0.14, 0),
        K(2.2, 0.5, tall ? 3.5 : 4.3, -1.7, 0.6, 0, 0.14, 0),
        K(1.25, 0.72, tall ? 3.5 : 4.3, -1.72, 0.6, 0, 0.14, 0)
      ],
      p
    ),
  p =>
    tall
      ? K(Math.PI, 1.553, H <= 640 ? 14 : 9.6, 0, 0, 0, 0, H <= 640 ? 0.17 : 0.12)
      : K(HP, 1.553, 12, 0, 0, 0, 0.14, 0),
  p => K(Math.PI, 0.15, 11, 0, 1.1, 0, tall ? 0 : 0.16, -0.04),
  p =>
    path([K(0.75, 0.1, 9.5, 0, 0.6, 0, 0.17, tall ? 0.31 : 0), K(0.55, 0.12, 9.5, 0, 0.6, 0, 0.17, tall ? 0.31 : 0)], p)
];
let W,
  H,
  anchors,
  reflect = true,
  scale = 1,
  pw = 0,
  ph = 0,
  pr = 0;
/* sharpness: screen density, but never more than about 2.4 million pixels, then scaled by how the machine keeps up */
const sharp = () =>
  Math.max(0.7, Math.min(devicePixelRatio || 1, 1.6, Math.sqrt(2.4e6 / (innerWidth * innerHeight))) * scale);
function size() {
  W = innerWidth;
  H = canvas.clientHeight || innerHeight;
  tall = W <= 800;
  const r = sharp();
  if (W !== pw || H !== ph || r !== pr) {
    pw = W;
    ph = H;
    pr = r;
    R.setPixelRatio(r);
    R.setSize(W, H, false);
  }
  cam.aspect = W / H;
  anchors = sections.map(s => [s.offsetTop, s.offsetTop + s.offsetHeight - innerHeight]);
}
size();
addEventListener('resize', size);
new ResizeObserver(size).observe(document.body);

$('#top').onclick = () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
