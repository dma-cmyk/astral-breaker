// Reinforcement flights + every-mode salvage. No independent scheduler, listeners or
// cached game references: pause, retry and home are controlled by battle.js.
import {V,clamp,ease} from './airframe.js?v=frame1';
import {W,H,narrow,unit as U,fx,hud,project,newDrone} from './view.js?v=frame1';
import {halfLane,top,bottom} from './flight.js?v=frame1';
const {min,max,sin,cos,PI}=Math, TAU=2*PI;
const colors=['#55eaff','#ffce45','#c998ff','#57ffa8','#f0a5ff','#98ffec'];
const labels=['EXP','速射','吸引','修理','スターシャワー','ノヴァリング'];
const itemOrder=[1,4,2,5,3,1,3,2,4,5];
const NOVA_SIZE=82;
const MAX_LEVEL=11;
function fresh(g){
  const endless=g.mode==='endless';
  return {pilot:g.p,endless,lv:1,xp:0,need:endless?6:5,grabbed:0,items:0,dropNo:0,drops:[],
    wave:-1,batch:0,spray:0,beat:0,rapid:0,magnet:0,flash:0,notes:[],pings:[],
    minions:0,peak:0,got:[0,0,0,0,0,0],fan:0,fanQueued:false,fanBursts:0,nova:0,novaTick:0,novaBursts:0,rings:[]};
}

