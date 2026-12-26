import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {weld,simplify} from '@gltf-transform/functions';
import {MeshoptSimplifier} from 'meshoptimizer';import draco from 'draco3dgltf';import sharp from 'sharp';import fs from 'fs';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder':await draco.createDecoderModule()});
const d=await io.read('/home/claude/dl/car-tracker/assets/models/porsche-911-carrera-4s.glb');
const root=d.getRoot(),TX=root.listTextures();
const atlas=TX[6],emis=TX[7];
/* drop badges, plates, baked shadow plane and the duplicate coat shell */
for(const n of root.listNodes()){const m=n.getMesh();if(!m)continue;for(const p of m.listPrimitives())if(['logo','license','coat','Material'].includes(p.getMaterial().getName()))p.dispose()}
await MeshoptSimplifier.ready;await d.transform(weld(),simplify({simplifier:MeshoptSimplifier,ratio:.45,error:.0007}));
const layerOf=(n,mat)=>/Cylinder/.test(n)?'wheel':/window|windshield|boot\.004/.test(n)?'glass':/bumper/.test(n)?(mat==='lights'||mat==='glass'?'lights':'bumpers'):mat==='paint'?'body':/underbody|^boot_|boot\.006|Cube/.test(n)?'under':mat==='tex_shiny'?'lights':'trim';
const groups=new Map();
for(const n of root.listNodes()){const mesh=n.getMesh();if(!mesh)continue;const M=n.getWorldMatrix(),name=n.getName();
  for(const p of mesh.listPrimitives()){const mat=p.getMaterial().getName(),P=p.getAttribute('POSITION'),N=p.getAttribute('NORMAL'),U=p.getAttribute('TEXCOORD_0'),I=p.getIndices();
    const wp=[],wn=[],uv=[];
    for(let i=0;i<P.getCount();i++){const a=P.getElement(i,[]),b=N.getElement(i,[]);
      const t=v=>[M[0]*v[0]+M[4]*v[1]+M[8]*v[2],M[1]*v[0]+M[5]*v[1]+M[9]*v[2],M[2]*v[0]+M[6]*v[1]+M[10]*v[2]];
      const q=t(a),r=t(b);q[0]+=M[12];q[1]+=M[13];q[2]+=M[14];const l=Math.hypot(...r)||1;
      wp.push([q[2],q[1],-q[0]]);wn.push([r[2]/l,r[1]/l,-r[0]/l]);uv.push(U?U.getElement(i,[]):[0,0])}
    const idx=I?Array.from(I.getArray()):wp.map((_,i)=>i);
    let layer=layerOf(name,mat);const maps=new Map();
    for(let f=0;f<idx.length;f+=3){const tri=[idx[f],idx[f+1],idx[f+2]];let L=layer;
      if(L==='wheel'){const cx=(wp[tri[0]][0]+wp[tri[1]][0]+wp[tri[2]][0])/3,cz=(wp[tri[0]][2]+wp[tri[1]][2]+wp[tri[2]][2])/3;L='wheel'+(cx>0?'F':'R')+(cz>0?'R':'L')}
      const key=L+'|'+mat;let g=groups.get(key);if(!g){g={layer:L,mat,p:[],n:[],u:[],i:[]};groups.set(key,g)}
      let map=maps.get(key);if(!map){map=new Map();maps.set(key,map)}
      for(const v of tri){let k=map.get(v);if(k===undefined){k=g.p.length;g.p.push(wp[v]);g.n.push(wn[v]);g.u.push(uv[v]);map.set(v,k)}g.i.push(k)}}
  }}
/* the source model has its front wheels turned: straighten them and seat both evenly */
{const G=[...groups.values()],box=(l)=>{const g=G.find(g=>g.layer===l&&g.mat==='rubber');let a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9];for(const p of g.p)for(let k=0;k<3;k++){a[k]=Math.min(a[k],p[k]);b[k]=Math.max(b[k],p[k])}return{g,c:a.map((v,k)=>(v+b[k])/2)}};
const fx=(box('wheelFL').c[0]+box('wheelFR').c[0])/2,midz=(box('wheelRL').c[2]+box('wheelRR').c[2])/2,half=Math.abs(box('wheelRR').c[2]-box('wheelRL').c[2])/2;
for(const l of['wheelFL','wheelFR']){const{g,c}=box(l);let best=0,w=1e9;for(let t=-.7;t<=.7;t+=.001){let a=1e9,b=-1e9;for(const p of g.p){const z=-(p[0]-c[0])*Math.sin(t)+(p[2]-c[2])*Math.cos(t);if(z<a)a=z;if(z>b)b=z}if(b-a<w){w=b-a;best=t}}
  const C=Math.cos(best),S_=Math.sin(best),nz=midz+Math.sign(c[2]-midz)*half;console.log(l,'was turned by',(best*180/Math.PI).toFixed(1),'deg');
  for(const q of G.filter(q=>q.layer===l)){for(const p of q.p){const x=p[0]-c[0],z=p[2]-c[2];p[0]=fx+x*C+z*S_;p[2]=nz-x*S_+z*C}for(const n of q.n){const x=n[0],z=n[2];n[0]=x*C+z*S_;n[2]=-x*S_+z*C}}}}
