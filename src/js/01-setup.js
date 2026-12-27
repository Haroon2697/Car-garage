/* Shared helpers, the renderer, the first car and the scene. All files here are joined, in order, into one script. */
if (!window.THREE) {
  document.querySelector('#ignite p').textContent =
    'The 3D engine did not load. Check your internet connection and reload the page.';
  document.querySelector('#start').lastChild.textContent = 'Not loaded';
  return;
}
const T = THREE,
  $ = s => document.querySelector(s),
  TAU = Math.PI * 2,
  /* the cars are drawn at this many scene units to the millimetre */
  MM = 0.0010465,
  heightOf = car => parseInt(car.height.replace(',', ''), 10) * MM,
  HP = Math.PI / 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  lerp = (a, b, t) => a + (b - a) * t,
  smooth = t => t * t * (3 - 2 * t);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = $('#gl');
let R;
try {
  R = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch (e) {
  $('#ignite p').textContent = 'This page needs WebGL to show the car.';
  return;
}
R.toneMapping = T.ACESFilmicToneMapping;
R.autoClear = false;
R.localClippingEnabled = true;
R.setClearColor(0, 0);
await new Promise(r => setTimeout(r, 30));
let CAR;
try {
  CAR = window.carDecode(CARB64, CARMETA);
} catch (e) {
  console.error(e);
  $('#ignite p').textContent = 'The car could not be opened (' + e.message + '). Please reload the page.';
  $('#start').lastChild.textContent = 'Not loaded';
  return;
}
$('#start').lastChild.textContent = 'Hold to start';
const scene = new T.Scene(),
  world = new T.Group(),
  cam = new T.PerspectiveCamera(38, 1, 0.3, 500);
scene.add(world);

const key = new T.DirectionalLight(0xffffff, 1.2);
key.position.set(5, 8, 6);
scene.add(key);
const rim = new T.DirectionalLight(0x6f9bff, 1.4);
rim.position.set(-6, 4, -7);
scene.add(rim);
