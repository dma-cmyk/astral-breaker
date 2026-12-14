// 星砕き / STARBREAK. A single comic-panel flourish attached to Overdrive.
// The game clock owns the whole cast, including the two pickup bonuses.
// Never borrow ordinary missile slots, alter normal cooldowns, or pause input.
import {V,clamp,lerp,ease} from './airframe.js?v=frame1';
import {W,H,unit as U,fx as c,hud as h,ship,project,fxTier,reducedMotion,narrow,canTouch} from './view.js?v=frame1';
import {RELEASE_AT} from './overdrive-cue.js?v=frame1';
const {PI,min,max,sin,cos,hypot}=Math, TAU=PI*2;
const GOLD=16, MAX_WAVES=4, SPLIT=1, NOVA=2;

export function freshStarbreak(){
  return {armed:0,cast:null,fired:0,branches:0,novas:0,hits:0,novaHits:0};
}
export function beginStarbreak(g){
  const b=g.starbreak;
  // Snapshot at the button press, not the syllable. Any pickup gathered
  // during the pilot's line is thereby reserved for the following cast.
  b.cast={mask:b.armed,age:0,fired:false,comets:[],waves:[],centres:new Set(),splash:new Set()};
  b.armed=0;
}
export function endStarbreak(g){
  const b=g.starbreak;
  if(!b?.cast)return;
  if(!b.cast.fired)b.armed|=b.cast.mask;
  b.cast=null;
}
const valid=e=>e.alive&&e.inView;
function targets(g){
  const list=g.locks.filter(valid);
  return list.length?list:g.actors.filter(valid);
}
// Film-strip coordinates keep each looping arc legible in both orientations.
// Each path remembers at most 26 points, even on high-refresh displays.
function comet(i,e,fork,src,delay){
  return {i,e,fork,side:i%2?1:-1,src,tip:null,end:null,path:[],next:0,
    age:-delay,duration:fork?.56+(i%3)*.048:.77+((i>>1)%4)*.041,
    done:false,split:false};
}
function fire(g,b,v,foes,audio){
  v.fired=true;b.fired++;g.salvos++;
  for(let i=0;i<GOLD;i++)v.comets.push(comet(i,foes[i%foes.length],false,null,(i>>1)*.027));
  // Keep the voice at the front of this mix; the accent follows the line.
  audio.play('salvo',{gain:.58,pitch:-3});
}
function xy(point){return {x:point.x/W,y:point.y/H};}
function position(m,t){
  const a=m.src,d=m.end,s=m.side,k=(m.i>>1)/7;
  const tilt=(m.i>>1)%2?1:-1;
  let x1,x2,y1,y2;
  if(!m.fork){
    x1=a.x+s*(.22+.28*k); x2=.5+s*(.19+.47*k);
    y1=a.y+.12-.51*k; y2=.34-.41*k+tilt*.16;
  }else{
    x1=a.x+s*(.18+.09*tilt);x2=d.x+s*(.12-.21*tilt);
    y1=a.y-.14+tilt*.17;y2=d.y-.19+tilt*.14;
  }
  const z=1-t,twist=sin(PI*t)*sin(3*PI*t+k*1.6);
  const f=(p,q,r,u)=>z*z*z*p+3*z*z*t*q+3*z*t*t*r+t*t*t*u;
  const x=f(a.x,x1,x2,d.x)+s*.041*twist;
  const y=f(a.y,y1,y2,d.y)+.051*twist;
  const motion=reducedMotion.matches?.39:1;
  return {x:lerp(lerp(a.x,d.x,t),x,motion),y:lerp(lerp(a.y,d.y,t),y,motion)};
}
function split(g,b,v,m){
  // Four paired crowns each split into two violet streaks per side.
  const pool=g.actors.filter(valid);
  for(let j=0;j<2;j++){
    const i=(m.i>>2)*4+2*j+(m.i%2);
    const e=pool.length?pool[(i+1)%pool.length]:m.e;
    v.comets.push(comet(i,e,true,m.tip,0));
    b.branches++;
  }
}
function impact(b,v,m,damage){
  // The impact still pulses if ordinary fire destroyed the mark on the way in.
  if((v.mask&NOVA)&&m.e?.pos&&!v.centres.has(m.e)&&v.centres.size<MAX_WAVES){
    v.centres.add(m.e);
    v.waves.push({at:m.e.pos.clone(),age:0,seq:v.centres.size});
    b.novas++;
  }
  if(!valid(m.e))return;
  b.hits++;
  damage(m.e,m.fork?12:23,'starbreak');
}
function radius(age){
  return min(.31*W,.215*H)*ease(clamp(age/.44));
}
function pulse(g,b,v,w,dt,damage){
  w.age+=dt;
  const p=project(w.at),r=radius(w.age);
  if(p.d<1)return;
  // A target can be caught only once, even inside four overlapping rings.
  for(const e of g.actors){
    if(g.clear||g.dead||v.splash.size>=12)break;
    if(!valid(e)||v.splash.has(e)||hypot(e.proj.x-p.x,e.proj.y-p.y)>r)continue;
    v.splash.add(e);b.novaHits++;
    damage(e,e.kind==='drone'?34:46,'starbreak');
  }
}
export function stepStarbreak(g,dt,elapsed,audio,damage){
  const b=g.starbreak,v=b?.cast;
  if(!v||!g.limit||g.clear||g.dead||elapsed<RELEASE_AT)return;
  if(!v.fired){
    const foes=targets(g);
    // A wave gap or the fortress entrance can straddle the release.
    // The first visible group receives the volley, not an empty sky.
    if(!foes.length)return;
    fire(g,b,v,foes,audio);
  }
  v.age+=dt;
  if(!v.accent&&v.age>.48){v.accent=true;audio.play('beam',{gain:.52,pitch:4});}
  const n=v.comets.length;
  for(let i=0;i<n;i++){
    const m=v.comets[i];
    if(m.done||(m.age+=dt)<0)continue;
    if(!m.src){
      const mount=ship.root.localToWorld(V(m.side*(1.4+.21*(m.i>>1)),.35,-.26));
      m.src=xy(project(mount));
    }
    const t=clamp(m.age/m.duration);
    if(!valid(m.e)&&t<.87){
      const foes=targets(g);
      if(foes.length)m.e=foes[m.i%foes.length];
    }
    const dest=valid(m.e)?xy(m.e.proj):m.end||{x:.5+m.side*.18,y:.4};
    if(!m.end)m.end=dest;
    else{
      // Bend into a replacement mark instead of jumping across the screen.
      const follow=t>.9?1:min(1,dt*23);
      m.end.x=lerp(m.end.x,dest.x,follow);m.end.y=lerp(m.end.y,dest.y,follow);
    }
    m.tip=position(m,t);
    if(t===1||m.age>=m.next){
      m.next=m.age+.019;
      m.path.push(m.tip);if(m.path.length>26)m.path.shift();
    }
    if(!m.fork&&(v.mask&SPLIT)&&!(m.i&2)&&!m.split&&t>=.34){
      m.split=true;split(g,b,v,m);
    }
    if(t===1){
      m.done=true;m.finished=v.age;impact(b,v,m,damage);
      if(g.clear||g.dead)return;
    }
  }
  for(const w of v.waves)pulse(g,b,v,w,dt,damage);
  if(v.age>2.04)b.cast=null;
}