/* normalise: length 4.7, axle height 0 */
const all=[...groups.values()].flatMap(g=>g.p),mm=k=>{let a=1e9,b=-1e9;for(const p of all){a=Math.min(a,p[k]);b=Math.max(b,p[k])}return[a,b]};
const X=mm(0),Y=mm(1),Z=mm(2),S=4.7/(X[1]-X[0]);
const w=[...groups.values()].filter(g=>g.layer.startsWith('wheel')&&g.mat==='rubber');
let axle=0;const centres={};
for(const g of w){let a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9];for(const p of g.p)for(let k=0;k<3;k++){a[k]=Math.min(a[k],p[k]);b[k]=Math.max(b[k],p[k])}centres[g.layer]=a.map((v,k)=>(v+b[k])/2);axle+=centres[g.layer][1]/4}
const O=[(X[0]+X[1])/2,axle,(Z[0]+Z[1])/2],tr=p=>p.map((v,k)=>(v-O[k])*S);
const chunks=[];let off=0;const put=ta=>{const b=Buffer.from(ta.buffer);const o=off;chunks.push(b);off+=b.length;const pad=(4-off%4)%4;if(pad){chunks.push(Buffer.alloc(pad));off+=pad}return o};
const meshes=[];let tris=0;
for(const g of groups.values()){const nv=g.p.length;
  const m={layer:g.layer,mat:g.mat,nv,ni:g.i.length,
    p:put(Int16Array.from(g.p.flatMap(p=>tr(p).map(v=>Math.round(v/3*32767))))),
    n:put(Int8Array.from(g.n.flatMap(v=>v.map(c=>Math.round(c*127))))),
    i:put(nv<65536?Uint16Array.from(g.i):Uint32Array.from(g.i)),w:nv<65536?2:4};
  if(g.mat==='tex_shiny')m.u=put(Float32Array.from(g.u.flat()));
  tris+=g.i.length/3;meshes.push(m)}
const c={};for(const k in centres)c[k]=tr(centres[k]);
/* blank the crest and lettering in the light atlas */
const blank=async(t,band)=>{const{width:W,height:H}=await sharp(t.getImage()).metadata();const box=(x0,y0,x1,y1,bg='#000')=>({input:{create:{width:Math.round((x1-x0)*W),height:Math.round((y1-y0)*H),channels:3,background:bg}},left:Math.round(x0*W),top:Math.round(y0*H)});
  const b=await sharp(t.getImage()).flatten({background:'#000'}).composite([box(.38,0,.64,.36),box(.06,.37,.96,.64,band)]).png().toBuffer();
  return sharp(b).resize(1024,1024).jpeg({quality:88}).toBuffer()};
const a=await blank(atlas,'#62070c'),e=await blank(emis,'#8a0806');fs.writeFileSync('/tmp/atlas.jpg',a);
const rad=(tr([0,0,0]),0);
fs.writeFileSync('car.js','/* Adapted from "(FREE) Porsche 911 Carrera 4S" by Lionsharp Studios (Karol Miklas), CC BY-SA 4.0. Simplified; badges, lettering and plates removed. This file is shared under CC BY-SA 4.0. */\nwindow.CAR='+JSON.stringify({meshes,centres:c,floor:(Y[0]-axle)*S,tex:'data:image/jpeg;base64,'+a.toString('base64'),emis:'data:image/jpeg;base64,'+e.toString('base64'),bin:Buffer.concat(chunks).toString('base64')})+';\n');
console.log('tris',tris,'bytes',fs.statSync('car.js').size,c,(Y[0]-axle)*S,(Y[1]-axle)*S,(Z[1]-Z[0])*S);
for(const m of meshes)console.log(m.layer,m.mat,m.ni/3);
