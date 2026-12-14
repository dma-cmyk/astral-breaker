import {findPilot} from './pilot-roster.js?v=frame1';
import {CUT_SECONDS} from './overdrive-cue.js?v=frame1';
const releaseSeconds=10;
const keys=['launch','incoming','boss','hit','panic'];
const lines={
  sora:{launch:'了解、出る！',incoming:'ミサイル接近、回避！',boss:'要塞を確認。外装を狙う！',hit:'うっ、被弾した！',panic:'うわわわっ、ママぁ！'},
  lyra:{launch:'行きます！',incoming:'来る！　かわして！',boss:'要塞、捕捉。まずは外装から。',hit:'きゃっ！　痛っ！',panic:'やだ、やだ、やだっ！'},
  atlas:{launch:'よし、出るぞ！',incoming:'来るぞ、振り切れ！',boss:'でかいな。外装から叩くぞ！',hit:'ぐっ、やられた！',panic:'うおっ、勘弁してくれ！'},
};
export function createCombatRadio(audio,plate){
  const name=plate.querySelector('b'),body=plate.querySelector('span');
  let state=null;
  const stop=()=>{
    if(!state?.active)return;
    plate.hidden=true;state.active=null;
    audio.stopChatter();
  };
  const start=g=>{
    stop();
    const pilot=findPilot(g.pilotId);
    state={pilot,ready:true,hitAt:-99,incomingAt:-99,quietUntil:0,hp:g.hp,
      seenRaid:g.raidCount||0,boss:false,bossDue:-1,panic:false,active:null};
    audio.warmChatter(pilot.id,keys);
  };
  const speak=(event,now)=>{
    const {pilot}=state;
    const text=lines[pilot.id]?.[event];
    if(!text)return;
    state.active={event,start:now,end:now+(event==='boss'?3.35:event==='hit'?1.82:2.30)};
    state.quietUntil=state.active.end+.34;
    name.textContent=pilot.name;
    body.textContent=text;
    plate.dataset.kind=event;
    plate.style.setProperty('--radio-accent',pilot.accent);
    plate.hidden=false;
    audio.playChatter(pilot.id,event);
  };
  function step(g){
    if(g.menu||g.dialog||g.dead||g.clear||g.result){stop();return;}
    if(!state)start(g);
    const s=state,t=g.time;
    const prevHP=s.hp,damage=prevHP-g.hp;
    s.hp=g.hp;
    if(g.boss&&!s.boss)s.bossDue=t+5.5;
    s.boss=!!g.boss;
    if(!s.boss)s.bossDue=-1;
    if(s.active&&t>=s.active.end)stop();
    if(g.limit>releaseSeconds-CUT_SECONDS){stop();return;}
    const hpScale=(g.maxHP||100)/100;
    const panicThreat=(damage>0&&g.hp<=38*hpScale&&prevHP>38*hpScale)||
      (g.hp<=62*hpScale&&g.danger&&g.raid?.n>=42&&(damage>0||g.hp<=42*hpScale));
    if(!s.panic&&t>2.2&&panicThreat){
      s.panic=true;s.hitAt=t;s.incomingAt=t;s.ready=false;speak('panic',t);return;
    }
    const lowPriority=s.active&&['launch','incoming'].includes(s.active.event);
    if(damage>=4&&t-s.hitAt>8.75&&t>2.1&&(!s.active||lowPriority&&t-s.active.start>.35)){
      s.hitAt=t;s.ready=false;speak('hit',t);return;
    }
    if(t<s.quietUntil||s.active)return;
    if(s.bossDue>=t){
      s.bossDue=-1;s.ready=false;speak('boss',t);return;
    }
    if(s.ready&&t>=.38){s.ready=false;if(t<2.1)speak('launch',t);return;}
    if(g.raid&&g.raidCount!==s.seenRaid){
      s.seenRaid=g.raidCount;
      if(g.raid.age<1.1&&t-s.incomingAt>16){
        s.incomingAt=t;speak('incoming',t);
      }
    }
  }
  return {start,step,stop};
}
