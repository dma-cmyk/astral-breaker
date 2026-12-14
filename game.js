import {frames as frameCatalog,getFrame} from './frames.js?v=frame1';
import {createCombatRadio} from './combat-radio.js?v=frame1';
import {pilots,findPilot} from './pilot-roster.js?v=frame1';
import {clamp,LIVERIES} from './airframe.js?v=frame1';
import {W,H,app,$,equip,prepare,render,adapt,graphics,canTouch,fxTier} from './view.js?v=frame1';
import {g,audio,input,tick,changeForm,roll,blade,overdrive,launch,home,clearInput} from './battle.js?v=frame1';
import {paint} from './overlay.js?v=frame1';
import {limitRect} from './overdrive.js?v=frame1';
import {stageFunnels} from './funnels.js?v=frame1';
const radio=createCombatRadio(audio,document.getElementById('combatRadio'));
const qa=new URLSearchParams(location.search).has('qa'),modal=$('modal'),pane=$('pane');
// The visible HUD and the real button (touch, mouse, keyboard) share one
// geometry. Do not block an ordinary dodge or fire click while charging.
const limitButton=$('limiter');
function placeLimiter(){
  const {x,y,w,d}=limitRect();
  Object.assign(limitButton.style,{left:x+'px',top:y+'px',width:w+'px',height:d+'px'});
}
placeLimiter();addEventListener('resize',placeLimiter);
$('telemetry').hidden=!qa;
let store={pilotId:'sora',frameId:'orpheus',mission:0,score:0,endless:0,rank:'ROOKIE',victories:0,paint:0,mod:0,mute:false,easy:true};
try{Object.assign(store,JSON.parse(localStorage.getItem('astral.flight.v1')||'{}'));}catch{}
store.frameId=getFrame(store.frameId).id;
const equipSelected=()=>{g.frame=getFrame(store.frameId);equip(store.paint,g.frame.id);};
g.easy=store.easy!==false;g.device=canTouch?'touch':'keys';
const save=()=>{try{localStorage.setItem('astral.flight.v1',JSON.stringify(store));}catch{}};
const digits=x=>String(x).padStart(7,'0');
let lastForm=-1,drag=null,menuIndex=0;
const modes=Array.from(document.querySelectorAll('.mode')),forms=document.querySelectorAll('[data-form]');
const unlock=()=>audio.unlock();
// The roster is independent of paint and equipment: all pilots are available
// in every mode. Reuse each loaded portrait for its in-flight cut-in.
const pilotButtons=pilots.map(p=>{
  const b=document.createElement('button');
  b.type='button';b.dataset.pilot=p.id;
  b.setAttribute('aria-label',p.name+' / '+p.call);
  b.style.setProperty('--accent',p.accent);
  const img=new Image();img.src=p.image;img.alt='';img.id='portrait-'+p.id;img.draggable=false;
  const label=document.createElement('span');label.textContent=p.name;
  const call=document.createElement('small');call.textContent=p.call;
  b.append(img,label,call);$('pilots').append(b);
  return b;
});
function selectPilot(id,persist=true){
  const p=findPilot(id);
  store.pilotId=g.pilotId=p.id;
  for(const b of pilotButtons)b.setAttribute('aria-pressed',String(b.dataset.pilot===p.id));
  audio.setPilot(p.id);
  if(persist)save();
}
selectPilot(store.pilotId,false);
const ops=(items)=>'<div class="actions">'+items.map(([key,s],i)=>'<button data-do="'+key+'" class="'+(!i?'hot':'')+'">'+s+'</button>').join('')+'</div>';
const row=(a,b)=>'<div class="row"><span>'+a+'</span><b>'+b+'</b></div>';
const title=(a,b)=>'<div class="kicker">'+a+'</div><h2>'+b+'</h2>';
const labelMode=mode=>({mission:'MISSION 01',score:'SCORE ATTACK',endless:'ENDLESS'})[mode];
const controlName=()=>g.easy?'かんたん':'マニュアル';
const controlSwitch=()=>['controls','操作：'+controlName()+'　／　切替 [C]'];
function sync(){
  app.classList.toggle('home',g.menu);app.classList.toggle('playing',!g.menu&&!g.dialog);
  app.classList.toggle('simple',g.easy);
  $('controlsLabel').textContent=controlName();
  $('controls').setAttribute('aria-pressed',String(g.easy));
  $('controls').setAttribute('aria-label','操作：'+controlName()+'。押すと切り替え');
  $('tDodge').textContent='回避';
  $('frameCode').textContent=g.frame.code;$('frameName').textContent=g.frame.name;
  $('home').style.visibility=g.dialog==='hangar'?'hidden':'';
  $('best').textContent=digits(store.mission);$('tier').textContent=store.rank;
  $('sound').classList.toggle('muted',store.mute);audio.mute(store.mute);
  $('topButtons').style.visibility=g.dialog?'hidden':'';
  modal.hidden=!g.dialog;modal.className=g.dialog;
  if(!g.dialog&&document.activeElement?.tagName==='BUTTON')document.activeElement.blur();
  if(g.dialog){modal.scrollTop=0;pane.scrollTop=0;}
}
function show(d,html){g.dialog=d;pane.innerHTML=html;clearInput();sync();}
function mute(){store.mute=!store.mute;save();sync();if(g.dialog==='pause')pause(true);}
function start(mode){
  unlock();launch(mode);radio.start(g);menuIndex=0;sync();
}
function back(){home();sync();}
function resume(){
  g.dialog='';clearInput();sync();audio.music(g.boss?'boss':'mission',true);
  if(g.limit)audio.overdrive?.(true);
  audio.play('resume');
}
const limitHelp=()=>row('リミッター解除','R / LT / ゲージをタップ')+
  '<p>攻撃を当てる、撃破する、ジャスト回避する。ゲージが満タンになったら好きな時に発動。10秒間、移動と攻撃が強化されます。</p>';
