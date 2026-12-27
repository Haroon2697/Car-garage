/* ---------- the engine seen in x-ray (an illustration), built to each car's layout ---------- */
const E=(o)=>new T.MeshStandardMaterial({clippingPlanes:[scanB],...o});
const alu=E({color:0xb8c0cc,metalness:.9,roughness:.35}),dark=E({color:0x3a404b,metalness:.8,roughness:.4}),
 barrel=E({color:0x9fb4d8,metalness:.6,roughness:.2,transparent:true,opacity:.2,depthWrite:false}),brass=E({color:0xd8a04a,metalness:1,roughness:.3});
const mesh=(g,m,x=0,y=0,z=0,p)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o};
const cyl=(r,h,n=20,open=false)=>new T.CylinderGeometry(r,r,h,n,1,open);
function buildEngine(spec){
  const eng=new T.Group(),banks=spec.banks,per=spec.order.length/banks,gap=Math.min(.25,.9/per),r=gap*.43,pistons=[],heads=[];
  const len=gap*per;
  mesh(new T.BoxGeometry(len+.04,.22,.26),dark,0,0,0,eng);
  for(let b=0;b<banks;b++){
    /* local +z is the way this bank's cylinders point */
    const bank=new T.Group(),half=spec.angle/2*Math.PI/180;bank.rotation.x=banks===1?-HP:spec.angle===180?b*Math.PI:-HP+(b?-half:half);eng.add(bank);
    for(let q=0;q<per;q++){const x=(per-1)/2*gap-q*gap,n=b*per+q+1;
      mesh(cyl(r,.34,24,true),barrel,x,0,.34,bank).rotation.x=HP;
      for(let f=0;f<5;f++)mesh(new T.TorusGeometry(r*1.04,.006,6,28),alu,x,0,.22+f*.065,bank);
      const head=E({color:0x6a7280,metalness:.8,roughness:.35,emissive:0xff6a00,emissiveIntensity:0});
      mesh(new T.BoxGeometry(r*1.95,r*2.2,.09),head,x,0,.555,bank);
      const p=mesh(cyl(r*.88,.09),alu,x,0,0,bank);p.rotation.x=HP;const rod=mesh(new T.BoxGeometry(.035,.035,1),brass,x,0,0,bank);
      pistons.push({p,rod,phase:(spec.order.indexOf(n)%per)*TAU/per});heads.push({m:head,n});
      const side=b?-1:1,V=(a,c,d)=>new T.Vector3(a,c,d);
      mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(x,side*.12,.52),V(x,side*.27,.36),V(x,side*.27,.1)]),16,.032,10),alu,0,0,0,bank);
      mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(x,-side*.12,.54),V(x-.1,-side*.24,.5),V(-len/2-.08,-side*.23,.42),V(-len/2-.2,-side*.19,.36)]),24,.026,8),brass,0,0,0,bank)}}
  mesh(cyl(.075,len),alu,0,banks===1?.0:.29,banks===1?.24:0,eng).rotation.z=HP;
  const pulley=new T.Group();pulley.position.set(-len/2-.06,0,0);eng.add(pulley);
  mesh(new T.TorusGeometry(.14,.026,10,32),alu,0,0,0,pulley).rotation.y=HP;
  for(let k=0;k<3;k++)mesh(new T.BoxGeometry(.025,.27,.025),alu,0,0,0,pulley).rotation.x=k*Math.PI/3;
  const light=new T.PointLight(0xff7a1a,0,2.5);eng.add(light);
  eng.traverse(o=>{if(o.isMesh)o.layers.set(1)});
  eng.scale.setScalar(spec.scale||1);if(spec.front)eng.rotation.y=Math.PI;eng.visible=false;
  return{eng,pistons,heads,pulley,light}}
const ring=new T.LineLoop(new T.BufferGeometry().setFromPoints([[0,.02,-1.3],[0,1.6,-1.3],[0,1.6,1.3],[0,.02,1.3]].map(a=>new T.Vector3(...a))),new T.LineBasicMaterial({color:0x8fc0ff}));ring.visible=false;world.add(ring);

