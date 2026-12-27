/* ---------- paint ---------- */
const PAINTS = [
  ['Red', 0xc4101c, '#c4101c'],
  ['Silver', 0xc9ced6, '#c9ced6'],
  ['Yellow', 0xf2b900, '#f2b900'],
  ['Blue', 0x123bb8, '#123bb8'],
  ['Black', 0x0c0d10, '#14161a']
];
const sws = $('.sw');
function pick(i) {
  const d = PAINTS[i];
  paint.color.setHex(d[1]);
  $('#pname').textContent = d[0];
  [...sws.children].forEach((c, k) => c.setAttribute('aria-pressed', k === i));
  try {
    localStorage.setItem('paint', i);
  } catch (e) {}
}
PAINTS.forEach((d, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.style.setProperty('--c', d[2]);
  b.setAttribute('aria-label', d[0] + ' paint');
  b.onclick = () => pick(i);
  sws.appendChild(b);
});
let first = 0;
try {
  first = +localStorage.getItem('paint') || 0;
} catch (e) {}

let running = false,
  holding = false,
  charge = 0,
  rpm = 0,
  kick = 0,
  ac,
  sfx,
  muted = false;
