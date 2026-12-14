// Special enemy choreography. All action belongs to the combat clock: no
// wall timers, extra controls, separate input modes or persistent scene roots.
import {aceIds,rivals,initAce,aceMotion,aceAttack,aceZone,aceDefeat,aceArt,aceTell,aceMarker} from './aces.js?v=aces1';
export {aceAt} from './aces.js?v=aces1';
import {V,clamp,lerp,ease} from './airframe.js?v=aces1';
import {project,W,H,unit as U,fx,sky,hud,narrow,fxTier,reducedMotion} from './view.js?v=aces1';
const {min,max,sin,cos,abs,hypot,PI}=Math,TAU=PI*2;
const types=['dash','guard','phase','cinder','vesper',...aceIds];
const colors={dash:'#ffb839',guard:'#55ebff',phase:'#e89aff',cinder:'#ffbe3c',vesper:'#ff73cf'};
const titles={dash:'突進機',guard:'防壁機',phase:'転移機',cinder:'誘爆核',vesper:'ヴェスパー'};
const fleet=[
  {1:'dash',3:'cinder',5:'dash'},
  {0:'guard',1:'phase',3:'cinder',4:'dash',5:'phase',8:'dash',10:'cinder'},
  {0:'vesper',1:'phase',3:'cinder',6:'guard',7:'phase',10:'cinder'},
  {0:'guard',1:'dash',2:'phase',3:'phase',4:'cinder',5:'dash',7:'cinder',8:'guard',10:'phase',13:'dash',14:'cinder'}
];
export const roleAt=(wave,i)=>fleet[wave][i]||'';
export const hullAt=(role,base)=>role?5+types.indexOf(role):base;
export function encounter(){
  return {attack:null,ace:null,stage:-1,next:0,order:0,ripples:[],guards:[],stats:{
    rush:0,sweep:0,cross:0,hit:0,dodged:0,cancelled:0,warps:0,links:0,breaks:0,bursts:0,chains:0,vespers:0,aces:0,wraith:0,bulwark:0,needle:0}};
}
export function initRole(e,role,g){
  if(!role)return;
  e.role=role;e.flip=1;e.blink=0;e.warpT=1.61+(e.i%4)*.37;
  if(rivals[role])return initAce(g,e);
  e.hp=e.maxHP=Math.round(({dash:84,guard:147,phase:71,cinder:55,vesper:715})[role]*(1+g.cycle*.17));
  e.model.scale.setScalar(({dash:1.26,guard:1.33,phase:1.14,cinder:1.19,vesper:1})[role]);
  if(role==='guard'){e.ward=true;e.links=[];}
  if(role==='vesper'){e.lag=0;e.pass=1e5;}
}
export function roleMotion(e,g,t,dt){
  if(!e.role)return;
  if(e.ace)return aceMotion(g,e,t);
  if(e.role==='vesper'){
    const f=ease(clamp(t/1.38)),slide=clamp(W/H*.88,.52,1);
    e.pos.set(g.p.x*.43+slide*(7.7*sin(t*.84)-15*(1-f)),
      3.4+g.p.y*.40+1.92*cos(t*1.24)+8*(1-f),lerp(-137,(narrow?-47:-34)+4.3*sin(t*1.32),f));
    e.model.rotation.set(-.063+.104*sin(.93*t),PI+.215*cos(.91*t),.119*sin(1.53*t)-.37*(1-f));
    e.ready=t>.66;return;
  }
  if(e.role==='cinder'){
    e.model.rotation.z=t*2.34+e.shift;
    e.pos.y+=2.21*sin(t*1.57+e.spin);
  }else if(e.role==='guard'){
    e.pos.x*=.74;e.pos.y+=1.42*sin(t*2.31);
    e.model.rotation.z=.14*sin(t*1.67);
  }else if(e.role==='phase'){
    const span=clamp(W/H*.89,.48,1);
    // The shifter leaves a bright gate and can reappear on either flank.
    // It briefly sheds its lock, never negating a salvo already in flight.
    e.warpT-=dt;e.blink=max(0,e.blink-dt);
    const x=e.pos.x*.5+g.p.x*.31;
    const shift=(e.i%2?1:-1)*span*13.8;
    if(e.warpT<=0&&e.ready&&e.pos.z< -21){
      e.warpT=3.22+(e.i%3)*.27;e.blink=.65;
      e.echo=e.pos.clone();e.echo.x=x+e.flip*shift;
      e.flip=-e.flip;g.encounter.stats.warps++;
    }
    e.pos.x=x+e.flip*shift;
    if(e.blink>.53)e.ready=false;
    e.model.rotation.z+=e.blink*3.7;
  }else if(e.role==='dash'){
    const a=g.encounter.attack;
    if(a?.source!==e)return;
    const k=clamp(a.age/a.wind),side=e.i%2?1:-1;
    if(k<1){
      const approach=ease(clamp((k-.57)/.43));
      e.pos.lerpVectors(a.start,a.mark,approach);e.pos.z=min(-4.7,e.pos.z);
      e.pos.x+=side*sin(PI*k)*clamp(W/H,.4,1)*9.5;
      e.pos.y+=sin(PI*k)*6.6;e.model.rotation.z=-side*1.48*k;
    }else{
      const q=ease(clamp((a.age-a.wind)/.69));
      e.pos.lerpVectors(a.mark,e.pos,q);
      e.pos.z=min(-4.7,e.pos.z);e.pos.x-=side*22*sin(PI*q);e.pos.y+=10.2*sin(PI*q);
      e.model.rotation.z=-side*(1-q)*1.48;
    }
  }
}
// A cyan pylon shares its shield with two nearby escorts until its own
// plating breaks. It does not make anyone invulnerable.
export function roleMultiplier(e){
  if(e.ward)return .8;
  return e.link?.alive&&e.link.ward ? .62 : 1;
}
export function roleHit(g,e,audio){
  if(e.ward&&e.hp<e.maxHP*.55){
    e.ward=false;e.shatter=.48;g.encounter.stats.breaks++;
    audio.play('break',{pitch:6,gain:.50});
  }
  if(e.hp>0)return;
  const s=g.encounter;
  if(s.attack?.source===e&&!s.attack.fired){s.attack=null;s.stats.cancelled++;s.next=max(s.next,g.waveT+2.24);}
  if(e.ace){aceDefeat(g,e);return;}
  if(e.role==='cinder'){
    s.stats.bursts++;audio.play('explosion',{pitch:4,gain:.79});
    s.ripples.push({at:e.pos.clone(),age:0,seen:new Set(),r:23});
    if(s.ripples.length>6)s.ripples.shift();
  }else if(e.role==='vesper'){
    s.stats.vespers++;audio.play('explosion',{pitch:-4,gain:.91});
    g.flash=max(g.flash,.16);g.shake=max(g.shake,.56);
    s.ripples.push({at:e.pos.clone(),age:0,seen:new Set(),r:34,large:true});
  }
}
function links(g,s,dt){
  s.guards.length=0;
  for(const e of g.actors){
    e.link=null;
    if(e.role!=='guard')continue;
    if(e.shatter)e.shatter=max(0,e.shatter-dt);
    e.links.length=0;
    if(e.alive&&e.ready&&e.ward&&e.inView)s.guards.push(e);
  }
  for(const e of s.guards){
    for(const other of g.actors){
      if(e.links.length>=2)break;
      if(other===e||other.link||!other.alive||!other.inView||other.ward||other.ace||other.role==='vesper')continue;
      if(e.pos.distanceToSquared(other.pos)>25**2)continue;
      other.link=e;e.links.push(other);
    }
    if(e.links.length&&!e.didLink){s.stats.links++;e.didLink=true;}
  }
}
function inZone(a,p){
  if(a.source.ace)return aceZone(a,p);
  const x=p.x-a.mark.x,y=p.y-a.mark.y;
  if(a.kind==='rush')return x*x+y*y<a.width**2;
  return a.kind==='cross'?abs(abs(y)-.43*abs(x))<a.width:abs(y)<a.width;
}
export function roleThreat(g){
  const a=g.encounter?.attack;
  return !!(a&&!a.fired&&a.wind-a.age<.54&&inZone(a,g.p));
}
export function roleCue(g){
  const a=g.encounter?.attack;
  if(!a||a.fired)return '';
  if(!inZone(a,g.p))return '圏外へ離脱　そのまま抜けろ';
  if(a.source.ace)return a.source.ace.cue;
  return a.kind==='rush'?'突進注意　赤い円の外へ':a.kind==='cross'?'触腕交差　赤い帯の外へ':'触腕一閃　上下に避けろ';
}
function start(g,s,e,audio){
  if(e.ace){
    s.attack=aceAttack(g,e);
    s.order++;s.stats[e.role]++;s.next=g.waveT+3.57;
    audio.play('warning',{gain:.65,pitch:e.role==='wraith'?6:e.role==='bulwark'?-6:1});
    return;
  }
  const kind=e.role==='dash'?'rush':s.order?'cross':'sweep';
  const wind=kind==='rush'?1.26:kind==='cross'?1.46:1.52;
  s.attack={kind,source:e,start:e.pos.clone(),age:0,fired:false,wind,width:kind==='rush'?2.34:kind==='cross'?1.39:1.91,mark:g.p.clone()};
  s.order++;s.stats[kind]++;s.next=g.waveT+(kind==='rush'?5.07:4.28);
  audio.play('warning',{gain:kind==='rush'?.53:.85,pitch:kind==='rush'?7:-7});
}
export function stepHostiles(g,dt,audio,hurt,damage){
  const s=g.encounter;
  if(g.boss||g.dead||g.clear)return;
  if(s.stage!==g.wave){
    s.attack=null;s.stage=g.wave;s.order=0;s.next=(g.wave-1)%4===2?.78:1.04;
    s.ripples.length=0;
    s.ace=g.actors.find(e=>e.ace);
    if(s.ace){
      s.next=s.ace.cast;
      // Give endless-mode wingmen a later beat; their extra volley should
      // not land during the rival's warning or the same roll cooldown.
      if(g.horde?.endless)g.horde.spray=s.ace.cast+s.ace.ace.wind+.29;
    }
  }
  links(g,s,dt);
  // Each reactor has one bounded expanding hit wave. Chain detonation starts
  // on the next tick, never as recursive damage in an actor's death routine.
  for(let i=s.ripples.length-1;i>=0;i--){
    const r=s.ripples[i];r.age+=dt;
    if(r.age>.65){s.ripples.splice(i,1);continue;}
    const reach=r.r*ease(clamp(r.age/.43));
    for(const e of g.actors){
      if(r.seen.size>=9)break;
      if(!e.alive||!e.inView||r.seen.has(e)||e.pos.distanceToSquared(r.at)>reach*reach)continue;
      r.seen.add(e);s.stats.chains++;
      damage(e,r.large?65:38,'chain');
    }
  }
  if(!s.attack&&g.waveT>=s.next&&(!g.raid||g.raid.passing)){
    // A rival gets its own opening, then hands the attack slot to the
    // surviving dash pilots. Vesper's separate encounter is unchanged.
    const e=s.ace?.alive&&!s.ace.castStarted?s.ace:
      g.actors.find(e=>e.alive&&e.inView&&(e.role==='vesper'||e.role==='dash')&&e.pos.z< -22);
    if(e)start(g,s,e,audio);
  }
  const a=s.attack;if(!a)return;
  a.age+=dt;
  if(!a.fired&&a.age>=a.wind){
    a.fired=true;
    const hp=g.hp;
    if(inZone(a,g.p))hurt(a.source.ace?.harm||(a.kind==='rush'?9:13));
    if(g.hp<hp)s.stats.hit++;else s.stats.dodged++;
    audio.play(a.kind==='rush'?'dodge':'blade',{pitch:a.kind==='rush'?3:-5,gain:.89});
    g.shake=max(g.shake,a.kind==='rush'?.19:.34);
  }
  if(a.age-a.wind>.70)s.attack=null;
}
// Paint the rooted part of each tentacle on the sky layer, so it disappears
// behind the airframe. The marked danger strip lives above all the fireworks.
function pen(c,color,w){c.strokeStyle=color;c.lineWidth=w;c.stroke();}
function beam(c,x,y,u,v,col,w){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);pen(c,col,w);}
function ellipse(c,x,y,rx,ry,rot,col,w,a=0,b=TAU){
  c.beginPath();c.ellipse(x,y,max(.01,rx),max(.01,ry),rot,a,b);pen(c,col,w);
}
function crystal(c,x,y,w,h,rot,col){
  c.save();c.translate(x,y);c.rotate(rot);c.beginPath();c.moveTo(0,-h);c.lineTo(w,0);c.lineTo(0,h);c.lineTo(-w,0);c.closePath();c.fillStyle=col;c.fill();c.restore();
}
function tendril(g,e,i,a){
  const c=sky,j=i>>1,side=i%2?1:-1,t=g.time,motion=reducedMotion.matches?.36:1;
  const q=project(e.model.localToWorld(V(side*(2.86+j*2.26),-.89+j*.38,-3.18-j*.14)));
  if(q.d<1)return;
  const base=e.proj,at=q.x<base.x?-1:1;
  const wave=t*(1.91+j*.154)+i*1.4,reach=min(W*.49,H*.85);
  let x=base.x+at*reach*(.52+.115*j+.11*sin(wave)*motion);
  let y=base.y+H*((j-1.45)*.132+.089*cos(wave*.89)*motion+.083);
  const charge=a?clamp(a.age/a.wind):0,hit=a?clamp((a.age-a.wind)/.70):0;
  let lash=0;
  if(a){
    // The claws accelerate through the marked band, then recoil as one.
    const k=ease(clamp((charge-.51)/.48))*(1-ease(clamp((hit-.29)/.71)));
    const atX=(i+.5)/8*W,mark=project(a.mark);
    const direction=a.kind==='cross'?(i%2?.43:-.43):0;
    const py=mark.y+(atX-mark.x)*direction;
    const swipe=min(W*.156,H*.26)*sin(PI*clamp(hit*2.02))*at;
    x=lerp(x,atX+swipe,k);y=lerp(y,py+swipe*direction,k);
    lash=k;
  }
  const flex=motion*(.81-.56*lash),bend=(j%2?-1:1)*H*(.105+.091*sin(wave*.84))*flex;
  const x1=q.x+at*reach*(.42+.075*j),y1=q.y-H*(.14+.069*j)*flex;
  const x2=x+at*reach*(.113+.165*cos(wave*.74))*flex,y2=y+bend-H*.105*lash;
  const width=clamp(base.s*.97,6*U,16*U);
  const color=hit>0&&hit<.32?'#fff8b0':charge>.56?'#ff3c74':'#fa66cd';
  c.beginPath();c.moveTo(q.x,q.y);c.bezierCurveTo(x1,y1,x2,y2,x,y);
  pen(c,'#110f32',width*1.12);pen(c,'#5e447d',width*.86);
  if(fxTier!==2){c.setLineDash([width*.73,width*.37]);pen(c,'#afa1cf',width*.65);c.setLineDash([]);}
  pen(c,'#441948',width*.47);pen(c,color,width*.23);
  if(!fxTier&&!reducedMotion.matches){
    c.setLineDash([width*.84,width*6.3]);c.lineDashOffset=-t*126*U;pen(c,'#fff1ce',width*.18);c.setLineDash([]);
  }
  const rot=Math.atan2(y-y2,x-x2)-PI*.5,r=width*1.02;
  crystal(c,x,y,r*.86,r*2.24,rot,'#14112b');
  crystal(c,x,y,r*.61,r*1.92,rot,color);
  crystal(c,x,y,r*.31,r*1.23,rot,'#fffaec');
  if(lash>.71){
    const p=clamp((lash-.71)/.29);
    ellipse(c,x,y,r*(.84+1.52*p),r*(.84+1.52*p),0,'#ff6286',2.3*U);
  }
}
function guardArt(e,p){
  if(!e.ward&&!e.shatter)return;
  const c=fx,r=clamp(p.s*4.25,17*U,71*U),k=e.ward?0:1-e.shatter/.48;
  c.globalAlpha=1-k;
  if(e.ward)for(const a of e.links){
    if(!a.alive||!a.inView)continue;
    beam(c,p.x,p.y,a.proj.x,a.proj.y,'#135eb2b5',4.4*U);
    beam(c,p.x,p.y,a.proj.x,a.proj.y,'#80fffc',1.7*U);
  }
  for(let i=0;i<6;i++){
    const a=i*PI/3,b=a+PI/3;
    const dx=k*k*r*1.1*cos(a+.51),dy=k*k*r*1.1*sin(a+.51);
    beam(c,p.x+dx+r*cos(a),p.y+dy+r*sin(a)*.8,p.x+dx+r*cos(b),p.y+dy+r*sin(b)*.8,'#1452ab',4.3*U);
    pen(c,'#78fffd',2.2*U);
  }
  c.globalAlpha=1;
}
function accents(g,e){
  const p=e.proj;if(!e.inView||!p||p.d<1)return;
  const c=fx,t=g.time;
  if(e.ace)return aceArt(g,e);
  if(e.role==='guard')guardArt(e,p);
  if(e.role==='phase'&&e.blink>0){
    const q=project(e.echo),k=e.blink/.65;
    c.globalAlpha=k;
    for(const a of [p,q]){
      if(a.d<1)continue;
      const r=(1.47+2.38*k)*a.s;
      ellipse(c,a.x,a.y,r*.37,r,.33,'#7532ca',6*U);
      pen(c,'#fdc3ff',2.6*U);ellipse(c,a.x,a.y,r*.49,r*1.16,.33,'#f9e3ff',1.4*U);
    }
    c.globalAlpha=1;
  }
  if(e.role==='cinder'){
    const r=clamp(p.s*2.74,9*U,56*U);
    for(let i=0;i<4;i++){
      const a=(reducedMotion.matches?0:t*2.5)+i*PI*.5;
      ellipse(c,p.x,p.y,r,r,0,'#6e1822',4.4*U,a,a+.94);pen(c,'#ffdc5e',2.4*U);
    }
  }
  if(e.role==='dash'){
    const a=g.encounter.attack,c=sky;
    const len=clamp((a?.source===e?8.3:3.56)*p.s,9*U,H*.38),angle=.79*sin(t+e.shift);
    const x=p.x+len*sin(angle),y=p.y-len*cos(angle);
    beam(c,x,y,p.x,p.y,'#ed4c27b7',5*U);pen(c,'#fff6a2',2*U);
  }
}
export function drawHostiles(g){
  if(g.dead||g.clear||g.boss||g.menu)return;
  const s=g.encounter,a=s.attack;
  sky.save();sky.lineCap='round';fx.save();fx.lineCap='round';
  for(const e of g.actors){
    if(!e.role||!e.alive)continue;
    if(e.role==='vesper'&&e.proj?.d>2){
      for(let i=0;i<8;i++)tendril(g,e,i,a?.source===e?a:null);
    }else accents(g,e);
  }
  for(const r of s.ripples){
    const p=project(r.at),k=clamp(r.age/.43);if(p.d<2)continue;
    const radius=r.r*p.s*ease(k);
    fx.globalAlpha=1-clamp(r.age/.65);
    ellipse(fx,p.x,p.y,radius,radius*.89,.12,r.large?'#771689':'#fa5f00',10*U);
    pen(fx,r.large?'#ff91fa':'#ffe453',5.6*U);pen(fx,'#fffced',2.1*U);
    for(let i=0;i<8;i++){
      const angle=i*TAU/8+.37;
      crystal(fx,p.x+radius*cos(angle),p.y+radius*.89*sin(angle),3*U,14*U,angle-PI/2,'#fff39f');
    }
  }
  sky.restore();fx.restore();
}
function stripe(a,slope,k,fade){
  const c=fx,dy=a.width,p=a.mark;
  // Near a flight boundary, the chase camera can put one distant end
  // behind the eye. Clip that end instead of dropping the entire warning.
  const ends=h=>{
    const at=x=>project(a.kind==='bulwark'
      ?{x:p.x+h,y:p.y+x,z:0}:{x:x+p.x,y:p.y+slope*x+h,z:0});
    return [-88,88].map(x=>{
      const end=at(x);
      if(end.d>=2)return end;
      const mid=at(0);
      return mid.d>2?at(x*(mid.d-2)/(mid.d-end.d)):mid;
    });
  };
  const [l,r]=ends(dy),[u,v]=ends(-dy);
  const active=a.fired;
  c.globalAlpha=fade;
  if(min(l.d,r.d,u.d,v.d)<1)return;
  c.beginPath();c.moveTo(l.x,l.y);c.lineTo(r.x,r.y);c.lineTo(v.x,v.y);c.lineTo(u.x,u.y);c.closePath();
  c.fillStyle=active?'#ff28568f':'#e914493c';c.fill();
  pen(c,'#7a124aa9',4.9*U);pen(c,active?'#ffca65':'#ff546a',2.5*U);
  const [x,y]=ends(0);
  if(!active)c.setLineDash([10*U,7*U]);
  beam(c,x.x,x.y,y.x,y.y,active?'#ff405c':'#fff1ca',U*(active?16:2));
  c.setLineDash([]);
  if(active)pen(c,'#fff0a7',6*U);
  else{
    for(const side of [-1,1]){
      const [a,b]=ends(dy*side*(1-k));
      beam(c,a.x,a.y,b.x,b.y,'#ffcda199',1.45*U);
    }
  }
}
export function hostileTell(g){
  const a=g.encounter?.attack;
  if(!a||g.boss||g.dead||g.clear)return;
  const q=project(a.mark),k=clamp(a.age/a.wind),fade=clamp(1-(a.age-a.wind)/.32);
  if(fade<=0||q.d<1)return;
  const c=fx;c.save();c.lineCap='round';
  if(a.source.ace){
    if(!a.spots)stripe(a,a.slope||0,k,fade);
    aceTell(a,k,fade);
  }else if(a.kind==='rush'){
    const r=q.s*a.width,p=a.source.proj;
    c.globalAlpha=fade;
    if(!a.fired&&p?.d>1){
      c.setLineDash([7*U,6*U]);beam(c,p.x,p.y,q.x,q.y,'#ff7946',3.3*U);c.setLineDash([]);
    }
    ellipse(c,q.x,q.y,r,r,0,'#822034c9',5*U);pen(c,'#ff7336',2.9*U);
    c.fillStyle=a.fired?'#ffa04b9f':'#ff2e412b';c.fill();
    if(!a.fired){
      const b=r*(1.49-.49*k);
      for(let i=0;i<4;i++)ellipse(c,q.x,q.y,b,b,0,'#fff7bf',2.5*U,i*PI*.5+.2,i*PI*.5+.97);
    }
  }else if(a.kind==='cross'){
    stripe(a,.43,k,fade);stripe(a,-.43,k,fade);
  }else stripe(a,0,k,fade);
  c.restore();
}
// Keep labels to a single focus plus a status bar on the large encounter.
export function hostileMarker(g,e){
  if(!e.role||!e.inView||!e.proj)return false;
  if(e.ace){aceMarker(g,e);return true;}
  const p=e.proj,c=hud,big=e.role==='vesper',color=colors[e.role];
  if(!big&&e!==g.focus)return false;
  const y=big?p.y-clamp(4.48*p.s,26*U,99*U):p.y-clamp(2.21*p.s,16*U,50*U)-17*U;
  const w=big?min(W*.45,176*U):67*U,d=(big?25:19)*U;
  const x=clamp(p.x-w/2,4,W-w-4);
  c.save();c.fillStyle='#0e0e31e9';c.fillRect(x,y-d/2,w,d);
  c.fillStyle=color;c.fillRect(x,y-d/2,2.7*U,d);
  c.textBaseline='middle';c.textAlign='center';
  c.font='700 '+max(10,Math.round((big?15:13)*U))+'px Chakra,Arial,"Yu Gothic",sans-serif';
  c.fillText(big?'VESPER  /  触腕獣':e.role==='guard'&&!e.ward?'防壁破壊':titles[e.role],x+w*.5,y,w-6*U);
  if(big){
    c.fillStyle='#251039';c.fillRect(x,y+d*.5,w,6*U);c.fillStyle='#ff55ac';c.fillRect(x,y+d*.5,w*e.hp/e.maxHP,5*U);
    crystal(c,p.x,p.y,5.6*U,8*U,0,'#fff6d3');
  }
  c.restore();return big;
}
