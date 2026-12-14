import {pilotBackups} from './pilot-voices.js?v=aces1';
import {RELEASE_AT, VOICE_SECONDS} from './overdrive-cue.js?v=aces1';
// ASTRAL BREAKER — original score and synthesized SFX. Local stereo mixes + live Web Audio fallback.
const RATE=24000, TAU=Math.PI*2, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), note=n=>440*2**((n-69)/12);
const shapes={
  // duration, gain, minimum firing interval, random pitch scatter in semitones
  ui:[.18,.15,.055,0],select:[.32,.16,.06,0],launch:[1.28,.45,.5,.2],
  lock:[.12,.143,.05,0],locked:[.29,.18,.18,0],salvo:[.96,.49,.29,.42],missile:[.54,.22,.068,1],
  aster:[.26,.23,.08,.23],gun:[.135,.18,.049,1.5],beam:[.54,.28,.09,.5],blade:[.67,.37,.16,.45],
  hit:[.16,.16,.042,2.5],damage:[.43,.36,.16,1],boost:[.95,.38,.24,.4],
  roll:[.59,.29,.2,.85],dodge:[.47,.31,.2,.64],transform:[.65,.42,.13,.25],
  explosion:[1.02,.49,.061,2.8],kill:[.74,.38,.067,2],break:[1.5,.65,.23,1],
  warning:[.49,.2,.56,0],boss:[2.2,.46,1,0],victory:[1.96,.35,1.25,0],
  defeat:[1.72,.33,1,0],combo:[.37,.14,.1,0],pickup:[.58,.18,.17,0],
  ready:[.59,.17,.32,0],pause:[.28,.13,.12,0],resume:[.28,.13,.12,0],
  engine:[1],kick:[.36],snare:[.27],hat:[.088],open:[.28],crash:[1.28],tom:[.33],
  bass:[.65],rhythm:[.54],arp:[.62],keys:[1.65],pad:[2.8],lead:[1.91],brass:[1.56]
};
function render(name){
  let seed=71+name.length*33,drive=1;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;};
  const len=shapes[name][0], out=new Float32Array(Math.ceil(len*RATE));
  function draw(t,dur,a,fall,gain,fn){
    const start=Math.round(t*RATE),n=Math.min(out.length-start,Math.round(dur*RATE));
    const rise=1/Math.max(1,a*RATE),tail=1/Math.min(n*.26,RATE*(name==='engine'?.004:.09)),slope=Math.exp(-fall/n);
    for(let i=0;i<n;i++){
      out[start+i]+=fn(i/RATE,i/n)*gain*Math.min(1,i*rise,(n-i-1)*tail); gain*=slope;
    }
  }
  function tone(t,d,f,g,v=.5,a=.003,fall=4,fm=0,r=2){
    let ph=0,step=f*TAU/RATE,drift=(g/f)**(1/(d*RATE));
    draw(t,d,a,fall,v,(_,u)=>{ph+=step;step*=drift;return Math.sin(ph+(fm?fm*(1-u)*Math.sin(ph*r):0));});
  }
  function air(t,d,f,g,v=.5,a=.003,fall=3,hp=0,shred=0){
    let x=0,y=0,c=1-Math.exp(-TAU*f/RATE);
    const drift=((1-Math.exp(-TAU*g/RATE))/c)**(1/(d*RATE)),h=1-Math.exp(-TAU*hp/RATE);
    draw(t,d,a,fall,v,s=>{x+=(rand()-x)*c;y+=(x-y)*h;c*=drift;
      return (x-y)*(shred?1+shred*Math.sin(43*s+1.2*Math.sin(21*s)):1);});
  }
  function bell(t,n,amp=.3,d=.25){
    let f=note(n);tone(t,d,f*1.014,f,amp,.003,4,.26);tone(t,d*.74,f*2.004,f*2,.21*amp,.002,5);
  }
  const run=(ns,t=0,gap=.055,v=.34,d=.28)=>ns.forEach((n,i)=>bell(t+i*gap,n,v,d));
  switch(name){
    case 'ui':bell(0,81,.32,.135);tone(0,.035,1550,1140,.3);break;
    case 'select':run([74,81],0,.055,.4,.22);tone(0,.11,190,86,.25);break;
    case 'pause':run([81,74],0,.058,.32,.19);break;
    case 'resume':run([74,81],0,.058,.32,.19);break;
    case 'launch':
      air(0,.42,320,4400,1,.28,0,132,.21);air(.28,.91,5400,175,.85,.018,3,35,.15);
      tone(.26,.83,145,38,.44,.02,3);tone(.05,.57,260,1870,.102,.21,2,.8);
      run([50,57,62,69],.28,.071,.2,.62);break;
    case 'lock':tone(0,.097,1290,1470,.33,.003,4);tone(.032,.073,1960,1960,.14);break;
    case 'locked':run([86,93],0,.071,.38,.19);tone(.005,.09,505,755,.16);break;
    case 'aster':
      tone(0,.074,2160,770,.39,.002,2.8,.89);tone(.037,.173,1390,345,.48,.003,3.3,.39);
      tone(.073,.161,2330,625,.27,.004,3.3,.4);air(.01,.164,5200,1400,.34,.004,4,443);break;
    case 'gun':
      air(0,.109,9500,680,.93,.0006,3.3,1520);tone(0,.115,212,62,.92,.0008,4,1.2);
      tone(.004,.048,930,241,.38,.0005,3,2.2,.71);air(.02,.099,2900,170,.42,.002,4,110);drive=3;break;
    case 'beam':
      tone(0,.115,2080,465,.46,.002,3,2.4,.6);tone(.01,.38,880,117,.63,.002,3.7,.8);
      tone(.002,.32,190,41,.51,.001,4);air(0,.46,7000,680,.67,.008,4,842,.49);drive=2;break;
    case 'blade':
      air(0,.17,234,9000,1.17,.129,.2,310);air(.119,.41,7400,341,.8,.008,3,900);
      tone(.015,.22,181,1220,.246,.1,.4,.38);tone(.122,.47,720,128,.34,.004,4,1.46);
      tone(.127,.4,170,40,.53);tone(.137,.52,1790,1690,.15,.003,3,.94,1.49);break;
    case 'hit':air(0,.13,8000,1500,.69,.001,4,610);tone(0,.095,855,258,.43,.001,4,3,1.32);tone(0,.11,281,85,.37,.001,4);break;
    case 'damage':
      air(0,.36,6500,160,.9,.003,3,80,.31);tone(0,.3,192,59,.77,.002,4,1.62,.73);
      tone(.032,.19,583,360,.211,.004,4,2.1);tone(.142,.21,137,120,.27,.002,3,1.5);drive=2.2;break;
    case 'salvo':case 'missile':{
      let count=name==='salvo'?6:1;
      for(let j=0;j<count;j++){
        let t=j*(.043+j*.003),k=1+j*.086,a=j>0?.63:1;
        tone(t,.24,220*k,58*k,.7*a,.002,4,1.6);air(t,.16,8600,2200,.68*a,.001,4,530);
        air(t+.025,.43,4900,200,.92*a,.052,3,165,.16);tone(t+.027,.39,1110*k,355*k,.12*a,.018,4,.36);
      }
      if(count>1){tone(0,.76,85,39,.42,.016,3);air(.1,.8,2700,190,.6,.17,2,34);}
      drive=1.64;break;
    }
    case 'boost':case 'roll':case 'dodge':{
      let f=name==='boost'?1:(name==='roll'?1.91:1.32);
      air(0,len*.28,185,7100,1.05,len*.18,.26,80);air(len*.15,len*.8,4000,210,.98,.039,2,65,.28);
      tone(0,len*.72,65*f,43*f,.46,.05,2.5,1.21);tone(0,len*.48,126*f,935*f,.125,.055,2,.36);
      tone(len*.23,len*.64,676*f,120*f,.108,.031,3.5);break;
    }
    case 'transform':
      air(0,.35,1700,3900,.5,.064,2,415);tone(0,.281,116,890,.28,.016,1.4,1.4,.79);tone(.117,.279,730,164,.22,.016,2,1.4,.66);
      for(let t of [0,.071,.159,.3,.348]){
        let a=t>.27?1:.61;
        tone(t,.168,306,66,.73*a,.001,5,2.16,.63);tone(t,.111,1445,520,.22*a,.001,5,2.75,1.45);air(t,.113,6900,850,.959*a,.001,3.7,552);
      }
      tone(.311,.3,125,52,.45);bell(.353,86,.147,.26);drive=2;break;
    case 'explosion':case 'kill':case 'break':{
      let deep=name==='break',f=name==='kill'?1.29:deep?.73:1;
      tone(0,len*.69,126*f,31,.77,.004,4.3,.47);air(0,.295,9380,270,.894,.001,4,112);
      air(.003,len*.94,1720,111,1.95,.021,2.7,17,.54);air(.055,len*.92,540,62,2.28,.034,2.3,19,.43);
      for(let j=0;j<(deep?11:5);j++){let t=(.062+.31*(rand()+1)*.5)*len;
        tone(t,.26,160+58*rand(),37,.28,.002,5,1.24,.97);air(t,.143,5300,600,.425,.003,4,512);}
      if(deep){tone(.25,1.09,80,31,.55,.03,3);tone(.178,.97,254,95,.13,.002,4,3.23,.7);}
      drive=2.9;break;
    }
    case 'warning':for(let i of [0,.2]){tone(i,.125,881,865,.34,.005,1.5,.22);tone(i+.048,.125,667,655,.24,.009,2);}break;
    case 'boss':
      for(let f of [36.71,55,73.42,77.78,146.83]){
        tone(0,1.74,f*1.15,f,.25,.076,2.1,1.28,2.01);tone(.52,1.59,f*.98,f*.83,.166,.2,2.4,.52);}
      air(0,1.9,1200,70,.89,.012,2.5);tone(0,1.75,121,27,.78,.006,3);drive=2;break;
    case 'victory':
      run([62,66,69,74,76,81,86],0,.069,.247,.77);run([62,66,69,74,81],.49,.012,.22,1.34);
      air(.437,1.42,8900,1200,.54,.041,3,2340);tone(.438,.6,122,45,.6);break;
    case 'defeat':
      [62,57,53,50].forEach((n,i)=>tone(i*.227,.972,note(n),note(n)*.985,.4,.024,3.67,.42));
      air(0,1.28,1740,110,.51,.01,3.8,37);break;
    case 'combo':run([81,86,93],0,.041,.4,.24);break;
    case 'pickup':run([69,74,77,81,86],0,.048,.35,.31);break;
    case 'ready':run([69,69,81],0,.12,.36,.24);break;
    case 'engine':
      for(let [hz,a] of [[49,.24],[97,.094],[146,.052],[293,.034],[587,.014]])draw(0,1,.001,0,a,t=>Math.sin(TAU*hz*t+.31*Math.sin(TAU*3*t)));
      air(0,1,1010,1010,1.26,.001,0,61,.09);air(0,1,4600,4600,.17,.001,0,530);break;
    case 'kick':tone(0,.047,189,61,.83,.0008,1.05);tone(.011,.3,67,42,.89,.005,5);tone(.003,.087,278,109,.33,.001,3.8,.74);air(0,.032,8400,520,.68,.0004,5,1750);drive=2.34;break;
    case 'snare':tone(0,.214,232,148,.68,.001,5,1.2,.54);air(0,.253,8900,2090,1.06,.001,4,845,.17);air(.008,.131,4500,850,.7,.002,4,200);drive=1.8;break;
    case 'hat':case 'open':case 'crash':
      air(0,len,10700,5800,1.09,.001,name==='hat'?5:3.7,3450,.08);
      for(let i=0;i<5;i++)tone(.001,len*.86,4490+751*i,4300+755*i,.078,.001,4,1.2,.31);
      if(name==='crash')air(.005,len*.98,9000,3110,.8,.027,2.7,1230,.14);break;
    case 'tom':tone(0,.31,181,76,.83,.001,4,.65,.54);air(0,.19,5300,400,.65,.001,5,420);break;
    case 'keys':case 'arp':{
      let f=note(74);tone(0,len,f*1.001,f,.79,.004,4,name==='keys'?.59:1.42,2.004);
      tone(.001,len*.8,f*2.002,f*1.996,.22,.006,5,.26);tone(.002,len*.55,f*3.011,f*3.02,.11,.004,6);break;
    }
    case 'bass':{
      let f=note(38);draw(0,len,.003,1.67,.71,(t,u)=>{let x=TAU*f*t+.25*Math.sin((1-Math.exp(-60*t))*3);
        return .85*Math.sin(x)+.61*Math.sin(x*2)+(.58-.34*u)*Math.sin(x*3)+.24*Math.sin(4.01*x);});drive=2;break;
    }
    case 'rhythm':{
      let f=note(43);draw(0,len,.001,2.21,.61,t=>{let x=TAU*f*(t+.00026*(1-Math.exp(-97*t))),pick=Math.exp(-18*t);
        let a=Math.sin(x+.86*Math.sin(3*x))+.6*Math.sin(x*1.5+.8*Math.sin(4.5*x))+.54*Math.sin(2.01*x);
        return Math.tanh((a+.13*pick*rand())*(1.8+2.31*pick));});drive=1.2;break;
    }
    case 'pad':case 'lead':case 'brass':{
      let f=note(name==='pad'?62:74),wide=name==='pad',lead=name==='lead';
      draw(0,len,wide?.145:lead?.015:.041,wide?.74:1.18,.66,t=>{
        let pitch=1-Math.exp(-13*t),ripple=(lead?.45:.17)*Math.sin(TAU*5.41*t)*pitch;
        let x=TAU*f*t+ripple+(lead?.56:0)*pitch,env=Math.exp(-8*t);
        let wave=Math.sin(x+.35*Math.sin(2*x))+.31*Math.sin(x*2+.31)+.155*Math.sin(3*x+.31);
        wave+=.52*Math.sin(x*1.005+.61)+.48*Math.sin(x*.994-.61)+.091*Math.sin(6.001*x);
        if(!wide)wave+=(lead?.26:.43)*Math.sin(x*2.002+1.6*Math.sin(x*2)*env)+(.18+.3*env)*Math.sin(x*3.997);
        return wave;
      });drive=wide?.61:lead?1.18:1.47;break;
    }
  }
  let mx=0,dc=0;
  for(let i=0;i<out.length;i++){
    let s=out[i];dc+=(s-dc)*.003;s-=dc;s=s*drive/(1+Math.abs(s*drive));
    if(name==='engine')s*=Math.min(1,i/300,(out.length-i-1)/300);
    out[i]=s;mx=Math.max(mx,Math.abs(s));
  }
  if(mx)for(let i=0;i<out.length;i++)out[i]/=mx;
  return out;
}

