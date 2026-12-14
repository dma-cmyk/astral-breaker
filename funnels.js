// AX-17 / Aster & Erebos / Thorn. These are arcade companions: the game
// clock controls their entrance, volley, counter and retreat. No extra input.
import {V,Hull,node,near,clamp,lerp,ease} from './airframe.js?v=frame1';
import {W,H,unit as U,narrow,fx as c,project,fromScreen,ship,fxTier,reducedMotion,podLayer} from './view.js?v=frame1';
import {RELEASE_AT} from './overdrive-cue.js?v=frame1';
const {min,max,sin,cos,PI,atan2}=Math,TAU=PI*2;
const LOCK=.73,STRIKE=1.91,END=2.73;
export const RADIUS=2.5;
const pair=i=>i>>1,sign=i=>i%2?1:-1;
const armed=g=>g.limit>0&&10-g.limit>=RELEASE_AT;
export function freshFunnels(){
  return {count:2,since:[0,0,0],cycle:0,wait:1.25,shots:0,kills:0,casts:0,hits:0,
    ring:null,riposte:false,counters:0,allies:Array.from({length:6},()=>({trail:[],pulse:0})),foes:Array.from({length:6},()=>({trail:[]}))};
}
export function ringThreat(g){
  const r=g.funnels?.ring;
  return !!(r?.mark&&!r.fired&&STRIKE-r.age<=.55&&r.mark.distanceToSquared(g.p)<RADIUS**2);
}
// A single marked disk is dangerous, not the six harmless spokes. Its centre
// freezes well ahead of the pulse: moving out OR a normal roll will work.
export function bossFunnels(g,dt,audio,hurt){
  const s=g.funnels,b=g.boss;
  b.orbitT-=dt;
  if(b.orbitT<=0&&!s.ring&&!g.beam&&(!g.raid||g.raid.passing)){
    const source=project(b.core?.pos||b.parts.find(e=>e.alive)?.pos||g.p);
    s.ring={age:0,mark:null,fired:false,x:clamp(source.x/W,.35,.65),y:clamp(source.y/H,.22,.49),turn:s.casts++%2?1:-1};
    for(const f of s.foes)f.trail.length=0;
    audio.play('locked',{gain:.73,pitch:-6});
    b.orbitT=b.core?6.9:7.4;
  }
  const r=s.ring;
  if(!r)return;
  r.age+=dt;
  if(!r.mark&&r.age>=LOCK){r.mark=g.p.clone();audio.play('warning',{pitch:-4,gain:.87});}
  if(!r.fired&&r.age>=STRIKE){
    r.fired=true;audio.play('beam',{pitch:-5,gain:.96});g.shake=max(g.shake,.29);
    const hp=g.hp;
    if(r.mark.distanceToSquared(g.p)<RADIUS**2)hurt(14);
    if(g.hp<hp)s.hits++;
  }
  if(r.age>=END)s.ring=null;
}
function volley(g,s,audio){
  // Light escorts take first priority, then spread the rest across the
  // largest number of distinct visible targets. Never consume a player lock.
  const targets=g.actors.filter(e=>e.inView&&e.alive&&e.pos.z<0);
  if(!targets.length)return;
  targets.sort((a,b)=>(!!b.minion-!!a.minion)||a.proj.x-b.proj.x);
  const hot=armed(g),counter=s.riposte;
  let n=0;
  for(let i=0;i<s.count;i++){
    if(g.time-s.since[pair(i)]<.49&&!counter)continue;
    const a=s.allies[i],e=targets[(n++ +s.cycle)%targets.length];
    a.mark=e;a.wind=counter?.035:.115+pair(i)*.049;
    a.counter=counter;a.hot=hot||counter;
  }
  if(!n)return;
  if(counter)s.counters++;
  s.riposte=false;s.cycle++;s.wait=hot?.94:1.43;
  audio.play('aster',{gain:counter?.89:hot?.7:.54,pan:s.cycle%2?.64:-.64,pitch:counter?5:hot?3:0});
}
export function stepFunnels(g,dt,audio,damage){
  const s=g.funnels,lv=g.horde.lv,want=lv>=4?6:lv>=2?4:2;
  if(s.count<want){
    while(s.count<want){s.since[s.count>>1]=g.time;s.count+=2;}
    audio.play('locked',{gain:.71,pitch:3});
  }
  if((s.wait-=dt)<=0||s.riposte)volley(g,s,audio);
  for(let i=0;i<s.count&&!g.clear&&!g.dead;i++){
    const a=s.allies[i];a.pulse=max(0,a.pulse-dt);
    if(!a.mark||(a.wind-=dt)>0)continue;
    let e=a.mark;a.mark=null;
    if(!e.alive||!e.inView||e.pos.z>=0)e=g.actors.find(t=>t.alive&&t.inView&&t.pos.z<0);
    if(!e)continue;
    a.end=e.pos.clone();a.pulse=.23;s.shots++;
    const power=e.minion?16:e.kind==='drone'?10:5;
    damage(e,power*(a.counter?1.8:a.hot?1.18:1),'funnel');
    if(!e.alive)s.kills++;
  }
}

