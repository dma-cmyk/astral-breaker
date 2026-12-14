// Project a world-space scene once for both the GPU rendering and the HUD.
import {rasterizer} from './cpu.js';
import * as T from './three.module.js';
import {V,Hull,node,clamp,lerp,ease,buildFrame,buildDrone,buildCity,buildCarrier,makePaint} from './airframe.js';
export const $=id=>document.getElementById(id), app=$('app');
export const sky=$('sky').getContext('2d');
const world=$('world'), clouds=new Image();
clouds.src='./clouds.webp';
export const fx=$('effects').getContext('2d'),hud=$('hud').getContext('2d');
const scene=new T.Scene(),camera=new T.PerspectiveCamera(51,1,.4,800),pv=new T.Matrix4(),tmp=V();
let renderer=null,soft=null;
try {
  const opts={alpha:true,antialias:true,powerPreference:'high-performance'};
  const gl=world.getContext('webgl2',opts)||world.getContext('webgl',opts);
  if(gl) renderer=new T.WebGLRenderer({canvas:world,context:gl,...opts});
} catch(e){console.warn('3D fallback',e);}
if(!renderer)soft=world.getContext('2d');
export const graphics=renderer?'WebGL':'CPU';
export let W=1,H=1,unit=1,narrow=false;
// 0 = full rendering; 1/2 progressively simplify the paint strokes only.
// Never cull live enemies, items or threats. Keep the HUD at native scale.
export let fxTier=0;
let fastSamples=0;
let dpr=1,scale=1,showroom=true;
export const canTouch=matchMedia('(pointer: coarse)').matches||('ontouchstart' in window && navigator.maxTouchPoints>0 && innerWidth<960);
export const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
app.classList.toggle('touch',canTouch);
export const resize=()=>{
  W=app.clientWidth||innerWidth;H=app.clientHeight||innerHeight;unit=clamp(Math.min(W/1300,H/750),.61,1.65);narrow=H>W;
  dpr=Math.min(devicePixelRatio||1,Math.max(1,Math.min(2,Math.sqrt(2420000/(W*H)))));
  resizeLayer(hud,dpr);resizeEffects();
  if(renderer){renderer.setPixelRatio(dpr*scale);renderer.setSize(W,H,false);}
  else if(soft)resizeSoft();
};
function resizeLayer(c,k){
  if(!c)return;
  const w=Math.round(W*k),h=Math.round(H*k);
  if(c.canvas.width!==w)c.canvas.width=w;
  if(c.canvas.height!==h)c.canvas.height=h;
  c.setTransform(w/W,0,0,h/H,0,0);
}
function resizeEffects(){
  const tier=showroom?0:fxTier;
  const k=tier===2?Math.min(.72,dpr*.62):tier===1?Math.min(1,dpr*.84):dpr;
  resizeLayer(sky,k);resizeLayer(fx,k);
}
function resizeSoft(){const ratio=showroom?Math.min(Math.max(dpr,1.52),Math.sqrt(3000000/(W*H))):Math.min(dpr*scale,Math.sqrt(1750000/(W*H)));world.width=Math.round(W*ratio);world.height=Math.round(H*ratio);}
export function adapt(fps){
  const prev=fxTier;
  fastSamples=fps>49?fastSamples+1:0;
  if(fps<19)fxTier=2;
  else if(fps<32)fxTier=Math.max(1,fxTier);
  else if(fxTier&&fastSamples>=3){fxTier--;fastSamples=0;}
  if(prev!==fxTier)resizeEffects();
  const next=fps<19?.58:clamp(scale+(fps<33?-.16:fps>55?.1:0),.58,1);
  if(next!==scale){scale=next;if(renderer){renderer.setPixelRatio(dpr*scale);renderer.setSize(W,H,false);}else if(soft)resizeSoft();}
}
resize();addEventListener('resize',resize);
export const podLayer=new T.Group();
scene.add(podLayer);
const cache=new Map();
export let ship=null;
export function equip(n){
  if(ship)scene.remove(ship.root);
  if(!cache.has(n))cache.set(n,buildFrame(n));
  ship=cache.get(n);scene.add(ship.root);ship.mat.uniforms.flash.value=0;
}
equip(0);
// Extra wingmen use a compact delta silhouette; most of these craft occupy
// only a few dozen pixels. Keep the detailed heavy fighters unchanged.
function escort(elite){
  const root=node(),h=new Hull(),shell=elite?'c2595d':'677eab',trim=elite?'ffca39':'ff5268';
  const ridge=(z,x,y)=>[[0,y,z],[x,0,z],[0,-y*.78,z],[-x,0,z]];
  h.rings([ridge(-2.37,.07,.08),ridge(-.18,.58,.52),ridge(1.23,.35,.29)],[shell,'233151','1d2949',shell]);
  h.face([[0,.33,-1.23],[.23,.42,-.31],[0,.58,.19],[-.23,.42,-.31]],trim,1);
  for(const side of [-1,1]){
    const point=(x,z,y=0)=>[x*side,y,z];
    const a=point(.21,-1.47,.08),b=point(2.51,.71,.21),d=point(1.69,1.07,.13),e=point(.23,.58,.12);
    const c=point(1.74,-.24,.48);
    h.face([a,c,b,d,e],shell).face([c,b,point(1.7,.61,-.27),point(1.13,-.38,-.32)],'2b3557')
      .face([b,d,e,point(1.7,.61,-.27)],'151d36')
      .face([a,point(.22,.53,-.18),point(1.7,.61,-.27),c],'273454')
      .face([point(.56,-1.14,.24),point(1.77,-.25,.49),point(2.38,.61,.29),point(1.98,.42,.36)],trim)
      .fin([[.16,.12],[.94,1.07,side*.27],[.13,.91]],side*.69,.088,'29365a')
      .tube(side*.83,.09,.56,.16,.19,.55,'17213b',5)
      .tube(side*.83,.09,.85,.13,.14,.04,'ff6635',5,1);
  }
  h.build(root);return root;
}
const prototypes=[...[0,1,2].map(i=>buildDrone(i)),escort(false),escort(true)];
const recycle=prototypes.map(()=>[]);
export function newDrone(i) {
  let m=recycle[i].pop();
  if(!m){m=prototypes[i].clone();m.children[0].material=makePaint(.76);}
  m.userData.pool=i;m.visible=true;scene.add(m);m.children[0].material.uniforms.flash.value=0;
  return m;
}
export function dropDrone(e){
  if(e.kind!=='drone'||!e.model.parent)return;
  scene.remove(e.model);recycle[e.model.userData.pool].push(e.model);
}
export const carrier=buildCarrier();
scene.add(carrier.root);carrier.root.visible=false;
const city=buildCity();
const towns=[city,city.clone(),city.clone(),city.clone()];
towns.forEach((c,i)=>{scene.add(c);c.scale.setScalar([1.35,.87,1.08,.72][i]);c.rotation.y=i*1.48;});
export function project(v){
  const e=pv.elements,x=v.x,y=v.y,z=v.z;
  let d=e[3]*x+e[7]*y+e[11]*z+e[15],k=1/Math.max(.01,d);
  return {x:W*.5*(1+(e[0]*x+e[4]*y+e[8]*z+e[12])*k),y:H*.5*(1-(e[1]*x+e[5]*y+e[9]*z+e[13])*k),d,s:k*camera.projectionMatrix.elements[5]*H*.5};
}
export function fromScreen(x,y,z=-50){
  const o=camera.position,r=V(x/W*2-1,1-y/H*2,.5).unproject(camera).sub(o);
  return r.multiplyScalar((z-o.z)/r.z).add(o);
}
export function prepare(g){
  const menu=g.menu,t=g.time,p=g.p,F=g.form,s=ship.root;
  camera.aspect=W/H;
  const act=g.slash>0?Math.sin(Math.PI*(1-g.slash/.58)):0;
  ship.transform(g.morph,t,act);s.visible=!(g.dead>0);
  ship.mat.uniforms.flash.value=clamp((g.hit||0)*2.5);
  if(menu){
    carrier.root.visible=false;
    const w=narrow?.84:.453, distance=Math.max(12.8,10.8/camera.aspect/w)*(1-.04*clamp(g.morph-1));
    camera.fov=51;
    camera.position.set(0,distance*(.55-.34*clamp(g.morph-1)+g.elevation),distance*.923);
    camera.lookAt(0,0,0);
    const cy=narrow?(g.dialog==='hangar'?.185:.389):.456;
    camera.setViewOffset(W,H,narrow?0:-W*.196,H*(.5-cy),W,H);
    s.rotation.order='YXZ';
    s.rotation.set(.065+.039*Math.sin(.67*t),g.orbit+.098*Math.sin(.443*t)+.273*clamp(g.morph-1),-.212+.057*Math.sin(.84*t)+.15*clamp(g.morph-1));
    s.position.set(0,.105*Math.sin(1.36*t)+.47*clamp(g.morph)+.37*clamp(g.morph-1),0);
    towns.forEach(m=>m.visible=false);
  } else {
    if(camera.view?.enabled)camera.clearViewOffset();
    const sh=g.shake,v=g.glide,roll=v?-ease(v.k)*Math.PI*2*v.sx:0;
    const surge=g.surge,swing=v?Math.sin(Math.PI*2*v.k)*surge:0;
    s.position.set(p.x+act*g.slashVec.x,p.y+.071*Math.sin(6*t)+act*g.slashVec.y,act*g.slashVec.z-surge*2.1);
    s.rotation.order='YXZ';
    s.rotation.set(.086+g.vy*.009+.036*Math.sin(3*t)-act*.17+(v?v.sy*swing*(v.tall?.49:.29):0),
      -.011*g.vx+act*1.2-(v?v.sx*swing*.37:0),-g.vx*(F===0?.021:.0115)+roll+act*.46);
    const lift=clamp(g.morph),fov=55+g.boost*13+act*6+surge*10+Math.min(14,Math.max(0,(1.1-camera.aspect)*28));
    const adjust=narrow?Math.min(10,(1-camera.aspect)*14):0;
    camera.fov=fov;
    camera.position.set(p.x*(narrow?.86:.721)+sh*(Math.random()-.5)-(v?v.ox*surge*(narrow?.13:.29):0),
      p.y*.823+5.2-lift*.11+adjust*.24+sh*(Math.random()-.5)-(v?v.oy*surge*.26:0),
      16.15+lift*1.17+clamp(g.morph-1)*1.39+adjust+g.boost*.5+surge*2.32);
    camera.rotation.order='YXZ';camera.rotation.set(-.139-.0018*g.vy-.009*lift+.033*g.boost,-.0018*g.vx,.0021*g.vx+g.sign*surge*.076);
    towns.forEach((m,i)=>{
      const z=-320+((g.dist*.51+i*104+84)%411);
      m.visible=z<-4&&z>-275;m.position.set((i%2?1:-1)*(61+22*(i>1)),-34-12*(i%2),z);
    });
  }
  camera.updateProjectionMatrix();camera.updateMatrixWorld();s.updateMatrixWorld(true);
  pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
}
function paintSky(g){
  const m=g.menu,b=g.boost||0,t=g.time;
  const zoom=1.21+.062*b+(m?0:.073*g.surge),sw=Math.max(W,H*1.777)*zoom,sh=sw/1.777;
  const kx=m?Math.sin(t*.34)*W*.01:-g.p.x*W*.0014;
  const ky=m?Math.sin(t*.58)*H*.012:-H*.048+g.p.y*H*.0023;
  sky.save();sky.translate(W/2+kx,H/2+ky);sky.rotate(m?-.022+.008*Math.sin(t*.3):.0021*g.vx+g.sign*g.surge*.076);
  if(clouds.naturalWidth)sky.drawImage(clouds,-sw/2,-sh/2,sw,sh);
  else{const gr=sky.createLinearGradient(0,-H/2,0,H/2);gr.addColorStop(0,'#0754a9');gr.addColorStop(.6,'#5fc5ff');gr.addColorStop(1,'#e2f9ff');sky.fillStyle=gr;sky.fillRect(-sw/2,-sh/2,sw,sh);}
  sky.restore();
  if(!m)drawRush(g);
}
const shreds=Array.from({length:115},()=>[Math.random(),Math.random()*6.283,.2+Math.random()*.9,.23+Math.random()*.66]);
function drawRush(g){
  const rush=Math.min(1.35,g.boost+g.slash+g.surge+(g.limit&&!reducedMotion.matches?.32:0)),spd=g.dist*.014,ox=W*.50-g.vx*1.52,oy=H*.363+g.vy*.6;
  sky.save();sky.strokeStyle='#fff';sky.lineCap='round';
  for(let i=0;i<shreds.length;i+=1+fxTier){
    const [z,a,b,k]=shreds[i];
    const q=(z+spd*k)%1, r=.11+q*q*.76;
    const dx=Math.cos(a)*r*W,dy=Math.sin(a)*r*H;
    const f=.033+q*.07+rush*.23;
    sky.globalAlpha=(.18+rush*.58)*q*b;
    sky.lineWidth=(.65+1.6*b*rush)*unit;sky.beginPath();sky.moveTo(ox+dx,oy+dy);sky.lineTo(ox+dx*(1+f),oy+dy*(1+f));sky.stroke();
  }
  sky.restore();
}
const drawSoft=soft?rasterizer(soft):null;
export function render(g){
  if(showroom!==g.menu){
    showroom=g.menu;scale=1;fxTier=fastSamples=0;resizeEffects();
    if(soft)resizeSoft();else renderer.setPixelRatio(dpr);
  }
  paintSky(g);if(renderer)renderer.render(scene,camera);else if(drawSoft)drawSoft(scene,camera);
  fx.clearRect(0,0,W,H);hud.clearRect(0,0,W,H);
}