// 星を継ぐ翼 / Wings Beyond Dawn. 4/4, sixteenth-note grid.
// [entry, bass, divided strings (3), length], tune[entry] = [pitch, length].
const wings={
  title:{bpm:104,ticks:192,seconds:27.692312500,loop:true,
    changes:[[0,35,57,62,66,16],[16,37,59,61,64,16],[32,31,59,62,66,16],[48,28,59,62,66,8],[56,30,54,59,64,4],[60,30,58,61,64,4],[64,31,59,62,66,16],[80,33,59,61,64,16],[96,30,57,61,64,16],[112,35,57,59,62,8],[120,33,57,61,64,8],[128,31,59,62,66,16],[144,33,57,61,64,16],[160,28,59,62,66,16],[176,30,54,59,64,8],[184,30,58,61,64,8]],
    tune:{"1":[66,5],"6":[69,2],"8":[71,6],"14":[73,2],"16":[76,4],"20":[74,2],"22":[73,5],"27":[69,2],"29":[66,2],"32":[71,10],"42":[69,2],"44":[66,2],"46":[64,2],"48":[67,4],"52":[71,2],"54":[74,2],"56":[73,6],"62":[70,2],"64":[71,4],"68":[74,6],"74":[73,2],"76":[71,2],"78":[69,2],"80":[73,3],"83":[76,6],"89":[73,1],"90":[71,2],"92":[73,2],"96":[69,6],"102":[66,2],"104":[69,2],"106":[71,2],"108":[73,2],"110":[76,2],"112":[74,6],"120":[69,2],"122":[71,2],"124":[73,4],"128":[74,6],"134":[69,2],"136":[71,2],"138":[73,2],"140":[74,2],"142":[78,2],"144":[76,6],"150":[73,2],"152":[69,5],"160":[67,10],"170":[71,2],"172":[74,4],"176":[73,8],"184":[70,6]}
  },
  mission:{bpm:151,ticks:576,seconds:57.218541667,loop:true,
    changes:[[0,35,57,62,66,16],[16,37,59,61,64,16],[32,31,59,62,66,16],[48,28,59,62,66,8],[56,30,54,59,64,4],[60,30,58,61,64,4],[64,31,59,62,66,16],[80,33,59,61,64,16],[96,30,57,61,64,16],[112,35,57,59,62,8],[120,33,57,61,64,8],[128,38,62,66,69,16],[144,37,59,61,64,16],[160,35,57,62,66,16],[176,31,59,62,67,8],[184,33,57,61,64,8],[192,31,59,62,66,16],[208,30,62,66,69,16],[224,28,59,62,66,16],[240,30,54,59,64,8],[248,30,58,61,64,8],[256,31,59,62,66,16],[272,33,57,61,64,16],[288,30,54,59,64,8],[296,34,58,61,64,8],[304,35,57,59,62,8],[312,33,57,59,62,8],[320,28,59,62,66,16],[336,33,55,57,61,16],[352,38,62,66,69,16],[368,37,59,62,66,16],[384,28,59,62,66,16],[400,30,62,66,69,16],[416,31,59,62,66,16],[432,33,55,57,62,8],[440,33,57,61,64,8],[448,31,59,62,66,16],[464,33,59,61,64,16],[480,30,57,61,64,16],[496,35,57,59,62,8],[504,33,57,61,64,8],[512,28,59,62,66,16],[528,30,62,66,69,16],[544,31,59,62,66,16],[560,30,54,59,64,8],[568,30,58,61,64,8]],
    tune:{"1":[66,5],"6":[69,2],"8":[71,6],"14":[73,2],"16":[76,4],"20":[74,2],"22":[73,5],"27":[69,2],"29":[66,2],"32":[71,10],"42":[69,2],"44":[66,2],"46":[64,2],"48":[67,4],"52":[71,2],"54":[74,2],"56":[73,6],"62":[70,2],"64":[71,4],"68":[74,6],"74":[73,2],"76":[71,2],"78":[69,2],"80":[73,3],"83":[76,6],"89":[73,1],"90":[71,2],"92":[73,2],"96":[69,6],"102":[66,2],"104":[69,2],"106":[71,2],"108":[73,2],"110":[76,2],"112":[74,6],"120":[69,2],"122":[71,2],"124":[73,4],"128":[66,4],"132":[69,2],"134":[74,6],"140":[73,2],"142":[74,2],"144":[76,6],"150":[73,2],"152":[69,6],"160":[71,2],"162":[73,2],"164":[74,4],"168":[78,6],"174":[76,2],"176":[74,3],"179":[71,3],"182":[74,2],"184":[73,7],"192":[71,6],"198":[69,2],"200":[67,2],"202":[69,2],"204":[71,4],"208":[69,6],"214":[66,2],"216":[69,6],"224":[64,2],"226":[66,2],"228":[67,6],"234":[71,2],"236":[74,4],"240":[73,7],"247":[71,1],"248":[70,6],"256":[74,6],"262":[69,2],"264":[71,2],"266":[73,2],"268":[74,2],"270":[78,2],"272":[76,6],"278":[73,2],"280":[69,5],"286":[71,2],"288":[73,6],"294":[78,2],"296":[76,4],"300":[73,2],"302":[70,2],"304":[71,3],"307":[74,7],"314":[73,2],"316":[71,2],"318":[69,2],"320":[71,6],"326":[67,2],"328":[64,4],"332":[66,4],"336":[67,6],"342":[64,2],"344":[61,7],"352":[62,2],"354":[64,2],"356":[66,4],"360":[69,6],"366":[74,2],"368":[73,5],"373":[69,3],"376":[66,6],"384":[67,8],"392":[71,4],"396":[69,4],"400":[66,6],"406":[69,2],"408":[74,6],"416":[71,4],"420":[74,2],"422":[76,2],"424":[78,4],"428":[76,2],"430":[74,2],"432":[76,6],"438":[73,2],"440":[69,2],"442":[71,2],"444":[73,4],"448":[71,4],"452":[74,6],"458":[73,2],"460":[71,2],"462":[69,2],"464":[73,3],"467":[76,6],"473":[73,1],"474":[71,2],"476":[73,2],"480":[69,6],"486":[66,2],"488":[69,2],"490":[71,2],"492":[73,2],"494":[76,2],"496":[74,6],"504":[69,2],"506":[71,2],"508":[73,4],"512":[71,3],"515":[74,3],"518":[76,2],"520":[79,6],"526":[78,2],"528":[76,4],"532":[74,4],"536":[69,6],"544":[71,6],"550":[74,2],"552":[78,6],"558":[76,2],"560":[73,6],"566":[71,2],"568":[70,3],"571":[73,3]}
  },
  boss:{bpm:169,ticks:512,seconds:45.443791667,loop:true,
    changes:[[0,31,59,62,66,16],[16,33,57,61,64,16],[32,30,54,59,64,8],[40,34,58,61,64,8],[48,35,57,59,62,8],[56,33,57,59,62,8],[64,28,59,62,66,8],[72,30,62,66,69,8],[80,31,59,62,67,8],[88,33,55,57,62,4],[92,33,55,57,61,4],[96,31,59,62,66,16],[112,33,59,61,64,16],[128,30,57,61,64,16],[144,35,57,59,62,8],[152,35,57,63,66,8],[160,28,59,62,66,8],[168,30,62,66,69,8],[176,31,59,62,67,8],[184,33,59,61,64,8],[192,31,59,62,66,16],[208,34,58,61,64,16],[224,35,57,62,66,8],[232,33,57,59,62,8],[240,34,58,62,65,8],[248,36,60,64,67,8],[256,38,62,66,69,16],[272,37,59,61,64,16],[288,35,57,62,66,16],[304,28,59,62,66,8],[312,30,58,61,64,8],[320,35,57,62,66,16],[336,37,59,61,64,16],[352,31,59,62,66,16],[368,28,59,62,66,8],[376,30,54,59,64,4],[380,30,58,61,64,4],[384,31,59,62,66,16],[400,33,59,61,64,16],[416,30,57,61,64,16],[432,35,57,59,62,8],[440,35,57,63,66,8],[448,28,59,62,66,8],[456,30,62,66,69,8],[464,31,59,62,67,8],[472,33,59,61,64,8],[480,34,58,62,65,8],[488,36,60,64,67,8],[496,38,62,66,69,8],[504,33,59,61,64,8]],
    tune:{"0":[74,6],"6":[69,2],"8":[71,2],"10":[73,2],"12":[74,2],"14":[78,2],"16":[76,6],"22":[73,2],"24":[69,5],"30":[71,2],"32":[73,6],"38":[78,2],"40":[76,4],"44":[73,2],"46":[70,2],"48":[71,3],"51":[74,7],"58":[73,2],"60":[71,2],"62":[69,2],"64":[67,6],"70":[71,2],"72":[69,4],"76":[66,2],"78":[69,2],"80":[71,4],"84":[74,4],"88":[73,4],"92":[71,2],"94":[73,2],"96":[74,6],"102":[69,2],"104":[71,2],"106":[73,2],"108":[74,2],"110":[78,2],"112":[76,6],"118":[73,2],"120":[76,4],"124":[78,2],"126":[79,2],"128":[78,7],"135":[76,1],"136":[73,2],"138":[69,2],"140":[73,2],"142":[76,2],"144":[74,6],"150":[71,2],"152":[75,6],"158":[71,2],"160":[76,6],"166":[74,2],"168":[78,4],"172":[74,2],"174":[73,2],"176":[71,6],"182":[74,2],"184":[76,6],"192":[74,6],"198":[78,2],"200":[81,11],"211":[79,2],"213":[78,3],"216":[76,4],"220":[73,4],"224":[74,6],"230":[76,2],"232":[78,4],"236":[81,2],"238":[78,2],"240":[77,6],"246":[74,2],"248":[76,4],"252":[72,2],"254":[76,2],"256":[74,14],"272":[73,3],"275":[76,3],"278":[81,2],"280":[79,6],"286":[76,2],"288":[78,6],"294":[74,2],"296":[71,2],"298":[73,2],"300":[74,4],"304":[76,6],"310":[74,2],"312":[73,4],"316":[70,4],"321":[66,5],"326":[69,2],"328":[71,6],"334":[73,2],"336":[76,4],"340":[74,2],"342":[73,5],"347":[69,2],"349":[66,2],"352":[71,10],"362":[69,2],"364":[66,2],"366":[64,2],"368":[67,4],"372":[71,2],"374":[74,2],"376":[73,6],"382":[70,2],"384":[74,6],"390":[69,2],"392":[71,2],"394":[73,2],"396":[74,2],"398":[78,2],"400":[76,6],"406":[73,2],"408":[76,4],"412":[78,2],"414":[79,2],"416":[78,7],"423":[76,1],"424":[73,2],"426":[69,2],"428":[73,2],"430":[76,2],"432":[74,6],"438":[71,2],"440":[75,6],"446":[71,2],"448":[76,6],"454":[74,2],"456":[78,4],"460":[74,2],"462":[73,2],"464":[71,6],"470":[74,2],"472":[76,6],"480":[77,4],"484":[74,2],"486":[77,2],"488":[79,4],"492":[76,4],"496":[81,6],"502":[78,2],"504":[76,3],"507":[71,2],"509":[73,3]}
  },
  overdrive:{bpm:192,ticks:128,seconds:10,loop:true,reprise:2.5,
    changes:[[0,35,59,62,66,8],[8,35,59,60,64,8],[16,30,54,59,64,4],[20,30,58,61,64,4],[24,35,59,62,66,8],[32,31,59,62,67,16],[48,33,57,61,64,16],[64,30,54,59,64,8],[72,34,58,61,64,8],[80,35,59,62,66,8],[88,33,57,61,64,8],[96,34,58,62,65,8],[104,36,60,64,67,8],[112,38,57,62,66,8],[120,30,58,61,64,8]],
    tune:{"0":[59,3],"8":[60,3],"16":[66,3],"20":[70,4],"24":[71,2],"26":[73,2],"28":[74,2],"30":[76,2],"32":[74,6],"38":[69,2],"40":[71,2],"42":[73,2],"44":[74,2],"46":[78,2],"48":[76,6],"54":[73,2],"56":[76,4],"60":[78,2],"62":[79,2],"64":[78,6],"70":[73,2],"72":[76,4],"76":[73,2],"78":[70,2],"80":[71,2],"82":[74,6],"88":[73,4],"92":[69,2],"94":[73,2],"96":[77,3],"99":[74,3],"102":[77,2],"104":[79,4],"108":[72,2],"110":[76,2],"112":[78,5],"117":[81,3],"120":[78,3],"123":[76,1],"124":[73,2],"126":[70,2]}
  },
  victory:{bpm:142,ticks:96,seconds:10.140854167,loop:false,
    changes:[[0,38,59,62,66,16],[16,31,59,62,66,8],[24,33,59,61,64,8],[32,35,57,62,66,8],[40,30,62,66,69,8],[48,31,59,62,67,8],[56,31,58,62,67,8],[64,38,62,66,69,32]],
    tune:{"0":[74,6],"6":[69,2],"8":[71,2],"10":[73,2],"12":[74,2],"14":[78,2],"16":[79,6],"22":[74,2],"24":[76,7],"32":[78,6],"38":[74,2],"40":[81,4],"44":[79,2],"46":[78,2],"48":[74,4],"52":[71,4],"56":[77,4],"60":[76,2],"62":[72,2],"64":[74,20]}
  },
  defeat:{bpm:82,ticks:88,seconds:16.097562500,loop:false,
    changes:[[0,35,57,62,66,16],[16,37,59,61,64,16],[32,31,59,62,66,16],[48,30,54,59,64,8],[56,30,58,61,64,8],[64,35,57,62,66,24]],
    tune:{"0":[66,6],"6":[69,2],"8":[71,6],"14":[73,2],"16":[76,6],"22":[74,2],"24":[73,4],"28":[69,4],"32":[71,10],"42":[69,2],"44":[66,4],"48":[64,6],"54":[61,2],"56":[58,8],"64":[59,16]}
  },
};
// Match the six launches and the moving joints to their positions in each sample.
const movement={
  salvo:[[0,-.43],[.046,.41],[.098,-.52],[.156,.49],[.22,-.55],[.29,.57],[.66,0]],
  transform:[[0,-.21],[.071,.19],[.159,-.26],[.3,.24],[.348,0]],
  roll:[[0,.15],[.14,.76],[.34,-.67],[.54,0]],
  dodge:[[0,-.52],[.12,.28],[.2,.78],[.46,.12]],
  blade:[[0,-.6],[.103,-.21],[.169,.53],[.32,.27],[.61,0]]
};
// A lightweight, sample-free arrangement of the same six movements. When a
// file is slow or blocked, every cue still lands on its original beat grid.
const bases={bass:38,rhythm:43,arp:74,keys:74,pad:62,lead:74,brass:74};
function score(mode,tick,emit){
  const {ticks,loop,changes,tune}=wings[mode];
  if(!loop && tick>=ticks)return;
  const red=mode==='overdrive';
  tick=red&&tick>=ticks?32+(tick-32)%96:tick%ticks;
  const step=tick%16,bar=tick>>4;
  let i=changes.length-1;
  while(i>0 && changes[i][0]>tick)i--;
  const [start,root,a,b,c,length]=changes[i],triad=[a,b,c];
  const boss=mode==='boss'||red,mission=mode==='mission',win=mode==='victory';
  const lift=mission&&(bar<2||(bar>=24&&bar<26)) || boss&&bar>=20&&bar<22;
  const fast=(mission||boss)&&!lift;
  const hit=(type,gain,pan=0,offset=0)=>emit(type,gain,pan,offset,0,0);
  const key=(type,n,gate,gain,pan=0,offset=0)=>emit(type,gain,pan,offset,n-bases[type],gate);
  if(red&&tick<24){
    if(tick===start){
      key('bass',root,5,.185);
      key('pad',b,length,.075,.23);
    }
    if(tick%8===0||tick===19||tick===22)hit('kick',.247);
    if(tick===18||tick===21||tick===23)key('arp',c+12,1.73,.108,.14);
    return;
  }
  if(tick===start){
    triad.forEach((n,j)=>key('pad',n,length+.42,fast?.076:.091,(j-1)*.54));
    if(!fast)key('bass',root,Math.min(7,length),.132);
    if(!step&&!(bar%4)&&(fast||win))hit('crash',.161,.39);
  }
  if(!(step%2)&&(mode!=='defeat'||!(step%4))){
    const n=triad[[0,1,2,1,0,2,1,2][step>>1]];
    key(fast?'arp':'keys',n+(fast||step%8===6?12:0),fast?2.92:6,fast?.063:.115,step%4?.45:-.49);
  }
  if(fast){
    if((boss?[0,2,3,6,8,10,14]:[0,3,6,8,11,14]).includes(step))hit('kick',step%4===0?.347:.27);
    if(step%8===4)hit('snare',.294,.08,.012);
    if(bar%4===3&&step>=10){
      if(step<=11)hit('snare',.227,.15);
      else emit('tom',.28,step%2?.32:-.41,0,18-step*1.55,0);
    }else if(step%2===0)hit(step%8===6?'open':'hat',step%4===0?.064:.096,.34);
    if(!(step%2))key('bass',root+(step===14?7:0),1.92,step%4?.171:.196,-.042);
    if((boss?[0,2,3,6,8,9,11,14]:[0,3,6,8,10,14]).includes(step)){
      key('rhythm',root+12,1.98,.107,-.67);
      if(step%4===0||boss)key('rhythm',root+12.13,2.18,.076,.74,.072);
    }
  }else if(lift||win&&bar<4){
    if(!step||step===6||step===10)hit('kick',.242);
    if(step===8)hit('snare',.175);
  }
  const note=tune[tick];
  if(note){
    const [n,d]=note;
    key(boss||win?'brass':fast||lift?'lead':'keys',n,d-.064,fast?.199:.186,.058);
    if(d>=4||boss)key(fast?'lead':'pad',n-12,d+.092,fast?.071:.049,-.22,.029);
  }
}

