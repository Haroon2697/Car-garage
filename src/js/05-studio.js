/* ---------- ground: road, arena or grid, fading into the horizon ---------- */
const col = h => new T.Color(h);
const floorU = {
  uGrid: { value: 0 },
  uRef: { value: 0.8 },
  uRoad: { value: 0 },
  uDist: { value: 0 },
  uGround: { value: col(0x0c0e13) },
  uTar: { value: col(0x07080a) },
  uFog: { value: col(0x1a2030) },
  uMark: { value: 1 }
};
const floor = new T.Mesh(
  new T.PlaneGeometry(400, 400),
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: floorU,
    vertexShader: `varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: `uniform float uGrid,uRef,uRoad,uDist,uMark;uniform vec3 uGround,uTar,uFog;varying vec3 w;
 float line(float s){vec2 p=w.xz/s;vec2 g=abs(fract(p-.5)-.5)/fwidth(p);return 1.-min(min(g.x,g.y),1.);}
 float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
 float band(float v,float half_){float f=fwidth(v);return 1.-smoothstep(half_-f,half_+f,abs(v));}
 void main(){float d=length(w.xz),x=w.x+uDist;
 float arena=1.-smoothstep(31.,31.3,d),road=band(w.z,6.);
 float tar=mix(arena,road,uRoad);
 float grain=hash(floor(vec2(mix(w.x,x,uRoad),w.z)*14.))-.5;
 float near=1.-smoothstep(8.,30.,d);
 vec3 c=mix(uGround,uTar,tar*.6)*(1.+grain*.12*near);
 float edge=band(d-30.,.09)*(1.-uRoad);
 float lanes=(band(abs(w.z)-5.5,.07)+band(abs(w.z)-2.4,.05)*step(.5,fract(x/4.)))*uRoad;
 c=mix(c,vec3(.8),clamp(edge+lanes,0.,1.)*uMark);
 float g=max(line(1.)*.22,line(5.)*.55)*uGrid*(1.-smoothstep(12.,48.,d));
 c=mix(c,vec3(.62,.75,1.),g);
 float fog=smoothstep(40.,150.,d);
 c=mix(c,uFog*.45,smoothstep(8.,34.,d)*.55);
 float A=max(uRef,max(clamp(lanes,0.,1.)*(1.-smoothstep(26.,55.,abs(w.x))),edge*uMark*.8));
 gl_FragColor=vec4(c,max(A,g));
 #include <colorspace_fragment>
 }`
  })
);
floor.rotation.x = -HP;
scene.add(floor);
const shadow = new T.Mesh(
  new T.PlaneGeometry(6.4, 3),
  new T.MeshBasicMaterial({
    map: radial(
      [
        [0, 'rgba(0,0,0,.9)'],
        [0.55, 'rgba(0,0,0,.65)'],
        [1, 'rgba(0,0,0,0)']
      ],
      256
    ),
    transparent: true,
    depthWrite: false
  })
);
shadow.rotation.x = -HP;
shadow.position.y = 0.004;
scene.add(shadow);
const spill = (rgb, w, h) =>
  new T.Mesh(
    new T.PlaneGeometry(w, h).rotateX(-HP),
    new T.MeshBasicMaterial({
      map: radial(
        [
          [0, `rgba(${rgb},.85)`],
          [0.45, `rgba(${rgb},.3)`],
          [1, `rgba(${rgb},0)`]
        ],
        256
      ),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      opacity: 0
    })
  );
const beams = [-1, 1].map(() => spill('190,212,255', 4.6, 1.7)),
  wash = spill('255,30,16', 2.6, 3),
  throws = new T.Group();
beams.forEach(b => {
  b.position.y = 0.008;
  throws.add(b);
});
wash.position.y = 0.007;
throws.add(wash);
scene.add(throws);
const glow = new T.SpriteMaterial({
  map: radial([
    [0, 'rgba(255,190,170,1)'],
    [0.18, 'rgba(255,40,20,.55)'],
    [1, 'rgba(255,20,10,0)']
  ]),
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  opacity: 0
});
const tails = [-1, 1].map(() => {
  const g = new T.Sprite(glow);
  g.scale.setScalar(0.55);
  body.add(g);
  return g;
});

/* ---------- one studio: a honeycomb of light tubes, softboxes, standing lamps ---------- */
scene.fog = new T.Fog(0x0a0d14, 45, 110);
const hemi = new T.HemisphereLight(0x9fb2ff, 0x14100c, 0.35);
scene.add(hemi);
const studio = new T.Group();
world.add(studio);
/* lamps come on group by group when the page opens */
const lamps = [];
const lamp = (color, group, o = {}) => {
  const m = new T.MeshBasicMaterial({ color: 0x000000, fog: false, ...o });
  lamps.push({ m, c: new T.Color(color), group });
  return m;
};
/* honeycomb ceiling: one instanced bar, three edges per cell */
{
  const Rr = 1.55,
    H_ = 5.4,
    edges = [];
  for (let q = -6; q <= 6; q++)
    for (let p = -5; p <= 5; p++) {
      const cx = q * 1.5 * Rr,
        cz = (p + (q & 1) * 0.5) * Math.sqrt(3) * Rr;
      if (Math.hypot(cx / 1.35, cz) > 11) continue;
      for (let e = 0; e < 6; e++) {
        const a = (e * Math.PI) / 3,
          b = a + Math.PI / 3,
          x = cx + ((Math.cos(a) + Math.cos(b)) * Rr) / 2,
          z = cz + ((Math.sin(a) + Math.sin(b)) * Rr) / 2,
          k = Math.round(x * 10) + '_' + Math.round(z * 10);
        if (!edges.some(v => v[3] === k)) edges.push([x, z, -(a + b) / 2 - Math.PI / 2, k]);
      }
    }
  const hex = new T.InstancedMesh(new T.BoxGeometry(Rr * 0.93, 0.045, 0.075), lamp(0xdfe8ff, 0), edges.length),
    d = new T.Object3D();
  edges.forEach(([x, z, ry], n) => {
    d.position.set(x, H_, z);
    d.rotation.set(0, ry, 0);
    d.updateMatrix();
    hex.setMatrixAt(n, d.matrix);
  });
  hex.frustumCulled = false;
  hex.name = 'ceil';
  studio.add(hex);
}
/* standing tube lamps round the walls, in cool and warm */
const ceil = studio.getObjectByName('ceil');
const columns = new T.Group();
studio.add(columns);
{
  const tube = new T.BoxGeometry(0.11, 5.2, 0.11),
    cool = lamp(0x9fbcff, 1),
    warm = lamp(0xffb489, 2);
  for (let q = 0; q < 22; q++) {
    const a = (q / 22) * TAU + 0.14,
      o = new T.Mesh(tube, q % 4 < 2 ? cool : warm);
    o.position.set(Math.cos(a) * 19, 2.6, Math.sin(a) * 19);
    columns.add(o);
  }
}
/* two tall softboxes with frames */
for (const [a, c] of [
  [2.5, 0xdfe8ff],
  [5.3, 0xfff0e2]
]) {
  const g = new T.Group(),
    m = new T.Mesh(
      new T.PlaneGeometry(2.6, 4.2),
      lamp(c, 1, {
        side: T.DoubleSide,
        map: radial(
          [
            [0, '#ffffff'],
            [0.55, '#e4e4e4'],
            [1, '#5c5c5c']
          ],
          128
        )
      })
    );
  m.position.y = 2.9;
  g.add(m);
  const fr = new T.MeshStandardMaterial({ color: 0x0b0d12, metalness: 0.6, roughness: 0.5 });
  for (const [w, h, x, y] of [
    [2.8, 0.1, 0, 5.05],
    [2.8, 0.1, 0, 0.75],
    [0.1, 4.4, -1.35, 2.9],
    [0.1, 4.4, 1.35, 2.9],
    [0.12, 0.8, 0, 0.4],
    [1.6, 0.08, 0, 0.05]
  ]) {
    const b = new T.Mesh(new T.BoxGeometry(w, h, 0.14), fr);
    b.position.set(x, y, 0);
    g.add(b);
  }
  g.position.set(Math.cos(a) * 13.5, 0, Math.sin(a) * 13.5);
  g.lookAt(0, 0, 0);
  studio.add(g);
}
/* a ring of light set into the floor around the car */
const turn = new T.Mesh(
  new T.RingGeometry(3.45, 3.52, 128),
  lamp(0xbcd0ff, 3, { side: T.DoubleSide, transparent: true, opacity: 0.85 })
);
turn.rotation.x = -HP;
turn.position.y = 0.006;
world.add(turn);
/* overhead bars that rush past on the rolling road */
const rush = new T.Group();
world.add(rush);
const rushM = new T.MeshBasicMaterial({ color: 0xcfe0ff, transparent: true, opacity: 0, fog: false });
for (let q = 0; q < 10; q++) {
  const g = new T.Group(),
    top_ = new T.Mesh(new T.BoxGeometry(0.14, 0.06, 9), rushM);
  top_.position.y = 4.3;
  g.add(top_);
  for (const z of [-4.6, 4.6]) {
    const b = new T.Mesh(new T.BoxGeometry(0.09, 3, 0.09), rushM);
    b.position.set(0, 1.5, z);
    g.add(b);
  }
  rush.add(g);
}

/* the car reflects the same lamps that are in the room */
{
  const sc = new T.Scene();
  sc.background = new T.Color(0x0b0e15);
  const copy = studio.clone(true);
  sc.add(copy);
  copy.traverse(o => {
    if (o.isMesh && o.material.isMeshBasicMaterial) {
      const l = lamps.find(l => l.m === o.material);
      o.material = new T.MeshBasicMaterial({
        color: l.c.clone().multiplyScalar(l.group === 0 ? 3.4 : 2.4),
        side: T.DoubleSide
      });
    }
  });
  const bar = (w, h, x, y, z, i, c = 0xffffff) => {
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })
    );
    m.position.set(x, y, z);
    m.lookAt(0, 1, 0);
    sc.add(m);
  };
  bar(14, 3, 0, 8, 0, 1.6);
  bar(16, 0.22, 0, 4.2, -10, 3.2);
  bar(16, 0.16, 0, 3.4, 10, 2.6);
  bar(20, 1, 0, 2.4, -11, 2);
  bar(20, 0.6, 0, 1.7, 11, 1.4);
  const pm = new T.PMREMGenerator(R);
  scene.environment = pm.fromScene(sc, 0.015, 0.1, 100, {}).texture;
  pm.dispose();
}