// Keep the small wingmen as genuine shootable actors. They use the main
// flight animation, locking, damage and pooling code, not a second renderer.
function wings(g,s,dt,target){
  if(g.boss||(!g.actors.length&&s.endless)||g.transition>0)return;
  if(s.wave!==g.wave){
    s.wave=g.wave;s.batch=0;s.spray=.88;s.beat=0;
  }
  // Mission / score: +8, +10, +12, +14 light escorts. Endless has one
  // more pass and a higher live ceiling. Keep exact counts on phones too.
  const beats=s.endless?[0,2.38,4.75]:[0,1.85];
  if(s.batch<beats.length&&g.waveT>=beats[s.batch]){
    const wave=(g.wave-1)%4,burst=s.batch++;
    const quota=s.endless?[15+wave,8+wave,7+wave][burst]:[6+wave,2+wave][burst];
    const n=min(quota,(narrow?34:38)-g.actors.length);
    for(let i=0;i<n;i++){
      const type=(i+burst)%4===0?1:0,model=newDrone(3+type);
      const hp=Math.round((type?16:9)*(1+.13*min(8,g.cycle)));
      const e=target('drone',model,hp,model.position);
      const side=i%2?1:-1,j=i>>1,phase=burst*1.72+TAU*(i+.35)/n;
      // Stagger distant pairs with low fly-bys and keep a gap through the middle.
      const x=side*(7+(j*9+burst*7)%29);
      const y=(j%3-1)*8.4+1.6+side*3.4+sin(phase)*3.1;
      Object.assign(e,{minion:true,i:100+burst*24+i,type,lag:g.waveT+i*.052,
        rank:j%3,x,y,z:-33-((j*13+i*7)%44),shift:phase,spin:i*2.41+burst,
        pass:3.2+(j%4)*1.26+(i%2)*.27,flying:0});
      model.visible=false;model.scale.setScalar(type?.94:.82);e.pos.set(x*2,y+10,-156);
      s.minions++;
    }
    s.peak=max(s.peak,g.actors.length);
  }
  if(!s.endless)return;
  s.spray-=dt;
  if(s.spray>0||g.orbs.length>36)return;
  const side=s.beat%2?1:-1;
  const source=g.actors.find(e=>e.minion&&e.inView&&e.ready&&e.pos.x*side>0&&e.pos.z< -18);
  if(!source)return;
  // A second layer of arcade beats between the large scripted barrages.
  const horizontal=s.beat%3!==1;
  for(let i=-2;i<=2;i++){
    const to=g.p.clone();
    to.x+=horizontal?4.1*i:1.45*sin(i*1.3);
    to.y+=horizontal?.98*cos(i*1.6):3.68*i;
    g.orbs.push({src:source.pos.clone(),to,pos:source.pos.clone(),age:0,max:1.39+.06*Math.abs(i),heavy:false});
  }
  s.beat++;s.spray=max(1.56,2.16-g.cycle*.085);
}
function token(g,s,e,kind,i){
  const slot=s.dropNo++,a=slot*2.39996;
  const span=clamp(W/H,.7,1.1);
  let x=e.pos.x*.39+3.5*cos(a),y=e.pos.y*.47+3.12*sin(a);
  // The first pickup and first gem land in attraction range as a tutorial.
  if((kind&&(s.items<=2||s.items===4))||slot===0){
    x=g.p.x+(slot%2?1:-1)*3.6;
    y=g.p.y+(g.p.y<3?3.1:-2.72);
  }
  // Distribute salvage towards the outer lanes when the pilot banks wide.
  // The guaranteed tutorial drops still land next to the pilot at the edge.
  else {
    x+=g.p.x-clamp(g.p.x,-9*span,9*span);y+=g.p.y-clamp(g.p.y,-6,6);
  }
  const edge=halfLane(W/H);
  const end=V(clamp(x,-edge,edge),clamp(y,bottom,top),-2.3);
  const source=e.pos.clone();source.z=min(-9,source.z);
  const cap=narrow?42:64;
  if(s.drops.length>=cap){
    const first=s.drops.findIndex(d=>d.kind===0);
    if(first<0)return;
    s.drops.splice(first,1);
  }
  s.drops.push({kind,slot,pos:source.clone(),source,end,a,
    age:-i*.064,duration:.69+(slot%5)*.065,attract:0,life:kind>=4?10.2:kind?7.4:5.6});
}
export function dropLoot(g,e){
  const s=g.horde;if(!s||g.dead||e.kind==='core')return;
  const qty=e.kind==='part'?4:s.endless&&(!e.minion||g.kills%2===0)?2:1;
  for(let i=0;i<qty;i++)token(g,s,e,0,i);
  // A fixed order guarantees a variety without drawing from battle's RNG.
  const bonus=s.endless
    ?(g.kills<=11?(g.kills-1)%5===0:(g.kills-11)%8===0)
    :(g.kills-1)%8===0;
  if(bonus||e.kind==='part'){
    const id=s.items++;
    token(g,s,e,itemOrder[id%itemOrder.length],0);
  }
}
function note(s,text,kind){
  s.notes.push({text,kind,life:1.64});
  if(s.notes.length>2)s.notes.shift();
}
function collect(g,s,d,audio){
  const kind=d.kind;
  s.grabbed++;s.got[kind]++;g.score+=kind?180:40;
  if(kind===0){
    if(s.lv<MAX_LEVEL&&++s.xp>=s.need){
      s.xp=0;s.lv++;s.need=s.endless?5+s.lv*3:5+s.lv;
      s.flash=.79;note(s,'LEVEL UP  '+s.lv,0);audio.play('ready',{gain:.62,pitch:2});
    }else audio.play('pickup',{gain:.24,pitch:Math.min(9,s.xp%8)});
  }else{
    if(kind===1){
      s.rapid=min(7,s.rapid+4);
      note(s,'速射  '+s.rapid.toFixed(1)+'s',1);
    }else if(kind===2){
      s.magnet=min(5,s.magnet+3);
      note(s,'全回収  '+s.magnet.toFixed(1)+'s',2);
    }else if(kind===4){
      s.fan=min(12,s.fan+8);s.fanQueued=true;g.starbreak.armed|=1;
      note(s,'スターシャワー',4);
      audio.play('ready',{gain:.76,pitch:4});
    }else if(kind===5){
      s.nova=3;s.novaTick=.035;g.starbreak.armed|=2;
      note(s,'ノヴァリング',5);
      audio.play('ready',{gain:.76,pitch:-1});
    }else{
      const recovered=min(g.maxHP-g.hp,8);g.hp+=recovered;
      if(recovered)note(s,'HP  +'+recovered,3);
      else {g.score+=320;note(s,'満タン  +500',3);}
    }
    audio.play('pickup',{gain:.88,pitch:kind*2});
  }
  if(s.pings.length<12)s.pings.push({kind,t:0,a:d.a});
}
function salvage(g,s,dt,audio){
  s.rapid=max(0,s.rapid-dt);s.magnet=max(0,s.magnet-dt);s.flash=max(0,s.flash-dt);
  s.fan=max(0,s.fan-dt);if(!s.fan)s.fanQueued=false;
  const haste=(s.lv-1)*(s.endless?.03:.008)+(s.rapid>0?(s.endless?.55:.25):0);
  // Consume a little extra of existing cooldowns without changing weapon
  // definitions, triggering an attack, or touching the overdrive gauge.
  if(g.fireT>0)g.fireT-=dt*haste;
  if(g.salvoCD>0)g.salvoCD=max(0,g.salvoCD-dt*haste*.63);
  for(let i=s.notes.length-1;i>=0;i--)if((s.notes[i].life-=dt)<=0)s.notes.splice(i,1);
  for(let i=s.pings.length-1;i>=0;i--)if((s.pings[i].t+=dt)>.34)s.pings.splice(i,1);
  for(let i=s.drops.length-1;i>=0;i--){
    const d=s.drops[i];d.age+=dt;
    if(d.age<0)continue;
    if(d.attract>0){
      d.attract+=dt;
      const t=clamp(d.attract/.39);
      d.pos.lerpVectors(d.pull,g.p,ease(t));
      d.pos.y+=sin(t*PI)*1.63;d.pos.x+=sin(t*PI)*cos(d.a)*2.6;
      if(t===1){collect(g,s,d,audio);s.drops.splice(i,1);}
      continue;
    }
    const k=clamp(d.age/d.duration);
    d.pos.lerpVectors(d.source,d.end,ease(k));
    d.pos.x+=sin(PI*k)*4.6*cos(d.a);d.pos.y+=sin(PI*k)*(2.1+2.1*sin(d.a))+.24*sin(d.age*4+d.a);
    const near=(d.pos.x-g.p.x)**2+(d.pos.y-g.p.y)**2;
    // Flying close or through a cluster matters. During a magnet, all
    // gems follow the pilot even if a roll takes it across the screen.
    if((k>.48&&s.magnet>0)||(k>=1&&near<(g.roll>0?96:d.kind?53:38))){
      d.pull=d.pos.clone();d.attract=.001;
    }else if(d.age>=d.life)s.drops.splice(i,1);
  }
}
export function hordeStep(g,dt,audio,target){
  if(!g.horde||g.horde.pilot!==g.p)g.horde=fresh(g);
  wings(g,g.horde,dt,target);salvage(g,g.horde,dt,audio);
}
// A screen-space arc and its hits share the same wave timer. Only visible
// enemies in front of the pilot are eligible. Work is bounded per pulse.
export function hordePower(g,dt,audio,damage){
  const s=g.horde;if(!s)return;
  if(s.nova&&(s.novaTick-=dt)<=0){
    s.nova--;s.novaTick=.46;s.novaBursts++;
    s.rings.push({age:0,x:g.p.x,y:g.p.y,seed:s.novaBursts,seen:new Set(),hits:[],count:0});
    if(s.rings.length>4)s.rings.shift();
    audio.play('beam',{gain:.68,pitch:-4+s.novaBursts%3*2});
    g.shake=max(g.shake,.15);
  }
  for(const r of s.rings){
    r.age+=dt;
    const radius=NOVA_SIZE*ease(clamp(r.age/.50));
    for(const e of g.actors){
      if(g.clear||r.count>=8)break;
      if(!e.alive||!e.inView||e.pos.z>0||r.seen.has(e))continue;
      if(Math.hypot(e.pos.x-r.x,e.pos.y-r.y,-e.pos.z*.9)>radius)continue;
      r.seen.add(e);r.count++;r.hits.push({x:e.pos.x,y:e.pos.y,z:e.pos.z,age:r.age});
      damage(e,e.kind==='drone'?27:35,'nova');
    }
  }
  s.rings=s.rings.filter(r=>r.age<.72);
}

