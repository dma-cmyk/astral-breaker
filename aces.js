// One rival joins the existing flight on each non-Vesper wave. The roster
// rolls forward on subsequent loops, without consuming the loot/shot RNG.
import {V,clamp,ease,lerp} from './airframe.js?v=aces1';
import {W,H,narrow,project,unit as U,fx,sky,hud,fxTier,reducedMotion} from './view.js?v=aces1';
const {abs,sin,cos,min,max,PI}=Math,TAU=2*PI;
export const rivals={
  wraith:{name:'レイス',color:'#db9cff',hp:335,size:1.24,wind:1.31,width:2.09,harm:9,cue:'幻影突撃　上下に抜けろ'},
  bulwark:{name:'ブルワーク',color:'#ffbe51',hp:468,size:1.23,wind:1.54,width:2.73,harm:12,cue:'圧壊壁　左右に抜けろ'},
  needle:{name:'ニードル',color:'#6affcd',hp:354,size:1.31,wind:1.44,width:1.35,harm:12,cue:'狙撃　斜めの帯を避けろ'}
};
export const aceIds=Object.keys(rivals);
export function aceAt(wave,cycle){
  return wave===2?'':aceIds[((wave===3?2:wave)+cycle)%aceIds.length];
}
function radio(g,e,kind){
  g.aceRadio={id:e.role,kind,seq:(g.aceRadio?.seq||0)+1};
}
export function initAce(g,e){
  e.ace=rivals[e.role];e.lag=0;e.pass=1e5;
  e.hp=e.maxHP=Math.round(e.ace.hp*(1+g.cycle*.17));
  e.model.scale.setScalar(e.ace.size);
  e.arrival=g.wave===1?1.25:.45;
  e.cast=e.arrival+1.46;
  e.trail=[];e.nextEcho=0;
}
export function aceMotion(g,e,t){
  const entering=1-ease(clamp(t/(g.wave===1?1.84:1.32)));
  const span=clamp(W/H*.93,.54,1),drift=narrow?-9:0;
  const a=g.encounter.attack,active=a?.source===e;
  const timing=active?a.age/a.wind:0;
  const charge=active?ease(clamp(timing))*(1-ease(clamp((a.age-a.wind)/.64))):0;
  const m=reducedMotion.matches?.48:1;
  let x,y,z,yaw,bank;
  if(e.role==='wraith'){
    const beat=2.44*t,step=active?sin(PI*clamp((timing-.34)/.84)):0;
    x=m*(15.6*sin(beat)+6.6*cos(beat*1.81));
    y=3.8+3.47*sin(beat*1.54)*m-3.8*step;
    z=-33+6.4*cos(beat*.82)+11.2*step;
    yaw=.25*cos(beat);bank=m*(.69*cos(beat)+step*1.24);
  }else if(e.role==='bulwark'){
    x=9.2*cos(t*.96);y=2.2+1.84*cos(t*1.27)+2.2*charge;
    z=-34-6.7*cos(t*1.4)+3.8*charge;
    yaw=.14*sin(t);bank=.10*sin(t*1.17)*(1-charge);
  }else{
    x=16.5*sin(t*.84+.41)*(1-.54*charge);
    y=5.3+3.1*cos(t*.99)-4.25*charge;
    z=-44-6.2*sin(1.54*t)+5.74*charge;
    yaw=.24*cos(t*.88)*(1-charge);bank=.24*cos(t*.97)+(a?.slope||.56)*charge;
  }
  e.pos.set(.40*g.p.x+span*(x+(e.role==='needle'?24:-24)*entering),
    .36*g.p.y+y+8.5*entering,lerp(z+drift,-133,entering));
  e.model.rotation.set(-.11+.094*cos(t*1.54),PI+yaw+.63*entering,bank-.55*entering);
  e.ready=t>=e.arrival;
  if(!e.arrived&&e.ready){e.arrived=true;radio(g,e,'entry');}
  if(e.role==='wraith'&&t>=e.nextEcho){
    if(e.trail.length===7)e.trail.shift();
    e.trail.push({p:e.pos.clone(),bank:e.model.rotation.z});e.nextEcho=t+.047;
  }
}
// Markers are frozen at wind-up, never re-aimed after a player dodges.
export function aceAttack(g,e){
  const {wind,width}=e.ace,mark=g.p.clone();
  const a={source:e,kind:e.role,mark,age:0,fired:false,wind,width};
  if(e.role==='wraith')a.spots=[-1,0,1].map(s=>mark.clone().add(V(s*5.9,-abs(s)*.66,0)));
  if(e.role==='needle')a.slope=e.pos.x<0?-.61:.61;
  e.castStarted=true;radio(g,e,'attack');
  return a;
}
export function aceZone(a,p){
  if(a.spots)return a.spots.some(q=>(p.x-q.x)**2+(p.y-q.y)**2<a.width**2);
  if(a.kind==='bulwark')return abs(p.x-a.mark.x)<a.width;
  return abs(p.y-a.mark.y-a.slope*(p.x-a.mark.x))<a.width;
}
export function aceDefeat(g,e){
  radio(g,e,'defeat');g.encounter.stats.aces++;
  g.shake=max(g.shake,.32);
}

