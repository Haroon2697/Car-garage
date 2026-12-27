/* ---------- chapters and camera ---------- */
const secs=[...document.querySelectorAll('main section')],copies=secs.map(s=>s.querySelector('.pin'));
/* az, el, distance, target xyz, shift x, shift y */
const K=(az,el,r,x,y,z,sx=0,sy=0)=>[az,el,r,x,y,z,sx,sy];
const path=(keys,p)=>{const n=keys.length-1,i=Math.min(n-1,Math.floor(p*n)),t=smooth(clamp(p*n-i));return keys[i].map((v,k)=>lerp(v,keys[i+1][k],t))};
let tall=false;
/* one moment per car: its own words, camera move, studio light and two pointers.
   tag = [x as part of half length, y as part of height, z as part of half width, label, from, to, label offset x, y] */
const SIG=[
 {word:'Tail',tail:[0.55, 0.62],head:'Engine out\nthe back.',text:'The flat-six sits behind the rear wheels, so the weight presses on the tyres that drive.',tint:0xff5a4a,
  wide:[K(2.2,.12,7.4,-1,.7,0,.14,-.02),K(2.7,.42,5.8,-1.7,.85,0,.12,-.04),K(3.1,.14,7.2,-1.5,.72,0,.08,-.08)],
  tall:[K(2.2,.14,9,-.8,.6,0,0,.08),K(2.7,.42,7.6,-1.5,.8,0,0,.08),K(3.1,.15,7.4,-1.6,.7,0,0,.08)],
  tags:[[-.86,.7,.0,'Engine under this lid',.22,.72],[-.98,.55,.6,'Slim tail lights',.62,1]]},
 {word:'Wing',tail:[0.55, 0.68],head:'The wing is part\nof the body.',text:'The rear wing rises out of the bodywork and runs the full width of the tail.',tint:0xffa347,
  wide:[K(2.0,.04,7.6,-1.2,.6,0,.14,-.02),K(2.55,.3,6,-1.8,.9,0,.12,-.04),K(3.1,.12,6.8,-1.8,.8,0,.08,-.08)],
  tall:[K(2.0,.05,8.4,-1,.55,0,0,.08),K(2.55,.32,8,-1.7,.8,0,0,.08),K(3.1,.14,7.4,-1.8,.75,0,0,.08)],
  tags:[[-.97,1.02,.55,'Fixed rear wing',.2,.75],[-1,.34,0,'Three exhausts in the middle',.68,1]]},
 {word:'Nose',tail:[0.6, 0.62],head:'The nose arrives\nfirst.',text:'Two tall openings run from the bonnet almost down to the road, feeding air to the engine and brakes.',tint:0x58b4ff,
  wide:[K(.85,.02,7,1.5,.55,0,.16,-.02),K(.12,.04,6.2,2,.6,0,.14,-.06),K(-.55,.2,6.8,1.6,.6,0,.14,-.04)],
  tall:[K(.85,.04,9,1.2,.55,0,0,.08),K(.12,.06,7.6,2,.55,0,0,.08),K(-.55,.22,8.6,1.4,.6,0,0,.08)],
  tags:[[1,.45,.14,'Tall twin grille',.2,.8],[.98,.13,-.62,'Front splitter',.5,.95]]},
 {word:'Rear',tail:[0.6, 0.62],head:'Under the\ntail.',text:'A deep diffuser and a set of fins take up the lower half of the back.',tint:0xffd23f,
  wide:[K(3.14,.01,6,-2,.55,0,.1,-.06),K(2.65,.1,6.2,-1.9,.6,0,.13,-.04),K(2.25,.34,7.6,-1.2,.7,0,.14,-.02)],
  tall:[K(3.14,.02,7.6,-2,.55,0,0,.08),K(2.65,.12,8,-1.8,.6,0,0,.08),K(2.25,.36,9.4,-1,.65,0,0,.08)],
  tags:[[-.99,.2,.4,'Rear diffuser',.05,.6],[-1,.45,0,'Exhausts in the centre',.3,.72]]}];
const TINTC=new T.Color();
const SHOTS=[
  p=>path([K(.62,.045,10,0,1.25,0,.13,0),K(.95,.05,9,0,1.05,0,.13,0)],p),
  p=>{const c=SIG[at];if(!tall)return path(c.wide,p);const v=path(c.tall,p);v[2]*=lerp(1,.86,clamp(p*2));return v},
  p=>path([K(1.57,.07,9.5,0,.6,0,.04,.02),K(1.7,.09,9.5,0,.6,0,.04,.02),K(2.75,.2,9,0,.7,0,.08,0),K(.45,.1,8.5,0,.6,0,.08,0)],p),
  p=>path([K(1.75,.2,9.5,-.2,.6,0,.14,0),K(1.95,.3,8.2,-.7,.6,0,.14,0),K(2.2,.5,tall?3.5:4.3,-1.7,.6,0,.14,0),K(1.25,.72,tall?3.5:4.3,-1.72,.6,0,.14,0)],p),
  p=>tall?K(Math.PI,1.553,H<=640?14:9.6,0,0,0,0,H<=640?.17:.12):K(HP,1.553,12,0,0,0,.14,0),
  p=>K(Math.PI,.15,11,0,1.1,0,tall?0:.16,-.04),
  p=>path([K(.75,.1,9.5,0,.6,0,.17,tall?.31:0),K(.55,.12,9.5,0,.6,0,.17,tall?.31:0)],p)];
let W,H,anchors,reflect=true,scale=1,pw=0,ph=0,pr=0;
/* sharpness: screen density, but never more than about 2.4 million pixels, then scaled by how the machine keeps up */
const sharp=()=>Math.max(.7,Math.min(devicePixelRatio||1,1.6,Math.sqrt(2.4e6/(innerWidth*innerHeight)))*scale);
function size(){W=innerWidth;H=canvas.clientHeight||innerHeight;tall=W<=800;const r=sharp();if(W!==pw||H!==ph||r!==pr){pw=W;ph=H;pr=r;R.setPixelRatio(r);R.setSize(W,H,false)}cam.aspect=W/H;
  anchors=secs.map(s=>[s.offsetTop,s.offsetTop+s.offsetHeight-innerHeight])}
size();addEventListener('resize',size);new ResizeObserver(size).observe(document.body);

$('#top').onclick=()=>scrollTo({top:0,behavior:reduce?'auto':'smooth'});