// Render each patch once, using idle frames before the first user gesture.
// The audio graph itself stays dormant until unlock() runs in that gesture.
export function createAudio(){
  const Ctx=globalThis.AudioContext||globalThis.webkitAudioContext;
  const bank=new Map(), pcm=new Map(), last=new Map();
  let ctx,master,fx,bed,mode='off',muted=false,clock=null,track=null;
  let chatterBed,chatterClip,chatterEpoch=0;
  const chatterBank=new Map();
  let turbine,engineBus,thrust=0,burn=false,bookmark=null;
  let overBase=null,justLeft=null,pausedOD=null,resumeOD=null;
  const pending=new Map(),ready=new Map(),decoded=new Map();
  const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
  if(Ctx&&typeof window!=='undefined'){
    const idle=window.requestIdleCallback
      ? fn=>window.requestIdleCallback(fn,{timeout:180})
      : fn=>setTimeout(fn,36);
    const rest=['ui','select','launch','kick','crash','pad','bass','keys','rhythm','lead',
      'arp','hat','open','snare','gun','lock','engine','salvo','hit','explosion',...Object.keys(shapes)];
    const warm=()=>{
      let key;
      do{key=rest.shift();}while(key&&(pcm.has(key)||bank.has(key)));
      if(!key)return;
      pcm.set(key,render(key));
      idle(warm);
    };
    idle(warm);
    idle(()=>{fetchMix('title');fetchMix('mission');});
  }

  function sample(name){
    if(!bank.has(name)){
      const raw=pcm.get(name)||render(name);
      const buffer=ctx.createBuffer(1,raw.length,RATE);
      buffer.getChannelData(0).set(raw);
      bank.set(name,buffer);
      pcm.delete(name);
    }
    return bank.get(name);
  }
  function volume(output,gain){
    const bus=ctx.createGain();
    bus.gain.value=gain;
    bus.connect(output);
    return bus;
  }
  function panInto(node,output,pan,move=false){
    if((pan||move)&&ctx.createStereoPanner){
      const panner=ctx.createStereoPanner();
      panner.pan.value=clamp(pan,-1,1);
      node.connect(panner);panner.connect(output);
      return panner;
    }else node.connect(output);
  }
  function voice(bus,name,when,gain,pan=0,pitch=0,gate=0){
    const src=ctx.createBufferSource(),rate=2**(pitch/12);
    src.buffer=sample(name);
    src.playbackRate.value=rate;
    const amp=ctx.createGain(),start=Math.max(when,ctx.currentTime+.001);
    const curve=movement[name],panner=panInto(amp,bus,pan,curve);
    amp.gain.value=gain*(panner?1:Math.SQRT1_2);
    src.connect(amp);
    if(curve&&panner){
      const sign=pan<0?-1:1;
      panner.pan.setValueAtTime(curve[0][1]*sign,start);
      for(let i=1;i<curve.length;i++){
        const [time,pos]=curve[i];
        panner.pan.linearRampToValueAtTime(pos*sign,start+time/rate);
      }
    }
    src.start(start);
    if(gate>0&&gate<src.buffer.duration/rate){
      const end=start+gate;
      amp.gain.setValueAtTime(amp.gain.value,end-Math.min(.081,gate*.29));
      amp.gain.linearRampToValueAtTime(0,end);
      src.stop(end+.002);
    }
  }
  function scheduler(){
    if(!track||track.source||muted||ctx.state!=='running')return;
    const {dt,live:bus,melody}=track, now=ctx.currentTime;
    // Skip underruns rather than replaying a burst of missed events.
    if(track.next<now-dt){
      const missed=Math.ceil((now-track.next)/dt);
      track.tick+=missed;
      track.next+=missed*dt;
    }
    while(track.next<now+.285){
      score(mode,track.tick,(name,gain,pan,offset,pitch,duration)=>{
        const send=name==='lead'||name==='keys'||name==='brass'||name==='arp';
        voice(send?melody:bus,name,track.next+dt*offset,gain,pan,pitch,dt*duration);
      });
      track.tick++;
      track.next+=dt;
    }
  }
  // Keep per-pilot decoded buffers distinct: switching on the title must
  // never reuse an earlier pilot's voice, even if its request finishes late.
  let radioKey='radio';
  function setPilot(id){
    radioKey=(id==='lyra'||id==='atlas')?'radio-'+id:'radio';
    if(ctx)prepareMix(radioKey);
  }
  // Local, finished mixes and pre-rendered pilot transmissions. No AudioContext
  // or decoding before the first gesture. Full credits: voice-credits.txt.
  function fetchMix(name){
    if(!pending.has(name))pending.set(name,(async()=>{
      try{
        const source=name.startsWith('radio')?'./music/pilot-'+(name.slice(6)||'redline')+'.mp3?v=aces1':'./music/wings-'+name+'.mp3';
        const url=new URL(source,import.meta.url);
        const response=await fetch(url);
        if(!response.ok)return null;
        return await response.arrayBuffer();
      }catch{return null;}
    })());
    return pending.get(name);
  }
  function prepareMix(name){
    if(!ready.has(name))ready.set(name,(async()=>{
      try{
        const bytes=await fetchMix(name);
        if(!bytes)return null;
        const buffer=await new Promise((resolve,reject)=>{
          // Safari versions with the older callback-only API also work.
          const p=ctx.decodeAudioData(bytes,resolve,reject);
          if(p&&p.then)p.then(resolve,reject);
        });
        const cue=name.startsWith('radio')?{seconds:VOICE_SECONDS}:wings[name];
        if(!buffer||buffer.duration<cue.seconds+(cue.loop&&!cue.reprise?.144:0)-.05)return null;
        decoded.set(name,buffer);
        return buffer;
      }catch{return null;}
    })());
    return ready.get(name);
  }
  function chatterFile(id,key){
    const slug=id+'-'+key;
    const rival=/^(wraith|bulwark|needle)-(entry|attack|defeat)$/.test(slug);
    if(!rival&&!/^(sora|lyra|atlas)-(launch|incoming|boss|hit|panic)$/.test(slug))return Promise.resolve(null);
    if(!chatterBank.has(slug)){
      chatterBank.set(slug,(async()=>{
        try{
          const response=await fetch(new URL('./music/'+(rival?'ace-':'radio-')+slug+'.mp3?v=aces1',import.meta.url));
          if(!response.ok||!ctx)return null;
          return await ctx.decodeAudioData(await response.arrayBuffer());
        }catch{return null;}
      })());
    }
    return chatterBank.get(slug);
  }
  function warmChatter(id,keys){
    if(ctx)for(const key of keys)chatterFile(id,key);
  }
  function stopChatter(){
    chatterEpoch++;
    if(chatterClip){
      try{chatterClip.stop(ctx.currentTime+.012);}catch{}
      chatterClip=null;
    }
    if(chatterBed){
      const t=ctx.currentTime;
      chatterBed.gain.cancelScheduledValues(t);
      chatterBed.gain.setTargetAtTime(1,t,.042);
    }
  }
  function playChatter(id,key){
    stopChatter();
    if(!ctx||muted||ctx.state!=='running'||mode==='off')return;
    const epoch=chatterEpoch,requested=ctx.currentTime;
    chatterFile(id,key).then(buffer=>{
      if(!buffer||muted||epoch!==chatterEpoch||ctx.state!=='running'||ctx.currentTime-requested>.48)return;
      const at=ctx.currentTime,clip=ctx.createBufferSource(),gain=volume(master,['entry','attack','defeat'].includes(key)?1.16:1.12);
      chatterClip=clip;clip.buffer=buffer;clip.connect(gain);
      const calm=['launch','incoming','boss','entry','attack','defeat'].includes(key);
      chatterBed.gain.setTargetAtTime(calm?.61:.48,at,.036);
      chatterBed.gain.setTargetAtTime(1,at+buffer.duration-.035,.067);
      clip.onended=()=>{
        if(clip===chatterClip)chatterClip=null;
        clip.disconnect();gain.disconnect();
      };
      clip.start(at+.01);
    });
  }
  function clearClock(){
    if(clock!==null){clearInterval(clock);clock=null;}
  }
  function useMix(t,buffer){
    // A late load can never restart a paused/finished battle or replace a
    // newer cue. Join the synth at its actual playhead, not at bar one.
    if(!buffer||t!==track||t.source)return;
    const now=ctx.currentTime,when=Math.max(now+.012,t.origin);
    const {seconds,loop,reprise=0}=wings[t.name];
    const elapsed=Math.max(0,when-t.origin);
    if(!loop && elapsed>=buffer.duration-.08)return;
    const source=ctx.createBufferSource();
    source.buffer=buffer;
    // A 144 ms circular guard on either side absorbs encoder priming even
    // on browsers that ignore gapless MP3 metadata.
    // If the game is throttled, reprise only Redline's full-speed portion;
    // its 2.5-second radio pickup must not repeat during a long frame.
    const head=loop&&!reprise?.144:0;
    if(loop){
      source.loop=true;
      source.loopStart=head+reprise;
      source.loopEnd=head+seconds;
    }
    const mix=volume(t.music,0);
    source.connect(mix);
    const position=loop&&elapsed>=seconds?reprise+(elapsed-reprise)%(seconds-reprise):elapsed;
    source.start(when,head+position);
    t.source=source;
    clearClock();
    if(t.live)t.live.gain.setTargetAtTime(0,when,.043);
    mix.gain.setTargetAtTime(.91,when,t.live?.045:.009);
  }
  function changeTrack(resume=false){
    clearClock();
    if(track){
      const now=ctx.currentTime;
      const pause=mode==='off',decay=pause?.023:track.name==='overdrive'?.038:.069;
      if(pause)bookmark={name:track.name,elapsed:Math.max(0,now-track.origin)};
      track.bus.gain.setTargetAtTime(0,now,decay);
      if(track.source)track.source.stop(now+decay*8);
      if(track.radio){
        track.radio.stop(now+.05);
        fx.gain.cancelScheduledValues(now);
        fx.gain.setTargetAtTime(1,now,.024);
      }
      track=null;
    }
    if(!ctx||mode==='off')return;
    const cue=wings[mode],dt=15/cue.bpm,bus=volume(chatterBed,0);
    const elapsed=resume&&bookmark?.name===mode?bookmark.elapsed:0;
    bookmark=null;
    const tick=Math.ceil(elapsed/dt),origin=ctx.currentTime+(elapsed?.012:.021)-elapsed;
    const t=track={name:mode,bus,music:volume(bus,1),dt,tick,origin,next:origin+tick*dt};
    bus.gain.setTargetAtTime(1,ctx.currentTime,.042);
    if(decoded.has(mode)){
      useMix(t,decoded.get(mode));
    }else{
      // Play immediately, including on file: URLs, offline, or if the
      // browser does not support a particular media format.
      const live=t.live=volume(t.music,1),melody=t.melody=volume(live,1);
      const filter=ctx.createBiquadFilter();
      filter.type='lowpass';filter.frequency.value=3700;filter.Q.value=.45;
      melody.connect(filter);
      for(const [steps,gain,pan] of [[3,.217,.51],[6,.104,-.61]]){
        const delay=ctx.createDelay(1.5);
        delay.delayTime.value=dt*steps;
        const amount=ctx.createGain();
        amount.gain.value=gain;
        filter.connect(delay);delay.connect(amount);panInto(amount,live,pan);
      }
      scheduler();
      clock=setInterval(scheduler,47);
      prepareMix(mode).then(buffer=>useMix(t,buffer));
    }
    // Warm the next act while the player reads the menu or flies the opening
    // waves. Result cues are short, and remain available on early defeat.
    if(mode==='title')prepareMix('mission');
    if(mode==='mission'||mode==='boss'){
      prepareMix(radioKey);
      prepareMix('overdrive');
    }
    if(mode==='mission'){
      prepareMix('boss');
      prepareMix('defeat');
    }
    if(mode==='boss'||mode==='mission')prepareMix('victory');
  }
  // Only the music transport is borrowed. The game keeps sending wave and
  // fortress cues; remember the latest one without interrupting the pilot.
  function overdrive(on){
    if(!ctx)return;
    const now=ctx.currentTime;
    if(on){
      if(overBase||!track||!['mission','boss'].includes(mode))return;
      const resume=resumeOD&&now-resumeOD.at<.25?resumeOD:null;
      overBase=resume?.base?.name===mode?resume.base:{name:mode,elapsed:Math.max(0,now-track.origin)};
      mode='overdrive';
      bookmark={name:mode,elapsed:resume?.elapsed||0};
      resumeOD=justLeft=null;
      changeTrack(true);
      if(resume&&resume.radio!=null&&!muted)pilot(resume.radio);
    }else if(overBase){
      justLeft={at:now,base:overBase,elapsed:Math.max(0,now-track.origin),
        radio:track.radioAt==null?null:Math.max(0,now-track.radioAt)};
      mode=overBase.name;
      bookmark=overBase;
      overBase=null;
      changeTrack(true);
    }
  }
  function pilot(offset=0){
    stopChatter();
    if(!track||!overBase||track.radioAt!=null)return;
    let buffer=decoded.get(radioKey);
    // On a cold or blocked connection, unpack a compact mono safety copy
    // of the very same line. Never call a TTS service or a device voice.
    if(!buffer){
      if(!bank.has(radioKey)){
        const packed=atob(pilotBackups[radioKey.slice(6)]||pilotBackup);
        const b=ctx.createBuffer(1,packed.length,12000),data=b.getChannelData(0);
        for(let i=0;i<data.length;i++){
          const u=packed.charCodeAt(i)^255;
          const magnitude=(((u&15)*8+132)<<((u>>4)&7))-132;
          data[i]=(u&128?-magnitude:magnitude)/32768;
        }
        bank.set(radioKey,b);
      }
      buffer=bank.get(radioKey);
    }
    if(offset>=buffer.duration-.035)return;
    const now=ctx.currentTime,when=Math.max(now+.008,track.origin);
    const call=ctx.createBufferSource(),level=volume(track.bus,1.26);
    call.buffer=buffer;
    call.connect(level);
    call.start(when,offset);
    track.radio=call;
    track.radioAt=when-offset;
    // Keep the pilot out of the music duck. On resume, use the original
    // voice position so a pause cannot replay the intake or the music swell.
    const bloom=track.radioAt+RELEASE_AT, music=track.music.gain;
    if(offset<RELEASE_AT){
      music.setTargetAtTime(.22,now,.026);
      music.setTargetAtTime(.88,Math.max(now+.018,bloom),.045);
      music.setTargetAtTime(1,Math.max(now+.025,bloom+.25),.08);
    }
    fx.gain.cancelScheduledValues(now);
    fx.gain.setTargetAtTime(.47,now,.02);
    fx.gain.setTargetAtTime(1,Math.max(now+.027,track.radioAt+buffer.duration-.14),.08);
  }
  function engine(throttle=0,boosting=false){
    const v=clamp(+throttle||0,0,1),on=!!boosting;
    if(Math.abs(v-thrust)<.009&&burn===on&&!!v===!!thrust)return;
    thrust=v;burn=on;
    if(!ctx)return;
    if(!turbine&&(v||on)){
      engineBus=volume(master,0);
      turbine=ctx.createBufferSource();
      turbine.buffer=sample('engine');turbine.loop=true;
      turbine.connect(engineBus);turbine.start();
    }
    if(!turbine)return;
    turbine.playbackRate.setTargetAtTime(.71+.62*v+(on?.48:0),ctx.currentTime,.11);
    engineBus.gain.setTargetAtTime((v?.018+.028*v:0)+(on?.036:0),ctx.currentTime,.081);
    if(!v&&!on){
      turbine.stop(ctx.currentTime+.37);
      turbine=null;engineBus=null;
    }
  }
  function unlock(){
    if(!Ctx)return;
    if(!ctx){
      try{
        ctx=new Ctx();
        // Keep some headroom for overlapping salvo, chain and boss transitions.
        const safety=ctx.createWaveShaper();
        safety.curve=Float32Array.from({length:2049},(_,i)=>{
          const x=(i-1024)/1024;
          return Math.abs(x)<.72?x:Math.sign(x)*(.72+.17*Math.tanh((Math.abs(x)-.72)/.17));
        });
        safety.connect(ctx.destination);
        const comp=ctx.createDynamicsCompressor(),level=volume(safety,.68);
        comp.threshold.value=-12;comp.knee.value=10;comp.ratio.value=6;
        comp.attack.value=.002;comp.release.value=.17;
        comp.connect(level);
        master=volume(comp,muted?0:1);
        fx=volume(master,1);
        bed=volume(master,.71);
        chatterBed=volume(bed,1);
        changeTrack();
        if(thrust||burn){
          const v=thrust,on=burn;thrust=0;burn=false;engine(v,on);
        }
      }catch{ctx=null;return;}
    }
    if(ctx.state!=='running')return ctx.resume().then(scheduler,()=>{});
  }
  function mute(value=!muted){
    muted=!!value;
    if(muted)stopChatter();
    if(ctx)master.gain.setTargetAtTime(muted?0:1,ctx.currentTime,.015);
    if(!muted)scheduler();
    return muted;
  }
  function music(next='off',resume=false){
    const alias={menu:'title',game:'mission',battle:'mission',combat:'mission',stage:'mission',clear:'victory',fail:'defeat'};
    next=own(alias,next)?alias[next]:next;
    next=own(wings,next)&&next!=='overdrive'?next:'off';
    if(overBase){
      if(next==='mission'||next==='boss'){
        if(overBase.name!==next)overBase={name:next,elapsed:0};
        return;
      }
      overdrive(false);
    }
    if(mode===next)return;
    const now=ctx?.currentTime||0;
    if(next==='off'){
      stopChatter();
      pausedOD=justLeft&&now-justLeft.at<.14?justLeft:null;
    }else{
      resumeOD=resume&&pausedOD?{...pausedOD,at:now}:null;
      pausedOD=null;
    }
    justLeft=null;
    mode=next;
    changeTrack(resume);
  }
  function play(name,opts={}){
    if(!ctx||muted)return;
    if(name==='overdriveVoice'){pilot();return;}
    if(!own(shapes,name))return;
    const [,level,interval,scatter]=shapes[name],now=ctx.currentTime;
    if(level===undefined||now-(last.get(name)??-1e6)<interval)return;
    last.set(name,now);
    const gain=clamp(Number.isFinite(opts?.gain)?opts.gain:1,0,1);
    const pitch=clamp(+opts?.pitch||0,-12,12)+scatter*(Math.random()*2-1);
    const pan=clamp(+opts?.pan||0,-1,1);
    if(gain>0)voice(fx,name,now,level*gain,pan,pitch);
  }
  function stop(){
    music('off');bookmark=overBase=justLeft=pausedOD=resumeOD=null;engine(0,false);last.clear();
    if(ctx){
      fx.gain.setTargetAtTime(0,ctx.currentTime,.019);
      fx=volume(master,1);
    }
  }
  return {unlock,mute,music,play,engine,stop,overdrive,warmChatter,playChatter,stopChatter,setPilot};
}