function line(c,x,y,u,v,col,w){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=w;c.stroke();
}
function arc(c,p,r,d,len,col,w){
  c.beginPath();c.arc(p.x,p.y,r,d,d+len);c.strokeStyle=col;c.lineWidth=w;c.stroke();
}
function echo(c,p,bank,size,color){
  c.save();c.translate(p.x,p.y);c.rotate(bank);c.scale(size,size);
  c.beginPath();c.moveTo(-1,-.55);c.lineTo(-.52,.06);c.lineTo(0,.23);c.lineTo(.52,.06);c.lineTo(1,-.55);
  c.lineTo(.72,.29);c.lineTo(0,.52);c.lineTo(-.72,.29);c.closePath();c.fillStyle=color;c.fill();
  c.restore();
}
export function aceArt(g,e){
  const p=e.proj,color=e.ace.color,a=g.encounter.attack,c=sky;
  const charging=a?.source===e?clamp(a.age/a.wind):0;
  const r=clamp(p.s*e.ace.size,4*U,30*U);
  const spin=reducedMotion.matches?0:g.time;
  c.save();
  if(e.role==='wraith'){
    if(!reducedMotion.matches)for(let i=0;i<e.trail.length-1;i+=fxTier===2?2:1){
      const h=e.trail[i],q=project(h.p);
      if(q.d<1)continue;
      c.globalAlpha=.11+i*.053;
      echo(c,q,h.bank,q.s*5.7,i%2?'#582cd2':color);
    }
    c.globalAlpha=1;
    if(charging&&!a.fired){
      for(const side of [-1,1]){
        const x=p.x+side*(5.5+3.54*charging)*r,y=p.y-(1.65-.44*charging)*r;
        c.globalAlpha=.75;
        echo(c,{x,y},side*.28,3.8*r,'#542192');
        echo(c,{x,y},side*.28,2.54*r,'#edbaff');
      }
    }
  }else if(e.role==='bulwark'){
    for(const side of [-1,1])for(let j=0;j<2;j++){
      const x=p.x+side*(4.74+.7*j+charging)*r;
      const y=r*(.94+charging*1.37);
      line(c,x,p.y-y,x,p.y+y,'#72203b',6.6*U);
      line(c,x,p.y-y,x,p.y+y,j?'#f97738':'#ffe285',3.7*U);
      for(const s of [-1,1])line(c,x,p.y+y*s,x-side*r*.62,p.y+(y+.85*r)*s,color,3*U);
    }
  }else{
    for(let i=0;i<4;i++){
      const d=i*PI*.5+spin*(1.14+charging*.4);
      arc(c,p,4.46*r,d,1.02,'#184760',4.5*U);
      arc(c,p,4.46*r,d,1.02,color,2.34*U);
      arc(c,p,4.89*r,-d,.38,'#e7fffe',2*U);
    }
  }
  c.restore();
}
// Threat graphics sit on the effects layer above the 3D model. Other than
// the marked zones, the swooping ribbons and doubles are only decoration.
export function aceTell(a,k,fade){
  const c=fx,p=a.source.proj,color=a.source.ace.color;
  c.globalAlpha=fade;
  if(a.spots){
    for(let i=0;i<3;i++){
      const q=project(a.spots[i]);if(q.d<1)continue;
      const radius=q.s*a.width;
      if(p?.d>1){
        const x=p.x+(i-1)*p.s*9,y=p.y;
        c.save();c.globalAlpha*=a.fired?.88:.62;
        c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+(i-1)*H*.15,lerp(y,q.y,.33)-H*.16,q.x,q.y);
        c.strokeStyle=a.fired?'#fe68b7':'#5c238a';c.lineWidth=(a.fired?22:4.2)*U;c.stroke();
        c.strokeStyle=a.fired?'#fff1ff':color;c.lineWidth=(a.fired?8:2.2)*U;c.stroke();
        c.restore();
      }
      arc(c,q,radius,0,TAU,'#6d1248',5.8*U);c.fillStyle=a.fired?'#ff7895b2':'#ff143d31';c.fill();
      arc(c,q,radius,0,TAU,'#ff505c',3*U);
      for(let n=0;n<3;n++)arc(c,q,radius*(1.37-.37*k),n*TAU/3+.34,.95,'#fff7d1',2.45*U);
      if(a.fired)echo(c,q,(i-1)*.43,radius*.93,'#fff7ff');
    }
  }else if(p?.d>1){
    const q=project(a.mark);
    if(a.kind==='needle'){
      const r=max(9*U,(.72-k*.38)*q.s);
      line(c,p.x,p.y,q.x,q.y,'#034556',a.fired?10*U:3.4*U);
      line(c,p.x,p.y,q.x,q.y,color,a.fired?6*U:1.6*U);
      arc(c,q,r,0,TAU,'#fff',2*U);
      for(let i=0;i<4;i++){
        const v=i*PI/2;
        line(c,q.x+r*.6*cos(v),q.y+r*.6*sin(v),q.x+r*1.31*cos(v),q.y+r*1.31*sin(v),'#fff',2.2*U);
      }
    }else{
      for(const side of [-1,1]){
        const h=project({x:a.mark.x+side*a.width,y:a.mark.y,z:0});
        line(c,p.x+side*4.14*p.s,p.y,h.x,h.y,color,(a.fired?6:2.4)*U);
        for(let j=-1;j<=1;j++){
          const x=h.x+side*(15+(1-k)*21)*U,y=h.y+j*27*U;
          for(const d of [-1,1])line(c,x-side*8*U,y+d*6*U,x,y,'#fff5c2',3.2*U);
        }
      }
    }
  }
}
export function aceMarker(g,e){
  const p=e.proj,color=e.ace.color,c=hud,hot=e.locked>=1,focus=e===g.focus;
  const font=max(11,Math.round(13.6*U)),w=font*(e.role==='bulwark'?10.1:8.7),h=font*1.55;
  const x=clamp(p.x-w/2,5,W-w-5),y=clamp(p.y-clamp(3.1*p.s,22*U,82*U)-h,4,H-h-5);
  c.save();c.fillStyle='#0e102de9';
  c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);c.lineTo(x+w-5*U,y+h);c.lineTo(x,y+h);c.closePath();c.fill();
  c.fillStyle=color;c.fillRect(x,y,3*U,h);
  c.font='700 '+font+'px Chakra,Arial,"Yu Gothic",sans-serif';c.textBaseline='middle';c.textAlign='center';
  c.fillText('ACE  /  '+e.ace.name,x+w*.5,y+h*.51,w-7*U);
  c.fillStyle='#110e27';c.fillRect(x,y+h,w-5*U,5*U);
  c.fillStyle=color;c.fillRect(x,y+h,(w-5*U)*clamp(e.hp/e.maxHP),3.9*U);
  if(focus||hot){
    const col=focus?'#ffd751':'#ff565e',r=clamp(4.9*p.s,21*U,95*U);
    for(const s of [-1,1]){
      const xx=p.x+s*r;
      for(const sign of [-1,1]){
        line(c,xx,p.y,xx+s*7*U,p.y+sign*9*U,'#140f39',5*U);
        line(c,xx,p.y,xx+s*7*U,p.y+sign*9*U,col,2.4*U);
      }
    }
  }
  c.restore();
}
