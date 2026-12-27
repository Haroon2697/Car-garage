/* Loader for the website: fetches the big files while counting bytes, then runs them in order. */
(() => {
  const FILES = FILE_TABLE;
  const boot = document.getElementById('boot'),
    fill = boot.firstChild,
    label = document.getElementById('start').lastChild;
  const run = code => {
    const s = document.createElement('script');
    s.textContent = code;
    document.body.appendChild(s);
  };
  const tag = url =>
    new Promise((ok, no) => {
      const s = document.createElement('script');
      s.src = url;
      s.onload = ok;
      s.onerror = () => {
        s.remove();
        no(new Error(url + ' did not load'));
      };
      document.body.appendChild(s);
    });
  async function text(name, onp) {
    const [url, size] = FILES[name],
      r = await fetch(url);
    if (!r.ok) throw new Error(url + ' answered ' + r.status);
    if (!r.body) {
      const t = await r.text();
      onp(size);
      return t;
    }
    const reader = r.body.getReader(),
      dec = new TextDecoder();
    let out = '',
      got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      got += value.length;
      out += dec.decode(value, { stream: true });
      onp(Math.min(got, size));
    }
    return out + dec.decode();
  }
  window.BOOT = {
    car: async (name, onp) => {
      try {
        const code = await text(name, n => onp(n / FILES[name][1]));
        run(code);
      } catch (e) {
        await tag(FILES[name][0]);
      }
    }
  };
  function progress(p) {
    const n = Math.round(p * 100);
    fill.style.transform = `scaleX(${p})`;
    boot.setAttribute('aria-valuenow', n);
    label.textContent = `Loading ${n}%`;
  }
  (async () => {
    const first = ['three', '911'],
      total = first.reduce((a, k) => a + FILES[k][1], 0),
      have = {};
    progress(0);
    try {
      let code;
      /* opened straight from a folder, fetch is refused: plain script tags work there, without a percentage */
      try {
        code = await Promise.all(
          first.map(k =>
            text(k, n => {
              have[k] = n;
              progress(Object.values(have).reduce((a, b) => a + b, 0) / total);
            })
          )
        );
      } catch (e) {
        if (location.protocol !== 'file:') throw e;
      }
      if (code) code.forEach(run);
      else for (const k of first) await tag(FILES[k][0]);
      boot.classList.add('done');
      label.textContent = 'Loading';
      run(document.getElementById('app').textContent);
    } catch (e) {
      console.error(e);
      boot.classList.add('done');
      label.textContent = 'Not loaded';
      document.querySelector('#ignite p').textContent =
        'The car did not download. Check your connection and reload the page.';
    }
  })();
})();