function diamond(x,y,r,tint){
  c.fillStyle=tint;c.beginPath();
  c.moveTo(x,y-r);c.lineTo(x+r*.23,y-r*.22);c.lineTo(x+r*1.3,y);
  c.lineTo(x+r*.23,y+r*.22);c.lineTo(x,y+r);c.lineTo(x-r*.23,y+r*.22);
  c.lineTo(x-r*1.3,y);c.lineTo(x-r*.23,y-r*.22);c.closePath();c.fill();
}
function stroke(col,w){c.lineWidth=w;c.strokeStyle=col;c.stroke();}
function sweep(m,age){
  if(!m.tip)return;
  const a=m.done?clamp(1-(age-m.finished)/.33):1;
  if(a<=0)return;
  const path=m.path,p=m.tip,x=p.x*W,y=p.y*H;
  const trail=m.fork?'#b763ff':'#ffac27',edge=m.fork?'#5224aa':'#9a410b';
  const u=U*(m.fork?.78:1)*(reducedMotion.matches?.76:1);
  const start=min(path.length-1,Math.floor((1-a)*path.length));
  c.globalAlpha=a*(reducedMotion.matches?.69:.94);
  if(path.length>1){
    c.beginPath();c.moveTo(path[start].x*W,path[start].y*H);
    // Round the trail through each midpoint, even at the lowest FX tier.
    const stride=fxTier===2?2:1;
    for(let j=start+stride;j<path.length;j+=stride){
      const at=path[j],to=path[j+stride]||p;
      c.quadraticCurveTo(at.x*W,at.y*H,(at.x+to.x)*W*.5,(at.y+to.y)*H*.5);
    }
    c.lineTo(x,y);
    if(fxTier<2)stroke(edge+'86',8.2*u);
    stroke(trail,5.9*u);
    stroke(m.fork?'#ffe5ff':'#ffffcb',2.4*u);
  }
  if(!m.done){
    const size=(m.fork?9.2:12.8)*U;
    diamond(x,y,size*1.42,edge);
    diamond(x,y,size*1.19,m.fork?'#e19aff':'#ffe44c');
    diamond(x,y,size*.71,'#ffffff');
  }else if(!reducedMotion.matches&&a>.49)diamond(x,y,21*U*a,m.fork?'#efbaff':'#fffaaf');
}
function drawWave(w){
  const a=clamp(1-w.age/.65),p=project(w.at),r=radius(w.age);
  if(a<=0||p.d<1||r<1)return;
  c.globalAlpha=a*(reducedMotion.matches?.52:1);
  c.beginPath();c.arc(p.x,p.y,r,0,TAU);stroke('#126eeac9',12*U);stroke('#40dfff',6*U);stroke('#f4ffff',2.2*U);
  c.beginPath();
  const turn=reducedMotion.matches?0:w.age*1.5;
  for(let i=0;i<5;i++){
    const q=turn+i*TAU/5+w.seq;
    c.moveTo(p.x+cos(q)*r*1.1,p.y+sin(q)*r*1.1);
    c.arc(p.x,p.y,r*1.1,q,q+.73);
  }
  stroke('#40dfff',3.2*U);stroke('#efffff',1.4*U);
}
export function drawStarbreak(g){
  const v=g.starbreak?.cast;if(!v?.fired||g.dead||g.clear)return;
  c.save();c.lineCap='round';c.lineJoin='round';
  for(const m of v.comets)sweep(m,v.age);
  for(const w of v.waves)drawWave(w);
  c.restore();
}
export function starbreakHud(g,box){
  const b=g.starbreak;
  if(!b||g.dead||g.clear||(!b.armed&&!b.cast&&g.od<100))return;
  const mask=b.cast?b.cast.mask:b.armed;
  const u=U,d=max(18,25*u),w=min(box.w,max(126,206*u));
  let x=box.x+box.w-w,y=box.y-d-4;
  // Portrait's thumb targets immediately touch the meter. Keep this
  // non-interactive label opposite the level bar instead, never over input.
  if(narrow&&canTouch){x=W-w-10;y=max(152,207*u);}
  else if(canTouch){
    // Wide phones can put the badge beside the meter, clear of the jet
    // and of the manual controls along the right-hand edge.
    if(box.x+box.w+w+10<W*.94-(H<560?123:146)){
      x=box.x+box.w+6;y=box.y+(box.d-d)*.5;
    }else x=box.x+(box.w-w)*.5;
  }
  const col=mask===3?'#fbdaff':mask===1?'#efbaff':mask===2?'#6ff8ff':'#ffe985';
  const name=['通常','分裂','波動','分裂＋波動'][mask];
  h.save();h.fillStyle='#061438e6';h.fillRect(x,y,w,d);
  h.fillStyle=col;h.fillRect(x,y,3*u,d);
  h.font='700 '+max(11,Math.round(15.5*u))+'px Chakra,Arial,"Yu Gothic",sans-serif';
  h.textBaseline='middle';h.textAlign='left';
  h.fillStyle='#ffe480';h.fillText('星砕き',x+8*u,y+d*.51,w*.35);
  h.fillStyle=col;h.textAlign='right';h.fillText(name,x+w-8*u,y+d*.51,w*.55);
  h.restore();
}
