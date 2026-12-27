/* the car travels inside the page (nothing is fetched), so it also opens from a file or a locked-down preview */
window.carDecode = (b64, CARMETA) => {
  const bin = atob(b64),
    gz = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) gz[i] = bin.charCodeAt(i);
  const z = fflate.gunzipSync(gz);
  let at = 0;
  /* undo the packing into one buffer laid out as the renderer wants it */
  let size = 0;
  for (const m of CARMETA.meshes) {
    size += (m.nv * 6 + 3) & ~3;
    size += (m.nv * 3 + 3) & ~3;
    size += (m.ni * m.w + 3) & ~3;
    if (m.u) size += m.nv * 8;
  }
  const buf = new ArrayBuffer(size);
  let off = 0;
  const place = n => {
    const o = off;
    off += (n + 3) & ~3;
    return o;
  };
  const wide = n => {
    const a = new Uint16Array(n);
    for (let i = 0; i < n; i++) a[i] = z[at + i] | (z[at + n + i] << 8);
    at += n * 2;
    return a;
  };
  for (const m of CARMETA.meshes) {
    const { nv, ni } = m;
    m.p = place(nv * 6);
    const p = new Int16Array(buf, m.p, nv * 3),
      zp = wide(nv * 3);
    for (let c = 0; c < 3; c++) {
      let v = 0;
      for (let i = 0; i < nv; i++) {
        const d = zp[c * nv + i];
        v = ((v + ((d >>> 1) ^ -(d & 1))) << 16) >> 16;
        p[i * 3 + c] = v;
      }
    }
    m.n = place(nv * 3);
    const q = new Int8Array(buf, m.n, nv * 3);
    for (let c = 0; c < 3; c++) {
      let v = 0;
      for (let i = 0; i < nv; i++) {
        v = (v + z[at++]) & 255;
        q[i * 3 + c] = v;
      }
    }
    m.i = place(ni * m.w);
    const ix = m.w === 2 ? new Uint16Array(buf, m.i, ni) : new Uint32Array(buf, m.i, ni),
      d = wide(ni);
    for (let i = 0, hi = 0; i < ni; i++) {
      const v = hi - d[i];
      ix[i] = v;
      if (v >= hi) hi = v + 1;
    }
    if (m.u) {
      m.u = place(nv * 8);
      const b = new Uint8Array(buf, m.u, nv * 8),
        n = nv * 2;
      for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) b[i * 4 + k] = z[at + k * n + i];
      at += n * 4;
    } else delete m.u;
  }
  return Object.assign({}, CARMETA, { buf });
};
