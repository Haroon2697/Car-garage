/* ---------- car ---------- */
const mats = [],
  M = (o, C = T.MeshStandardMaterial) => {
    const m = new C({ side: T.DoubleSide, ...o });
    mats.push(m);
    return m;
  };
const paint = M(
  { color: 0xc4101c, metalness: 0.5, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.03 },
  T.MeshPhysicalMaterial
);
let dim = 1;
const sweep = { uDist: { value: 0 }, uAmt: { value: 0 } };
paint.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, sweep);
  sh.vertexShader =
    'varying vec3 vW;varying vec3 vWN;\n' +
    sh.vertexShader.replace(
      '#include <fog_vertex>',
      '#include <fog_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;vWN=normalize(mat3(modelMatrix)*objectNormal);'
    );
  sh.fragmentShader =
    'varying vec3 vW;varying vec3 vWN;uniform float uDist,uAmt;\n' +
    sh.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\nfloat bx=abs(fract((vW.x+uDist+vW.z*.25)/3.)-.5);totalEmissiveRadiance+=vec3(.75,.85,1.)*smoothstep(.075,.0,bx)*uAmt*smoothstep(.05,.9,abs(vWN.y))*.9;'
    );
};
const loader = new T.TextureLoader(),
  tx = u => {
    const t = loader.load(u);
    t.colorSpace = T.SRGBColorSpace;
    t.flipY = false;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  };
const MAT = {
  paint,
  window: M({ color: 0x0b1016, metalness: 0.7, roughness: 0.05, transparent: true, opacity: 0.9 }),
  glass: M({ color: 0xaebccb, metalness: 0.6, roughness: 0.05, transparent: true, opacity: 0.3, depthWrite: false }),
  lights: M({
    color: 0xffffff,
    metalness: 0.8,
    roughness: 0.05,
    transparent: true,
    opacity: 0.45,
    emissive: 0xdfeaff,
    emissiveIntensity: 0,
    depthWrite: false
  }),
  tex_shiny: M({
    map: tx(CAR.tex),
    metalness: 0.3,
    roughness: 0.3,
    emissive: 0xffffff,
    emissiveMap: tx(CAR.emis),
    emissiveIntensity: 0.3
  }),
  silver: M({ color: 0xc4c9d1, metalness: 1, roughness: 0.22 }),
  plastic: M({ color: 0x0b0c0e, metalness: 0.3, roughness: 0.5 }),
  full_black: M({ color: 0x050506, metalness: 0.2, roughness: 0.8 }),
  rubber: M({ color: 0x0c0c0e, roughness: 0.85 }),
  'Material.001': M({ color: 0xffb400, metalness: 0.3, roughness: 0.4 })
};
/* by default a see-through surface fades its own reflections along with its tint; real glass does not */
const shine = m => {
  m.blending = T.CustomBlending;
  m.blendSrc = T.OneFactor;
  m.blendDst = T.OneMinusSrcAlphaFactor;
  m.depthWrite = false;
  m.envMapIntensity = 1.25;
  return m;
};
shine(MAT.window);
shine(MAT.glass);
shine(MAT.lights);
MAT.silver.envMapIntensity = 1.2;
paint.envMapIntensity = 1.15;
const scanB = new T.Plane(new T.Vector3(-1, 0, 0), -2.8);
const ghost = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  clipping: true,
  side: T.DoubleSide,
  clippingPlanes: [scanB],
  vertexShader: `#include <clipping_planes_pars_vertex>
 varying vec3 n,v;void main(){
 #include <begin_vertex>
 #include <project_vertex>
 #include <clipping_planes_vertex>
 n=normalize(normalMatrix*normal);v=-mvPosition.xyz;}`,
  fragmentShader: `#include <clipping_planes_pars_fragment>
 varying vec3 n,v;void main(){
 #include <clipping_planes_fragment>
 float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.5);gl_FragColor=vec4(.3,.6,1.,f*.2+.006);}`
});
const car = new T.Group(),
  body = new T.Group();
