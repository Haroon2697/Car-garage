import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {weld,simplify,dequantize} from '@gltf-transform/functions';
import {MeshoptSimplifier,MeshoptDecoder} from 'meshoptimizer';import draco from 'draco3dgltf';import sharp from 'sharp';import fs from 'fs';
await MeshoptDecoder.ready;await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder':await draco.createDecoderModule(),'meshopt.decoder':MeshoptDecoder});
const D='/home/claude/dl/',U=1.0465;   /* world units per metre, as for the 911 */
const CARS={
 f40:{file:D+'car-tracker/assets/models/ferrari-f40.glb',len:4.358,paint:['material'],wheels:[37,38,39,40,30,31,11].map(n=>'Object_'+n),front:/super_headlight/,rear:/super_brakelight|super_signal/,glass:/glass|window/i,drop:/logo|display|strelki/i,tris:130000},
 m4:{file:D+'midnight-showroom/src/assets/bmw-m4-csl.glb',len:4.794,paint:['M4xNME_Paint'],wheels:['M4xNME_wheels_enkeif'],front:/runningY|highbeam/,rear:/M4xNME_brake$|brake\.002|LS8/,glass:/glass/i,drop:/badge|unused/i,inside:/Leather|stitch|Buttons|Engine|mechanical|Blackint|net$/i,tris:150000},
 centenario:{file:D+'midnight-showroom/src/assets/lamborghini-centenario.glb',len:4.924,paint:['Carbon_R'],accent:['Material'],wheels:['<Wheel'],hide:['<Wheel.001_1','<Wheel.002_3','<Wheel.004_4'],front:/LIGT_BLC/,rear:/LIGT_RED/,glass:/glass|GLS/i,drop:/logo|centenario|display/i,inside:/CUIR/i,tris:150000}};