function renderNova(g,s){
  if(!s.rings.length)return;
  const c=fx;
  c.save();
  c.lineCap='round';
  for(const r of s.rings){
    const k=clamp(r.age/.72),a=1-k,origin=project({x:r.x,y:r.y,z:-1.8});
    const w=(W*.90+H*.15)*((1-(1-k)**2)*.97+.035);
    const d=H*(.32+.62*k)*((1-(1-k)**2)*.77+.07);
    if(origin.d>1){
      const spin=r.seed*1.37+k*.66;
      c.globalAlpha=a*.55;
      c.strokeStyle='#0caea8';c.lineWidth=(3+7*a)*U;c.beginPath();
      c.ellipse(origin.x,origin.y,w,max(.4,d),-.10,0,TAU);c.stroke();
      c.globalAlpha=a*.93;
      c.strokeStyle='#e2fff2';c.lineWidth=(1.2+2.8*a)*U;c.stroke();
      c.strokeStyle='#81ffe5';c.lineWidth=2*U;
      for(let j=0;j<6;j++){
        c.beginPath();
        const start=spin+j*TAU/6;
        c.ellipse(origin.x,origin.y,w*1.065,max(.4,d*1.12),-.10,start,start+.51);
        c.stroke();
      }
    }
    for(const hit of r.hits){
      const t=clamp((r.age-hit.age)/.23),q=project(hit);
      if(t>=1||q.d<2)continue;
      c.globalAlpha=1-t;c.strokeStyle='#c9fff1';c.lineWidth=2.4*U;
      c.beginPath();c.arc(q.x,q.y,(9+28*t)*U,0,TAU);c.stroke();
      const n=(11+19*t)*U;
      c.beginPath();c.moveTo(q.x-n,q.y);c.lineTo(q.x+n,q.y);c.moveTo(q.x,q.y-n);c.lineTo(q.x,q.y+n);c.stroke();
    }
  }
  c.restore();
}