// AI声優-金苗 / AivisSpeech. Rendered fallback, 12 kHz mono µ-law. See voice-credits.txt.
const pilotBackup='////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////fv///35+fn7+/37//n5+fv5+/v7+/X1+fn59fX79/f3/fH7+/nt8/vr8fnt8/n18/P19+vz+/nt8fH59/f/89312e3389fz8enJ5/fv6e3z8fPn/en1++f79e3f9+/b7env5fHF3+fD1fnZ2fvx1dHv08m98/nb8efrw9vb39X55/3lzfPz0/Xh7dHT/cnlwc+ro8250+/jy7n57bf3rd3bweGlv+Hn/+f7r5Ov7eHNpZ2Rv6u3vbHHpdXBvd+7u8fr++v3u8Pn8aWD/6Gtlau3d4Xv77nNhcnZla/Di2uJrXFxzc/Tn3uZqY3p+d+7me29wbW5++u/pdW/0d331cO7c6/v8YFxYcOPb7GLw5OpwWG32a3vr29rvfnBYaeTsbml3c2FmefHw3t557/tgZH3Z12JUZP3l3vVdXuz35O3c511ocPJdXm/t9vb1/uTyZurt7n554HRpevpufnNn4ed97mNdc2Th3OpdVvLrbHzd2OVmavRdaOp8aVTjyt98VlpvaXDr1uXb1GJLXuLsZGLx6Xtf5Njl/X5pTmfq6mhce9XTbX7d6tvmWmhUV/tqYu3ab234dtPcZ+read7nVmZKS+/XzN9a/utc3NnreGhcTVt71th+ZH7f2Nl09GRXT1PX0N7m0fRXSk5bbN3ezXVSX9PQ69/12tZpSFFiZmZp9/TZ4VZbZmjq1cju7fNN1tdibFTs2OLyamLsXVVb3dnn1dxjQURV1sjBzVVVbnxMTv3Oxc5dREn12+Tvbu7e4O/i0MxfTldUZ2P83Ox3TFDV2XNcWevBz25XUW74VfTmctPP5ldv08fuVE5Z7vBIYMX4YndSTtnK3e5oa3z029dqYk9k0dlfT07Y0l9929XmSEZr327cvcpSSWN95dxhSnvcYOzeZszSVUdU09d25kxOwcBcUE196mDv2t7mVl7FyklKbGDnznVKYcHXWs7HX0FeXFhQQlvHz9DE2V5a09ZcQE921MnwXVDg2l5OVWjZyMn+amNV7W55+1RX9s3K9FfZz2JOTUZb2sq+2EpIesXxbebjSU74Wsvqal9N28nN2EQ9UN6/xFRbUFNtTta5vXQ/P3Dq4cl7WUVAW8W83l3W2+jO01NHR1n3ytBt33BtXmx1TEXhzOxO6sBsRU5QVdfSy9vbyt9LUH1t3lpfzb/MTkRHTOnDyeVeR0ZX4eTev9U+TeLP4dfFfE9EUU3fxXlHTMq5uM1NTWVPP1BZevTJyPpQPdTI20xp1OLMTFD5e8xn4Mvf3V9lR1VaW83e38jkaFE7RF/pyt/OvtVSVPZWTE5X6crLytRbSEzMV0XdyczoytD4UTtAZNvbbGrV7U59zMHJ+j5H3OjfXHDe4c53V0ZKWu28ve9dWko7b9DKyXJXTfdwUs3CxedaWWlGWt9rVEhz9tzM5sPJVlBjSEnT3M/VSUBz3dbIXW7Z4N1e1b/aQjhZZHS+z1HebEhW6tNV68XDZE9DWnphbdnBbVBZT97DxLtbPFzNUU5vTN5a8dZLz8lOUGbKydB3TktIR9bD1MXuTE5b8VdS3sn0YNnEz1lcb3dldsZ6OT5c4sLM4+hbasxcTt5a4+Ja7d1YUWvxyNVZWuDmWFlt1+5TY9POvtJFRe9kc77HPkLXTU5gW8lYzsphbVnhzeZoT1jiXNzJwuFSSFVi7c/p9Ehe/FD4b93H7O7NVFVYVdDTUk7f4l1ne9K/yVxcWPTQeVtBPkhwycjR5HnTwt9APV1jR2zIv7ruUU9ZYt7SY/DfP0H489W+2PzcaUpW70/t2N5vWdvL0MvWTDlBysfkzNpvRkhSTVXNuMxiS0ba8F1cVNzX29bJYEpJ0L9bPkHNueFs5U9e1nxN7O3j/k9S2cbee0120k5D6+hP0sjP6kpTd3XL09h9Rk5f5+vZy35SWV97zunYyV9wzPw+PVzGzOnXYk5ndFtJ9sXb3NJbTD9R1NfZy8JtWXVOR8rUbHbd6ExJe+duydNiSFXVz8toTPHY3FxMT0142NNWer+/7npcSO/wT0pSYt3N4dDFZktfZEtJ5ci8yWNTQkJkx8zNxGtMdGhIS9znVmjmaWXTxtrd6/36TevvTUlM6sjL2uPgVUvh31776Pxr815JTk921crCyOla7FdO+E9u5dbaS1vTx2pV3dJXWdTXSEnO2m39/2plTnPwdG3m187O+E5L79Deb+9PRldn2N3PzO3qcN/VVPNiU+31WUVW0szV+2Zi4lFNWcu/2eZtVGxxXF9f1tjZ3FheWE5O1MzT10xGbmRm1dXK8uzzXVxXZPHb5HLf2Gfj1u1NVGxM3sfVW1jg71xPXXfRyXpVU+/S+lxVavD53uj1fuxk+mjw0NdXWGJ02nnf3lxVS2/JzmNYbHnw0NldV0lSfdTO2+JZdeja5frl6/l7XU5y6XrX3kpKWmzl2sviZ1re6/fV3G5PVfTmamBtb9jG7VZaUVvYyNtabnNacO5mcubjeOldXuTfa+vtXFZy2u/f1fhXdF1w6E9XbtTQ8Ojc4FpmX2rRcFrq025m/nlxalz34vTvVlvsbuHt+Nvg3/BeV3zt3eNo+mxebn76bVxvcmbf4eHrfuJz6etdVl394drY7+LuZvj4XVVRWe7i4PDe6uhtcO914PFcXmZrafXd3N11bHZhaXR5+mff197h8F5faWBi9dj6W3n8+Pb4dW3t6+rqd31s+OpvXVzy4XFu/fjo7O5wbHXz6vH2YWBuefR5cOXf6fhwa2py5+f872hbcvrs6PDs6/RfWW72497sbWn4aX3y8n1t/fJ7cG/o7frre2J86f5zZ3fndm/r+2x59v/6fXL86P1oaXfp7Xx+/Pdwefbm63Bna377dH3w/W/77fD693huZ2t1e/ns5O77fHh2/3528PB6dXJ6+/P1fnRpcH339ff1cHn6+/h9eXl2c/7w7vb0/Xd+fXF1/X55ffF+en199/z6/nx2ePf7fP58fP77fnh3evz2/H77+3R1ffv0+vz7/3d4fH7+fv36+X58e3p6/f7+/nx+fnv+/fz8/fv+/nx6fP78/P7+/X18fX59/n59//79ff79/358//7+fnx+/vv6fnx+fv9+fH19fP/+/n79/P19fX7++359fHx9fP77+/58fv/+/f99fXt+/vv7/X18fn7//vz/fH5+fn39/n79/nx9fv///Pt+fHv+/f7+/n58ff/+fn7///38fXx9fX79/f3+/n59fn5+/v7//357fv39//7+fn1+fn7+/P5+fnz/fn1+//3/fv7+/33+fv/9fnz+/X5+fn7+fn3+/v//fX7+fv7//v5+//9+fv///v9+/37//n5+fn1+fn7+/v7//v7//v99fH1+/v39/v5+fv9+fX19fv7+/37+/v5+fv9+/35+fn5+fv/+/v5+fn5+fv/+/n7+/v7+/31+fn5+//1+ff//////fn7///7///9+//9+fn7//37////+//9+fn7/////fn5+//9+fv7+//9+fn5+/v9+/35+///+//////9+fX7//v7/fn7/fv///35+////fn7+////fn7///9+fv//fn7//37//////37//n5+fv////////9+///+/35+fv9+fv///37///////9+fn5+///+/v///37///////9+fn7//////35+fn7/////fv//////////fv///////37//37///////////////////////////////////9+fv//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////fn5+fn5+fX59fX19fX5+fn7///7+/v39/Pv6+vn5+fj4+Pj4+Pn5+vv8/f5+fXx6eXd1c3JwcG9ubm5tbW5ub3Bxc3R2eXx9/vv6+Pbz8e/u7ezr6+vq6urq6+zs7e7v8fT3+/58eXZzcG5tbGtqaWloaGhoaGlpamtsbW5wcnV4fP/8+fb08e/u7ezr6+vr6+vr6+zs7O3t7e3t7u7u7u7v7+/v7+/u7/Dx8/f6/3lybWhkX11bWFZTUE5NTEpJSEdHRkdOUEtNXXN64dXKxcLAvrm2t7ausbuyr7e5trfAxsXQ6mhgTUNEPTg5ODQxMzQxMTM0MzM1NDU3NTY4OTY4PDpIWERLz8XbzbKxtbCsqKupqKmmqaqrq6yztLW7wc7N29zLQErbPD4+bjwxRzU6MDo1LDUxMSovNS0qLzYrLjIuLUFGLjnQ5zvdsrvHtamsrainpKSnpqSkqqqpq7G3trrD18/ZXkhXTkM9PkQ5Ojg7NjM1MjUvLjAwLS0uLiwsLy0tLC4xLEVDLk3La0q9qsuwp66jqKOloJ+qoKKmqKuor7O3wLzQUtbuQT9NSzY8QTw3ODo1OTEzMjMuLjEuMCsrNSsoMi4rKy8tMl8uMcHsPtStur2qqamjpKaenqOjn5+op6Wsr7S5vMnKTXr4OkBDQTU4PjQ3NTY2MjMxMi8vMDAsLy4sLCsvLCktLCkpSDkpP8Q/PLS0zK2qqaSioaObnqOdnp+lo6Sqrbeyvclt5WdIOjpGNTI3ODEzMTIwMDAuMS0vMC0tLywsKjIrKTAoLCszQysz2F49dK65waunp6WjoJ2doZ+cn6Wio6atta61zODX3Ug8RD87MjU7MTAyMzEvLzEvLywvMi0tLTIvKywzLy8rLzsrNFU3Ol3WX9exvbGrrKWlo6KfnqKfn6GipqWorrC2urvhXMxROkFFOTE2NS8xLi4vLiwtLy0qLi4tLSw3Kyw0My8uNDU0LVxOLlrHcE66rr6wqqqmp6KioJ6ln56kpaalrK+vuLfP+ctjQUBIPzQ0OzQuMjAvLS8tLjArLy4uLS0uLS0uLy4wLjMsLjs/OzhczVxutK69raeopKShn52hop2fpKSjpq2vsLq/0eZ4XUU1RjwuNDQzLC4wLS4sLi0tLSwvLyovLzAtLTgvLTYzLy9KQzND0eBLzqy6vKqnqKigop+eop6eoqSjo6mvrLG8ycTRU0pKQDk1NjYtLy8uLS0sLissLC4uKTAuLiwwMS4zMDY4LzlANDzfRT/OwN7LrrCzq6elp6KgoJ+goKChpaWnq62wt8G/4fdYRUU5NzQzLy0uLCwrLCwrKyotLCssMC4sMi4yMTI1NDM4OTVNVT5Kx8Rsva2ysKmmpaOhoJ+foKCfoKWlpaqvs7S9y+7fWj8+PjcvMS8sKywrKioqKykqKysrKy0sLi0vMi81Lzw8MThVVzJhvfvovq+0uKeoqaSioKCfn5+foaGjpaesrbG4vNjm60o6QjouMC8sKikrKCgoKCopKSctLCguLy8sMDgzLzk+OTk1THRISc223Myqq7eooqWjoJ+fnp+fn5+kpqSpsq+0w8vmcUs/OzU1Li0uKyopKikpKSkoKikpKystKy4tMTEvNjY5MjRGUzxR2dbTxLSwsKylqKOfoZ6enp+enqKko6errrC4xsjkV01APDU1MS0sLSsnKyooJikpJikoKikqKisvKy8wMzAyNjxRPUPNw9/Dr6ywrKSipKKenp6en56foqWkp6yxsLfHzs5wS0g/OzYxMS4tKyopKCcmKCUlJicmJygoKiksLC4zLjI2VEY/2L/Cz7Cnr6qkoaCjnZ6enqCeoaOjqKetsLK8v9Hme05GPjs3MjEvLSspKSkmJiglJSUnJSUpKCgqLS0sLjs2Nl5aYM69t7mtp6qooqCioZ2foJ+goaWnpqqusbO5xcrY41ZNSj48ODYxLy4rKignJyYkJSQkJSUlJikoKiwvMS85PztbxOzSr6yzr6OfpqednKCgnZ2gpaOlqayusLq9y+DfW0hHQDw4NzMwMC0sKykpJyclJSUjJSQkJSUnKSsvMzU9TltRwa+7s6ejpaWfnJ6fnp2eoKGjpKisr7S4xNT+XE8/Ozo6NS8wMC4sKy0rKSkoKCcnJyYlJignKSwtLjQ8Qk7xz7+9t6qpqKOioJ6dnp+fn6GlqKepr7G0usLW7FtNRz89OTg1MTEvLy4sLS0sKioqKSgnJicmKCkpKy0vNDtCTufNvrWwramlpKOhoJ+foKCipKapq62usrm8wc3hZlhMQz48Ozg1MzEwLi0tLSwrKiopKSgoJycoKSwtLjE2PENU5sy/uLCsqaakoqGhoJ+foKGjpaiqra+0uL3Hz+ZlU0pDPTo3NDAvLi4tLCsqKSgoJycnJicnJycqLTA0OD5NZ9bFurOuq6iloqGgoKCgoKGipKaoq66wtbzEzdb7XFFKQjw4NTEvLiwsKyopKCgnJiYmJiYmJygpLTA1OkBT7s7At6+sqaekoaCgn5+goaKjpaeprK+zuL7I0edmVkxHQDw4MzAuLSwrKyopKCcnJiUlJSYnJygpLDA3PUVW3Mi9tq6rqKWjoZ+fn5+goaKjpKaprK+0ub7I0etkUUpEPjs3Mi8tLCsqKikoJycmJSUlJiYnKCkrLS83PkhV5si9tq+sqKekoqCfn5+foKGjpKaoq66xtrzCzeFuVkxDPjo2My8tLCsqKSgoJyYmJSUlJiYnKCkqLC40O0JNatC/ubOtqaelo6Cfn5+fn6Cio6WmqKuusri9xtPrYlBIQDw4NDAuLCopKCcnJiUkJCQkJCQlJicoKi0yOkBLZdC/uLGsqaakoZ+enp6en6Cho6Smqauusri+xtTvaVRKQz05NDAtKykoJyYlJSQjIiIiISIjJCUmKy81O0FX2ca8sqyopqOgnp6dnZ2en6ChoqWnqq2wtbvCzd57W05FPjo1MC0rKScmJSQjIiEgICAgICAhIiYrLjM5RWPWxbmvq6ekoJ6dnZ2dnZ6en6CipKeqrbC4vcfR5WBRRz86NTAtKignJiQjIiEgIB8fHx8fICImKy4zOUVn18S4r6qnpKCenZ2cnJ2dnp+foaOmqa2xt77H0exfTkU+OTMuLCknJSQjIiEgHx4eHh4eHiAkKCwvN0NZ4cW3rqqmoZ6dnJybnJ2dnp6foKOmqq6zub/I1vxaS0E7NjAsKiclJCIhIB8eHR0dHB0eICQoLDA6RmDOvLGsp6KfnZybm5ycnZ2enqCipqmtsri/yNl7VklAOjQvLCknJCMhIB8eHh0dHBwdHyImKi44QlnWvbOsqKOfnZycm5ycnZ6en6Cjpqqts7m+ydN5WUtCOzUwLSomJCIhIB8eHRwcGxweICQnKzA6S/7Ftq6ppaKfnZ2cnJ2dnp6en6Glqayws7e8xdPtWko/OjQuKickIyAeHRwaGRkaHSAiIyUrOEvowrWtqqWgn56enJyeoJ6dnqGmqamssLO4v8bT6lxGPTkvKygjIB8cGhoYFxYZIB8dIjFHRU62qKqpn5ydnZybnKCfnaGmpaWnrrGzt77RzthqVUg9NTAqJCQfHRsZGBYVGhsZHCcuLC/arrW4opufn5uYmp6cmp2hn52jqqqrrr3MvcRWRVJFMCkqKh8bHBsXFBcbFhQdJB8fMdNoWq6gpKedmZudm5ianZybnaKlo6ixtrW91WpdSTcuLSggHhwaFhUaGBMaHx0cJD49OMusrKykn56fnpubnZ2cm5+hoKWprq60vcbda0Y2MCokHxwaGBoYFhodHB0jLjE1ery2r6uloaSjnp+iop+fpKWlp6uvsLW8ytXfSz43LikiHhwdHhkdJB8fJjA2NVjDu7GxqaKmqKKipqmnpKmtq6mvubm6y3dnU0c1Ly4mHx4fHhofJiEkKjU9QGe+srGvpqCnpJ6jpaWnpKqsqquxvrzHYEpAPTIrKCMeHB4cGh8iHyQsMTtSeL2vs6uioqaenaKhoKGkpqanqrG3vNlWRDswKycgHB0eFxshHB4jKjIyROu8uL2poamonJ+loKGfpqiipqyxr7jwW1M7LiklHx0gGxoiIB4iKzAvP2nFvsetpqyroKGopqSkqauoqa+1tbzsWU09MSgmICEjGyEqIiErODM6Xs+5vruopq+ooKaqqqansK6rr7/DwuhFPjwxJiIjJh4cKCchJS86NUHtvrnDr6SrrJ+hp6alo6mrq6uyxcHHTz5AMychIiYcHCkjICYsNzA9V8TA5K+osqyipaqmpqiorKystL+9x2hQQTApJyofHiomICUyMS5AXNbN2rOqt66ip62opqywrK+3wMjIa0hLPCsmLCodJS4jJC85M0Fc1LjPvqestaahqqqnpqyvrrO90+HpRDk4LiglKB8eJSMgKDExO0zfwLu2rKiqp6OhpqWhp6yvrbbI0uVQODQwLCchIh8iIB8sLSs2UWXburesqa6mo6mnoqaurK24wMLPX0A9PDMrKSciJyQiLi8vNlRu3cO4q6+yp6WtqKarrrW1vMhra083NDYuKCglJSkkKTM4NUPK1761rqmtqqWnqaimrLKzuMP7ZVE6MjEuJyYkJCYiKC8vNEV32sC4r6qtq6aoqaiorLK0usneT0Y6NDAqKiYlKicpNTU5VOPJvLOvqaytpqqtrKyzvr7OZkM7OS8rKigjIyolKDc1Pf7NurKtp6SmpaGmqaers73F3kg5NC8pJSUiHyMkIiszNELXv7isqaOipZ+ipaWoq7e6zFpANDEpIyMgHiAhIyorNEZ6ybesqqSjo6CkoqWprLK51vxHOTEpKCMhIyEiKSorPEtSxLe0rKqppqappqivsLXD3mdIOjEsKycoKCctLTI+RNzHvbStrq6orK2qr7S3v9NtTT45LiwrJykpKS8wOEZbysG0rqysq6eurKuxtr/D60tEPDMsLCkoKygsMzM+UNy/vLCsq6yqqK6srbW7y9VQPzszLiopJygqKDAyN01kyLyyrauoqqeqrauwtr/L9Ec/NjArKSgnKSgsMjRAWdjAtq+sqaqpqKysrbW8yNpNPzoyLCooJyknKjIyOlPayLmvrKqqqKisq62zusHXVUU7NCwqKScoKCovMDhKesu8sayrqaioqqqssLW+y3ZJPjQtKykmJycoLS43RFjNvreuq6ypqKyrq7C2u8bwUUI5MCwrKSkpKi8wOERi0r+3s6uurqmurq6zucHIa1FCOTMtLSssKyw0ND1Oe8nBuK+usa6ss7KwuL7I1WJKPjs0Li4tLC0vNTxCUNPDv7Wvr6+urrK0t7vE2PZZQzw4Mi4tLS4vMTo9SvvPwbeyr62ur66ytbi9yN1tSkA6NC8uLSwuLzE5Pk13zr66sq6urq6vsbO4vsbdZUtAOjMvLi0tLi8zOkBP+srAubGwrq+vr7K1ur7M5GBJPjg0Ly4uLi8wNj1ET+DHwrmysa+vr7Czt7q/0eBcSkA5NjIvLzAxMjk/Q1PhzMW7trSysrGztbi8wdHlYUtCPDk0MjIyNDQ6QEdU+M3Kv7i3tbOztbe6vsPU7WZMRT48ODY2Njg4PENJWfbYy8G8u7e4ube7v8HJ1updUkpCPz07Ojs9PUFLTlzv4s7Hxr+9vr2+wMTI0NztZlVOS0REQkBDREVKTlhk/N7Wz8vIxsXFx8rM0tzod2VbVFFPTUxNTU9QVV5idfnr3dfW1NHT0dPZ293q7vpxamVjXl5bW11eYWdobHj18u3k5OXi3uHg5Orq93p1bmhmamBlZmJnamprd3t68PTs6Ofm4+Lq4e3v7P16cnFuaWtqa2pqbm5ycnh9/fL18O7x8O/u8vX3+n52dnRzc3V2dHd4fP5+/vv7+fb09vT19/f8/n54dnRwbm1tbW5wcHV2eH79+/n18vHv7+7u8PHy9fv8fHd1cW5tbW1ub3B1dXr//fn29PLv7+3s7uzu7/D19/x+eXdwbnBtbW5vcHF2d3t9/vv69vXy8vDu8PDz8/X7/P56d3d1c3R2dnh3eXx9//z8+/v5+fn49/j6+Pr8/X59e3d1dHV1dXZ4eXp8fv7+/Pv6+vr4+ff59/j6+fv9/X57eXh4dnd3eHh5eXt9fX7+/fz7+/r5+fn49/n6+vz9fn18enp5eHl3eHl5enp8fX7//fz7+fj4+Pb4+Pj6+/3/fXt6eHd1dXZ1dXZ2eXl7fX79/Pn49vTz9PT09ff5+/1+fHp4dnVzc3JydHR2eHp9fv36+Pb08/Tz8vX19/n8/X58e3h3dnV0dXZ1d3h5fH3+/Pr59/b29vf3+Pr7/n58e3p3d3d2dnZ3eHl7fH3//fv6+Pf29vb3+Pn6/P1+fXx6eXl4d3h4eHl6e3x+fv77+/n4+Pf3+Pj6/P3+fnx7enl4eHh5eXl7e31+//79/Pv5+Pj4+fn6+/z+/319fHp6enp6ent7fX1+/v79/Pv7+vv7+/z8/f5+fnx7e3p5enp6e3x8fX7//v78/Pv7+vr6+/v8/P7/fn19e3p7enl6e3t8fX7//v79/Pz7+/v7+/z8/P3+/359fXx7fHt7e3t8fH1+/37+/f38/fv8/Pz8/P3+/359fX18fHx8fHx8fX5+fv/+/f39/fz8/f39/f7/fn59fHx8e3t7e3x8fH1+fv7+/v38/Pz8+/z8/f3+/359fXx8e3t7enp7fHx9fv/+/f38/Pv7+/z7/Pz9/v7/fn18fHx7e3t7e3x8fX5+//79/f38/Pz8/Pz9/f7+/35+fX18fHx7fHx8fX5+//79/fz8/Pz8/Pz8/f7+//9+fXx8fHx8e3t7fHt8fX1+fv/+/v79/f38/f39/v7+/35+fn59fn5+fn5+/////v7+/f39/f39/v7+/v9+fn59fXx9fHx9fX1+fv////7//v39/f39/f7+/v7+//9+fn19fX19fn5+fv///v7+/v7+/f38/f39/v7+/35+fn19fX19fX19fn5+fn7//v7+/v7+/f79/v39/v///35+fX19fH19fX19fX1+fn5+fv////7+/v7+/v7+/n5+fn5+fn5+fX5+fn5+fn5+fv///////v7+/v7+/v7+/35+fn5+fn1+fn5+fn5+/////v7+//7+/v7+/v7/fn5+/35+fn59fX19fX5+fv////7+/v7+/v7+/v7+//////9+//9+fn5+fn59fn5+fn7//////v7+/v7+/v7+/v7+/////35+fn5+fn1+fn59fn5+fn7/fv9+fv/////////+/v/+///+/v7+/v7///7//v7+//9+/35+//9+fn5+fn7//37/fn7//////////////////35+fn5+fn5+fn5+fn5+fn5+fn5+fv///////v7+/v7+/v7+//7+//7/fn5+fn5+fn5+fn5+fn5+fv///35+/35+////////////////////////////////fn5+fn5+fn5+fn5+fn5+fn5+fn5+//////////////////////7+/v7+/v7+//////////////7/////////////fn5+//9+fn5+fn5+fn5+////fn5+fv/////////+/////////////////35+fn5+fn5+fn5+fv/////////////+/v7///7+/v7+/v///////////////////////37/fn5+fv9+fn5+fn5+fn5+fn5+fn7/fn7/fn5+fn5+fn5+fn5+fn5+/35+//////7//////v////////////////9+fn5+fn5+fn5+fn5+fn5+fn7///////////9+fn5+fv9+/////////////////37/////fv9+fv9+fn5+fv9+fv////////////////9+fn5+fn5+fn5+fn7//37//37//37///////9+fv///35+/35+fn7//////37//////v7+/v7+/v7+/v7+/v7+/v/+//7/////fn5+fn5+fn5+fn5+fX5+fn7///////////7+/v/+/v/+/v//////fn5+fn5+fn5+fX59fn5+fn5+fv9+/37/fn7///7+///+/v7+////////fn5+fn5+fn5+fn7/fn7/fv////////7+/v7+/v7+//7///////9+fv9+fn5+fn5+fn5+fn5+fn7////+/v////////////9+fn7//37+//7//35+fn7/fn5+fn5+fn5+fn5+fn5+//9+/37//37//////35+fn59fv///n5+fn5+fn7///7///7//35+fn5+fn5+fn59fX1+fn5+fv/+/v79/v/+/v79/v79/f39/v7+///+fn5+fX19fX1+fX5+fn19fX1+fX5+fv////7+/v7+/v39/f39/f7+/v7+/v7+fv9+fn59fn5+fn5+fX19fn7//v/+//7+/f3+/f39/v3+/v//fv7+fX19fX1+fn1+fv/+/n5+fn5+fX5+fv9+/n79ff58/H33yelu+G5ebnB5bNzR6mVdWFlrzLxzcO1sWW3E1GbiW1Lb0W7dwtRH9b2ztslsRT45PUhOSUdOPzlBXmDkzGdWZfRpXVhITFRMSUtTV3JuZvfdztDc2tvb3tfiePLt7fd2fOTV1tbX0s7R0Nna1tPW5Ofn3+zrZVxbWmBZWWj78d//cvB87G5gduvV1NnbysvPy8zRzcLIzMrQ1+JiRT5BQkFFRD4/PzkzMDMzPVbWvbCurayusrm8w8zN3dfSxcHHx9fqTkZDPjwzMzIuKyQfHyYyWb62qaKhpayxvcrmalFXzL20sK+wsbXKZkg4Njk0MTUyLCYhHh4hLXayra+loKatwORWflNK7tW4r6uur6qvtM9JPDlCOzYxMjUuKiQkJSYqQ7Surqmrtr3NWUtZZl7exryxqauqqbK7z25LREpESUM9Pz41KycjJi9IxbyxrLC9UTw6QERHX1TFu8fAs6q0vb7BvNpiWFlRWOxfU0hCOTI3QfS4tbG1vNBZQC8yRU88PFn2Xj8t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ZExHU93U5HtsZvrV1d5vTD02Njs+QEVAOzYyKyrSp6Sqv0g5T7m87W5bXcKzu9dq8dHGur9wW2rz6mZUTF7QyNBuS0RNaGRTUmX+7tnP3Xjm6FhQXWtfUUxISFdXPy4pT6yjpbZELjrMvuBQRUPkub1wR0ZP4MG+y+x5+WRYTktW7crG1W5SSUdNZuzbzMva63xrZWj18OLPzdbwWk1HQ01o7M6/vclmR0VKWPtvXV1r7PVfXFxk3M7O3GZaWV/w4ODj7Onf3d7ubGdu7tTMztp6XlpaYGFZVlRQU1dUWldY0726yk89O0Xhx8ngXV/eztRsTlvdx8DK8lFNXevc3d/Zz9L3UUpT/t3nalpcdvZqVk9We9rX/ldZYnP4c2Zn9NvhcWpqd+Tc5G5o1cvd925XZNnS1Nvo9/vzcVlYaXvw9mFUV3Hl4Oh9b3n7bVtVV1/95u9zbWxyenNqZ3Ts4d7k9Hr77ejj4+bo5+bo6+vp5uPm7vT8cmpmY2ZrcXdubW5qYFpeaXH9+P5uanBta25ub3nw6+75/e7l4ePr8/Dq5ujr7vDv6ufs7/J8cGxudnp9dmxqbW5ubm5uampubGtze354cGxqdfHs7fD5fvru7f587ujo5+38//Ls8PHt8/77/Xh2eXhxcHR0dnhzbGlqbnJ0dnZ1en58eXd2eP318vHz8/d9eHZ6+vLw7/H47+jq8v53d3z18/18fX3++fx9fHx7eHd4dXV2dXV1eHp7fHp3d3l5ent8fH7+/fz6+vv8/f9+/v789fDx9312cHXz7O30fnl8+vb/dnh8/fb5e3V0eHt7fXt6fv58dnJ0d3t9fHt7fX58enh5fvn2+fr5+Pb2+Pz79/Ly9vr8/fv7fnd1/PDv9H5xb3b//Xp1cXB0eHVycnR3fH57eHd5fH7+/v38+/r6/Pv6+Pb29PHx8PHz8/Py9Pn8/f79/n16eHl4eHh4eHp9fXp1cnJzdXZ1dnh7fHx7e3t9/v39/fz7+/r5+Pf39/f39/f4+fv8/f39/f5+fXt6enl5eXl5enp6enp6ff38/3t5eXz9+/z+fn79/Pz+//78+/v9/37//v39/Pz8/P3/fXx9fn5+fX1+fn59fHx9fv7/fX19fn5+fn5+/v7+fn5+fv///37//fz+/359fv39/f3+////fn1+/////35+fn5+fn5+fv9+fn19fX7///9+/////35+fv/+/v7+//7+/v7+/v7+/v7/////////////fn5+fn5+fn5+fn5+fn19fn5+fv9+fn5+fn7////+/v7////////+/v7+//////////////9+fn5+fv//fn5+fn5+fn5+fv///////////////////////////////////////////////35+fv////9+fn7/////////////////////////////////////////////////////fn5+fv//////////////////////////////////////////////////////////////////////////////////////////////////////////fv//////fn5+//////////////////////////////////////////////////////////////9+fn5+fn5+fn5+////////////////////////////////////////////////////////////fv//fn5+fn5+fn5+fv////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9+////fXx8ff37+vt+fHh8/fjy9fb7fHh3dXN9fvj39fV8fnx7+/X9/nZwfvbl4OTuc2ljZ2hxcnJ9ePj7ef14/fXy8313Z3Bz/3d9dXfx6eh+/3Bt+eTh3e58aGVqav13+u7v+nBrXF1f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XG3adN/PW1BwYXvbWEpHR29ZWl5DPUJSVEZFTEBNZVxuVfRZWNjs5NnVzurSy/Pn2N567+bW5d/GzuTT0Hbv3djp7c5bW9n86d7H3ljS4XJhV1xNU/xfYGpOTlzu6VjfXu7S7ddYTlv6XnjbXXNt/efxe1tkeFzgUErtUnDiaOhQ89He7+3V4eLZ0PZk9elj4Nf3den5Zmts1Xh31Pb3z+j00/XwffradG5td1hccFNjS2Z+Z+xY5HP03mHcfmR76uZt0Hf082PbW2Hb7e7a+uBf5tzm2nB3XG5yevF7Xmtt2G5k52Rc6G9pWWJjVmPqY2D9be315/VpeefbZejidupi6v325v5791ta++zgaWvxYG7z6u34Y33l/HZ3fWzsfH11+OBm8W57+nJ4/1fu7+3p9eVobeDg/vx15tzv6mVg+Fn13/LjV/J9X/L98G1kdfT1a+7tW+F5bttp7f5s7GvtZXXub+Bfbutt4fnY33rcZ9nbeO1fYPNj1n56b1TudvZ7X+xr7PRuflf/5GPaclRwbN5s33tacGzw8+7r9/f+6u/17eBo9ndzcuNc9Hp77f7taXv66frgc2fjZ3l16W5o/etx83f+X27w+mr69Vz2fex49P5n+OLo7/p3enbs3l5+emz6at9iXd1sdPV9bGT69Hpkd/ld3/NsfHX/bfXs62To5F/ceOj2dNtb5XXp52T2efPtdur5efnz8Vt67Wh87vVedPJocvN7bXDeYvF9a3l98vX+ceJi5ulk42DgavfdYOh4+Hfr5XDsee5pd+t5e/j7eW5v9Wr9cPX7cnFp7V/s/GLnau9wcPtqb+3ycHJ1aOl79OFg6/hu4f3892zd9nXwan758Oh7fu9sbfjvbHdwenFy52T8c23taOt4Ye1xe/Bu/HN4/vl4fPpu6Oho6X755njje/71+3nr6Xrvce5u9fB38nJ+/Wf9e3B3enHzd3NvfvVy++tlfOpk7O5w6nD67GTnafFs8+pj9vZ4de33733w72bt7/j2fXN1evvubOpod/t762X87Wr1fv9vY+x1eX37/mbq+mt+fG168P1+ael8aORr7/ds4mHfcHTkZOh88uxs7ftv627yavjpbPZ+7mXv7Wnubu16fOlr+2r6e/zubvNv/3p68Gfzdfty9+xj7vZ2/e7wbO76dfp08O9y8fx9+m/2dHny9PZsfW/4cP3wau/+fvhrb/p5eOp6cHBv7P1z5mtw7XP69HPzbe3pavxw9nzv6Hr//flzdud3e/xzemnfcP35eH5s7u9k63hy+m3yc3HmbPH4evpq33Bp4GXyd+17buNrd3fxe3ntefpx+W5y8nD5eflwbftrevr27G1t7mnw6v17au94fOR9b/XobeJvfnRl2Wn++nZub99w9/t4+WbieWvmbvvydfZtdex38Hpsdmxu7Xx9fvpl621s3mDl6WjsdPz4fONu7m9x4mnkfG7va/529/Nr4PRp4v36/n7wXvh6cfNp6Gdl9G597fpubnHt/fN0YXxn4Hly5Fv4ef7sfOl5evH56nzy6Wro7+9t//1q6vDz/vlravf87uvs7XD65O7t9W51Xvj2XuhpfWpy/V/zcu98dd9n73X49mzcZPJpZ+9b6Px97Wb8Zf7o6eN592dodv57d/Nn/+3t/nD5avfwefJ8fm1w8O318Or97PJ8+PLl++p1dGlx72ztafZ5aXNmaGJ67elw9Htp4+Tp+25mam/w6XV2Z2ln++5273n//Xrv+/b4aPv4ce/rfv727vJodXl84O7wb2XvcOXn9u5gfXRp+Ph7cPz97Pf84/344+b94O1j8Wx0fXJrXmNcZGPw43fob27v+N7x4exraVRkXfnWdnxdV2Fr3N3v4Xxj/Gjh+nTbX3jrZuvn3Orn6mZ78ebp5eL++3Tu9HHt+mVldWdn5WVsdHvmcOVzbujf2uLfemV77N/r7fBiZmNdXG1revZfXFNneOfT2uf4emhofXp1bG5mVlpjV2zv4+fm2OXh2N3h5/ZvXmtvamxr/2Z78GZrZnd3d+j5fe3p6+Xi7PL/6Pxs/GtmZ3j4/uB2ZHRifu3r/GlubHP28P3s/ebo7+NjY2Rm9Ozf6Hv7a3vw5t7w4en2fG5oXv/26+bv+Whpbn16cXNkX3Hzfe3h4e/o5WZmYmFvaX7sa3J2aGFpd/jj3N3p/nz6cXFran1w7Xtua2NucOrv8P9x7m7t6fDs7+13+3l3efHva2xiX2R48vrq6ex6d/Rs7+br7Pb3dG15eW54dGNie/T24+Ps9n7u9ezsfW5ybGr8d3D3//D26ep+eXZ+cX78dHZycGRjbGt18+308/Pr6+js6+rq3urzb15YX2p473zw/XT3cP187unk4PR8Xl9hYnVvbW1xaWFlYWhy7u3m5uvw/XlqaW538eXk4+h++nZy8+rl3dfd4un69fzz6ejp3uTx6vns39fW1t7+a1tbWFlbX2NnaV1aUE9NTU9QVlNTU09NTk5PVF5o/nrz/Wr8+PDp19PLxcC+v77Cx8rJzczKzc3P0dze4Off29XX1trpbF5VTlJTVVZVTUhFQEFCRUhLTk5NS0hHR0lLTlZdaGp5am9udHX68Ovf4tze5+zy+u3d1s3JxcG/vb29vr/AxMfM0Njf6/16amxubnjt5+Hb2tzd4e9+ZVhQS0dEQT8/Pz9AQEJGR0pNT09UVFZXV1pcXWNubXl7d3v98e7z7efk2M/Lx8C+vby8vsDCyMzMztHS1dnd4u59cnl7/urm49va29jd5fRqXFFMR0RBQEJBQ0RGRkhISEdISEhLTlNca3r16+nv9n5sZ2JlYmdmam775tPLxL26uLW1uLq+xszS3eHk7fj+a2BdWlhaY3Dr2dHNy8vO1N7xbl5XUU5LSEVCPz8+Pj9AQkRFR0lKTE9TWV5lbHB3fnn28PHr6PD5+2x45tjNwr67t7e4ubzAxsvS2eHue2dfWVNQUE9UXGZ+4NbQzMrJysvO1NzpblxSS0lGRURFRkdJSkpKSUhHSEhKTU5SVVldYmFpbGVta2RmZl9gZGlw6tfMw7y5t7W2ubzAyc/Z6O73b2ZkWVJPTUxQVmDw2s/Jx8bIy87X3efvfnZrYl1WT0xJR0hIS01OT1BOTUpHRUVFR0pMUFZZW1xbXF5dX19ianbt183Evbq4tra5vL/Iztbg6uzzfHVoW1dUUFJXXnfi1c3KyszP1uHveW1wdn318/1xZVxWVFNTVllaWlhSTktHRUNCQkNFR0hLS05TVV1mZHZ5aPnr7tHHxLu4ube4vcDJ2OP5bHFxcnt2bGxhX2Nkdu/n29jY19vg5vH+fHd++PLu7PD4e25paGludvf0+HtqXFROSklJSUtNTU9SUVFRT09QUFJUV1pbXFlVVVRXcdvJvLWyr6+zub/P/F1STlFXW2JrZWJhXl9t+OLUzszLztflblpSTk1PVl1pfPfu7O3s5uDb1NXU1uR6Xk5JRkJCREVJS01PUFJVVllaWlhVT09PVm7byb65t7a4vMPO6GhcWFlfZmtvbWhlZWl56dvRzczN0dvvZllTUFJXXm716eTl6e708Orl3drY2Nrh7XdjXFlUU1FPT05NTUxMTExNTlBRUVFPTUtMTVP108O5trWzt77G12tbVE9WXF9qbmppaG3/5dXNycfIzdbuX1NOTE1TWmvx5t/e4ufp6+bh3dra3uh0XFFMSUlLTVReaX7v8u/0dnBpZGJfXV1cXF1cX2Jmb//17Onp6Orv8/j+fvx9fHZsZmBcXGNu49DJwr6+v8LJ0t7/Y19cXGZpb/t7ffT9+Ofp493f49/vfnBgW1pXVldYWVlbWlhaWFdZWVlcXV9la3D+8Ozp6Oz0/Hhubm9tdv/66+bj3Nvb2dnc3eHp7/xzbmdjYmFjaG158url4ODg4ufs7/x4dG5tbm5xeX337+7r6uzr7fT7eW5ramptdHv38vDt8PX4fXZ2cnB1eHz69/b09vt+eXJubWtqaWlpa2ptbm5zc3R4dnd4d3z8+u3o5d/d3t7f5+33cWtoY2RnZ2xzefvx7+zp6+rp7e3v9vf5fHx2bm5samtsbXN3ffr39fL1+Pl+enhycXFwcXh5fPz7+vr8fXt4dHNxcHBydHh9/fn39/f5/X16eHp++vTv7ezt7vD3/H57fP789/Lu7evs7e/1/Ht0b25tbW9zeP769vPz8/b6fndxbmtramprbW91e/338vDu7vDz+P95dG9tbGtrbG1vdHl9+/f08e/u7e3t7e/w8vb4+/39////fv9+fn59fHx8fH1+//37+vn4+fn6/P3+fXx8enp7enp6eXl4dnZ1dHNycXBxcnN0dnd4ent8fX79+/n49/b29fb3+Pr8/f9+fX3+/Pj08e/u7u7w9Pj9fnx7enh4d3d2dnV1d3p8/vv5+Pf4+Pn7/P3+/35+/359fXx7e3t7e3t8fH19fXx8fHx9fX7+/v38/Pz8/f3+/359fHx8fHx8fHx9fX5+//7+/f79/v7+/v7+/359fXx8fHx9fv79+/r6+vr7/Pz9/v9+fn5+fn5+fn5+fv///v7+/v7+/35+fX19fX19fX19fX5+fn5+fn5+fn5+fn5+///+/v7///9+fn59fn5+fv/+/v7+/v7+/v7+/v7//////////////v7+/v///////////////////35+fn5+fn5+fn5+fn5+fn7///7+/v7+/v//fn5+fn5+fn7/////////////fn5+fn5+fn5+/////////////////////v7+/v7+/v//fn5+fn5+fn5+fv////////////9+fn5+fn5+fn5+fn5+fv/////+/v7+/v///////35+fv////////////////////9+fv//////////fn5+fn7//////////////////////////////////35+fn5+fn5+//////////////9+fn5+fn5+fn5+////////////////fn5+fn5+fn5+fv////////////////////////////////////////////////////////////////////////////////9+fn5+fn5+fn5+fv//////////////////////////////////////////////////////////////fn5+fv//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////';
