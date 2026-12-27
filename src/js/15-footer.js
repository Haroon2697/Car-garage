/* ---------- footer ---------- */
const TINT = ['#8e0d18', '#a5120c', '#4a5262', '#8a6a00'];
$('#band').innerHTML = `<span>${INFO.map(c => c.brand + ' ' + c.name).join(' / ')} /</span>`.repeat(2);
INFO.forEach((c, n) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.style.setProperty('--c', TINT[n]);
  b.innerHTML = `<strong>${c.tab}</strong><span>${c.power}<br><small>power</small></span><span>${c.sprint[1]}<br><small>0 to 100 km/h</small></span><span>${c.top} km/h<br><small>top speed</small></span>`;
  b.onclick = () => {
    choose(n);
    scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  };
  $('#line').appendChild(b);
  if (n)
    for (const ev of ['pointerenter', 'focus', 'touchstart'])
      b.addEventListener(
        ev,
        () => {
          if (window.SPLIT) fetchCar(c.id).catch(() => {});
        },
        { passive: true }
      );
});
{
  const link = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  $('#fine').innerHTML =
    INFO.map(c => {
      const d = c.credit;
      return `<p><b>${c.brand} ${c.name}.</b> 3D model adapted from ${link(d[1], d[0])} by ${d[2]}, ${link(d[4], d[3])}. ${d[5]}</p>`;
    }).join('') +
    '<p>Unofficial fan project, not affiliated with or endorsed by any car maker. Names and marks belong to their owners.</p><p>Engine sounds are generated in your browser and the engines seen in x-ray are illustrations.</p>';
}
const mark = $('#mark');
mark.innerHTML = [...'Car garage'].map((c, n) => `<i style="--n:${n}">${c === ' ' ? '&nbsp;' : c}</i>`).join('');
new IntersectionObserver(e => mark.classList.toggle('up', e[0].isIntersecting), { threshold: 0.2 }).observe(mark);
$('#again').onclick = () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
let firstCar = 0;
try {
  firstCar = +localStorage.getItem('car') || 0;
} catch (e) {}
choose(0);
ready = true;
words.forEach((w, q) => (w.textContent = q === 1 ? SIG[at].word : WORDS[q] || cur.info.tab));
[...$('#line').children].forEach((b, k) => b.setAttribute('aria-pressed', k === 0));
pick(first % PAINTS.length);
if (firstCar > 0 && firstCar < INFO.length) choose(firstCar);
{
  const idle = window.requestIdleCallback || (f => setTimeout(f, 300));
  const warm = () => {
    const i = INFO.findIndex((c, n) => !built[n]);
    if (i < 0) return;
    if (driving || holding || Math.abs(scrollY - lastY) > 1) {
      setTimeout(warm, 800);
      return;
    }
    try {
      const o = buildCar(i);
      if (!o) return;
      built[i] = o;
      R.compile(o.rig, cam, scene);
      o.rig.visible = false;
    } catch (e) {
      console.error(e);
      return;
    }
    setTimeout(() => idle(warm), 600);
  };
  const go = () => {
    if (!window.SPLIT) setTimeout(() => idle(warm), 2500);
  };
  if (document.readyState === 'complete') go();
  else addEventListener('load', go);
}
{
  const hidden = [cur.engine.eng, ring, coneG, lapG, rush, ...cur.ghosts];
  hidden.forEach(o => (o.visible = true));
  R.compile(scene, cam);
  hidden.forEach(o => (o.visible = false));
}
requestAnimationFrame(frame);
