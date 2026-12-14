// ASTRAL BREAKER — original score and synthesized SFX. Local stereo mixes + live Web Audio fallback.
const RATE=24000, TAU=Math.PI*2, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), note=n=>440*2**((n-69)/12);
const shapes={
  // duration, gain, minimum firing interval, random pitch scatter in semitones
  ui:[.18,.15,.055,0],select:[.32,.16,.06,0],launch:[1.28,.45,.5,.2],
  lock:[.12,.143,.05,0],locked:[.29,.18,.18,0],salvo:[.96,.49,.29,.42],missile:[.54,.22,.068,1],
  gun:[.135,.18,.049,1.5],beam:[.54,.28,.09,.5],blade:[.67,.37,.16,.45],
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
  // Local, finished mixes and one fixed pilot transmission. No AudioContext
  // or decoding before the first gesture. Full credits: voice-credits.txt.
  function fetchMix(name){
    if(!pending.has(name))pending.set(name,(async()=>{
      try{
        const url=new URL(name==='radio'?'./music/pilot-radio.mp3':'./music/wings-'+name+'.mp3',import.meta.url);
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
        const cue=name==='radio'?{seconds:1.55}:wings[name];
        if(!buffer||buffer.duration<cue.seconds+(cue.loop&&!cue.reprise?.144:0)-.05)return null;
        decoded.set(name,buffer);
        return buffer;
      }catch{return null;}
    })());
    return ready.get(name);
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
    const mix=volume(t.bus,0);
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
    const cue=wings[mode],dt=15/cue.bpm,bus=volume(bed,0);
    const elapsed=resume&&bookmark?.name===mode?bookmark.elapsed:0;
    bookmark=null;
    const tick=Math.ceil(elapsed/dt),origin=ctx.currentTime+(elapsed?.012:.021)-elapsed;
    const t=track={name:mode,bus,dt,tick,origin,next:origin+tick*dt};
    bus.gain.setTargetAtTime(1,ctx.currentTime,.042);
    if(decoded.has(mode)){
      useMix(t,decoded.get(mode));
    }else{
      // Play immediately, including on file: URLs, offline, or if the
      // browser does not support a particular media format.
      const live=t.live=volume(bus,1),melody=t.melody=volume(live,1);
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
      prepareMix('radio');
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
    if(!track||!overBase||track.radioAt!=null)return;
    let buffer=decoded.get('radio');
    // On a cold or blocked connection, unpack a compact mono safety copy
    // of the very same line. Never call a TTS service or a device voice.
    if(!buffer){
      if(!bank.has('radio')){
        const packed=atob(pilotBackup);
        const b=ctx.createBuffer(1,packed.length,12000),data=b.getChannelData(0);
        for(let i=0;i<data.length;i++){
          const u=packed.charCodeAt(i)^255;
          const magnitude=(((u&15)*8+132)<<((u>>4)&7))-132;
          data[i]=(u&128?-magnitude:magnitude)/32768;
        }
        bank.set('radio',b);
      }
      buffer=bank.get('radio');
    }
    if(offset>=buffer.duration-.035)return;
    const now=ctx.currentTime,when=Math.max(now+.008,track.origin);
    const call=ctx.createBufferSource(),level=volume(track.bus,1.48);
    call.buffer=buffer;
    call.connect(level);
    call.start(when,offset);
    track.radio=call;
    track.radioAt=when-offset;
    // Briefly tuck impact sounds under the consonants, never mute them.
    fx.gain.cancelScheduledValues(now);
    fx.gain.setTargetAtTime(.43,now,.016);
    fx.gain.setTargetAtTime(1,Math.max(now+.02,track.radioAt+1.335),.066);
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
  return {unlock,mute,music,play,engine,stop,overdrive};
}


// Fixed line リミッター解除！ — generated and radio-processed from HTS Voice
// "Mei" © 2009–2013 Nagoya Institute of Technology / MMDAgent Project Team.
// https://mmdagent.wordpress.com/ • https://creativecommons.org/licenses/by/3.0/
const pilotBackup='//9+//5+fn79fP16/Pl7+XP8e3nt/vhvdXTq/n3+Xt/dXWT+/N/gVPxxdNtqYdhi5+H0XlXcWXnZ2XpczlVrW93s799KyFlNXG3D7PDNRUp63s+4N0SxTlhsQ70/5cXPUjPN177jY3VD3dw33LJnSfHKQM1fS+zL2uneTlRI0/S8cERRwew3yr9aaTrA0cpwNVXpwNPTSVDN3UG+Z1M6vM4/6LrPPG5dQMLXyupAPdHPur02UDjSv83FSk9AzTzFuO9tPdFD28xvv+Q1PvDAvbhHOztDv7jtvk04Qk3BuL77Ozs8Uqm4VXA7M0/Or7/JPTRCZ7m8vT1ESzn2uLLEWC08Srev4fg/Oj9UtbrG6j01Td/VqcVIKy/ftqfpPk40Obywwc4/L0ZjvrC6TTosO7uttstILDXkwrDHzzwzRW+3urnvLzBA0K64vzwuO8DDxq89QDlG/a+6z0QvTtT617PPPTwx4qrAwU03OkTGu8bTaj8+bmW+uWFRR1M/z7X+zzo/br9yvNQ77z7uY+WpO15aO2uxU1bLO0vI6NTHTVhM4G6+SV9Kxna+TDzd0c9M2j/EvT1X1sRNdF1SuDXU2ljFZkLV3NDnNrx1U9df103E8kX3c8hI2dtQ7MdoTULiz8F5S0pUt9FKU1pjwto35NzZuUo4Rrq6XztMybpLQ0rEymHuOWy728ZNM8zOvk1EPsG+yT9B0s28RDZTurdYPjnNtsc3S/hps/k2S/K0v0E1VL3Ayjsz3K/JSjtNzcjISkHwysJNQUvKuG1FPfa+vV04Q8W5zjk33bTASjZTxLzOOzvoub9SNkzHt9w8OuG7vFo4QtG12D88bbm+WDNJxrTROjloublONEbCuck7Ol65uFI3P8m4yT08XLu7Yzc9ybXGOzdqvblcOkLNuM4/N+W7v1U5Q8q10D05crq+UzxBz7rFPzr+vcBWPEXIvstJOVnBumw8P8u+zEQ7abu+VjxJ1L7MTTlbu8fnPUbdvctFQGXCxXdAQ8u/10pEXcm+XT5Mzr7ZSUFbxMljTFjpzdhQTW7PzGdJW9vPzk9JbdzM8mRT8uvqflDX6fr0aGRv6eJwbe5+93J8aOF3dnP14fxmbO1q+fz6z3pOZvDdYtJ6YfRfcuvd2lpudVvz69vfXmRaac/od2r1+Ftl2+R+emPuX/nY1ltT321p3vX5am7s/2Hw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b/rUak1bX1tValRgaXHq29jNymrIvd772NpcXeteaVRgaVh8ZeDSVWPrZlVcZVRNUXtkV/hs+NZv08rL3MrO5WZn11Ba71l3ZGHrU3rPy+Za3nVbc25XWFpgY1tc32BY0vjTyOH3y9dV4nJkXGhnYGFbceFt3Nv+1Obib+rpY15mbWlkUezfZVt74NLqYsrvTnP6WVdwbFtoZ+/d+u3Zzf943eFp3O5e3lhZ8vHsaXn3aeHV92LVe05a399OXPZNdV5z423NbuPnd9fc5WJs+XP272hvbPDoX9/u2HZt1WhMZlxefXdY6upg31/m29feWNhwbNJee/FhX3Z533x78H1qz9lX2PZcWnVbXvdqW2NpY9Di39XbYebhePdfa1tmeWXjeFLr6fbS1flwz+pQ9lt3Wlz3XW9Y/tPpa+PP3/7b/uhefWBjVV91XXZ8c/rdz2d+yWLpe/VtU99gYGdh3f5e5Nji/uHi+99nYONpXF5hT2ndYlXN91fP2mbi6X5k937p6Vbx12phzehf2PZk7Hdd7fNQ6t1RSXpyaeLvW9zmWXFs89ve/l/geODZ4vzi0Gdt33tp/XNlWftf91tccH1c/M9N6OtdYepzYnTw597SfPjb1ObY6+jq7G59X3ZdUF/3XlTp8FXe1F5wcXZlWdtZYHdv6d/w2czq4s7f6ODp+/tsbVdcZHRRUl1q2enqSunHcFFh6VtT41n08O/R6/7U1dvQ2ujlbnDdXFpdZV9VW1R7a+dv3+Je5Glfa3VYa2bt+/ns19f21NrO3Nvce3Fn+F1db1FVbl5cY/NU8cnpU9p8Tl5zae7v925+ds3PcdvNz+fg5mp9bl9wZUxiXVFvdPLtbuzeTVbM91rkdkxbz3tiznnt3NjM8dna2eNddupXUmt7VVxSa+pYfOLp4lhreVpn+eRcXeLp633c0N3gz+nQ7O3UX157V/pcZldTXWjlaltk2P5X4N9ZbGJyWHzMZ23d5dXa5d7P2+PfXvnvcnBPZmxbaFpW+mT11vxR5Xpre2xdXenr43Ht+tj03crieNvs2F5p2Vxra1xRfW5kbV793GbdclVyanVr+91e+ehr3t91zt/wcNrj/tl3aF5vXF5o5Vv5aVzYXmXY8GRj/vFVaens7Fnc3mfe2Obr1u5r6t9ccuxcX3BtbvRmVubbXW/fe13scFr+ff7vcuPlaG3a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vrazt7q8vMzY5V5IOD11vLiztLqzycatrsc5MDA1OzAnJSs3VdvGuru0q63KPzUzOU3fw7GtrLG52EI83b27yl9VRUA0KyYlKzzrybGqqrn5PDc7SOvqu7KurrXHZDw5OUm3sLLG1lk/NS0mJis6v7C0vnVTZtlzXPzEuLS5v8xYTklEXlBMuqyuvPVAOTMzLi496GBOQFfTxsbLv7u4ucDtXE0/U1Rm3uPWy76zt8RPPj47TFlCMCwuPGzTzLuxrrK9w/ZEODpKTOzNyrq+xuNcYMvK9VbWyGdCKykrOElXzLKvrq+41j88NzxMUuXMurm8ymdFP2HHu7TJZEU1NzEyLjr0u7KvtrnIXEY7PD1U7+3AuL/I52lRPUjIsbrKXUBBO0A2Nkblxry1vtBqYlc/RVBYeMzFw9TkWll2XcbG3cbfaUtDPEJIUtvmx8TOz+ddX0lLUU9bycbX2WdZZOFt0MHJ72Vu8U1EQ0ZW1crWydLg6WFkWUtZSnHT29LiTEt45d/JvczQ/FBMU0lFTFhs2r7IzdXp7GFbVVlZ5cvQe1BSWlJOYW3Gvc33UklFP0A+T1r0w7q7vb3Q0+NZ+FFu09RtSk9jWWVi3XTaxMraSkA2O0hJVNbh0cLBv8Xc31pYWd7a8fNUR1Ty+GDO8enU1MlzTzw+SExk7XPXzMLAzsxZcP392/r+UU9PTXD3z9p92s9l699tTEpPTF5gYN7ZzMrN0uFqbdLa61VNS0pe2Gfa0N7e0NnuTEdYWV3dWmRzcNnX29n3S2jM1c3eT1BYWF753NrX6djTz+xPU0xPYOZu1eZY49zmY11mS+LVzNpZTVxi4PbX2M3L6dzw9VVKUUhVZF/+2tHa6+RpVmhadeDVZlFU4OPfzdHb2tV2dVtPWFpTeF1WbO7Uz9DSat5oYW3q809NSW7uctXdzdvOzHhlelpbVldYW3Dp5NzV6uzx13tVZf5vUVNKSl/kzc7Mwt7L4HdeWmhHVmTyT2DU/9Hm8u5s3drTblJMUlhSWn3V1MjOzdrh9UleT1ZcS3B46c3l1OXp4F313dFhXUxLZF5ye+bM09Dg5GZyYvpkSXRWWmbnzXrb2t7l3fzm21lLQnRbZtnc3dXR1/7w+mhSYlV5e1Fo5tbpzu/q3Pvw7tNyV0dGTWzr5ePVwcXkavZKSvVfWV5ocVjdzNPt3n5g2+Xi301aTk1gc/1h4snByODiUE9aZVBSWk541ebQ1uHU52l90t1qVE5JTPVvcPDZxMbf6dtrUk9dV2JNV+vmztPiy/DtbWjh23FOS0peWe/0c8/XzMvb51hwYvZkSktRcOTi1NPc22XV1259XU5K/U9q7nTn69bIzfTmWGvlXkhXT3xwY+fS0+rQ1GZX9tZ6UlBaXF/2YNvW6M3Y0XHf3GFrSU1Vc2B61NjV/9zs5mFw7HhTXFRZWu/gfG7Zzu3b3+Lc625KVGtwZ2P92M7o3udmXVZzfmvvWFLuW3Lsd+vxe9Xiyd74c1RhX1/vee7f9Nfb4F1UTlt11ONf/mlU3tdeVVzXaN3WyN1YT2BpbuTfZtnN99fpUE1iaWPjYnzm225w3G1aXl5o1dLabm1uZHFwX83TffPjcuNXaF5cYmzw62Hb025c6Ft1aGTcbtr9UG996fr83M7qbtv6bk9dY3vdVfVp4t96z/JpTPDsXNZocU9MX9TMa+zd0NDS+mxOV1Pdfl50Zdvfa+foX2lv39114mxTUkx5cm3M1dnZ3Gvd/WpTWltf/Pbj285ee01f1sveT+Xq62Vad1FaT3LBztVwXm/iztze4ENFNz/Aur3R70RQO0rLta2+MyAuR8y8tbi/5khFNUa7qrg6HyROrafYvNFEQttetajtJiQ+58C/wc47PmLNrqCvMy4jPbejqmMnIT1ay8msvOjkYb1P8jzFvMNWP0VK3cKu7ehaWsnTOjFmvK3BPDjywm1VQTpBW3LNvlA4NNatvj067v7ILCYorKCpxjJKN2O9tsNeSjU6PMS98N5JQM+jnrQyHiY7q6jKVjU6LmpeuuBSVuq7rqjOKiUqMcuprOJQMTFIr6y2tMtGQrO1wEooJT290NvfxL720drA1MHKy08xOzA7NNlUvbfXub6wMjlCwrvJSC9IPsBMMUq6rrDCVVo4urLPU0RFLDTArMRCLCr1p6ZBJEi8uMpNKUGroL0xLTRL5r/aQMbDPz7GuUZD27C8vsxfWetOIzK8rbDhPju9q789KDderavuLh4xbrKvrclcPS8+ase9vlQ+LDLApam6OSg4TrKmrk5HL0BGRT3ax73SPEzcqrZXLixDrazDNiUuWcW/z7+4rbxALirqwae46TQqN2amrrs4QVzAsMNsVjsvPWu8rLhELlVgzM42Odiux3dAPTQqQsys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Yi80KCgkHiEgIR8iJiMrNT/Lw7Ssra2sqa2uq6urrKyus7rFyu7BvnHO3OBNODsxLSYoKCotMEQ5OuPU713Nys7HybvAztXKy8jNx725uL7AydloY1BQS0j4+U1H2FM4SkM/P1DYatxbauzfztrYx76+u77HxtJi43VdVPfeR0lrTz1ISkBRctpjXG1NVPpYTl9g78x83cfRzcrI3fbW2b/cT93gTEI9V0912PPxz2VNZelTYvBi2NzU6dt86M//2c7ByO725O1mSz5ERFVuX23r0+li3O1UTNfc/fdX629aUm/Sbs3Gx87UztBqUlxQR17yaV9PVV1s0fJO18t4U/rjSWpUemBP3c3A3tDB19/leW3hWG/jX09caldOXl55ctfd5O3dWETeWlRXft3N6urSaHHg0HTawtVy7+rYWm9qV1dyY2NRS3RoVEnkWVNqz81OfufXVlHS7l3Qy+rKzM7N1vXd3NrrZ9pWP1RBVklQUexu2dT94vVQT2Ra//H86N352M7IfsbC2b3W1HZ9W0ZIQUlSTFlYdErFaOVK3lrvTs5WXlzvW9fvzMPZycC/1GPWz0nEQWhESe1Lyz7gQEteTdDw0z++P7k4xvBr2c1eyNPgxWfZyknL/dBbaclw0jrvVGA93GZXPWZQx1BYxlS4SNO6TMBKeeZcz05OxkvV2+Buu89LylPx9j7INs5Awy3APsdHa7rESeizM71SS3jMPspAdPPPRL1fuTqvb/e1NtFTT8xB19tI427jvTjJ32ZOuze+NMM9zjPLR8vTOL3G+lbMukrPTc/BVcVYxjavPdXLUn7STEdAXeFSzTzLSM3hTWxk5O5VbtpExU/PdMXT1tfQydHnO6486E9NzEjwUfRTXkPHZrk17dvZNsJKvTllyE3PznHPSblUULA7ysNE0zrEXkzYUFfL2jq+alTVO83y5EheYMDePrE4tDG7XsX82t9T2c9D0edC0Flwa1ZmeNc929/tRd0/yM1Wy27nzEDB+Eq1L7Y9vGFp3HM5sEDaSEG9U1pXetdC/8rlTcE+xFpt1G1cyEC8O7tX01DfT9J8dkzL5FJVykrPO89azNJUUtDOzTu/VcNaRstQ470tu/xS1lLHv1pLZe/gP84+y1zraMdN6k3LYcQ/11PKQ75LWMrdSMpGvju5a7w/a8Q793RL0V7kNb5Iy029Tb9Nvz+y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yfhNydt978H7SkZ2zuXeVmHP1kBQxUVVaOtL0Fv14lh1ybpU00/m7HxJXNjGvEgzv8NLZOrtTVvZ1Wtv6TtJv2hO40tt391782zNyFBZ1t74UNHt19BHR1/Ift7VbXDV9GZoU9zv1TxCU8BUw+ZZwtdlTV1yXdLtXPfe01tgz+7gvExAVtq9QTjbv8nTW1Zh5UBBzGjF8UFGx99Jzc27P8vHSG9HvMReTWtP4slna9g5wPg817zwXk44Smre0lj9YNLbM6vL70dO01jZcblaxl1KV8/AS07IYUc87r7DakBPXTnbW7/JU1hHTMTNv2TcS9n7asnkz35t3n4/XOC1zUU3ScFHVcRW3HRHVE3Mvc0+RENUu73axlhgT0i38WrnzM1CUFHI0d/HNOE9TGLAt0RdPm3JSLd47UpHSUW+yrvtVGtYU+HHu1xJUN4/Xsq2sDkpSeLItEtexEE3bsPkucpITzlK0NnGvGE9Q2fI1MvA0T82RM7Kv2f7y0Y75L/K1Fr2SDlMt8jZ221cT0jlysBzQDo9Try7v7o/L0d718PM2tlHQNrlvMnC4Dw2SbvJzedoWTpNzem5xkRZOUZ3zcXZfElBVzy5sdXoXjs7wb3M2NPoP0xty77i/3Q5bD7H37zePFhF38zS2EtGUz1T1M29xW5WXfdldL28TkM60LzIzXjvQXBD1HbO409WSXDi3k7czHFJT0PnwFzMXUfS89zI4sZ+R1FR7sLF89ZfRkrrycLWTTxA68vvzGdKUUtb2tq/0tw/OfjgysZT39djaFvHz+zQR1BU3M5cy/BqU197/tT0bUo+T9XDfm/KTnnWYFvZzfFNVlF1w+zba9D7T1XL40X4095Q4nlg0+5tV1xM2vHNSGnL5XBR2lTd0tVU5fdc0WdI7c5431dLz+JUz+1e82V3bFrLW3Bmc21f4sdoXthQ/uXaZfZ53m527dP9Y1pV1V1fWOjQW99mddJyS+DWTGlrVc/q3Fnx2OjeeGdm+uvjZOvq41nm8Ozn8lhT3lt5a1FozNVW4OftSlj+52Bg1fzP+GTbffvzbmvU41nxeWLP4vhxY/liXPLqVGTXYGfbTXvMddNRTm1T9N3e5+DycO177fzl23BZcttz3vvlcGVtdd9t6E1u3ldl1m7dcWrlUXpt/mhyVvDU495k6GR03dhvXOZm6+X05un5Xd/6XnVnX+1r4fhR6/nmaM7lU1tUePNw8HLW7+/sXvDv0F377/1uZebZ9e1771by9Gr9Xmx2817Tant+auRxZlvhX1vw+Nho6+Dn6XNdat7s9O/r/PZu/ObpdnL5V2519mz99G5seWrh3mPgYlr0Wmfq7ern42pk4tt+fl7u5XZy7Pvq7nt07nPpfF/uYV75d+H+fWhq7m7l33Ba819nZXbb8Ofg8HxhdOj38fP0a27y8+Lod2ztbF9v2OxfbGdl9Ov+efrxc/Bo/n5tZ2t3fOrs3eh3bX5qfuvz9fVy+3v67fL9+PZxZvp+bfb7+25kcPDr8vf0eG5rZn5xc/H39O/p+XV+9n50ev978er78m589ffz/nb7cWl0dv3w9/56cnP68ez1a2Nkb/r57ur1+fx0/P329/x6a3f18O71efj6eXr79nZ+d2x4ffD7fP54fX37/vV7bm1pbfLo7vfz/XX8e2187fl4ev7+9fP6+f/7e3L/+Xlwfvl7evV4/Pj7fv11d/11b2z69vH8/vP8/f16cv9++fJ7cfP5dv18/e53ffV3df39fXn68Xt8d3h8+vf9fPh2dv39+/x7/X12e/f8dv98+Pd5dXn2+Xtxeu74eXvz/nb7fH38/X1x9PL+/nl4//74/n79/H15fXv/fnx7+PV8e3R6+vp9e/78/HT8/vt5+/p4/n38//t6ffz++n19/Hr8+318fH58fP79+31++/72fWx69/b6d3z+ffx4fvz/+Hx5/vh7ffz9fHj3fH19/vf7eP7+/v13/vx0ffF5/f/4eXh9//v9/nz9/P7+bn7v/v92enz8/fX6ffx5dHz3/nn7/Xl4fvL7/f93fnr5/Xr7fv55dv/29/5+e3n9fPp8e/1+efv/efv19XpxePr9ePr8/fx7fHj5+Pn+dHV49/v8+Pt4dnn68319ffx9d3v/9v/5e3f8en758314eHf8/vj1fH54fnX+9P77e3p9ff/89fx3ePz+eP357v1rc/z68fh5/P5xdv389vd5eHx7+/l99vt1dX3++/r8+Hh1dv7z9/x7fHl3efnz+n1+fHV4+PT8/n15eXt7+/L2e3p1d/zy+v19cnT++fn2/X58eHx9/Pf+fn5yc/fz+vl8fHl3/vn++X15d3n8+vP6en13eXr/8fl+enl1fPH3e//9eXh6/PX6e/17d3t98/n2dnR6fvz/9/p4fnx4//r8+X14e/v+e/v3/HZ0dvb49/93eft+e/r9+3p8fH3/+3569/d5eXt69vp+/nd7+n7//Pz7eHl9fvn5e3v/fHj++vj6fnZ3e/n5+v13eP9+//r9+fx8c3r6+vn+eH59fXx++fz+/Ht4ffn6/nl4/v/+/v37/H50efv4+Hl8/n59fX78+X38ent5+/d+en39fP/7/Hx5/vd5efn+fv18e/7+/fx9fnf5fP/4fX14/P3/fPv/fvx3efv5/np8/fx6ffn8fnx6/Xv9+X77fHt6e/v5fv18e338fv7+/v58ff1+e//8+P54ef35ff79e/1+enz6+f1+eHx+/fp+/f58fnr/+33+/v19e31++n78fnt9fP3++H55fX79ff36fX19fn1+/Pz9fXt9fn79/P58fn59ff779v91d/38+/18/n18fv39/v5+fX19fv39/f17e339/f79/n16fP39/f19fn57ff38/v5+fnt6+/p+/v99fnz//fz8fnx7fP/6/Px+eHv//fz9fn5+e37+/fz+/3x8fP37/v9+fn17/v39/H7/fXt+/fz+fn18fn3/+/1+fn16//z9fn7+fXx+/v3+/359fX5+/P79fXx9fv79/v9+/319/v7+//9+fn5+fv79/3x9fv3+/37/fn7///7//n5+fn7//v9+/v9+fn5+/f9+/31+/37//v7+fn1+//7+/35+fn5+/v7+fn19//7+//5+fn5+///+/v9+fX7+/v5+fv//fn7//v//fn7///////9+fn7///////9+fv/+/37//37//37///9+fn5+////////fn7//35+//9+fv9+/////////////37///9+////////////////fv//////////////////////////////////';
