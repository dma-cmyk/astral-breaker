import {V,clamp,lerp} from './airframe.js?v=frame1';
import {W,H,narrow,unit as U,sky,fx as c,hud as h,ship,project,carrier,canTouch,fxTier,reducedMotion} from './view.js?v=frame1';
import {forms,guns} from './battle.js?v=frame1';
import {drawHostiles,hostileTell,hostileMarker,roleCue} from './hostiles.js?v=frame1';
import {drawFunnels,RADIUS} from './funnels.js?v=frame1';
import {drawHorde} from './horde.js?v=frame1';
import {drawStarbreak,starbreakHud} from './starbreak.js?v=frame1';
import {cutting,ignited,limitMeter,cutIn,limitRect} from './overdrive.js?v=frame1';
const {PI,cos,sin,abs,min,max}=Math,TAU=PI*2,cyan='#6df6ff',red='#ff435e',gold='#ffdc77',white='#ffffff',navy='#021834df';
const stamps=new Map();
function glow(x,y,r,color,alpha=1,ratio=1){
  if(!isFinite(x+y+r)||x<-r||x>W+r||y<-r||y>H+r||r<=0||r>W*2)return;
  if(!stamps.has(color)){
    const b=document.createElement('canvas');b.width=b.height=96;const z=b.getContext('2d');
    const grad=z.createRadialGradient(48,48,0,48,48,48);
    for(let [at,a] of [[0,'ff'],[.13,'c7'],[.36,'52'],[.67,'12'],[1,'00']])grad.addColorStop(at,color+a);
    z.fillStyle=grad;z.fillRect(0,0,96,96);stamps.set(color,b);
  }
  c.globalAlpha=clamp(alpha);c.drawImage(stamps.get(color),x-r,y-r*ratio,r*2,r*2*ratio);c.globalAlpha=1;
}
function ring(ctx,x,y,r,col,w=1,a=0,b=TAU){
  ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.arc(x,y,r,a,b);ctx.stroke();
}
function disc(ctx,x,y,r,col){ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();}
function line(ctx,x,y,u,v,color,w=1){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();}
function plume(o,depth,g){
  const p=project(o.getWorldPosition(V())),q=project(o.localToWorld(V(0,0,depth)));
  if(p.d<.3||q.d<.15)return;
  const r=p.s*((ignited(g)?.415:.31)+.049*sin(g.time*62)),col=ignited(g)?'#ffb638':ship.scheme.glow;
  
  const a=Math.atan2(q.y-p.y,q.x-p.x),len=Math.hypot(q.x-p.x,q.y-p.y);
  c.save();c.translate(p.x,p.y);c.rotate(a);
  if(g.menu)c.globalAlpha=.65;
  const color=c.createLinearGradient(0,0,max(1,len),0);
  color.addColorStop(0,'#fcffff');color.addColorStop(.18,ignited(g)?'#fff5b0':'#b0fdff');color.addColorStop(.55,col+'8d');color.addColorStop(1,col+'00');
  c.fillStyle=color;c.beginPath();c.moveTo(0,-r);c.lineTo(len,-r*.2);c.lineTo(len,r*.2);c.lineTo(0,r);c.closePath();c.fill();
  c.restore();
  glow(p.x,p.y,r*4.9,col,g.menu?.55:.89);glow(p.x,p.y,r*5.5,ignited(g)?gold:'#9cfaff',.7,.093);if(!g.menu)disc(c,p.x,p.y,max(1,r*.58),'#fcffff');
}
function engines(g){
  if(g.dead)return;
  const depth=g.menu?6:2.85+g.boost*3+g.surge*3.8+(ignited(g)?2.28:0);
  for(let a of ship.nozzles)plume(a,depth,g);
  if(!g.menu&&g.morph>.4)for(const a of ship.vents)plume(a,depth*.94,g);
  if(g.menu)return;
  for(const a of ship.wingtips){
    const p=project(a.getWorldPosition(V())),q=project(a.localToWorld(V(-.21,0,6.3)));
    if(p.d<.4||q.d<.2)continue;
    const gr=c.createLinearGradient(p.x,p.y,q.x,q.y);gr.addColorStop(0,'#d6faffee');gr.addColorStop(1,'#b5edff00');
    line(c,p.x,p.y,q.x,q.y,gr,(1.68+g.boost*2.5)*U);glow(p.x,p.y,11*U,cyan,.86);
  }
  if(g.glide){
    const p=project(ship.root.position),k=g.glide.k;
    c.save();c.globalAlpha=g.surge*.86;
    for(let i=0;i<3;i++){
      const a=i*TAU/3+g.sign*k*TAU;
      ring(c,p.x,p.y,(5.8+k*1.2)*p.s,cyan+'ba',U*(1.5+i),a,a+.86);
    }
    c.restore();
  }
}
// Two ribbons trace actual animated wingtips through the loop. Use world
// points so the wake keeps its perspective as the camera pulls back.
function wingWake(g){
  if(g.trails.length<2||reducedMotion.matches)return;
  c.save();c.lineJoin='round';c.lineCap='round';
  for(let side=0;side<2;side++){
    const pts=g.trails.map(q=>{
      const age=(g.time-q.t)/.41,a=q.edge[side];
      return {...project({x:a.x,y:a.y,z:a.z+age*6.9}),age};
    });
    const tint=ignited(g)?'#ff9529':side===0?'#00cfff':'#4d85ff';
    for(let band=0;band<4;band++){
      const start=Math.floor((pts.length-1)*band/4),end=Math.floor((pts.length-1)*(band+1)/4);
      if(end===start)continue;
      const p=pts[start],fade=clamp(1-(p.age+pts[end].age)*.5);
      c.beginPath();c.moveTo(p.x,p.y);
      for(let i=start+1;i<=end;i++)c.lineTo(pts[i].x,pts[i].y);
      for(const [color,width,alpha] of [[tint,14,.38],[ignited(g)?gold:'#72f4ff',5,.87],[white,2,1]]){
        c.globalAlpha=fade*alpha;c.strokeStyle=color;c.lineWidth=(.35+.65*fade)*width*U;c.stroke();
      }
    }
  }
  c.restore();
}
// Keep the curved plumes on the sky plane so that the airframe and the
// readable silhouette of a roll are never buried in a screenful of smoke.
function hostileTrail(o){
  const m=o.swirl;if(o.age<0||m.history.length<2)return;
  const fade=clamp(1-(o.age-o.max)/.51),scale=clamp(o.age/o.max);
  const width=(.95+2.23*scale)*U*m.flare*(o.heavy?.9:1);
  const s=sky;
  s.beginPath();let visible=false,prev=false;
  for(let i=0;i<m.history.length;i+=1+fxTier){
    const pt=m.history[i];
    const p=project(pt);
    if(p.d<3){prev=false;continue;}
    if(p.x>-90&&p.y>-90&&p.x<W+90&&p.y<H+90)visible=true;
    if(prev)s.lineTo(p.x,p.y);else s.moveTo(p.x,p.y);prev=true;
  }
  if(!visible)return;
  const tip=project(o.pos);
  if(tip.d>3&&prev)s.lineTo(tip.x,tip.y);
  s.globalAlpha=fade*m.flare;
  if(!fxTier){s.lineWidth=width*2.15;s.strokeStyle='#83204f94';s.stroke();}
  s.lineWidth=width*1.48;s.strokeStyle='#ff5d53ed';s.stroke();
  s.lineWidth=width*.88;s.strokeStyle='#fff4e5';s.stroke();
  if(!fxTier&&m.j%3===0){
    // Irregular wisps in the oldest portion of a wake.
    s.globalAlpha=fade*.42;
    for(let i=1;i<m.history.length*.58;i+=3){
      const p=project(m.history[i]);
      if(p.d>4)disc(s,p.x,p.y,width*(1.9+.45*sin(i+m.angle)),'#ffe7db');
    }
  }
}
function hostileHead(o){
  if(o.age<0||o.age-o.max>.27)return;
  const m=o.swirl,p=project(o.pos);
  if(p.d<3||p.x< -100||p.y< -100||p.x>W+100||p.y>H+100)return;
  const k=o.age/o.max,n=m.history.length;
  const q=project(m.history[max(0,n-2)]||o.src);
  const a=Math.atan2(p.y-q.y,p.x-q.x);
  const r=clamp(p.s*.22,2.48*U,10*U),x=p.x,y=p.y;
  if(fxTier===2){
    // Keep every incoming tip visible, even at the lowest detail level.
    line(c,x,y,x-r*6*cos(a),y-r*6*sin(a),'#fb1847',r*1.95);
    disc(c,x,y,r*1.22,'#ff143a');disc(c,x,y,r*.67,'#fff7b8');
    if(m.j===0&&k>.59&&k<.98&&!o.tested){
      const center=project(o.to);
      ring(c,center.x,center.y,(1-k)*center.s*2.85+7*U,'#f91d438f',1.75*U);
    }
    return;
  }
  const flare=clamp(1-o.age*6),tint='#ff263f';
  glow(x,y,r*(6.5+flare*6.8),tint,.82);
  if(flare>.05)glow(x,y,r*22,'#ffbe69',flare,.071);
  c.save();c.translate(x,y);c.rotate(a);
  c.scale(r,r);
  // Bright, warm comet core; dark small dart with two scarlet fins.
  c.fillStyle='#ff352e';c.beginPath();c.moveTo(-8,0);c.lineTo(-.84,-1.18);c.lineTo(-.84,1.18);c.closePath();c.fill();
  c.fillStyle='#fff4ae';c.beginPath();c.moveTo(-5.64,0);c.lineTo(-1,-.55);c.lineTo(-1,.55);c.closePath();c.fill();
  c.beginPath();c.moveTo(2.74,0);c.lineTo(.95,-.66);c.lineTo(-.8,-.66);c.lineTo(-2.04,-1.31);
  c.lineTo(-1.74,0);c.lineTo(-2.04,1.31);c.lineTo(-.8,.66);c.lineTo(.95,.66);c.closePath();
  c.fillStyle='#361a3a';c.fill();c.lineWidth=.19;c.strokeStyle='#ff4b43';c.stroke();
  line(c,-1.35,-.23,1.24,-.23,'#ffe7dc',.47);
  disc(c,1.46,0,.59,'#ff243c');disc(c,-1.55,0,.5,'#fff4a3');
  c.restore();
  // Only one shrinking ring per cluster, not dozens of stacked markers.
  if(m.j===0&&k>.59&&k<.98&&!o.tested){
    const center=project(o.to),radius=(1-k)*center.s*2.85+7*U;
    ring(c,center.x,center.y,radius,'#f91d438f',1.75*U);
  }
}
function incoming(g){
  const r=g.raid;if(!r||g.dead||g.clear||g.banner||r.age>r.duration+.19)return;
  const u=U,delay=clamp((r.duration+.19-r.age)*3.7);
  const edge=cutting(g)&&(narrow||g.boss||W<925*u);
  const right=W-(edge?max(64,74*u):0);
  const room=right-(narrow?14+300*u:g.boss?W*.5+min(453*u,W*.365)*.5+5:349*u);
  const w=edge?max(83*u,min(209*u,room)):209*u;
  const x=edge?right-w:(W-w)*.5;
  // Portrait stacks score and boss gauges above the aircraft.
  const y=edge?(narrow?15:min(18*u,H*.033)):narrow?16+(g.boss?155:175)*u:W<925*u?111*u:g.boss?88*u+18:18*u+6;
  h.save();h.globalAlpha=delay;plate(x,y,w,31*u,'#39152be8','#ff6277');
  for(let i=0;i<3;i++){
    const left=x+(13+i*7)*u;
    line(h,left,y+21*u,left+5*u,y+10*u,'#ff5065',3.3*u);
  }
  if(w>=188*u)label('敵ミサイル',x+46*u,y+16*u,16,white);
  label('× '+r.n,x+w-14*u,y+16*u,20,'#ffb4a3','right',false,true);
  gauge(x+7*u,y+29*u,w-14*u,2*u,r.age/r.duration,'#ff6474');h.restore();
}
function trail(m){
  if(m.age<0||!m.history.length)return;
  // A fly-by may take a stroke behind the near plane. Exclude it instead
  // of handing an enormous, offscreen polyline to the Canvas rasterizer.
  const points=[],tail=m.history.length-1;
  for(let i=0;i<=tail;i=min(tail,i+1+fxTier)){
    const pt=project(m.history[i]);
    if(pt.d>1)points.push(pt);else points.length=0;
    if(i===tail)break;
  }
  const n=points.length;if(!n)return;
  const p=points[n-1],f=clamp(m.fade/.64);
  if(n>1&&fxTier){
    c.save();c.globalAlpha=f;c.lineJoin='round';
    c.beginPath();c.moveTo(points[0].x,points[0].y);
    for(let i=1;i<n;i++)c.lineTo(points[i].x,points[i].y);
    c.lineWidth=4.35*U;c.strokeStyle=m.prism?'#ba72ff':m.counter?'#01b1ed':m.hot?'#f5b544':'#6882a7';c.stroke();
    c.lineWidth=2.39*U;c.strokeStyle=m.prism?'#ffddff':m.counter?'#adffff':m.hot?'#fff5c7':'#fff';c.stroke();
    c.restore();
  }else if(n>1){
    c.save();c.globalAlpha=f;c.lineJoin='round';c.lineCap='round';
    for(const [extra,color] of [[2*U,m.prism?'#8036b9c2':m.counter?'#087cc7ab':m.hot?'#c8811f9b':'#48658b75'],[.22*U,m.prism?'#f2a5ffee':m.counter?'#67f8ffda':m.hot?'#fff199dc':'#ebf5ffc3'],[-1.22*U,'#fff']]){
      for(let k=0;k<3;k++){
        let i=Math.floor((n-1)*k/3),last=Math.floor((n-1)*(k+1)/3);
        if(last<=i)continue;
        let q=points[i];c.beginPath();c.moveTo(q.x,q.y);
        for(i++;i<=last;i++){q=points[i];c.lineTo(q.x,q.y);}
        c.lineWidth=max(.55,(4.11-k*.88)*U+extra);c.strokeStyle=color;c.stroke();
      }
    }
    c.restore();
  }
  if(!m.done){
    const col=m.prism?'#da9dff':m.counter?'#15eaff':'#ff8629',s=clamp(p.s*.34,2.2*U,7.4*U);
    glow(p.x,p.y,s*5.4,col);if(!fxTier)glow(p.x,p.y,s*6,'#ffde79',1,.09);
    disc(c,p.x,p.y,s*1.1,col);disc(c,p.x,p.y,s*.71,'#fffbe6');
    if(n>1){const q=points[n-2];line(c,q.x,q.y,p.x,p.y,'#fffbe8',s*.86);}
  }
}
function explosion(e){
  const p=project(e.p);if(p.d<1)return;
  const k=e.age/e.max,a=1-k,R=p.s*e.r*(.41+1.28*Math.sqrt(k)),x=p.x,y=p.y;
  const blue=e.type==='hit';
  if(x< -R*2||x>W+R*2||y< -R*2||y>H+R*2)return;
  if(fxTier===2){
    glow(x,y,R*2.05,blue?'#50beff':'#f44c1e',a*1.7);
    c.save();c.globalAlpha=a;
    disc(c,x,y,R*.71,blue?'#8addff':'#ffca51');
    disc(c,x,y,R*.42,'#fffde1');ring(c,x,y,R*1.3,blue?cyan:gold,2.3*U);c.restore();
    return;
  }
  if(!blue&&k>.22){
    c.globalAlpha=(1-k)*.76;
    for(let i=0;i<7;i+=1+fxTier){const r=i*2.395;disc(c,x+cos(r)*R*.5,y+sin(r)*R*.62-17*U*k,R*(.21+i*.038),i%2?'#494968':'#756278');}
    c.globalAlpha=1;
  }
  const color=blue?'#40ceff':'#ff6221';
  glow(x,y,R*2.27,color,a*1.8);glow(x,y,R*3.8,'#ff9340',a*1.2,.059);
  c.save();c.globalAlpha=clamp(a*1.63);
  ring(c,x,y,R*1.39,blue?cyan:'#fff5bc',max(1,3.2*U*a));
  for(let i=0;i<9;i+=1+fxTier){
    const r=i*2.3915,dx=cos(r)*R*.59,dy=sin(r)*R*.51;
    const rr=R*(.33+.14*cos(5.2*i))*a;
    disc(c,x+dx,y+dy,rr*1.4,color);disc(c,x+dx*.8,y+dy*.8,rr,blue?cyan:'#ffda47');
    if(k<.57)line(c,x+dx*.67,y+dy*.67,x+dx*2.91,y+dy*2.9,'#ffefaf',max(.73,1.62*U*a));
  }
  disc(c,x,y,R*a*.88,blue?'#bdfeff':'#fff185');disc(c,x,y,R*a*.64,'#fffef2');c.restore();
}
function effects(g){
  const t=g.time;
  if(g.menu){engines(g);return;}
  for(const e of g.actors){
    if(!e.inView||!e.proj)continue;
    const p=e.proj;
    glow(p.x,p.y,clamp((e.kind==='drone'?.86:e.kind==='part'?2.48:5.33)*p.s,6,86),'#ff163c',.69+.22*sin(t*7.2));
  }
  drawHostiles(g);
  if(g.beam){
    const a=g.beam,v=a.vertical,q=project(g.p.clone().setComponent(v?0:1,a.value));
    const mid=v?q.x:q.y,d=q.s*2.2,fire=a.t<0;
    for(const s of [0,1,-1]){
      let x=v?mid+s*d:0,y=v?0:mid+s*d;
      line(c,x,y,v?x:W,v?H:y,s===0?(fire?'#ff154ab5':'#ee1e4842'):'#ff4379d9',s===0?d*2:2.3*U);
      if(s===0&&fire)line(c,x,y,v?x:W,v?H:y,'#fff0d6dc',d*.66);
    }
    if(!fire&&sin(t*15)>0)label('DANGER',v?clamp(mid,55,W-55):W*.5,v?H*.48:clamp(mid,24,H-30),18,'#ffe5a8','center',true);
  }
  if(g.raid){
    sky.save();sky.lineCap='round';sky.lineJoin='round';
    for(const o of g.orbs)if(o.swirl)hostileTrail(o);
    sky.restore();
  }
  for(const m of g.missiles)trail(m);
  drawStarbreak(g);
  for(const s of g.shots){
    const k=s.age/s.max,beam=s.beam;
    const p=project(beam?s.src:s.src.clone().lerp(s.dest,clamp(k*1.41-.42))),q=project(beam?s.dest:s.src.clone().lerp(s.dest,clamp(k*1.41+.27)));
    if(p.d<.4||q.d<.4)continue;
    const w=(beam?10.4:4.1)*U*(1-k*.72)*(s.frame==='bastion'?1.45:s.frame==='kestrel'?.82:1);
    const color=ignited(g)?gold:s.frame==='bastion'?'#ffc680':s.frame==='kestrel'?'#8dffbc':cyan;
    line(c,p.x,p.y,q.x,q.y,ignited(g)?'#f69923cc':beam?'#0394ffbd':'#00c0ff90',w*2);line(c,p.x,p.y,q.x,q.y,color,w);line(c,p.x,p.y,q.x,q.y,'#fff',w*.48);
    glow(p.x,p.y,w*5.87,color,.93);glow(q.x,q.y,w*4.3,white,.74);
  }
  for(const o of g.orbs){
    if(o.swirl){hostileHead(o);continue;}
    const p=project(o.pos);if(p.d<1)continue;
    const r=clamp(p.s*(o.heavy?.52:.374),4*U,22*U);
    const prev=project(o.pos.clone().lerp(o.src,.137));
    line(c,p.x,p.y,prev.x,prev.y,'#ff1659c9',r*1.24);line(c,p.x,p.y,prev.x,prev.y,'#ffb467ca',r*.51);
    glow(p.x,p.y,r*4.4,'#ff264c',.94);disc(c,p.x,p.y,r*1.16,'#ff184a');disc(c,p.x,p.y,r*.71,'#ffe866');disc(c,p.x,p.y,r*.46,'#fff');
    const a=o.age/o.max;
    if(a>.52&&a<.96){
      const q=project(o.to);ring(c,q.x,q.y,(.97-a)*q.s*2.31+6,'#ff325f95',1.82*U);
    }
  }
  const fireballs=fxTier===2?7:fxTier?11:g.explosions.length;
  for(let i=max(0,g.explosions.length-fireballs);i<g.explosions.length;i++)explosion(g.explosions[i]);
  const step=fxTier?max(1,Math.ceil(g.sparks.length/(fxTier===2?42:84))):1;
  for(let i=0;i<g.sparks.length;i+=step){
    const s=g.sparks[i];
    const p=project(s.p);if(p.d<1)continue;
    const q=project(s.p.clone().addScaledVector(s.v,-.062));c.globalAlpha=clamp(1-s.age/s.max);
    line(c,p.x,p.y,q.x,q.y,s.col,clamp(p.s*s.size,1,4));c.globalAlpha=1;
  }
  wingWake(g);engines(g);
  if(g.slash>0){
    const k=1-g.slash/.58,a=-2.65+k*4.19,q=project(ship.root.position);
    c.save();c.translate(q.x,q.y);c.rotate(-.55);c.scale(1,.52);
    for(let j=0;j<4;j++)ring(c,0,0,min(284*U,q.s*(8.9-j*.353)),['#06afffab','#0ac6ff','#73fbff','#fff'][j],(21-j*5)*U,a-1.54,a+1.1);c.restore();
  }
  if(g.flash>0){c.fillStyle='rgba(211,248,255,'+clamp(g.flash*1.37)+')';c.fillRect(0,0,W,H);}
  if(g.hit>.01||g.hp<g.maxHP*.27){
    const j=c.createRadialGradient(W*.5,H*.5,H*.21,W*.5,H*.5,max(W,H)*.6);
    j.addColorStop(0,'#ff124300');j.addColorStop(1,'#ff1547');c.globalAlpha=clamp(g.hit*2.35+(g.hp<g.maxHP*.27?.17+.081*sin(t*5):0));c.fillStyle=j;c.fillRect(0,0,W,H);c.globalAlpha=1;
  }
}
function label(t,x,y,size,col=white,align='left',edge=false,italic=false){
  h.font=(italic?'italic ':'')+'700 '+max(10,Math.round(size*U))+'px Chakra,Arial,"Yu Gothic",sans-serif';
  h.textAlign=align;h.textBaseline='middle';if(edge){h.strokeStyle='#031b39c9';h.lineWidth=3.3*U;h.lineJoin='round';h.strokeText(t,x,y);}
  h.fillStyle=col;h.fillText(t,x,y);
}
function plate(x,y,w,d,color=navy,edge=cyan){
  const k=9*U;h.fillStyle=color;h.beginPath();h.moveTo(x+k,y);h.lineTo(x+w,y);h.lineTo(x+w,y+d-k);h.lineTo(x+w-k,y+d);h.lineTo(x,y+d);h.lineTo(x,y+k);h.closePath();h.fill();
  line(h,x+k,y,x+w,y,edge,1.24*U);
}
function gauge(x,y,w,d,t,color,steps=0){
  h.fillStyle='#7998bf6c';h.fillRect(x,y,w,d);h.fillStyle=color;h.fillRect(x,y,w*clamp(t),d);
  if(steps)for(let i=1;i<steps;i++)line(h,x+w*i/steps,y,x+w*i/steps,y+d,navy,1.63*U);
}
function marker(e,g){
  const p=e.proj;if(!p||!e.inView)return;
  if(hostileMarker(g,e))return;
  const foc=g.focus===e,hot=e.locked>=1,isPart=e.kind!=='drone',s=isPart?(e.kind==='core'?3.9:2.55):2.21;
  if(e.minion&&!hot&&!foc){
    // Do not bury the larger craft in a wall of overlapping brackets.
    const d=5*U,y=p.y-clamp(1.9*p.s,9*U,31*U);
    h.beginPath();h.moveTo(p.x-d,y-d*.56);h.lineTo(p.x,y);h.lineTo(p.x+d,y-d*.56);
    h.strokeStyle='#071f47d5';h.lineWidth=3.4*U;h.stroke();
    h.strokeStyle='#fff';h.lineWidth=1.6*U;h.stroke();return;
  }
  const r=clamp(p.s*s*(e.minion?.77:1),(e.minion?11:16)*U,isPart?74*U:50*U),x=p.x,y=p.y;
  const color=foc?gold:hot?'#ff4b65':white;
  h.save();h.translate(x,y);
  for(let pass=0;pass<2;pass++){
    h.lineWidth=(pass?1.75:3.88)*U;h.strokeStyle=pass?color:'#071f47af';
    h.beginPath();
    for(let i=0;i<4;i++){
      h.moveTo(r*.53,-r);h.lineTo(r,-r);h.lineTo(r,-r*.53);h.rotate(PI*.5);
    }h.stroke();
  }
  if(hot||foc){
    h.beginPath();h.moveTo(0,-r-2);h.lineTo(-4.9*U,-r-8*U);h.lineTo(4.9*U,-r-8*U);h.closePath();h.fillStyle=color;h.fill();
  }
  if(e.hp<e.maxHP||isPart){h.fillStyle='#05152de1';h.fillRect(-r-1,r+4*U,2*r+2,5*U);gauge(-r,r+5*U,r*2,3*U,e.hp/e.maxHP,color);}
  if(foc&&isPart)label(e.kind==='core'?'CORE':'ARMOR',0,-r-19*U,13,color,'center',true);
  h.restore();
}
function reticle(g){
  const {x,y}=g.aim,r=20*U,col=g.assist>0?gold:cyan;
  h.save();h.translate(x,y);
  for(let i=0;i<4;i++){
    for(const [a,w] of [['#061932b4',4.2],[col,1.8]]){
      ring(h,0,0,r,a,w*U,.14,1.43);line(h,0,r*.7,0,r*1.28,a,w*U);
    }
    if(g.assist>0)line(h,5*U,5*U,10*U,10*U,white,2.52*U);
    h.rotate(PI/2);
  }disc(h,0,0,2.1*U,white);h.restore();
}
const pad=(n,l=2)=>String(n).padStart(l,'0');
function titleHud(g){
  const u=U,x=narrow?10:25*u,y=narrow?13:22*u;
  const w=(narrow?300:320)*u;
  plate(x,y,w,77*u);
  label(g.mode==='mission'?'MISSION   01   /   雲海突破戦':g.mode==='score'?'SCORE  ATTACK':'ENDLESS',x+13*u,y+17*u,15,cyan);
  label(pad(g.score,7),x+13*u,y+47*u,34,white,'left',false,true);
  const target=g.boss?g.boss.core?'CORE':'BOSS':'WAVE '+pad(g.wave);
  label(target,x+w-15*u,y+34*u,16,g.boss?red:gold,'right');
  const t=g.mode==='score'?Math.max(0,Math.ceil(90-g.time)):Math.floor(g.time);
  label(pad(Math.floor(t/60))+':'+pad(t%60),x+w-15*u,y+56*u,18,g.mode==='score'?gold:white,'right');
  if(g.combo>1&&!(narrow&&g.boss)){
    label(g.combo+'  CHAIN',x+7*u,y+110*u,31,g.combo>5?gold:white,'left',true,true);
    label('×'+g.chain.toFixed(2),x+166*u,y+110*u,19,cyan,'left',true);
    gauge(x+8*u,y+131*u,153*u,4*u,g.comboT/3.63,gold);
  }
  if(g.transformT>0&&!(narrow&&g.boss))label('SHIFT  +32%',x+8*u,y+(g.combo>1?154:100)*u,16,gold,'left',true,true);
  if(g.boss){
    const b=g.boss,life=b.parts.reduce((s,e)=>s+e.hp,0)+(b.core?b.core.hp:b.coreHP);
    const r=narrow?W*.85:min(453*u,W*.365),left=W*.5-r*.5,top=narrow?y+92*u:y;
    plate(left,top,r,54*u,'#190f29dd',red);
    label('EREBOS',left+13*u,top+16*u,18,'#ff879d','left',false,true);
    label(b.core?'コアを破壊':'外装を破壊　'+b.parts.filter(e=>!e.alive).length+' / 4',left+r-14*u,top+17*u,15,white,'right');
    gauge(left+13*u,top+33*u,r-26*u,8*u,life/b.maxHP,red,16);
  }
  if(!narrow&&H>435&&!cutting(g)){
    const cx=W-157*u,cy=77*u,r=53*u;
    disc(h,cx,cy,r,'#031b37b7');ring(h,cx,cy,r,'#a3e8ffab',1.25*u);ring(h,cx,cy,r*.55,'#73d7ff7a');
    line(h,cx-r,cy,cx+r,cy,'#99dbff5c');line(h,cx,cy-r,cx,cy+r,'#99dbff5c');
    for(const e of g.actors)if(e.ready){
      // Keep contacts on the rim at the outer bank instead of losing them.
      const dx=(e.pos.x-g.p.x)/62,dy=e.pos.z/110+.39,k=r/Math.max(1,Math.hypot(dx,dy)/.91);
      disc(h,cx+k*dx,cy+k*dy,e===g.focus?4*u:2.9*u,e===g.focus?gold:red);
    }
    h.beginPath();h.moveTo(cx,cy+9*u);h.lineTo(cx+5*u,cy+20*u);h.lineTo(cx-5*u,cy+20*u);h.closePath();h.fillStyle=cyan;h.fill();
  }
}
function lower(g){
  const u=U,small=narrow||canTouch||H<440,x=small?11:25*u,margin=small?9:23*u,y=H-margin-(small?54:87)*u;
  const w=small?min(W*.437,242*u):296*u,r=W-x-w;
  plate(x,y,w,(small?54:87)*u);
  plate(r,y,w,(small?54:87)*u,'#021834df',g.salvoCD?white:gold);
  const dx=12*u;
  if(small){
    label('HP '+g.hp+'/'+g.maxHP,x+dx,y+15*u,15);label('EN  '+Math.floor(g.energy),x+w-dx,y+15*u,14,cyan,'right');
    gauge(x+dx,y+26*u,w-2*dx,9*u,g.hp/g.maxHP,g.hp<g.maxHP*.27?red:cyan,10);gauge(x+dx,y+40*u,w-2*dx,5*u,g.energy*.01,gold,6);
    label('LOCK  '+pad(g.lockCount),r+dx,y+15*u,14,cyan);label(g.salvoCD>0?g.salvoCD.toFixed(1)+' s':'READY',r+w-dx,y+15*u,14,gold,'right');
    gauge(r+dx,y+29*u,w-2*dx,9*u,1-g.salvoCD/g.salvoMax,gold,12);
  } else {
    label('ARMOR',x+dx,y+19*u,15,cyan);label(g.hp+' / '+g.maxHP,x+w-dx,y+18*u,20,white,'right');
    gauge(x+dx,y+33*u,w-2*dx,12*u,g.hp/g.maxHP,g.hp<g.maxHP*.27?red:cyan,10);
    label('BOOST',x+dx,y+65*u,14,gold);gauge(x+73*u,y+61*u,w-90*u,8*u,g.energy*.01,gold,8);
    label((g.easy?'AUTO    ':'Z    ')+guns[g.form],r+dx,y+19*u,16,cyan);label('∞',r+w-dx,y+18*u,23,white,'right');
    label(g.easy?'自動一斉射':'X    MULTI LOCK',r+dx,y+47*u,16,gold);
    label(g.salvoCD>0?g.salvoCD.toFixed(1)+' s':pad(g.lockCount)+'  LOCK',r+w-dx,y+46*u,19,g.salvoCD>0?white:gold,'right');
    gauge(r+dx,y+66*u,w-2*dx,9*u,1-g.salvoCD/g.salvoMax,gold,12);
  }
  if(!canTouch&&!narrow){
    const ww=min(354*u,W-2*(x+w)-24),left=W*.5-ww*.5;const top=H-margin-39*u;
    if(ww>179){
      for(let i=0;i<3;i++){
        const a=i===g.form;
        plate(left+i*ww/3,top,ww/3-3,39*u,a?'#075883ec':'#041733c9',a?cyan:'#759dc9');
        label((i+1)+'  '+forms[i],left+(i+.5)*ww/3-1,top+20*u,15,a?white:'#a4c9e9','center',false,true);
      }
      const key=dodgeKey(g),ready=g.rollCD>0?g.rollCD.toFixed(1)+' s':!g.easy&&g.energy<16?'EN LOW':'READY';
      const rw=min(ww,292*u);
      plate((W-rw)/2,top-40*u,rw,33*u,g.danger?'#cc1037ea':'#021a37dd',g.danger?white:cyan);
      label(key+'  サーカス回避',W/2-rw/2+12*u,top-24*u,15,white);
      label(ready,W/2+rw/2-12*u,top-24*u,15,g.danger?white:g.rollCD>0?'#a0c9e6':cyan,'right');
      gauge((W-rw)/2,top-9*u,rw-6*u,2*u,1-g.rollCD/g.rollMax,cyan);
    }
  }
  if(!small)label(pad(Math.floor(g.speed||0),4)+'  KM/H',x+4*u,y-20*u,18,white,'left',true,true);
}
function dodgeKey(g){
  if(canTouch)return 'タップ';
  if(g.device==='pad')return g.easy?'A':'B';
  if(g.device==='mouse'&&g.easy)return 'クリック';
  return g.easy?'SPACE':'Q';
}
function cue(g){
  if(g.dead||g.clear)return;
  const danger=g.danger,perfect=g.just>0,auto=g.easy;
  const hazard=roleCue(g);
  const surround=g.funnels.ring?.mark&&!g.funnels.ring.fired;
  const escaped=surround&&g.funnels.ring.mark.distanceToSquared(g.p)>=RADIUS**2;
  const primed=g.odReady>0&&!g.limitUses&&!danger&&!perfect&&!surround&&!hazard;
  const onboarding=g.wave===1&&!g.boss&&!g.dodges&&g.time<8;
  if(!hazard&&!surround&&!danger&&!perfect&&!primed&&(!onboarding||g.limit))return;
  let text;
  const key=dodgeKey(g);
  if(perfect)text='JUST BREAK   +500';
  else if(danger)text=canTouch?'回避！':key+'   回避！';
  else if(hazard)text=hazard;
  else if(surround)text=escaped?'包囲突破　赤い円に注意':'ファンネル包囲　赤い円の外へ';
  else if(primed)text=canTouch?'金色のゲージでリミッター解除':(g.device==='pad'?'LT':'R')+'   リミッター解除';
  else if(canTouch)text=auto?'自動攻撃　赤い合図で回避':'赤い合図で回避';
  else if(g.device==='pad')text=auto?'左スティックで移動　A で回避':'RT 連射　LB 一斉射　B 回避';
  else if(auto)text=g.time<3.45?'WASD / 矢印で移動　攻撃は自動':key+' でサーカス回避';
  else text=g.time<3.45?'WASD で移動　Z 長押しで射撃':'X 一斉射　Q サーカス回避';
  const y=H*(canTouch?(narrow?.56:.51):narrow?.74:H<500?.63:.803),size=perfect?22:danger?21:16;
  let w=(danger?192:perfect?257:365)*U;
  w=min(w,W-22);
  const d=(perfect||danger?37:32)*U;
  h.save();
  if(perfect)h.globalAlpha=clamp(g.just*4.5);
  const fg=perfect||primed?gold:danger||surround||hazard?white:cyan,bg=perfect||primed?'#232346e8':danger?'#d81e42e8':(surround&&!escaped||hazard&&!hazard.startsWith('圏外'))?'#841338ed':'#031b3cd9';
  plate((W-w)/2,y-.5*d,w,d,bg,fg);
  label(text,W*.5,y+U,size,fg,'center',false,perfect);
  h.restore();
}
export function paint(g){
  effects(g);
  if(g.menu)return;
  drawHorde(g);drawFunnels(g);hostileTell(g);
  for(const e of g.actors)marker(e,g);
  if(!g.dead&&!g.clear)reticle(g);
  for(const a of g.points){
    const p=project(a.p);h.globalAlpha=clamp(a.life*2.3);
    label('+'+a.value,p.x,p.y-(1.18-a.life)*67*U,20,gold,'center',true,true);
    if(a.tag)label(a.tag,p.x,p.y-(1.18-a.life)*67*U+18*U,13,cyan,'center',true);
    h.globalAlpha=1;
  }
  titleHud(g);lower(g);limitMeter(g);starbreakHud(g,limitRect());
  if(g.banner&&!g.dead&&!g.clear&&!cutting(g)){
    const b=g.banner,y=H*(narrow?.235:.176),u=U;
    h.globalAlpha=clamp(min(b.life*2.4,(b.max-b.life)*5));
    const grad=h.createLinearGradient(W/2-232*u,0,W/2+232*u,0);
    grad.addColorStop(0,'#01132d00');grad.addColorStop(.28,'#051936cb');grad.addColorStop(.72,'#051936cb');grad.addColorStop(1,'#01132d00');
    h.fillStyle=grad;h.fillRect(W/2-232*u,y-20*u,464*u,63*u);
    label(b.text,W*.5,y,30,b.color,'center',true,true);label(b.sub,W*.5,y+28*u,16,white,'center',true);h.globalAlpha=1;
  }
  cutIn(g);incoming(g);cue(g);
}
