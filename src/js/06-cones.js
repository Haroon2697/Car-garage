/* ---------- cones and skid marks for the drive ---------- */
const cones = [],
  coneG = new T.Group();
world.add(coneG);
const orange = new T.MeshStandardMaterial({ color: 0xff5a12, roughness: 0.5, emissive: 0x5a1800 }),
  white = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, emissive: 0x333333 });
for (let q = 0; q < 30; q++) {
  const c = new T.Group();
  mesh(new T.ConeGeometry(0.24, 0.8, 16), orange, 0, 0.42, 0, c);
  mesh(new T.CylinderGeometry(0.105, 0.14, 0.14, 16), white, 0, 0.38, 0, c);
  mesh(new T.BoxGeometry(0.56, 0.05, 0.56), orange, 0, 0.025, 0, c);
  coneG.add(c);
  cones.push(c);
}
function placeCones() {
  cones.forEach((c, q) => {
    let x, z;
    if (q < 12) {
      x = 7 + q * 2.3;
      z = (q % 2 ? 1 : -1) * 1.7;
    } else {
      const a = ((q - 12) / 18) * TAU;
      x = Math.cos(a) * 17;
      z = Math.sin(a) * 17;
    }
    c.position.set(x, 0, z);
    c.rotation.set(0, 0, 0);
    c.userData = { v: new T.Vector3(), spin: new T.Vector3(), hit: false };
  });
  hits = 0;
  $('#cones').textContent = '0 of 30 cones';
}
let hits = 0;
placeCones();
const SK = 700,
  skid = new T.InstancedMesh(
    new T.PlaneGeometry(0.34, 0.22).rotateX(-HP),
    new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false }),
    SK
  ),
  dummy = new T.Object3D();
let skidN = 0;
skid.count = 0;
skid.frustumCulled = false;
world.add(skid);