// Two mirrored fins around a luminous keel. Each set shares one geometry
// and one material across all six models, including the software renderer.
function buildPod(enemy){
  const root=node(),h=new Hull(),ink='101733',rail=enemy?'6a284d':'284f92';
  const shell=enemy?'de304c':'ecf9ff',edge=enemy?'ff9273':'77bdfb',light=enemy?'ff3457':'47ffdf';
  const tip=enemy?1.44:1.08;
  const section=(x,w,d)=>[[x,w,0],[x,0,d],[x,-w,0],[x,0,-d]];
  h.rings([section(-.91,.16,.15),section(-.19,.43,.32),section(tip,.09,.08)],[ink,rail,ink,rail]);
  for(const s of [-1,1]){
    const points=(...q)=>q.map(([x,y,z])=>[x,y*s,z]);
    const fin=points([tip-.18,.095,.1],[-.47,.21,.32],[-1.2,enemy?.97:.69,.06],[.14,.49,.11]);
    h.face(fin,shell).face([fin[0],fin[3],[.2,.38*s,-.09]],edge)
     .face([fin[3],fin[2],[-.58,.35*s,-.14],[.2,.38*s,-.09]],ink)
     .face(points([.1,.43,.16],[-.72,.58,.18],[-.33,.45,.29]),rail)
     .face(points([.51,.15,.22],[-.74,.16,.32],[-.47,.29,.36]),light,1);
  }
  h.face([[tip+.13,0,.11],[-.19,.12,.36],[-.68,0,.29],[-.19,-.12,.36]],light,1);
  h.face([[.64,0,.21],[-.2,.045,.38],[-.47,0,.35],[-.2,-.045,.38]],'ffffff',1);
  h.build(root,near);
  return Array.from({length:6},()=>{const m=root.clone();podLayer.add(m);return m;});
}
const whiteWing=buildPod(false),redWing=buildPod(true);
function pose(a,model,x,y,z,angle,size,t){
  const pos=fromScreen(x,y,z);
  model.position.copy(pos);model.rotation.set(.16*sin(4*t),-.11,angle,'ZXY');
  model.scale.setScalar(size/project(pos).s);
  a.x=x;a.y=y;a.size=size;a.angle=angle;
  if(a.trail.length&&a.trail.at(-1).t===t)return;
  a.trail.push({x:x/W,y:y/H,t});
  while(a.trail.length>10||a.trail[0].t<t-.23)a.trail.shift();
}
export function stageFunnels(g){
  const s=g.funnels;
  podLayer.visible=!!s&&!g.menu&&!g.dead&&!g.clear;
  if(!podLayer.visible)return;
  const t=g.time,r=s.ring,p=project(ship.root.position),slow=reducedMotion.matches;
  const spread=min(.46*W,.79*H),unit=max(8.5,15.7*U),motion=slow?.31:1;
  for(let i=0;i<6;i++){
    const j=pair(i),side=sign(i),a=s.allies[i],m=whiteWing[i];
    m.visible=i<s.count;
    if(m.visible){
      const open=ease(clamp((t-s.since[j])/.63));
      const k=t*1.79+j*TAU/3+side*.37,spin=t*1.14+j*TAU/3;
      const span=.67+motion*(.183*cos(k)+.081*sin(spin))+(slow?j*.048-.048:0);
      const farX=W*.50+side*span*spread;
      const farY=H*(.50+[.035,-.14,.155][j]+motion*(.112*sin(k)+.037*sin(spin)));
      const bloom=sin(open*PI)*motion;
      const x=lerp(p.x+side*2.7*p.s,farX,open)+side*spread*.20*bloom;
      const y=lerp(p.y,farY,open)-.21*H*bloom;
      const at=a.mark?.proj||(a.pulse?project(a.end):null);
      const angle=at?atan2(y-at.y,at.x-x):atan2(y-H*.34,W*.5-x);
      pose(a,m,x,y,-6-4*cos(k),angle,unit*(.65+.35*open)*(1+motion*.13*sin(spin)),t);
    }
    const foe=s.foes[i],other=redWing[i];
    other.visible=!!r;
    if(!r)continue;
    const hit=project(r.mark||g.p),travel=ease(clamp((r.age-i*.035)/.62)),back=ease(clamp((r.age-STRIKE-.22)/.6));
    const sweep=r.turn*((1-travel)*1.84+.14*sin(r.age*2)+back*1.59)*motion;
    const arc=TAU*i/6+sweep,reach=min(W*.37,H*.41);
    // The lower two shards should stay above the radio captions on phones
    // and above the dodge prompt on desktop. The marked disk never moves.
    const rise=min(reach*.87,H*.253),bottom=(narrow?.69:.755)*H;
    const cx=clamp(hit.x,reach+unit*1.6,W-reach-unit*1.6),cy=clamp(hit.y,.39*H,bottom-rise*.93);
    const open=travel*(1-back);
    const x=lerp(r.x*W,cx+cos(arc)*reach,open);
    const y=lerp(r.y*H,cy+sin(arc)*rise,open);
    pose(foe,other,x,y,-44+41*open,atan2(y-hit.y,hit.x-x),unit*(.34+1.02*open),t);
  }
}