world.add(car);
car.add(body);
const scanA = new T.Plane(new T.Vector3(1, 0, 0), 2.8);
function makeRig(data, matFor) {
  const rig = new T.Group();
  rig.position.y = -data.floor;
  body.add(rig);
  const layers = {};
  for (const n of ['glass', 'body', 'lights', 'trim', 'bumpers', 'under']) {
    layers[n] = new T.Group();
    rig.add(layers[n]);
  }
  const wheels = [],
    front = [],
    ghosts = [],
    solids = new Set(),
    own = new Map();
  for (const n in data.centres) {
    const c = data.centres[n],
      g = new T.Group(),
      w = new T.Group();
    g.position.set(...c);
    g.add(w);
    rig.add(g);
    wheels.push(w);
    if (n[5] === 'F') front.push(g);
    layers[n] = w;
    w.userData = { c, fix: g };
  }
  const bin = data.buf;
  for (const m of data.meshes) {
    const g = new T.BufferGeometry(),
      q = new Int16Array(bin, m.p, m.nv * 3),
      pos = new Float32Array(m.nv * 3);
    const wheel = m.layer.startsWith('wheel'),
      holder = layers[m.layer],
      c = wheel ? holder.userData.c : [0, 0, 0];
    let mat = matFor(m);
    const still = wheel && (data.mats ? data.mats[m.mat].fix : m.mat === 'Material.001'),
      parent = still ? holder.userData.fix : holder; /* calipers do not spin */
    for (let i = 0; i < pos.length; i++) pos[i] = (q[i] * 3) / 32767 - c[i % 3];
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.BufferAttribute(new Int8Array(bin, m.n, m.nv * 3), 3, true));
    if (m.u !== undefined) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(bin, m.u, m.nv * 2), 2));
    g.setIndex(new T.BufferAttribute(new (m.w === 2 ? Uint16Array : Uint32Array)(bin, m.i, m.ni), 1));
    if (wheel) {
      if (!own.has(mat)) own.set(mat, mat.clone());
      mat = own.get(mat);
    } else solids.add(mat); /* wheels are never cut by the scan */
    parent.add(new T.Mesh(g, mat));
    if (data.mats && data.mats[m.mat].inside) parent.children[parent.children.length - 1].layers.set(1);
    if (!wheel) {
      const gm = new T.Mesh(g, ghost);
      gm.layers.set(1);
      gm.visible = false;
      parent.add(gm);
      ghosts.push(gm);
    }
  }
  for (const m of solids) m.clippingPlanes = [scanA];
  return { rig, wheels, front, ghosts, floor: data.floor };
}
/* materials for the cars that came without the 911's set */
function otherMats(data, carLamps) {
  const list = data.mats.map(d => {
    if (d.role === 'paint') {
      return paint;
    }
    if (d.role === 'accent') return M({ color: 0xffc400, metalness: 0.5, roughness: 0.3 });
    if (d.role === 'glass')
      return shine(M({ color: 0x070b10, metalness: 0.5, roughness: 0.03, transparent: true, opacity: 0.55 }));
    if (d.role === 'front' || d.role === 'rear') {
      const m = M(
        {
          color: d.role === 'front' ? 0xdfe6f2 : 0x6a0508,
          metalness: d.role === 'front' ? 0.9 : 0.3,
          roughness: 0.08,
          clearcoat: 1,
          clearcoatRoughness: 0.02,
          emissive: d.role === 'front' ? 0xdfeaff : 0xff1208,
          emissiveIntensity: 0
        },
        T.MeshPhysicalMaterial
      );
      carLamps.push({ m, rear: d.role === 'rear' });
      return m;
    }
    const c = new T.Color().setRGB(...d.c);
    if (d.inside) c.multiplyScalar(0.6);
    if (!d.inside) {
      const n = d.name;
      if (/tire|tyre|pneu|gomm|rubber/i.test(n))
        return M({ color: 0x0a0a0b, metalness: 0, roughness: 0.88, envMapIntensity: 0.35 });
      if (/carbon|crbn/i.test(n))
        return M(
          { color: 0x15171b, metalness: 0.35, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.06 },
          T.MeshPhysicalMaterial
        );
      if (/chrome/i.test(n) && c.r > 0.2) return M({ color: c, metalness: 1, roughness: 0.08, envMapIntensity: 1.3 });
      if (/rim|jante|wheel/i.test(n)) return M({ color: c, metalness: 0.95, roughness: 0.24, envMapIntensity: 1.2 });
    }
    return M({ color: c, metalness: d.mt, roughness: d.rg });
  });
  return m => list[m.mat];
}

const radial = (stops, size = 128) => {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d'),
    r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [a, b] of stops) r.addColorStop(a, b);
  g.fillStyle = r;
  g.fillRect(0, 0, size, size);
  return new T.CanvasTexture(c);
};
const flare = new T.SpriteMaterial({
  map: radial([
    [0, '#fff'],
    [0.2, 'rgba(215,230,255,.5)'],
    [1, 'rgba(150,190,255,0)']
  ]),
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  opacity: 0
});
const flares = [-1, 1].map(side => {
  const f = new T.Sprite(flare);
  f.scale.setScalar(0.5);
  body.add(f);
  return { f, side };
});