function polygon(c,pts,fill,stroke,width=1){
  c.beginPath();c.moveTo(pts[0],pts[1]);
  for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
  c.closePath();c.fillStyle=fill;c.fill();
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
const hex=[0,-1.1,.97,-.55,.97,.55,0,1.1,-.97,.55,-.97,-.55];
const gem=[0,-1,.72,-.09,0,1,-.72,-.09];
const spark=[.1,-.71,-.51,.14,-.08,.14,-.19,.74,.53,-.13,.09,-.13];
function tokenArt(d){
  if(d.age<.04)return;
  const q=project(d.pos);if(q.d<2||q.x< -35||q.x>W+35||q.y< -35||q.y>H+35)return;
  const c=fx,color=colors[d.kind],k=clamp(d.age/d.duration);
  const size=(d.kind?17.6:10.6)*U*(.61+.39*k)*(1+.063*sin(d.age*7+d.a));
  c.save();c.translate(q.x,q.y);c.scale(size,size);
  c.globalAlpha=clamp(min(d.age*5,(d.life-d.age)*2.5));
  if(!d.kind){
    c.rotate(.28*sin(d.age*3+d.a));
    polygon(c,gem,'#00c4ff','#06388d',.18);
    polygon(c,[0,-.87,.58,-.08,0,-.22,-.52,-.08],'#fff');
    polygon(c,[0,-.21,.58,-.07,0,.88],'#0074da');
    polygon(c,[-.58,-.05,0,-.2,0,.81],'#76faff');
  }else{
    polygon(c,hex,'#061834ed','#102440',.29);
    polygon(c,hex,'#112043',color,.15);
    if(d.kind===1)polygon(c,spark,color);
    else if(d.kind===4){
      for(let i=-1;i<=1;i++){
        const x=i*.39,y=-.56+Math.abs(i)*.16;
        polygon(c,[x,y-.19,x+.09,y,x,y+.19,x-.09,y],'#fff');
        c.fillStyle=color;c.fillRect(x-.07,y+.19,.14,.64);
      }
    }else if(d.kind===5){
      c.strokeStyle=color;c.lineWidth=.123;c.beginPath();
      c.arc(0,0,.53,0,TAU);c.arc(0,0,.31,0,TAU);c.stroke();
      polygon(c,[0,-.33,.15,0,0,.33,-.15,0],'#fff');
    }else if(d.kind===3){
      c.fillStyle=color;c.fillRect(-.18,-.6,.36,1.2);c.fillRect(-.6,-.18,1.2,.36);
    }else{
      c.lineWidth=.31;c.strokeStyle=color;c.beginPath();c.moveTo(-.41,-.55);c.lineTo(-.41,.06);
      c.arc(0,.06,.41,PI,0,true);c.lineTo(.41,-.55);c.stroke();
      c.fillStyle='#fff';c.fillRect(-.565,-.56,.31,.28);c.fillRect(.255,-.56,.31,.28);
    }
  }
  c.restore();
}
function lootHud(g,s){
  const c=hud,u=U,small=narrow||H<450;
  const x=narrow?10:25*u,y=narrow?max(152,207*u):193*u;
  const w=small?208*u:236*u,d=small?26*u:28*u;
  c.save();c.textBaseline='middle';c.font='700 '+max(11,Math.round(15*u))+'px Chakra,Arial,"Yu Gothic",sans-serif';
  c.textAlign='left';
  polygon(c,[x+6*u,y,x+w,y,x+w,y+d-6*u,x+w-6*u,y+d,x,y+d,x,y+6*u],'#021834df');
  c.fillStyle=s.flash>0?'#fff3aa':colors[0];c.fillText('LV '+s.lv,x+8*u,y+d*.5,42*u);
  const gx=x+55*u,gw=w-113*u;
  c.fillStyle='#476085';c.fillRect(gx,y+d*.36,gw,d*.27);
  c.fillStyle=colors[0];c.fillRect(gx,y+d*.36,gw*(s.lv>=MAX_LEVEL?1:s.xp/s.need),d*.27);
  c.fillStyle='#e4faff';c.textAlign='right';
  c.fillText(s.lv>=MAX_LEVEL?'MAX':s.xp+' / '+s.need,x+w-9*u,y+d*.5,43*u);
  c.textAlign='left';
  const buffs=[[s.rapid,1],[s.magnet,2]].filter(([v])=>v>0);
  const podWidth=w*(1-.34*buffs.length);
  c.fillStyle='#001832e6';c.fillRect(x,y+d+2*u,w,d*.81);
  c.fillStyle='#7bfff0';
  c.fillText((buffs.length===2?'FNL':'ファンネル')+' ×'+g.funnels.count,x+6*u,y+d*1.46,podWidth-10*u);
  let start=x+podWidth;
  for(const [value,kind] of buffs){
    c.fillStyle=colors[kind];c.fillText(labels[kind]+' '+value.toFixed(1),start+4*u,y+d*1.46,.34*w-7*u);
    start+=w*.34;
  }
  if(s.fan>0||s.nova||s.rings.length){
    const names=[];
    if(s.fan>0)names.push(labels[4]+' '+s.fan.toFixed(1)+'s');
    if(s.nova||s.rings.length)names.push(labels[5]);
    const py=y+d*1.97;
    c.fillStyle='#001832ef';c.fillRect(x,py,w,d*.88);
    c.fillStyle=s.fan>0?colors[4]:colors[5];
    c.fillText(names.join('  /  '),x+6*u,py+d*.46,w-12*u);
  }
  if(!g.danger&&!g.raid?.passing){
    c.lineWidth=3.6*u;c.strokeStyle='#011637';
    for(let i=0;i<s.notes.length;i++){
      const n=s.notes[i],ty=y+d*(s.fan>0||s.nova||s.rings.length?3.4:2.6)+i*22*u-(1.64-n.life)*7*u;
      c.globalAlpha=clamp(n.life*3);
      c.strokeText(n.text,x+4*u,ty);c.fillStyle=colors[n.kind];c.fillText(n.text,x+4*u,ty);
    }
  }
  c.restore();
}
export function drawHorde(g){
  const s=g.horde;if(!s||g.menu||g.dead||g.clear)return;
  renderNova(g,s);
  for(const d of s.drops)tokenArt(d);
  if(s.pings.length){
    const p=project(g.p);fx.save();
    for(const pt of s.pings){
      const k=pt.t/.34;
      fx.globalAlpha=1-k;fx.lineWidth=(pt.kind?2.35:1.5)*U;fx.strokeStyle=colors[pt.kind];
      fx.beginPath();fx.arc(p.x,p.y,(26+k*69)*U,pt.a+k*2.8,pt.a+k*2.8+(pt.kind?4.1:1.8));fx.stroke();
    }
    fx.restore();
  }
  lootHud(g,s);
}