function line(color,w){c.strokeStyle=color;c.lineWidth=w;c.stroke();}
function arc(x,y,r,color,w,start=0,end=TAU){
  c.beginPath();c.arc(x,y,r,start,end);line(color,w);
}
function flare(x,y,r,color){
  c.save();c.translate(x,y);
  c.beginPath();c.moveTo(-r*1.52,0);c.lineTo(-r*.21,-r*.21);c.lineTo(0,-r);
  c.lineTo(r*.21,-r*.21);c.lineTo(r*1.52,0);c.lineTo(r*.21,r*.21);c.lineTo(0,r);c.lineTo(-r*.21,r*.21);
  c.closePath();c.fillStyle=color;c.fill();c.restore();
}
function trace(a,color,edge){
  if(reducedMotion.matches||a.trail.length<2)return;
  const pts=a.trail;c.beginPath();c.moveTo(pts[0].x*W,pts[0].y*H);
  for(let i=1;i<pts.length;i++)c.lineTo(pts[i].x*W,pts[i].y*H);
  if(!fxTier)line(edge,4.2*U);
  line(color,2.1*U);
}
function ray(a,q,color,edge,f){
  c.beginPath();c.moveTo(a.x,a.y);c.lineTo(q.x,q.y);
  const k=U*(.52+.48*f);
  if(!fxTier)line(edge,10.8*k);
  line(color,6*k);line('#f9ffff',2.2*k);
  flare(a.x,a.y,15*k,color);flare(a.x,a.y,9*k,'#ffffff');
}
export function drawFunnels(g){
  const s=g.funnels;if(!s||!podLayer.visible)return;
  c.save();c.lineCap='round';c.lineJoin='round';
  for(let i=0;i<s.count;i++){
    const a=s.allies[i];c.globalAlpha=.68;
    trace(a,'#7cfff4','#1472deaa');
    if(a.mark)flare(a.x,a.y,max(0,.16-a.wind)*72*U,'#e0ffff');
    if(!a.pulse)continue;
    const q=project(a.end),f=a.pulse/.23;
    if(q.d<1)continue;
    c.globalAlpha=clamp(f*1.81)*(reducedMotion.matches?.65:1);
    ray(a,q,a.hot?'#ffda46':'#00f8c1',a.hot?'#fd872994':'#0063c293',f);
    flare(q.x,q.y,12*U*f,'#daffff');
  }
  const r=s.ring;
  if(r){
    const q=project(r.mark||g.p),rad=RADIUS*q.s;
    const charge=clamp((r.age-LOCK)/(STRIKE-LOCK)),flash=clamp(1-(r.age-STRIKE)/.26);
    for(const a of s.foes){
      c.globalAlpha=.84;trace(a,'#ff5871','#7a0e4eab');
      if(!r.mark)continue;
      if(r.fired){
        if(flash>0){c.globalAlpha=flash;ray(a,q,'#ff2952','#ad083fad',flash);}
      }else{
        c.globalAlpha=.57+.33*charge;
        c.setLineDash([7*U,6*U]);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(q.x,q.y);
        line('#651038af',3.5*U);line('#ff5160',1.9*U);c.setLineDash([]);
        flare(a.x,a.y,(5+12*charge)*U,'#ff2042');
        flare(a.x,a.y,(3+8*charge)*U,'#fff9e4');
      }
    }
    if(r.mark&&flash>0){
      c.globalAlpha=flash;
      arc(q.x,q.y,rad,'#640b41af',6*U);line('#ff425e',3.4*U);
      c.fillStyle=r.fired?'#ff64749c':'#fc18532c';c.fill();
      if(r.fired)flare(q.x,q.y,rad*flash,'#ffefd8');
      else for(let i=0;i<6;i++){
        const a=i*TAU/6;
        arc(q.x,q.y,rad*(1.55-.55*charge),'#fff4cd',2.5*U,a-.31,a+.31);
      }
    }
  }
  c.restore();
}