for(const[id,C]of Object.entries(CARS)){
  const d=await io.read(C.file),root=d.getRoot();
  await d.transform(dequantize());
  const chain=n=>{const a=[];for(let x=n;x&&x.getName;x=x.getParentNode?x.getParentNode():null)a.push(x.getName());return a};
  const items=[];
  for(const n of root.listNodes()){const mesh=n.getMesh();if(!mesh)continue;const names=chain(n);
    if(names.some(s=>(C.hide||[]).includes(s))||names.some(s=>/unused/i.test(s)))continue;
    const wheel=names.some(s=>C.wheels.some(w=>id==='f40'?s===w:s.startsWith(w)));
    for(const p of mesh.listPrimitives()){const mat=p.getMaterial(),name=mat.getName();if(C.drop.test(name)||names.some(s=>/badge|logo|plate/i.test(s)))continue;items.push({M:n.getWorldMatrix(),p,mat,name,wheel})}}
  let total=items.reduce((s,q)=>s+(q.p.getIndices()?.getCount()??q.p.getAttribute('POSITION').getCount())/3,0);
  /* one colour per material: its factor times the average of its texture */
  const look=new Map();
  for(const q of items){if(look.has(q.name))continue;const m=q.mat,f=m.getBaseColorFactor(),t=m.getBaseColorTexture();let c=f.slice(0,3);
    if(t){const s=await sharp(t.getImage()).removeAlpha().stats();c=c.map((v,k)=>v*Math.pow(s.channels[k].mean/255,2.2))}
    const inside=C.inside?.test(q.name);
    let role=C.paint.includes(q.name)?'paint':C.accent?.includes(q.name)?'accent':C.front.test(q.name)?'front':C.rear.test(q.name)?'rear':C.glass.test(q.name)?'glass':'solid';
    look.set(q.name,{name:q.name,role,c:c.map(v=>+v.toFixed(3)),mt:+Math.min(m.getMetallicFactor(),inside?.2:.85).toFixed(2),rg:+Math.max(.18,m.getRoughnessFactor()).toFixed(2),inside:inside?1:0,fix:/caliper/i.test(q.name)?1:0})}
  const mats=[...look.values()],mi=new Map(mats.map((m,i)=>[m.name,i]));
  /* gather triangles in world space, one group per (layer, material) */
  const groups=new Map();const ratio=Math.min(1,C.tris/total);
  for(const q of items){const{p,M}=q,P=p.getAttribute('POSITION'),N=p.getAttribute('NORMAL'),I=p.getIndices();
    const cnt=P.getCount(),wp=[],wn=[];
    for(let i=0;i<cnt;i++){const a=P.getElement(i,[]),b=N?N.getElement(i,[]):[0,1,0];
      wp.push([M[0]*a[0]+M[4]*a[1]+M[8]*a[2]+M[12],M[1]*a[0]+M[5]*a[1]+M[9]*a[2]+M[13],M[2]*a[0]+M[6]*a[1]+M[10]*a[2]+M[14]]);
      const r=[M[0]*b[0]+M[4]*b[1]+M[8]*b[2],M[1]*b[0]+M[5]*b[1]+M[9]*b[2],M[2]*b[0]+M[6]*b[1]+M[10]*b[2]],l=Math.hypot(...r)||1;wn.push(r.map(v=>v/l))}
    const idx=I?Array.from(I.getArray()):wp.map((_,i)=>i);
    const layer=q.wheel?'wheel':mats[mi.get(q.name)].role==='glass'?'glass':'body',key=layer+'|'+q.name;
    let g=groups.get(key);if(!g){g={layer,mat:mi.get(q.name),p:[],n:[],i:[]};groups.set(key,g)}
    const base=g.p.length;for(let i=0;i<cnt;i++){g.p.push(wp[i]);g.n.push(wn[i])}for(const v of idx)g.i.push(base+v)}
  /* orientation: the nose must point to +x */
  let all=[...groups.values()].flatMap(g=>g.p);
  const ext=(a,k)=>{let lo=1e9,hi=-1e9;for(const p of a){lo=Math.min(lo,p[k]);hi=Math.max(hi,p[k])}return[lo,hi]};
  const ex=ext(all,0),ez=ext(all,2),turn=(f)=>{for(const g of groups.values()){g.p=g.p.map(f);g.n=g.n.map(f)}};
  if(ez[1]-ez[0]>ex[1]-ex[0])turn(v=>[v[2],v[1],-v[0]]);
  const avgx=role=>{let s=0,n=0;for(const g of groups.values())if(mats[g.mat].role===role)for(const p of g.p){s+=p[0];n++}return n?s/n:null};
  const mid=()=>{const e=ext([...groups.values()].flatMap(g=>g.p),0);return(e[0]+e[1])/2};
  const f=avgx('front'),r=avgx('rear');if((f!==null&&r!==null?f<r:f!==null&&f<mid()))turn(v=>[-v[0],v[1],-v[2]]);
  all=[...groups.values()].flatMap(g=>g.p);
  /* weld identical corners, then thin the mesh */
  for(const g of groups.values()){const map=new Map(),p=[],n=[],remap=g.p.map((v,i)=>{const k=v.map(c=>c.toFixed(4))+'|'+g.n[i].map(c=>c.toFixed(1));let j=map.get(k);if(j===undefined){j=p.length;map.set(k,j);p.push(v);n.push(g.n[i])}return j});
    let ind=new Uint32Array(g.i.map(v=>remap[v]));
    if(ind.length>900){const pos=new Float32Array(p.flat()),nor=new Float32Array(n.flat()),m=mats[g.mat];
      /* body panels keep their shape: normals are weighed in and the error allowed is tiny */
      const shown=m.role==='paint'||m.role==='glass'||m.role==='front'||m.role==='rear',inner=m.inside;
      const[out]=MeshoptSimplifier.simplifyWithAttributes(ind,pos,3,nor,3,[.5,.5,.5],null,Math.max(3,Math.floor(ind.length*(shown?.75:inner?ratio*.4:ratio)/3)*3),shown?.0006:inner?.01:.002,[]);ind=out}
    const used=new Map(),P=[],N=[],I=[];for(const v of ind){let j=used.get(v);if(j===undefined){j=P.length;used.set(v,j);P.push(p[v]);N.push(n[v])}I.push(j)}g.p=P;g.n=N;g.i=I}
  /* split the wheels into four */
  const box=a=>[0,1,2].map(k=>ext(a,k));const whole=box([...groups.values()].flatMap(g=>g.p)),cx0=(whole[0][0]+whole[0][1])/2,cz0=(whole[2][0]+whole[2][1])/2;
  for(const[key,g]of[...groups]){if(g.layer!=='wheel')continue;groups.delete(key);const parts={};
    for(let t=0;t<g.i.length;t+=3){const tri=g.i.slice(t,t+3),x=(g.p[tri[0]][0]+g.p[tri[1]][0]+g.p[tri[2]][0])/3,z=(g.p[tri[0]][2]+g.p[tri[1]][2]+g.p[tri[2]][2])/3,L='wheel'+(x>cx0?'F':'R')+(z>cz0?'R':'L');
      const q=parts[L]??={layer:L,mat:g.mat,p:[],n:[],i:[],map:new Map()};for(const v of tri){let j=q.map.get(v);if(j===undefined){j=q.p.length;q.map.set(v,j);q.p.push(g.p[v]);q.n.push(g.n[v])}q.i.push(j)}}
    for(const q of Object.values(parts))groups.set(q.layer+'|'+q.mat,q)}
  const G=[...groups.values()].filter(g=>g.i.length);
  const wheelBox=L=>box(G.filter(g=>g.layer===L).flatMap(g=>g.p)),ctr=b=>b.map(e=>(e[0]+e[1])/2);
  /* straighten steered front wheels */
  for(const L of['wheelFL','wheelFR']){const c=ctr(wheelBox(L)),pts=G.filter(g=>g.layer===L).flatMap(g=>g.p);let best=0,w=1e9;
    for(let t=-.6;t<=.6;t+=.004){let a=1e9,b=-1e9;for(const p of pts){const z=-(p[0]-c[0])*Math.sin(t)+(p[2]-c[2])*Math.cos(t);if(z<a)a=z;if(z>b)b=z}if(b-a<w-1e-4){w=b-a;best=t}}
    if(Math.abs(best)<.03)continue;console.log(id,L,'straightened by',(best*57.3).toFixed(1));
    const co=Math.cos(best),si=Math.sin(best),rot=(x,z)=>[x*co+z*si,-x*si+z*co];
    for(const g of G.filter(g=>g.layer===L)){g.p=g.p.map(p=>{const[x,z]=rot(p[0]-c[0],p[2]-c[2]);return[c[0]+x,p[1],c[2]+z]});g.n=g.n.map(n=>{const[x,z]=rot(n[0],n[2]);return[x,n[1],z]})}}
  const centres={};for(const L of['wheelFL','wheelFR','wheelRL','wheelRR'])centres[L]=ctr(wheelBox(L));
  const e=box(G.flatMap(g=>g.p)),S=C.len*U/(e[0][1]-e[0][0]),axle=Object.values(centres).reduce((s,c)=>s+c[1],0)/4,O=[(e[0][0]+e[0][1])/2,axle,(e[2][0]+e[2][1])/2],tr=p=>p.map((v,k)=>(v-O[k])*S);
  /* headlight position for the flare */
  let hp=[0,0,0],hn=0;for(const g of G)if(mats[g.mat].role==='front')for(const p of g.p){const q=tr(p);if(q[0]>1&&q[2]>0){hp=hp.map((v,k)=>v+q[k]);hn++}}
  const chunks=[];let off=0;const put=ta=>{const b=Buffer.from(ta.buffer);const o=off;chunks.push(b);off+=b.length;const pad=(4-off%4)%4;if(pad){chunks.push(Buffer.alloc(pad));off+=pad}return o};
  const meshes=[];let tris=0;
  const small=[];for(const g of G){if(g.p.length<=65000){small.push(g);continue}
    let q=null;for(let t=0;t<g.i.length;t+=3){if(!q||q.p.length>64000){q={layer:g.layer,mat:g.mat,p:[],n:[],i:[],map:new Map()};small.push(q)}
      for(const v of g.i.slice(t,t+3)){let j=q.map.get(v);if(j===undefined){j=q.p.length;q.map.set(v,j);q.p.push(g.p[v]);q.n.push(g.n[v])}q.i.push(j)}}}
  for(const g of small){
    const nv=g.p.length;
    meshes.push({layer:g.layer,mat:g.mat,nv,ni:g.i.length,p:put(Int16Array.from(g.p.flatMap(p=>tr(p).map(v=>Math.round(v/3*32767))))),n:put(Int8Array.from(g.n.flatMap(v=>v.map(c=>Math.round(c*127))))),i:put(Uint16Array.from(g.i)),w:2});tris+=g.i.length/3}
  const c={};for(const k in centres)c[k]=tr(centres[k]);const floor=(e[1][0]-axle)*S;
  fs.writeFileSync(`car_${id}.js`,'window.CAR='+JSON.stringify({meshes,centres:c,floor,mats,head:hn?hp.map(v=>+(v/hn).toFixed(2)):null,bin:Buffer.concat(chunks).toString('base64')})+';\n');
  console.log(id,'tris',total|0,'->',tris,'floor',floor.toFixed(2),'top',((e[1][1]-axle)*S).toFixed(2),'width',((e[2][1]-e[2][0])*S).toFixed(2),'wheelx',c.wheelFL[0].toFixed(2),c.wheelRL[0].toFixed(2),'head',hn);
}