const lootHelp='<p>敵が落とすアイテムは近づいて回収。緑で修理、紫で吸引、黄で速射。青い結晶でレベルアップ。スターシャワー（紫の三本線）は8秒間、一斉射に12発を追加。ノヴァリング（水色の輪）は3連ショックウェーブ。</p>';
function pause(refresh=false){
  if(g.menu||g.dialog&&!refresh||g.dead||g.clear)return;
  if(!refresh){audio.overdrive?.(false);audio.play('pause');audio.engine(0,false);audio.music('off');}
  show('pause',title(labelMode(g.mode)+'   /   '+digits(g.score),'PAUSED')+
    (g.easy?row('移動','WASD・矢印 / マウス')+row('照準・射撃・一斉射','自動')+row('サーカス回避','Space / クリック / A ボタン'):
    row('移動・射撃','WASD / Z 長押し')+row('一斉射・斬撃','X / E')+row('加速・サーカス回避','Shift / Q'))+row('変形','1 ・ 2 ・ 3 / F')+
    row('リミッター解除','R / LT / ゲージをタップ')+
    '<p>赤い「回避！」の合図でジャスト回避。反撃と 500 pt ボーナス。</p>'+
    ops([['resume','戦闘に戻る'],controlSwitch(),['mute','サウンド　'+(store.mute?'OFF':'ON')],['retry','リトライ'],['back','タイトルへ']]));
}
function guide(){
  show('guide',title('AX-17　/　FLIGHT MANUAL','操作ガイド')+
    (g.easy?'<p>移動と回避だけで戦えます。敵の捕捉・射撃・一斉射はすべて自動です。</p>'+
      row('移動','WASD・矢印 / マウス / 左スティック')+
      row('サーカス回避','Space / 左クリック / A ボタン'):
      row('移動','WASD・矢印 / 左スティック')+row('照準','自動 / マウス')+row('射撃（長押し）','Z・Space / 左クリック / RT')+
      row('マルチロック一斉射','X / 右クリック / LB')+row('サーカス回避','Q / B ボタン'))+
    '<p>移動しながら回避すると、左右でバレルロール、上下で縦の宙返り、斜めで鋭く切り返します。方向キーなしなら自動で左右に回避。赤い「回避！」に合わせると反撃が発動し、500 pt を獲得します。</p>'+
    row('変形','1・2・3 / F / Y')+row('ブースト','Shift / RB')+
    row('突進斬撃','E / X ボタン')+row('ポーズ・消音','Esc / M')+
    limitHelp()+lootHelp+
    '<p>味方のファンネルは出撃時から自動で援護。青い結晶を集めると、LV 2 で4基、LV 4 で6基に増えます。要塞の赤いファンネルは包囲後に一斉射。赤い円の外へ移動するか、合図で回避して反撃しましょう。</p>'+
    '<p>戦闘機は24発の一斉射、ホバーは高速横移動、人型は精密ビームが得意。変形直後の約2秒は攻撃とスコアに32%ボーナス。要塞は外装4部位を壊してからコアを狙いましょう。</p>'+
    '<a href="./voice-credits.txt" target="_blank" rel="noopener">音声クレジット</a>'+
    ops([['close','閉じる'],controlSwitch()]));
}
function swapControls(){
  if(!g.menu&&g.dialog!=='pause')return;
  store.easy=g.easy=!g.easy;save();clearInput();sync();
  if(g.dialog==='pause')pause(true);
  else if(g.dialog==='guide')guide();
}
function hangar(){
  const selected=g.frame;
  const tiles=frameCatalog.map(f=>{
    const active=f.id===selected.id;
    return '<button type="button" data-frame="'+f.id+'" aria-pressed="'+active+'" style="--frame:'+f.accent+'" class="'+(active?'chosen':'')+'"><small>'+f.code+'</small><b>'+f.ja+'</b><span>'+f.role+'</span></button>';
  }).join('');
  const preview=['戦闘機','ホバー','人型'].map((f,i)=>'<button type="button" data-preview="'+i+'" aria-pressed="'+(g.form===i)+'" class="'+(g.form===i?'chosen':'')+'">'+f+'</button>').join('');
  const paints=LIVERIES.map((s,i)=>{
    const locked=i===2&&Math.max(store.mission,store.score,store.endless)<18000||i===3&&!store.victories;
    return '<button '+(locked?'disabled ':'')+'data-paint="'+i+'" class="'+(i===store.paint?'chosen':'')+'"><span style="color:#'+s.primary+'">◆</span> '+(locked?i===2?'18,000 pt':'作戦クリア':s.name)+'</button>';
  }).join('');
  const mods=['標準装備','クイック装填','高出力コア'].map((s,i)=>{
    const lock=i===2&&!store.victories;
    return '<button '+(lock?'disabled ':'')+'data-mod="'+i+'" class="'+(i===store.mod?'chosen':'')+'">'+(lock?'作戦クリアで解放':s)+'</button>';
  }).join('');
  show('hangar','<div class="deckTitle">'+title('FLIGHT DECK　/　'+selected.code,'機体選択')+'<button type="button" data-do="close" class="deckDone">決定</button></div>'+'<div class="frameDeck" role="group" aria-label="機体タイプ">'+tiles+'</div>'+
    '<div class="frameReadout" style="--frame:'+selected.accent+'"><strong>'+selected.name+' <span>耐久 '+selected.hp+'</span></strong><p>'+selected.brief+'</p></div>'+
    '<div class="previewForms" role="group" aria-label="機体の変形プレビュー">'+preview+'</div>'+'<div class="kicker">COLOR　/　塗装</div><div class="opts">'+paints+'</div><div class="kicker">MODULE　/　装備</div><div class="opts">'+mods+'</div><p>'+['全形態で火力と連射速度を両立。','一斉射の装填時間が16%短縮。単発の威力は低下。','一発の威力を強化。連射速度と装填速度は低下。'][store.mod]+'</p>'+ops([['close','設定を決定']]));
}
function result(){
  const won=g.result==='won',timed=g.result==='timed',old=store[g.mode],before=store.victories,top=Math.max(store.mission,store.score,store.endless);
  const bonus=won?Math.round(g.hp/g.maxHP*13000+Math.max(0,130-g.time)*113):0;
  g.score+=bonus;
  const rank=won?(g.score>=132000&&g.hp/g.maxHP>=.42?'S':g.score>=94000?'A':'B'):g.score>=130000?'A':g.score>=65000?'B':'C';
  if(won){store.victories++;if(store.rank==='ROOKIE'||rank<store.rank)store.rank=rank;}
  store[g.mode]=Math.max(old,g.score);save();
  audio.engine(0,false);audio.music(won||timed?'victory':'defeat');audio.play(won||timed?'victory':'defeat');
  let unlocks=[];if(g.score>=18000&&top<18000)unlocks.push('ALCYONE');if(won&&!before)unlocks.push('CRIMSON','高出力コア');
  show('result','<span class="medal">'+rank+'</span>'+title(labelMode(g.mode)+' / RESULT',won?'MISSION CLEAR':timed?'TIME UP':g.mode==='endless'?'SURVIVAL END':'MISSION FAILED')+
    row(g.score>old?'NEW RECORD':'SCORE',digits(g.score))+row('ベストスコア',digits(store[g.mode]))+row('機体',g.frame.code+' '+g.frame.ja)+row('撃破 / 最大チェイン',g.kills+' / '+g.maxCombo)+
    row('リミッター解除 / アイテム',g.limitUses+' 回 / '+(g.horde?.grabbed||0)+' 個')+
    row('作戦時間 / 一斉射',Math.floor(g.time)+' 秒 / '+g.salvos+' 回')+row('回避 / ジャスト回避',g.dodges+' 回 / '+g.justs+' 回')+(won?row('時間・耐久ボーナス','+'+bonus):'')+
    (unlocks.length?'<p>解放：'+unlocks.join(' ／ ')+'</p>':'')+ops([['retry','もう一度出撃'],['back','タイトルへ']]));
}
function command(s){
  if(s==='controls')swapControls();
  if(s==='retry')start(g.mode);if(s==='back')back();if(s==='close'){g.dialog='';sync();}if(s==='resume')resume();if(s==='mute')mute();
}
function direct(code){
  if(code==='KeyC'&&(!g.dialog||g.dialog==='guide'||g.dialog==='pause')){swapControls();return;}
  if(code==='KeyM'){mute();return;}
  if(code==='Escape'||code==='KeyP'){
    if(g.dialog==='result')back();else if(g.dialog==='pause')resume();else if(g.dialog)command('close');else if(!g.menu)pause();
    return;
  }
  if(code==='Enter'){
    if(g.dialog)command(g.dialog==='pause'?'resume':g.dialog==='result'?'retry':'close');
    else if(g.menu)modes[menuIndex].click();return;
  }
  if(g.dialog)return;
  if(code==='KeyF')changeForm((g.form+1)%3);
  if(/^Digit[123]$/.test(code))changeForm(Number(code.slice(-1))-1);
  if(g.menu){
    if(code==='ArrowLeft'||code==='ArrowRight'){
      const i=pilots.findIndex(p=>p.id===g.pilotId);
      selectPilot(pilots[(i+(code==='ArrowLeft'?-1:1)+pilots.length)%pilots.length].id);
      if(document.activeElement?.dataset?.pilot)document.activeElement.blur();
      audio.play('ui');
    }
    if(code==='ArrowUp'||code==='ArrowDown'){menuIndex=(menuIndex+(code==='ArrowUp'?-1:1)+modes.length)%modes.length;modes.forEach((a,i)=>a.classList.toggle('pad',i===menuIndex));audio.play('ui');}
    return;
  }
  if(code==='KeyQ'||g.easy&&['Space','Fire','A'].includes(code))roll();
  if(code==='KeyE')blade();
  if(code==='KeyR'||code==='LT')overdrive();
  if(['KeyX','KeyK','Missile','LB'].includes(code))g.missileT=.74;
}
function press(code){if(!input.keys.has(code)){input.keys.add(code);direct(code);}}
function release(code){input.keys.delete(code);}
function soundGesture(){
  unlock();if(g.menu)audio.music('title');
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  if(b===limitButton){unlock();overdrive();return;}
  soundGesture();if(!b.dataset.action)audio.play('select',{gain:.61});
  const d=b.dataset;
  if(d.pilot&&g.menu&&!g.dialog){selectPilot(d.pilot);b.blur();return;}
  if(d.mode)start(d.mode);
  if(d.form!=null&&!g.dialog)changeForm(+d.form);
  if(d.do)command(d.do);
  if(d.frame&&g.menu&&g.dialog==='hangar'){
    store.frameId=getFrame(d.frame).id;equipSelected();save();hangar();
    pane.querySelector('[data-frame="'+store.frameId+'"]')?.focus({preventScroll:true});
  }
  if(d.preview!=null&&g.menu&&g.dialog==='hangar'){
    changeForm(+d.preview);
    pane.querySelectorAll('[data-preview]').forEach(el=>{
      const on=+el.dataset.preview===g.form;
      el.classList.toggle('chosen',on);el.setAttribute('aria-pressed',String(on));
    });
  }
  if(d.paint!=null){store.paint=+d.paint;equipSelected();save();hangar();}
  if(d.mod!=null){store.mod=g.mod=+d.mod;save();hangar();}
  switch(b.id){
    case 'hanger':hangar();break;
    case 'controls':swapControls();break;
    case 'guide':guide();break;
    case 'pause':pause();break;
    case 'sound':mute();break;
    case 'fullscreen':
      try{if(document.fullscreenElement)await document.exitFullscreen();else await app.requestFullscreen({navigationUI:'hide'});}
      catch{$('notice').textContent='全画面はブラウザの F11 でも切り替えられます';$('notice').hidden=false;setTimeout(()=>$('notice').hidden=true,2900);}
  }
});
for(const b of document.querySelectorAll('#modes button,.switches button,#pilots button'))b.addEventListener('pointerenter',()=>audio.play('ui',{gain:.52}));
document.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  g.device='keys';
  if((e.code==='Space'||e.code==='Enter')&&e.target?.tagName==='BUTTON'&&(g.dialog||g.menu||e.target===limitButton))return;
  if(['Space','ArrowLeft','ArrowUp','ArrowRight','ArrowDown','Enter','Escape'].includes(e.code))e.preventDefault();
  if(!e.repeat){if(g.menu||g.dialog)soundGesture();press(e.code);}
});
document.addEventListener('keyup',e=>release(e.code));
app.addEventListener('contextmenu',e=>e.preventDefault());
app.addEventListener('pointerdown',e=>{
  if(e.target.closest('button,#pane,#stick'))return;
  if(g.dialog&&g.dialog!=='hangar')return;
  if(g.menu){
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,orbit:g.orbit,elev:g.elevation};app.setPointerCapture(e.pointerId);
  }else if(e.pointerType!=='touch'){
    g.device='mouse';aim(e);press(e.button===2?'Missile':'Fire');
  }
});
function aim(e){input.pointer.x=e.clientX;input.pointer.y=e.clientY;input.pointer.t=g.easy?2.02:2.12;}
app.addEventListener('pointermove',e=>{
  if(drag&&drag.id===e.pointerId){g.orbit=drag.orbit+(e.clientX-drag.x)*.009;g.elevation=clamp(drag.elev+(e.clientY-drag.y)*.0026,-.65,.41);}
  else if(!g.menu&&!g.dialog&&e.pointerType==='mouse'&&!e.target.closest('button')){
    if(Math.abs(e.movementX)+Math.abs(e.movementY)>1)g.device='mouse';
    aim(e);
  }
});
for(const a of ['pointerup','pointercancel'])window.addEventListener(a,e=>{
  if(drag?.id===e.pointerId)drag=null;
  if(e.pointerType!=='touch')release(e.button===2?'Missile':'Fire');
});
for(const b of document.querySelectorAll('[data-action]')){
  b.addEventListener('pointerdown',e=>{e.preventDefault();g.device='touch';b.setPointerCapture(e.pointerId);press(b.dataset.action);b.classList.add('pressed');});
  b.addEventListener('lostpointercapture',()=>{release(b.dataset.action);b.classList.remove('pressed');});
}
const stick=$('stick'),knob=stick.firstElementChild;
function joy(e){
  g.device='touch';
  const r=stick.getBoundingClientRect(),x=(e.clientX-r.x-r.width*.5)/(.37*r.width),y=(e.clientY-r.y-r.height*.5)/(.37*r.height),d=Math.max(1,Math.hypot(x,y));
  input.touchX=x/d;input.touchY=-y/d;knob.style.transform='translate('+(x/d*67)+'%,'+(y/d*67)+'%)';
}
stick.addEventListener('pointerdown',e=>{stick.setPointerCapture(e.pointerId);joy(e);});
stick.addEventListener('pointermove',e=>{if(stick.hasPointerCapture(e.pointerId))joy(e);});
stick.addEventListener('lostpointercapture',()=>{input.touchX=input.touchY=0;knob.style.transform='';});
const blur=()=>{clearInput();drag=null;if(!g.menu&&!g.dialog)pause();};
window.addEventListener('blur',blur);document.addEventListener('visibilitychange',()=>{if(document.hidden)blur();});
let prev=[];
function pad(){
  let p;try{p=Array.from(navigator.getGamepads?.()||[]).find(Boolean);}catch{return;}
  const map=['A','KeyQ','KeyE','KeyF','LB','Boost','LT','RT',null,'Enter',null,null,'ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
  if(!p&&!prev.length)return;
  const dead=x=>Math.abs(x)>.17?x:0;
  input.padX=dead(p?.axes[0]||0);input.padY=-dead(p?.axes[1]||0);
  if(input.padX||input.padY)g.device='pad';
  for(let i=0;i<map.length;i++){
    const a=p?.buttons[i]?.pressed||false;
    let k=map[i];
    if(a!==prev[i]&&k){
      if(a){g.device='pad';if(i===9&&!g.menu)direct('KeyP');else if(i===0&&(g.menu||g.dialog))direct('Enter');else press(k);}
      else release(k);
    }prev[i]=a;
  }
  if(!p)prev=[];
}
let last=performance.now(),fpsTime=last,frames=0,fps=60;
function frame(now){
  const inside=qa?performance.now():0;
  const elapsed=Math.min(.27,Math.max(.001,(now-last)*.001));
  last=now;pad();
  const steps=Math.ceil(elapsed/.025);
  for(let i=0;i<steps;i++){
    tick(elapsed/steps);
    if(g.result&&!g.dialog){result();break;}
  }
  if(g.form!==lastForm){lastForm=g.form;for(const el of forms)el.classList.toggle('on',+el.dataset.form===g.form);}
  // Resizing a canvas clears its pixels. Change resolution before drawing,
  // not after presenting a frame (especially visible on slow devices).
  if(frames&&now-fpsTime>1200){
    fps=1000*frames/(now-fpsTime);frames=0;fpsTime=now;
    if(!g.menu&&!g.dialog)adapt(fps);
  }
  radio.step(g);
  const beforeScene=qa?performance.now():0;
  stageFunnels(g);render(g);
  const beforeHud=qa?performance.now():0;
  paint(g);frames++;
  const unavailable=g.menu||!!g.dialog||!!g.dead||!!g.clear||g.od<100;
  if(limitButton.disabled!==unavailable)limitButton.disabled=unavailable;
  if(canTouch&&!g.menu){
    $('tDodge').classList.toggle('danger',g.danger);
    $('tDodge').classList.toggle('charging',g.rollCD>0);
    const hint=g.danger?'回避！':g.rollCD>0?g.rollCD.toFixed(1)+' s':'回避';
    if($('tDodge').textContent!==hint)$('tDodge').textContent=hint;
  }
  if(qa)$('telemetry').textContent=[graphics,Math.round(fps)+'fps',g.dialog||(g.menu?'title':g.phase),g.mode,g.easy?'easy':'manual','t:'+g.time.toFixed(1),'f:'+g.morph.toFixed(2),'x:'+g.p?.x.toFixed(2),'y:'+g.p?.y.toFixed(2),'hp:'+g.hp+'/'+g.maxHP,'frame:'+g.frame.id,'score:'+g.score,'wave:'+g.wave,'locks:'+g.lockCount,'salvos:'+g.salvos,'shots:'+g.shots?.length,'kills:'+g.kills,'dodge:'+g.dodges,'just:'+g.justs,'enemy:'+g.raid?.flying,'peak:'+g.raidPeak,'danger:'+Number(!!g.danger),'parts:'+g.boss?.parts.filter(p=>p.alive).length,'core:'+g.boss?.core?.hp.toFixed(0),
    'od:'+Math.floor(g.od),'limit:'+g.limit.toFixed(1),'limitUses:'+g.limitUses,'loot:'+(g.horde?.drops?.length||0),'grabbed:'+(g.horde?.grabbed||0),'lv:'+(g.horde?.lv||0),'star:'+(g.horde?.fan||0).toFixed(1),'fans:'+(g.horde?.fanBursts||0),'novas:'+(g.horde?.novaBursts||0),
    'actors:'+g.actors.length,'visible:'+g.actors.filter(e=>e.inView).length,'pods:'+g.funnels?.count,'rays:'+g.funnels?.shots,'rings:'+g.funnels?.casts,'ripostes:'+g.funnels?.counters,
    'fx:'+fxTier,'ms:'+Math.round(beforeScene-inside)+'/'+Math.round(beforeHud-beforeScene)+'/'+Math.round(performance.now()-beforeHud)].join(' ').replaceAll('undefined','–');
  requestAnimationFrame(frame);
}
equipSelected();g.mod=store.mod;home();sync();prepare(g);requestAnimationFrame(frame);
