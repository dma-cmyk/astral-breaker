// A rail-flight combat system. Coordinates and patterned attacks are purely for gameplay.
import {V,clamp,lerp,ease} from './airframe.js?v=aces1';
import {ship,project,fromScreen,newDrone,dropDrone,carrier,prepare,W,H,narrow} from './view.js?v=aces1';
import {createAudio} from './audio.js?v=aces1';
import {hordeStep,hordePower,dropLoot} from './horde.js?v=aces1';
import {freshStarbreak,beginStarbreak,endStarbreak,stepStarbreak} from './starbreak.js?v=aces1';
import {freshFunnels,bossFunnels,ringThreat,stepFunnels} from './funnels.js?v=aces1';
import {aceAt,roleAt,hullAt,initRole,roleMotion,roleMultiplier,roleHit,encounter,stepHostiles,roleThreat} from './hostiles.js?v=aces1';
import {getFrame} from './frames.js?v=aces1';
import {flightInput,arcFor,fly} from './flight.js?v=aces1';
export const audio=createAudio();
export const LIMIT_SECONDS=10;
const {PI,sin,cos,random,abs,max,min,hypot}=Math,TAU=PI*2;
const zero=()=>V(),rand=(a,b)=>lerp(a,b,random());
export const forms=['FIGHTER','HOVER','MECH'],guns=['VULCAN','TWIN BURST','PRISM BEAM'];
export const g={menu:true,mode:'mission',dialog:'',time:0,orbit:2.36,elevation:0,form:0,morph:0,boost:0,hit:0,shake:0,slash:0,dead:0,actors:[],mod:0,easy:true,frame:getFrame(),maxHP:100};
export const input={keys:new Set(),pointer:{x:0,y:0,t:0},padX:0,padY:0,touchX:0,touchY:0};
const down=(...codes)=>codes.some(k=>input.keys.has(k));
export const held={fire:()=>down('KeyZ','KeyJ','Space','Fire','RT'),salvo:()=>down('KeyX','KeyK','Missile','LB')};
export function clearInput(){input.keys.clear();Object.assign(input,{padX:0,padY:0,touchX:0,touchY:0});input.pointer.t=0;g.rollBuffer=0;g.missileT=0;}
// Charge only from effective damage (no overkill or banked charge during
// a release). A full meter can be held through a wave or the boss entrance.
function charge(n){
  if(g.limit||g.od>=100||g.clear||g.dead)return;
  g.od=min(100,g.od+n);
  if(g.od===100){
    g.odReady=2.5;
    audio.play('lock',{pitch:9,gain:.78});
  }
}
export function overdrive(){
  if(g.menu||g.dialog||g.dead||g.clear||g.result||g.limit||g.od<100)return false;
  g.limit=LIMIT_SECONDS;g.od=g.odReady=0;g.limitUses++;beginStarbreak(g);
  g.salvoCD*=.58;g.slashCD*=.64;g.energy=min(100,g.energy+25);
  audio.overdrive?.(true);audio.play('overdriveVoice');
  return true;
}
function limitOff(){
  g.limit=0;endStarbreak(g);audio.overdrive?.(false);
}
function cleanup(){
  limitOff();g.od=g.odReady=g.limitUses=0;g.horde=null;g.starbreak=null;g.funnels=null;g.encounter=null;g.aceRadio=null;
  for(const e of g.actors)dropDrone(e);carrier.root.visible=false;
}
export function home(){
  clearInput();cleanup();Object.assign(g,{menu:true,dialog:'',result:null,time:0,orbit:2.36,elevation:0,boost:0,hit:0,shake:0,slash:0,dead:0,actors:[]});
  audio.engine(0,false);audio.music('title');
}
export function launch(mode){
  clearInput();cleanup();Object.assign(g,{
    menu:false,dialog:'',mode,time:0,dist:0,starbreak:freshStarbreak(),funnels:freshFunnels(),encounter:encounter(),wave:0,cycle:0,phase:'wave',waveT:0,transition:0,
    hp:g.frame.hp,maxHP:g.frame.hp,energy:100,score:0,kills:0,combo:0,comboT:0,maxCombo:0,chain:1,
    hit:0,shake:0,invuln:1.85,flash:0,stun:0,dead:0,clear:0,result:null,formsUsed:0,transformT:0,shifts:0,
    p:V(),flight:null,vx:0,vy:0,boost:0,boosting:false,exhausted:false,roll:0,rollCD:0,sign:1,slash:0,slashCD:0,slashVec:V(),
    glide:null,surge:0,rollMax:1,rollBuffer:0,dodges:0,justs:0,just:0,danger:false,reply:0,raid:null,raidCount:0,raidPeak:0,weaveT:0,lockTime:0,nextEdge:0,
    fireT:0,missileT:0,salvoCD:0,salvoMax:3.1,burstT:0,gunSide:1,salvos:0,lockCount:0,
    actors:[],shots:[],missiles:[],orbs:[],sparks:[],explosions:[],points:[],trails:[],beam:null,
    focus:null,aim:{x:W*.5,y:H*.4},banner:null,boss:null,fireClock:1,assist:0,
  });
  audio.music('mission');audio.play('launch');newWave();prepare(g);
}
export function changeForm(i){
  if(i===g.form||g.dead||g.clear&&!g.menu)return;
  g.from=g.morph;g.anim=0;g.form=i;
  if(!g.menu){g.transformT=1.92;g.shifts++;g.flash=.086;g.burstT=.25;g.energy=min(100,g.energy+2);}
  audio.play('transform');
}
// The same short input works with arrows, a thumbstick, or a single mouse.
function axes(){
  let x=clamp(+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+input.padX+input.touchX,-1,1);
  let y=clamp(+down('KeyW','ArrowUp')-down('KeyS','ArrowDown')+input.padY+input.touchY,-1,1);
  if(g.easy&&(x||y))input.pointer.t=0;
  if(g.easy&&input.pointer.t>0){
    const p=input.pointer;
    return flightInput(g,{x:p.x/W,y:p.y/H},W/H);
  }
  return {x,y};
}
function redZone(){
  const beam=g.beam;
  return roleThreat(g)||ringThreat(g)||(beam&&beam.t>-.2&&beam.t<.54&&abs(beam.value-(beam.vertical?g.p.x:g.p.y))<3.1)||
    g.orbs.some(o=>!o.tested&&o.max-o.age<.56&&o.to.distanceToSquared(g.p)<(o.heavy?12:8.5));
}
export function roll(){
  if(g.menu||g.dialog||g.dead||g.clear)return;
  if(g.rollCD>0||g.slash>.18){
    if(g.rollCD<=.19&&g.slash<=.36)g.rollBuffer=.2;
    return;
  }
  if(!g.easy&&g.energy<16)return;
  const {x,y}=axes();
  g.glide=arcFor(g,x,y,W/H);
  const {sx,life}=g.glide;g.sign=sx;
  g.roll=life;g.rollCD=g.rollMax=(g.easy?[1.59,1.42,1.21]:[1.09,1.00,.81])[g.form];
  g.rollBuffer=0;g.invuln=max(g.invuln,life*.87+.12);
  if(!g.easy)g.energy-=16;
  g.shake=.14;g.dodges++;input.pointer.t=0;
  audio.play(g.form===0?'roll':'dodge',{pan:sx});
  if(redZone()){
    if(ringThreat(g))g.funnels.riposte=true;
    g.just=1.07;g.justs++;g.score+=500;g.flash=.091;g.reply=.17;
    charge(14);
    audio.play('combo',{pitch:4,gain:.83});
  }
}
export function blade(){
  if(g.menu||g.dialog||g.slashCD>0||g.dead||g.clear||!g.focus||g.energy<12)return;
  changeForm(2);g.slash=.58;g.slashCD=g.limit?2.35:3.5;g.energy-=12;g.invuln=.69;
  g.slashVec.copy(g.focus.pos).sub(g.p).multiplyScalar(.84);
  g.slashTarget=g.focus;g.slashHit=false;g.shake=.24;audio.play('blade');
}
function banner(text,sub,color='#71f5ff',life=2.35){g.banner={text,sub,color,life,max:life};}
function target(kind,mo,hp,pos=V()){
  let e={kind,model:mo,hp,maxHP:hp,pos,alive:true,ready:false,locked:0,flash:0,proj:null};
  mo.visible=true;mo.children[0].material.uniforms.flash.value=0;
  g.actors.push(e);return e;
}
function newWave(){
  g.wave++;g.waveT=0;g.phase='wave';g.transition=0;g.fireClock=.96;g.weaveT=0;
  g.invuln=max(g.invuln,.83);
  const idx=(g.wave-1)%4,count=[8,11,13,15][idx]+min(3,g.cycle);
  const ace=aceAt(idx,g.cycle);
  for(let i=0;i<count+(ace?1:0);i++){
    const type=i===0&&idx>0?2:i%4===0&&idx>1?2:i%3===1?1:0;
    const role=i===count?ace:roleAt(idx,i),model=newDrone(hullAt(role,type));
    const hp=Math.round([61,94,155][type]*(1+g.cycle*.17));
    const e=target('drone',model,hp,model.position);
    const rank=i%3,slot=Math.floor(i/3),cols=Math.ceil((count-rank)/3),dx=(slot-(cols-1)*.5);
    Object.assign(e,{i,type,lag:.095*i,rank,x:dx*13+3.4*(rank-1),y:(1-rank)*7.6+2.15,z:-38-rank*13-Math.abs(dx)*2,
      shift:TAU*i/count,spin:rand(0,6.28),next:rand(1.5,4),pass:rand(6.7,12.6),flying:0});
    e.model.scale.setScalar([1,1.14,1.39][type]);e.pos.set(e.x*2,e.y*2,-146);initRole(e,role,g);
  }
  banner('WAVE 0'+(idx+1),['ファンネル展開　｜　先行部隊を迎撃せよ','第二陣、急速接近','触腕獣ヴェスパー　｜　赤い帯を避けろ','護衛隊を突破せよ'][idx]);
}
function activateBoss(){
  g.phase='boss';g.waveT=0;g.transition=0;g.hp=min(g.maxHP,g.hp+20);g.energy=100;
  g.orbs=[];g.raid=null;g.invuln=2;g.fireClock=1.72;g.weaveT=0;g.salvoCD=min(1,g.salvoCD);
  const c=carrier;c.root.visible=true;c.root.position.set(0,3,-260);
  c.root.rotation.set(0,0,0);c.core.visible=true;c.core.children[0].material.uniforms.flash.value=0;
  const hp=Math.round(368*(1+g.cycle*.25)),coreHP=Math.round(1220*(1+g.cycle*.25));
  g.boss={parts:c.hardpoints.map(m=>target('part',m,hp)),coreHP,core:null,maxHP:4*hp+coreHP,beamT:6.1,orbitT:1.38,death:0};
  audio.music('boss');audio.play('boss');banner('WARNING','空中要塞「エレボス」接近　｜　耐久 +20','#ff6474',2.65);
}
function updateBoss(dt){
  const t=g.waveT,b=g.boss,c=carrier;
  const approach=ease(clamp(t/3.66));
  const z=-(67+max(0,1.28-W/H)*77);
  c.root.position.set(6.1*sin(.44*t),3.3+1.44*sin(t*.62)-b.death*b.death*2,lerp(-238,z+6.1*sin(.43*t),approach));
  c.root.rotation.set(.05*sin(.34*t),.091*sin(.38*t),.069*cos(t*.49)-b.death*.175);
  c.core.rotation.z=t*1.93;
  c.root.updateMatrixWorld(true);
  for(const e of g.actors){
    e.pos.set(0,e.kind==='part'?1.44:0,e.kind==='part'?3.61:.54).applyMatrix4(e.model.matrixWorld);
    e.ready=t>1.2;
  }
  if(b.death>0||g.dead)return;
  if(!b.core&&!b.parts.some(e=>e.alive)){
    b.core=target('core',c.core,b.coreHP);b.core.pos.copy(c.core.getWorldPosition(V()));
    g.beam=null;b.beamT=3.39;g.weaveT=0;g.fireClock=.22;
    banner('CORE EXPOSED','コアに火力を集中せよ','#ffde75',1.6);audio.play('warning');
  }
  bossFunnels(g,dt,audio,hurt);
  b.beamT-=dt;
  if(b.beamT<0&&!g.beam&&!g.funnels.ring){
    const vertical=(Math.floor(t*.24)%2===1);
    g.beam={vertical,value:vertical?g.p.x:g.p.y,t:1.38};
    b.beamT=b.core?4.15:5.51;audio.play('warning');
  }
  if(g.beam){
    const a=g.beam;a.t-=dt;
    if(a.t<0){
      if(!a.fired){a.fired=true;audio.play('beam',{pitch:-9});g.shake=max(g.shake,.37);}
      if(abs(a.value-(a.vertical?g.p.x:g.p.y))<2.22)hurt(18);
      if(a.t<-.42)g.beam=null;
    }
  }
}
function updateDrone(e,dt){
  const t=g.waveT-e.lag,q=e.shift,k=e.rank;
  e.model.visible=t>=0;if(t<0)return;
  const f=ease(clamp(t/1.89)),s=sin(q+t*.93),c=cos(e.spin+t*.73),r=(g.wave-1)%4;
  const span=clamp(W/H*.87,.48,1);
  let x=e.x+s*5.32+8*sin(.43*t+q)*r*.21;
  let y=e.y+3.5*c+1.3*sin(.66*t);
  let z=e.z+7.5*sin(t*.72+q);
  if(r===1){x+=sin(t*.95+q)*5.82;y+=1.8*sin(t*1.8+q);}
  if(r===2){x+=7*sin(t+q);z+=sin(t+q)*8;}
  if(r===3){y+=sin(t+q)*4.4;x*=cos(t*.47)*.35+.87;}
  let ingress=1-f, side=e.i%2?1:-1;
  if(t>e.pass){
    let a=(t-e.pass)%9.7;
    if(a<2.2){
      const p=a/2.2;z=lerp(z,21,ease(p));x=lerp(x,side*12+g.p.x*.7,p);y=lerp(y,g.p.y+side*3,p);
    } else if(a<4.23)ingress=1-ease((a-2.2)/2.03);
  }
  x=lerp(x,e.x*2+18*side,ingress);y+=ingress*9;z=lerp(z,-156,ingress);
  e.pos.set(x*span,y,z);
  e.model.rotation.order='YXZ';e.model.rotation.set(.062*c-.06,PI+.34*s+ingress*side*.92,.39*cos(t*.99+q)+ingress*side*.6);
  e.ready=t>.36&&z<-8;roleMotion(e,g,t,dt);
}
// Animated comic-book volley. The entire formation is choreographed at
// spawn: the player can leave its marked zones and watch the tips sail past.
function missileStorm(choices){
  const b=g.boss, wave=(g.wave-1)%4;
  const n=b?(b.core?60:48):[24,30,36,42][wave];
  const phase=g.raidCount++%3,portCount=min(4,choices.length);
  const span=clamp(W/H*.69,.46,1),duration=b?2.36:2.32;
  const tilt=rand(0,TAU),hue=phase===2?-1:1;
  const raid=g.raid={age:0,n,duration,phase,passing:false,peak:0};
  const lanes=n/6,ports=[];
  choices.sort((a,b)=>a.proj.x-b.proj.x);
  for(let i=0;i<portCount;i++){
    const e=choices[Math.round(i*(choices.length-1)/max(1,portCount-1))];
    ports.push(e.pos.clone());
  }
  audio.play('warning',{gain:.68,pitch:3});
  audio.play('salvo',{gain:b?.8:.6,pitch:-6,pan:hue*.8});
  // Six staggered ribbons share each lane. All individual sparks are
  // active, but the impact times fit in a single hit-protection window.
  for(let lane=0;lane<lanes;lane++){
    const dir=lane*TAU/(lanes-1)+tilt;
    const radius=lane===0?0:6.4+2.65*(lane%3);
    const center=g.p.clone().add(V(radius*cos(dir)*span,radius*sin(dir)*.71,0));
    const side=lane%2?-1:1;
    for(let j=0;j<6;j++){
      const bank=lane%portCount,offset=(j-2.5)*.132;
      const src=ports[bank].clone();
      if(b&&b.core){src.x+=side*(9.5+lane*2.23);src.y+=2.1*sin(dir);}
      else src.x+=side*(b?2.12:1.19);
      const to=center.clone().add(V(j===0?0:rand(-1.57,1.57),j===0?0:rand(-1.23,1.23),0));
      const delay=j*.054+(lane%3)*.04;
      const m={raid,history:[],next:0,lane,j,side,
        angle:dir+offset,spin:(phase===0?side:hue)*(.63+lane%3*.176+offset*.23),
        size:span*(b?22.6:16.7)*(1+offset*.55),lift:(b?11:9.8)*(1+offset*.58),
        toSide:side*span*(b?12:7),flare:rand(.6,1.05)};
      g.orbs.push({src,to,pos:src.clone(),age:-delay,max:duration+rand(-.025,.044),
        heavy:!!b,swirl:m});
    }
  }
}
function flyStorm(o){
  const m=o.swirl,r=m.raid,k=o.age/o.max;
  if(o.age<0)return;
  const p=o.pos;
  if(!m.history.length){
    m.history.push(o.src.clone());
    if(m.lane===0&&m.j%2===0)audio.play('missile',{gain:.65,pitch:-4+m.j,pan:m.j*.44-.9});
  }
  // A sheet of alternating S-curves, archways and cutbacks. The 0..1
  // clock here is the animation timeline, not a physical simulation.
  if(k<1){
    const f=sin(PI*k), a=m.angle+TAU*m.spin*k;
    const l=sin(k*PI*.93+.4*m.angle),wide=sin(k*PI*2.3+m.angle);
    p.lerpVectors(o.src,o.to,k*.65+k*k*.35);
    p.x+=f*(m.size*cos(a)+m.toSide*(r.phase===1?wide:1));
    p.y+=f*(m.lift*sin(a)+(r.phase===0?4:7*l)+m.j*.65-2);
    p.z+=f*3.8*wide;
  }else{
    // Brush strokes stream beyond the camera on a near miss.
    const tail=k-1;
    p.copy(o.to);
    p.x+=tail*(m.side*46+21*cos(m.angle));p.y+=tail*32*sin(m.angle);p.z=tail*114;
    if(!o.tested){
      o.tested=true;
      if(o.to.distanceToSquared(g.p)<(o.heavy?4.62:2.82))hurt(o.heavy?11:8);
    }
  }
  if(k<1.11&&o.age>=m.next){
    const pt=m.history.length>=28?m.history.shift():V();
    m.history.push(pt.copy(p));m.next+=.035;
  }
}
function attack(dt){
  if(g.waveT<1||g.dead||g.clear)return;
  const boss=g.boss;
  g.fireClock-=dt;g.weaveT-=dt;
  if(g.fireClock>0||(g.funnels.ring&&!g.funnels.ring.fired))return;
  // The first volley can already paint the sky as the rival commits.
  // Keep its hit window at least a full dodge cooldown after the rival.
  const s=g.encounter,move=s.attack;
  if(!boss&&((s.ace?.alive&&!s.ace.castStarted)||(move?.source.ace&&!move.fired&&move.wind-move.age>.49)))return;
  const choices=g.actors.filter(e=>e.ready&&e.alive&&e.proj?.d>16&&e.proj.x>0&&e.proj.x<W);
  if(!choices.length)return;
  if(g.weaveT<=0&&!g.raid){
    missileStorm(choices);
    g.weaveT=boss?(boss.core?3.98:4.44):4.8;
    g.fireClock=boss?1.37:1.62;
    return;
  }
  const e=choices[Math.floor(random()*choices.length)];
  const n=boss?(boss.core?7:5):e.type===2?3:1;
  const a=rand(.1,3.1);
  for(let i=0;i<n;i++){
    const k=(i-(n-1)*.5)*(boss?4.5:4.1),spread=(!boss&&n===1&&random()>.61)?3.15:.43;
    const to=g.p.clone().add(V(k*cos(a)+rand(-spread,spread),k*sin(a)+rand(-spread,spread),0));
    g.orbs.push({src:e.pos.clone(),to,pos:e.pos.clone(),age:0,max:clamp(-e.pos.z/(boss?48:39)+.2,.83,1.88),heavy:!!boss});
  }
  g.fireClock=boss?(boss.core?.79:1.2):max(.36,.895-.117*(g.wave-1)-g.cycle*.06);
}
function hurt(n){
  if(g.invuln>0||g.dead||g.clear)return;
  g.hp=max(0,g.hp-n);g.hit=.36;g.invuln=.81;g.shake=.64;g.comboT=max(0,g.comboT-.88);
  audio.play('damage');burst(g.p,1.1,'hit');
  if(!g.hp){limitOff();g.dead=.001;burst(g.p,3.1);audio.play('break');g.flash=.3;audio.engine(0,false);}
}
function burst(pos,size=1,type='pop'){
  if(type!=='spark')g.explosions.push({p:pos.clone(),r:size,age:0,max:type==='hit'?.34:.74,type});
  const n=type==='spark'?4:type==='hit'?9:Math.floor(14+size*2);
  for(let i=0;i<n;i++){
    const a=rand(0,TAU),speed=rand(3.5,12.6)*size,z=rand(-6,6)*size;
    g.sparks.push({p:pos.clone(),v:V(cos(a)*speed,sin(a)*speed,z),age:0,max:rand(.14,.73),size:rand(.036,.11)*size,col:random()>.34?'#ffc068':'#fffbe3'});
  }
}
function damage(e,power,kind){
  if(!e?.alive||g.dead||g.clear)return;
  const comboBoost=g.transformT>0?1.32:1;
  const dealt=min(e.hp,power*comboBoost*roleMultiplier(e));
  // Preserve the giant's markings even under sustained multi-hit fire.
  e.hp-=dealt;e.flash=e.role==='vesper'||e.ace ? .035 : .077;
  if(e.role)roleHit(g,e,audio);
  charge(dealt*.084);
  e.model.children[0].material.uniforms.flash.value=e.role==='vesper'||e.ace ? .33 : .84;
  burst(e.pos,.72,'spark');g.assist=.113;
  if(e.hp>0){audio.play('hit',{gain:.68});return;}
  e.alive=false;e.inView=false;e.model.visible=false;
  dropDrone(e);
  const boss=e.kind!=='drone';
  if(!g.comboT)g.combo=0;
  g.kills++;dropLoot(g,e);charge(e.minion?1.75:7);
  g.combo++;g.comboT=3.63;g.maxCombo=max(g.maxCombo,g.combo);g.formsUsed|=1<<g.form;
  g.chain=min(5,1+.25*Math.floor(g.combo/2));
  const bonus=(kind==='blade'?1.4:1)*comboBoost*(e.minion&&g.mode!=='endless'?.32:1);
  const value=Math.round((e.role==='vesper'?4400:e.ace?2400:boss?e.kind==='core'?12000:2300:[380,590,950][e.type])*g.chain*bonus/10)*10;
  g.score+=value;
  g.points.push({p:e.pos.clone(),value,life:1.05,tag:e.ace?'ACE':g.transformT>0?'SHIFT':kind==='blade'?'SLASH':boss?'BREAK':''});
  if(g.combo%5===0)audio.play('combo');
  burst(e.pos,e.role==='vesper'?6.7:e.ace?4.2:boss?4.5:2.34);
  g.shake=max(g.shake,boss?.44:.18);audio.play(boss?'break':'kill',{pan:clamp(e.pos.x/27,-1,1)});
  if(boss)g.stun=.048;
  if(e.kind==='core'){
    limitOff();g.clear=.001;g.funnels.ring=null;g.boss.death=.001;g.orbs=[];g.raid=null;g.beam=null;g.flash=.35;g.shake=.88;g.stun=.16;
    audio.play('explosion',{pitch:-8});
  }
}
function lockOn(dt){
  const ptr=input.pointer,manual=!g.easy&&ptr.t>0;
  ptr.t=max(0,ptr.t-dt);
  let x=manual?ptr.x:W*.5,y=manual?ptr.y:H*.366;
  const active=[];
  for(let e of g.actors){
    const p=e.proj=project(e.pos);e.flash=max(0,e.flash-dt);
    e.model.children[0].material.uniforms.flash.value=e.flash*9;
    e.inView=e.ready&&e.alive&&p.d>5&&p.x>6&&p.x<W-6&&p.y>18&&p.y<H*.87;
    if(e.inView){e.range=hypot(p.x-x,p.y-y);active.push(e);}
    else e.locked=0;
  }
  active.sort((a,b)=>a.range-b.range);
  const cap=[10,7,5][g.form];
  g.locks=[];g.lockCount=0;
  for(let i=0;i<active.length;i++){
    const e=active[i],was=e.locked;
    e.locked=clamp(e.locked+dt*(i<cap?1/(.2+i*.047):-2));
    if(e.locked===1){
      g.locks.push(e);g.lockCount++;
      if(was<1)audio.play('lock',{gain:.38,pitch:i*.65});
    }
  }
  let focus=active[0];
  g.lockTime=g.lockCount?g.lockTime+dt:0;
  if(manual&&focus&&focus.range>clamp(.235*H,110,300))focus=null;
  if(!manual&&g.focus?.alive&&g.focus.inView&&g.focus.range<(focus?.range||0)+H*.175)focus=g.focus;
  g.focus=focus||null;
  if(focus){x=focus.proj.x;y=focus.proj.y;}
  const f=1-Math.exp(-dt*20);
  g.aim.x=lerp(g.aim.x,x,f);g.aim.y=lerp(g.aim.y,y,f);
}
function bullet(){
  const f=g.form,beam=f===2,n=f===1?2:1,fast=g.mod===1,over=g.mod===2;
  const delay=[.085,.114,.296][f]*g.frame.fire*(fast?.83:over?1.23:1)*(g.limit?[.87,.79,.89][f]:1);
  const power=[6.2,5.3,31.5][f]*g.frame.power*(fast?.814:over?1.38:1)*(g.limit?(beam?1.18:1.08):1);
  g.fireT+=delay;g.gunSide*=-1;
  const e=g.focus;
  for(let i=0;i<n;i++){
    const side=n===1?g.gunSide:i===0?1:-1;
    const src=beam?ship.handles[1].getWorldPosition(V()):ship.root.localToWorld(V(side*(f===1?1.9:1.37),.055,-1.673));
    const dest=e?e.pos.clone():fromScreen(g.aim.x,g.aim.y,-92);
    dest.x+=rand(-.32,.32);dest.y+=rand(-.2,.2);
    g.shots.push({src,dest,beam,age:0,max:beam?.152:.128,side,frame:g.frame.id});
  }
  audio.play(beam?'beam':'gun',{pitch:(fast?3:over?-3:0)+(g.frame.id==='bastion'?-4:g.frame.id==='kestrel'?3:0)});
  if(e)damage(e,n*power,'gun');
}
function barrage(counter=false,boost=false){
  if(!g.locks?.length||(!counter&&!boost&&g.salvoCD>0))return false;
  const fan=!counter&&g.horde?.fan>0;
  const f=g.form,base=counter?10:[24,18,12][f]+g.frame.salvos;
  const n=min(base+(fan?12:0),128-g.missiles.length);
  const targets=g.locks.filter(e=>e.alive);
  if(!targets.length||n<=0)return false;
  if(fan&&n>base)g.horde.fanBursts++;
  if(!counter){
    g.salvoMax=[3.18,3.12,3.31][f]*g.frame.reload*(g.mod===1?.84:g.mod===2?1.18:1)*(g.limit?(f===0?.78:.89):1);g.salvoCD=g.salvoMax;
  }
  g.salvos++;g.shake=max(g.shake,.23);g.burstT=.46;
  for(let i=0;i<n;i++){
    const side=i%2?1:-1,alt=i%5===0?-1:1,phase=i*1.249+rand(-.22,.22),prism=fan&&i>=base;
    const e=targets[i%targets.length],mount=V(side*(1.5+random()*1.52),.21,-.056),src=ship.root.localToWorld(mount.clone());
    g.missiles.push({src,mount,counter,prism,hot:g.limit>0,pos:src.clone(),history:[],e,age:-Math.floor(i/2)*.036,max:counter?rand(.65,.89):rand(.895,1.35),phase,side,
      width:rand(7,18)*side*(prism?1.40:1),height:rand(3.7,14)*alt*(prism?1.29:1),twist:rand(2.6,6.9),power:[9.8,11,13][f]*g.frame.rocket*(g.mod===1?.81:g.mod===2?1.29:1)*(g.limit?1.09:1)*(prism?.69:1),done:false,fade:.7});
  }
  audio.play('salvo',{pitch:counter?5:fan?3:0,gain:counter?.77:1});
  return true;
}
function updateFx(dt){
  for(const s of g.shots)s.age+=dt;
  g.shots=g.shots.filter(s=>s.age<s.max);
  for(const p of g.missiles){
    p.age+=dt;if(p.age<0)continue;
    if(p.done){p.fade-=dt;continue;}
    if(!p.history.length){
      // Delayed strokes are painted from the moving wing, not the whole
      // fan's original position, so a roll braids the wisps in screen space.
      ship.root.localToWorld(p.src.copy(p.mount));
      p.history.push(p.src.clone());
      if(p.side===1)audio.play('missile',{gain:.42,pitch:rand(-2,4)});
    }
    const k=clamp(p.age/p.max),q=sin(k*PI),d=p.e.pos;
    // A cast of hand-shaped looping strokes for the anime smoke ribbons.
    const arc=k*TAU*1.18+p.phase;
    p.pos.lerpVectors(p.src,d,k**1.4);p.pos.x+=q*(p.width+p.twist*sin(arc));p.pos.y+=q*(p.height+p.twist*cos(arc));p.pos.z+=q*3.5*sin(arc);
    if(k>=1||p.age>=(p.nextPoint||0)){
      p.history.push(p.pos.clone());p.nextPoint=p.age+.015;
      if(p.history.length>47)p.history.shift();
    }
    if(k>=1){p.done=true;if(p.e.alive)damage(p.e,p.power,'salvo');else if(random()<.22)burst(p.pos,.76);}
  }
  g.missiles=g.missiles.filter(m=>m.fade>0);
  let flying=0;
  for(const o of g.orbs){
    o.age+=dt;
    if(o.swirl){flyStorm(o);if(o.age>=0&&!o.tested)flying++;continue;}
    const a=o.age/o.max;o.pos.lerpVectors(o.src,o.to,a);
    if(a>=1&&!o.tested){o.tested=true;if(o.to.distanceTo(g.p)<(o.heavy?2.15:1.68))hurt(o.heavy?9:7);}
  }
  g.orbs=g.orbs.filter(o=>o.age<o.max+(o.swirl?.51:.21));
  if(g.raid){
    const r=g.raid;r.age+=dt;r.flying=flying;r.peak=max(flying,r.peak);g.raidPeak=max(g.raidPeak,flying);
    if(!r.passing&&r.age>r.duration-.11){
      r.passing=true;
      audio.play('dodge',{gain:.63,pitch:-7,pan:-.86});
      g.shake=max(g.shake,.18);
    }
    if(r.age>r.duration+.97)g.raid=null;
  }
  for(const s of g.sparks){s.p.addScaledVector(s.v,dt);s.v.y-=dt*4.2;s.age+=dt;}
  g.sparks=g.sparks.filter(s=>s.age<s.max);
  for(const p of g.points)p.life-=dt;
  g.points=g.points.filter(p=>p.life>0);
  for(const q of g.explosions)q.age+=dt;
  g.explosions=g.explosions.filter(q=>q.age<q.max);
}
function move(dt){
  if(g.rollBuffer>0&&!g.rollCD)roll();
  const {x,y}=axes();
  const throttle=down('ShiftLeft','ShiftRight','Boost');
  if(!throttle||g.energy>24)g.exhausted=false;
  if(!g.energy)g.exhausted=true;
  const boost=throttle&&!g.exhausted;
  if(boost&&!g.boosting){audio.play('boost');g.shake=max(g.shake,.23);}
  g.boosting=boost;g.boost=lerp(g.boost,+boost,1-Math.exp(-dt*7.8));
  g.energy=clamp(g.energy+dt*(boost?-26*g.frame.boostCost:g.roll>0||g.slash>0?0:18),0,100);
  const f=g.form;
  fly(g,x,y,dt,W/H);
  g.speed=[1460,414,705][f]*g.frame.cruise*(1+g.boost*1.36+(g.limit?(f===0?.46:.33):0))+hypot(g.vx,g.vy)*8+g.surge*1850;
  g.dist+=dt*g.speed*.024;
  audio.engine(.18+g.speed/5200,boost||g.surge>.18);
}
function ages(dt){
  if(g.limit>0&&(g.limit-=dt)<=1e-6)limitOff();
  for(const k of ['hit','flash','invuln','roll','rollCD','rollBuffer','just','slash','slashCD','salvoCD','assist','transformT','comboT','burstT','odReady'])g[k]=max(0,g[k]-dt);
  if(g.comboT===0){g.combo=0;g.chain=1;}
  g.shake*=Math.exp(-dt*7.3);
  if(g.banner){g.banner.life-=dt;if(g.banner.life<=0)g.banner=null;}
}
export function tick(dt){
  if(g.dialog&&(!g.menu||g.dialog!=='hangar'&&g.dialog!=='guide'))return;
  if(!g.menu&&g.stun>0){g.stun-=dt;return;}
  g.time+=dt;
  if(g.morph!==g.form){g.anim=clamp(g.anim+dt/(.27+.086*abs(g.from-g.form)));g.morph=lerp(g.from,g.form,ease(g.anim));if(g.anim>=1)g.morph=g.form;}
  if(g.menu){prepare(g);return;}
  g.waveT+=dt;ages(dt);
  if(g.dead||g.clear){
    g.glide=null;g.surge=0;g.trails.length=0;g.danger=false;g.roll=0;g.reply=0;
    if(g.dead){g.dead+=dt;if(g.dead>1.75)g.result='lost';}
    else {
      g.clear+=dt;g.boss.death=g.clear;updateBoss(dt);
      if(Math.floor(g.clear*9)>Math.floor((g.clear-dt)*9)){
        burst(carrier.root.position.clone().add(V(rand(-32,32),rand(-4,6),rand(0,16))),rand(3.7,7.5));audio.play('explosion');g.shake=.47;
      }
      if(g.clear>2.44){
        if(g.mode==='mission')g.result='won';
        else{g.clear=0;g.actors=[];g.boss=null;carrier.root.visible=false;g.cycle++;g.hp=min(g.maxHP,g.hp+22);audio.music('mission');newWave();}
      }
    }
    updateFx(dt);prepare(g);return;
  }
  if(g.mode==='score'&&g.time>=90){limitOff();g.result='timed';return;}
  move(dt);
  hordeStep(g,dt,audio,target);
  if(g.boss)updateBoss(dt);else for(const e of g.actors)updateDrone(e,dt);
  prepare(g);lockOn(dt);stepHostiles(g,dt,audio,hurt,damage);attack(dt);
  hordePower(g,dt,audio,damage);
  stepStarbreak(g,dt,LIMIT_SECONDS-g.limit,audio,damage);
  if(!g.clear&&!g.dead)stepFunnels(g,dt,audio,damage);
  if((g.glide||g.limit||g.boost>.22||g.flight.rush>.64)&&g.time>=(g.nextEdge||0)){
    if(g.trails.length&&g.time-g.trails.at(-1).t>.073)g.trails.length=0;
    g.trails.push({t:g.time,edge:ship.wingtips.map(w=>w.getWorldPosition(V()))});
    g.nextEdge=g.time+.013;
  }
  while(g.trails.length&&g.time-g.trails[0].t>.41)g.trails.shift();
  if(g.slash>.01&&!g.slashHit&&g.slash<=.31){
    g.slashHit=true;
    const pos=g.slashTarget.pos.clone();
    for(const e of g.actors)if(e.pos.distanceTo(pos)<15)damage(e,g.limit?161:128,'blade');
    g.flash=.134;g.shake=.46;g.stun=.068;
  }
  g.fireT=max(-dt,g.fireT-dt);
  if((g.easy?g.focus:held.fire())&&g.fireT<=0&&g.slash<.18)bullet();
  // Between waves, bank a perfect dodge until the next valid lock. A
  // simultaneous last kill must not eat the promised counter effect.
  if(g.reply>0&&(g.reply-=dt)<=0){
    if(g.locks.some(e=>e.alive))barrage(true);
    else g.reply=.05;
  }
  const auto=g.easy&&g.waveT>(g.boss?2.25:1.42)&&(g.lockCount>=3||g.lockTime>.41);
  const chargedFan=g.horde?.fanQueued;
  if(!g.clear&&chargedFan&&barrage(false,true))g.horde.fanQueued=false;
  else if(!g.clear&&(held.salvo()||g.missileT>0||auto)){
    barrage();g.missileT=g.salvoCD>0?0:max(0,g.missileT-dt);
  }
  updateFx(dt);
  g.danger=!g.rollCD&&redZone()&&(g.easy||g.energy>=16);
  g.actors=g.actors.filter(e=>e.alive);
  if(!g.boss&&!g.actors.length&&(g.horde.endless||g.horde.batch>=2)){
    g.transition+=dt;
    if(g.transition>1.16){
      if(g.wave%4===0)activateBoss();
      else newWave();
    }
  }
}
