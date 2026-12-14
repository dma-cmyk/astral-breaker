// Original AX-17 variable frame and airborne fleet. Units are fictional game space.
import * as T from './three.module.js';
const PI=Math.PI, TAU=2*PI, sin=Math.sin, cos=Math.cos;
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x));
export const lerp=(a,b,k)=>a+(b-a)*k;
export const ease=t=>t*t*(3-2*t);
export const node=(p,x=0,y=0,z=0)=>{const a=new T.Group();a.position.set(x,y,z);if(p)p.add(a);return a;};
const RGB=new Map(), n1=V(), n2=V(), n3=V();
function rgb(c){
  if(!RGB.has(c)){let k=parseInt(c,16);RGB.set(c,[(k>>16)/255,((k>>8)&255)/255,(k&255)/255]);}
  return RGB.get(c);
}
const shadow='0b172d', ink='192c4b', indigo='273d64', panel='587397', steel='7895b8', white='e7f2ff', gray='a7bfda', blue='48eaff', red='ef2741', amber='ffbe48';
const vert=`
  attribute vec3 tint;
  attribute float emissivity;
  varying vec3 fg;
  uniform float flash;
  uniform vec3 mist;
  uniform float fogScale;
  void main(){
    vec4 eye=modelViewMatrix*vec4(position,1.0);
    vec3 n=normalize(normalMatrix*normal);
    vec3 view=normalize(-eye.xyz);
    if(dot(n,view)<0.0)n=-n;
    vec3 key=normalize(mat3(viewMatrix)*vec3(-.65,1.,-.36));
    float diff=dot(key,n);
    float up=dot(n,mat3(viewMatrix)*vec3(0.,1.,0.));
    float lum=.77+.17*up+.19*smoothstep(-.22,.08,diff)+.075*smoothstep(.57,.79,diff);
    vec3 c=tint*vec3(lum*.97,lum,lum*1.045)+vec3(.03,.046,.083)*max(.0,-up);
    float rim=pow(clamp(1.0-abs(dot(view,n)),0.,1.),3.);
    c+=vec3(.12,.18,.24)*rim+vec3(.21,.22,.19)*pow(max(0.,dot(normalize(key+view),n)),32.);
    c=mix(c,tint,emissivity);
    float fog=clamp((-eye.z-15.)*.00245*fogScale,0.,.91);
    fg=mix(mix(c,vec3(1.,.95,.85),flash),mist,fog);
    gl_Position=projectionMatrix*eye;
  }`;
const frag='varying vec3 fg; void main(){gl_FragColor=vec4(fg,1.0);}';
export function makePaint(fog=1){
  return new T.ShaderMaterial({uniforms:{flash:{value:0},fogScale:{value:fog},mist:{value:new T.Vector3(.64,.79,.99)}},vertexShader:vert,fragmentShader:frag,side:T.DoubleSide});
}
export const standard=makePaint(), near=makePaint(0);
export class Hull {
  constructor(){this.pts=[];this.col=[];this.nrm=[];this.em=[];this.polys=[];}
  face(p,c,e=0){
    let r=rgb(c);n1.fromArray(p[0]);n2.fromArray(p[1]).sub(n1);n3.fromArray(p[2]).sub(n1);n2.cross(n3).normalize();
    if(!n2.lengthSq())return this;
    this.polys.push([p,c,e,[n2.x,n2.y,n2.z]]);
    for(let i=2;i<p.length;i++)for(const k of [0,i-1,i]){this.pts.push(...p[k]);this.col.push(...r);this.nrm.push(n2.x,n2.y,n2.z);this.em.push(e);}
    return this;
  }
  rings(a,c,e=0){
    for(let i=1;i<a.length;i++){
      const A=a[i-1],B=a[i];
      for(let j=0;j<A.length;j++){
        const j2=(j+1)%A.length;
        this.face([A[j],A[j2],B[j2],B[j]],Array.isArray(c)?c[j%c.length]:c,e);
      }
    }
    this.face(a[0],Array.isArray(c)?c[0]:c,e);this.face(a[a.length-1],Array.isArray(c)?c.at(-1):c,e);return this;
  }
  // [z, half width, half height, center y, center x]
  section(S,c,f=.27,e=0){
    return this.rings(S.map(([z,w,h,y=0,x=0])=>[[-1+f,1],[1-f,1],[1,1-f],[1,-1+f],[1-f,-1],[-1+f,-1],[-1,-1+f],[-1,1-f]].map(([u,v])=>[x+w*u,y+h*v,z])),c,e);
  }
  box(x,y,z,w,h,d,c,b=.16,e=0){return this.section([[z-d/2,w/2,h/2,y,x],[z+d/2,w/2,h/2,y,x]],c,b,e);}
  // axis aligned octagonal barrel, detailed joints or fan
  tube(x,y,z,r,R,L,c,n=10,e=0){
    return this.rings([[r,z-L*.5],[R,z+L*.5]].map(([a,b])=>Array.from({length:n},(_,i)=>[x+a*cos(TAU*i/n),y+a*sin(TAU*i/n),b])),c,e);
  }
  panel(P,y,c,e=0){return this.face(P.map(([x,z,dy=0])=>[x,y+dy,z]),c,e);}
  plate(P,y,t,c,edge,bevel=.85){
    const a=P.map(([x,z,dy=0])=>[x,y+dy,z]),b=a.map(([x,y,z])=>[x,y-t,z]);let cx=0,cz=0;
    for(const p of a){cx+=p[0]/a.length;cz+=p[2]/a.length;}
    const upper=a.map(([x,y,z])=>[lerp(x,cx,(1-bevel)*.13),y+.034,lerp(z,cz,(1-bevel)*.13)]);
    for(let i=0;i<a.length;i++){let j=(i+1)%a.length;this.face([a[i],a[j],b[j],b[i]],edge);this.face([a[i],upper[i],upper[j],a[j]],c);}
    this.face(upper,c);this.face(b,edge);return this;
  }
  fin(P,x,w,c,edge=ink){
    let a=P.map(([y,z,dx=0])=>[x+dx-w*.5,y,z]),b=a.map(([x,y,z])=>[x+w,y,z]);
    this.face(a,c);this.face(b,c);for(let j=0;j<a.length;j++){let k=(j+1)%a.length;this.face([a[j],a[k],b[k],b[j]],edge);}
    return this;
  }
  build(parent,mat=standard){
    const g=new T.BufferGeometry();
    for(const [name,p,size] of [['position',this.pts,3],['normal',this.nrm,3],['tint',this.col,3],['emissivity',this.em,1]])g.setAttribute(name,new T.Float32BufferAttribute(p,size));
    g.computeBoundingSphere();g.userData.faces=this.polys;
    const mesh=new T.Mesh(g,mat);parent.add(mesh);return mesh;
  }
}
export const LIVERIES=[
 {name:'POLARIS',primary:'f1f6ff',mid:'a3bcdb',trim:'f22b45',deep:'253e6e',glass:'0d3556',led:'59f7ff',glow:'#34c6ff'},
 {name:'NIGHTFALL',primary:'314061',mid:'1e2a45',trim:'ffc140',deep:'101830',glass:'161d35',led:'ffcb52',glow:'#ff9f20'},
 {name:'ALCYONE',primary:'6ae5ef',mid:'23799d',trim:'fff2ba',deep:'203459',glass:'103d53',led:'8effe9',glow:'#30fdee'},
 {name:'CRIMSON',primary:'eb3855',mid:'932745',trim:'ffe7b5',deep:'252441',glass:'1a1d34',led:'ffc090',glow:'#ff7855'},
];
function starMark(h,s,x,z,y,c){
  const P=(a)=>a.map(([u,v])=>[s*(x+u),z+v]);
  h.panel(P([[-.29,-.12],[0,-.28],[.29,-.12],[.29,-.04],[0,-.18],[-.29,-.04]]),y,c);
  h.panel(P([[-.11,-.08],[0,-.14],[.11,-.08],[0,.18]]),y+.002,c);
}
export function buildFrame(livery=0,id='orpheus'){
  const light=id==='kestrel',heavy=id==='bastion';
  const scheme=LIVERIES[livery],{primary:w,mid:g,trim:r,deep:b,glass,led}=scheme;
  const root=node(), body=node(root), neck=node(body), cockpit=node(body,0,.12,-.72);
  const mat=makePaint(0);
  const parts=[], nozzles=[],wingtips=[], handles=[];
  let h=new Hull();
  h.section([[-1.2,.55,.34,.07],[-.7,.85,.48,.05],[.52,.84,.52,0],[1.7,.54,.38,-.03],[2.68,.36,.25,-.055]],[g,w,indigo,ink,shadow,ink,b,w]);
  h.section([[-1.1,.47,.12,.33],[-.32,.65,.17,.46],[1.55,.42,.12,.36],[2.83,.22,.11,.14]],w);
  h.section([[-.37,.25,.12,.56],[.21,.27,.11,.59],[2.04,.18,.10,.35],[2.57,.09,.055,.29]],b);
  h.box(0,.60,.21,.39,.20,.78,w).box(0,.73,.19,.13,.05,.51,r);
  h.section([[1.92,.29,.23,.005],[2.9,.24,.21,.005]],ink).box(0,.04,2.89,.37,.09,.05,led,.15,1);
  for(let s of [-1,1]){
    h.section([[-1.23,.23,.24,.04,s*.72],[-.36,.49,.35,.11,s*.83],[1.0,.39,.30,.13,s*.81],[2.35,.24,.12,.18,s*.74]],[w,g,b,ink,shadow,ink,g,w]);
    h.section([[-1,.29,.12,.30,s*.67],[-.1,.31,.18,.35,s*.81],[.45,.23,.13,.41,s*.77]],r);
    h.box(s*.84,.50,.72,.29,.11,.82,ink);
    for(let i=0;i<4;i++)h.box(s*.84,.57,.45+i*.155,.235,.03,.048,g);
    h.box(s*.50,.45,1.62,.13,.13,.68,steel).box(s*.50,.51,1.89,.095,.05,.17,led,.1,1);
    h.section([[-.81,.29,.19,-.37,s*.62],[-.53,.29,.22,-.37,s*.62],[.52,.26,.23,-.33,s*.65]],ink);
    h.box(s*.58,-.36,-.83,.33,.115,.09,led,.2,1);
    h.section([[-.55,.24,.15,.07,s*.68],[-.16,.29,.3,.14,s*.70],[.7,.29,.25,.13,s*.74]],g);
  }
  if(light){
    for(const s of [-1,1]){
      h.plate([[s*.39,-.78],[s*1.49,-1.66],[s*1.32,-.72],[s*.48,-.09]],.15,.103,w,b);
      h.panel([[s*.48,-.73],[s*1.41,-1.58],[s*1.26,-.77],[s*.55,-.56]],.193,r);
    }
  }
  if(heavy){
    h.section([[-1.43,.6,.24,.42],[-.95,1.16,.27,.49],[1.68,1.17,.3,.49],[2.48,.78,.18,.41]],[g,w,b,ink,b,ink,g,w]);
    for(const s of [-1,1]){
      h.box(s*.66,.78,.4,.52,.11,1.46,b);
      for(let i=0;i<5;i++)h.box(s*.66,.849,-.23+i*.28,.39,.038,.11,i%2?g:steel);
      h.box(s*.98,.61,1.29,.09,.098,.52,led,.15,1);
    }
  }
  h.build(body,mat);
  h=new Hull();
  h.section([[-4.86,.028,.03,-.035],[-3.68,.24,.18,.015],[-2.46,.43,.285,.02],[-.59,.66,.445,.015],[.3,.59,.42,0]],[w,w,g,b,ink,b,g,w]);
  h.section([[-3.81,.22,.06,.145],[-2.01,.41,.10,.315],[-.55,.44,.15,.435],[.05,.35,.10,.41]],b);
  h.section([[-3.44,.071,.046,.246],[-2.45,.25,.188,.357],[-1.48,.36,.235,.49],[-.77,.33,.215,.545],[-.39,.25,.13,.53]],[glass,'167aaa','123d61','0f1d38',glass,glass,'1e638b','40a2cf'],.45);
  h.section([[-1.68,.363,.239,.48],[-1.596,.365,.24,.491]],ink,.45);
  h.section([[-.81,.35,.23,.531],[-.74,.346,.224,.541]],g,.45);
  h.section([[-.435,.31,.12,.53],[.22,.36,.19,.36]],w);
  h.section([[-4.95,.019,.016,-.036],[-4.45,.11,.095,-.02]],r);
  for(let s of [-1,1]){
    h.face([[s*.06,.267,-3.40],[s*.16,.54,-2.40],[s*.22,.704,-1.72],[s*.116,.574,-2.36]],'8fe9ff',.36);
    h.face([[s*.206,.161,-3.55],[s*.47,.204,-2.09],[s*.62,.18,-.58],[s*.641,.05,-.58],[s*.451,.131,-2.08]],r);
    h.face([[s*.634,.207,-.70],[s*.40,.310,-2.42],[s*.371,.341,-2.38],[s*.554,.349,-.67]],w);
    h.plate([[s*.30,-2.2],[s*1.46,-.79],[s*1.34,-.42],[s*.38,-.69]],.045,.13,w,b);
    h.panel([[s*.953,-1.18],[s*1.45,-.78],[s*1.34,-.427],[s*1.141,-.55]],.09,b);
    h.box(s*.33,.13,-2.63,.065,.059,.34,led,.1,1);
  }
  h.build(cockpit,mat);
  h=new Hull();
  h.box(0,.04,0,.45,.61,.48,shadow);
  h.section([[-.48,.20,.20,.30],[-.22,.392,.33,.4],[.21,.342,.31,.40],[.343,.19,.197,.36]],w);
  h.box(0,.41,-.391,.62,.169,.16,ink,.32).box(0,.421,-.484,.52,.068,.038,led,.19,1);
  h.section([[-.565,.09,.145,.175],[-.33,.20,.12,.20]],r);
  h.box(0,.716,-.01,.15,.1,.4,b).box(0,.70,-.25,.13,.098,.12,led,.1,1);
  h.box(0,.39,.333,.35,.14,.05,ink).box(0,.417,.369,.24,.057,.03,led,.1,1);
  for(let s of [-1,1]){
    h.box(s*.37,.351,.015,.138,.31,.39,g);
    h.box(s*.40,.36,.073,.093,.266,.231,b).box(s*.405,.36,.216,.076,.087,.085,led,.13,1);
    h.section([[-.48,.062,.07,.262,s*.261],[-.22,.10,.18,.247,s*.297],[.14,.067,.16,.271,s*.31]],g);
    h.box(s*.207,.104,.28,.105,.19,.11,ink);
    h.fin([[.41,-.31,0],[.60,-.31,s*.11],[1.20,-.15,s*.37],[1.19,-.055,s*.39],[.49,-.02,s*.03]],s*.24,.066,w,g);
    h.fin([[1.01,-.20,s*.291],[1.29,-.122,s*.413],[1.27,-.03,s*.414],[.998,-.078,s*.302]],s*.24,.068,r,r);
  }
  h.build(neck,mat);
  for(const s of [-1,1]){
    let wing=node(body,s*1.08,.19,.072), tail=node(wing,s*.40,.22,1.58);
    const P=a=>a.map(([x,z,y=0])=>[s*x,z,y]);
    h=new Hull();
    if(light){
      // Narrow swept-forward blades with a cut-out trailing notch.
      h.plate(P([[0,-.9],[.83,-.92],[4.33,-2.25],[3.88,-1.40],[1.83,.72],[.71,1.42],[0,1.12]]),.052,.132,w,b);
      h.panel(P([[.11,-.79],[1.10,-.89],[4.28,-2.20],[3.86,-1.47],[1.35,-.40]]),.102,r);
      h.panel(P([[.12,-.51],[1,-.52],[3.64,-1.42],[1.47,.57],[.16,1.03]]),.114,g);
      h.panel(P([[.12,-.39],[.82,-.32],[1.85,-.66],[1.16,.32],[.16,.74]]),.125,b);
      h.box(s*3.22,.094,-1.41,.646,.075,.172,led,.17,1);
      h.section([[.02,.15,.16,-.156,s*1.22],[.89,.201,.205,-.156,s*1.22],[1.56,.157,.17,-.14,s*1.22]],ink);
      h.tube(s*1.22,-.132,1.56,.139,.143,.066,led,9,1);
    }else if(heavy){
      // Rectangular assault wings, two armored missile cassettes, vents and rails.
      h.plate(P([[0,-1.34],[3.35,-1.10],[4.02,-.21],[4.02,1.54],[3.50,1.84],[.20,2.10],[0,1.7]]),.17,.42,w,b);
      h.panel(P([[.24,-1.21],[3.19,-.99],[3.68,-.21],[3.61,.27],[.35,.15]]),.224,g);
      h.panel(P([[.16,.45],[3.89,.59],[3.92,1.53],[3.51,1.77],[.37,1.95]]),.225,b);
      h.panel(P([[3.42,-.62],[3.83,-.13],[3.85,1.51],[3.53,1.66]]),.238,r);
      for(const x of [1.49,2.66]){
        h.section([[-1.49,.38,.32,-.212,s*x],[-.88,.57,.40,-.231,s*x],[1.15,.56,.40,-.231,s*x],[1.57,.37,.28,-.21,s*x]],[g,w,w,b,ink,b,w,g]);
        h.box(s*x,-.198,-1.457,.68,.47,.105,ink,.12);
        for(const y of [-.33,-.11])for(const k of [-.20,0,.20])
          h.tube(s*(x+k),y,-1.532,.069,.083,.045,led,7,1);
        for(let i=0;i<4;i++)h.box(s*x,.35,.35+i*.273,.76,.084,.13,i%2?w:steel);
      }
      h.box(s*3.93,.141,.92,.130,.111,.54,led,.2,1);
    }else{
    const wingShape=P([[.02,-1.35],[.6,-1.18],[4.41,1.05],[4.57,1.68],[2.49,1.48],[1.17,1.85],[.02,2.00]]);
    h.plate(wingShape,.055,.201,w,ink,.12);
    h.panel(P([[.14,-1.22],[.61,-1.12],[1.86,-.362],[1.32,.955],[.13,1.52]]),.096,g);
    h.panel(P([[.11,-1.1],[.64,-.963],[1.45,-.46],[.84,.995],[.11,1.27]]),.107,b);
    h.panel(P([[.03,-1.05],[.465,-.75],[.70,.24],[.194,.122]]),.119,w);
    h.panel(P([[.71,-.92],[1.64,-.40],[1.54,-.25],[.85,-.67]]),.111,r);
    h.panel(P([[1.66,-.346],[4.41,1.08],[4.50,1.27],[2.65,.46]]),.107,w);
    h.panel(P([[1.38,1.16],[4.55,1.38],[4.54,1.69],[2.5,1.49],[1.137,1.863]]),.101,b);
    h.panel(P([[1.68,1.236],[4.54,1.469],[4.56,1.68],[2.49,1.49],[1.341,1.77]]),.113,r);
    h.panel(P([[3.70,.654],[4.421,1.056],[4.55,1.585],[4.017,1.53]]),.12,r);
    h.panel(P([[2.18,-.206],[2.24,-.176],[2.54,1.241],[2.51,1.248]]),.123,panel);
    h.panel(P([[3.42,.489],[3.451,.517],[3.68,1.354],[3.646,1.352]]),.123,panel);
    h.panel(P([[2.23,.758],[2.982,.792],[3.24,1.005],[2.31,.977]]),.132,g);
    starMark(h,s,2.88,.749,.152,b);
    for(let i=0;i<3;i++)h.panel(P([[1.55+i*.136,.29],[1.68+i*.136,.38],[1.663+i*.136,.436],[1.52+i*.136,.349]]),.14,ink);
    h.box(s*4.395,.05,1.383,.112,.103,.62,r).box(s*4.412,.127,1.425,.078,.04,.157,led,.1,1);
    for(let i=0;i<2;i++){
      const x=s*(1.72+i*.69);
      h.box(x,-.183,.65+i*.30,.19,.24,1.06,b);
      h.tube(x,-.308,.59+i*.315,.118,.118,1.45,g,7).tube(x,-.308,-.278+i*.315,.021,.12,.311,r,7).tube(x,-.308,1.306+i*.315,.132,.108,.218,ink,7);
    }
    }
    h.build(wing,mat);
    const tip=node(wing,s*(light?4.23:heavy?3.94:4.395),heavy?.168:.103,light?-2.16:heavy?1.51:1.35);wingtips.push(tip);
    h=new Hull();
    h.fin([[.02,-.78],[.32,-.38],[1.57,.85],[1.73,1.30],[1.58,1.48],[.01,.96]],0,.154,b,ink);
    h.fin([[.22,-.28],[1.49,.93],[1.41,1.22],[.22,.785]],0,.176,g,g);
    h.fin([[.338,-.039],[1.43,1.018],[1.369,1.087],[.38,.611]],0,.188,b,b);
    h.fin([[1.47,.75],[1.776,1.08],[1.81,1.49],[1.53,1.46]],0,.193,r,r);
    h.fin([[.86,.445],[.944,.551],[.946,.76],[.86,.667]],0,.197,w,w);
    h.build(tail,mat);
    const hip=node(body),shin=node(hip,0,0,1.34),ankle=node(shin,0,0,1.65);
    h=new Hull();
    h.section([[-1.25,.225,.18,.05],[-.68,.53,.365,.07],[.13,.49,.38,.095],[1.32,.383,.32,.015]],[w,g,b,b,ink,b,g,w]);
    h.section([[-1.313,.383,.229,.043],[-1.232,.418,.27,.052],[-.502,.46,.34,.092]],b);
    h.section([[-1.345,.286,.152,.043],[-1.288,.325,.192,.045]],shadow);
    for(let i=0;i<3;i++)h.box((i-1)*.15,.044,-1.349,.047,.289,.033,g);
    h.section([[-.74,.366,.187,.249],[.16,.391,.175,.28],[.883,.321,.103,.272]],w);
    h.section([[.87,.394,.282,.011],[1.464,.321,.269,.012]],ink);
    h.box(0,.27,1.18,.402,.13,.29,g);
    h.section([[-.113,.318,.121,-.239],[.344,.36,.167,-.272],[.927,.284,.125,-.231]],[g,steel,w,g,w,g,b,g]);
    h.box(0,-.354,.643,.258,.072,.361,b).box(0,-.39,.743,.181,.046,.076,led,.1,1);
    h.build(hip,mat);
    h=new Hull();
    h.section([[-.23,.291,.30,.015],[.12,.483,.39,.03],[.77,.463,.405,.012],[1.49,.386,.36,.01]],[w,g,panel,b,b,panel,g,w]);
    h.section([[-.28,.20,.17,.293],[.147,.38,.218,.319],[.932,.293,.132,.37],[1.48,.207,.06,.378]],w);
    h.section([[.157,.23,.063,.536],[.557,.201,.055,.478]],r);
    h.section([[.51,.201,.022,.499],[1.123,.13,.023,.429]],b);
    for(let i=0;i<3;i++)h.box(s*.432,.015,.356+i*.192,.069,.28,.113,b);
    h.tube(0,.035,1.447,.449,.429,.324,ink,12);
    h.section([[-.067,.244,.147,-.302],[.224,.367,.176,-.338],[.96,.327,.106,-.34],[1.338,.17,.055,-.32]],[g,g,b,w,w,w,w,g]);
    h.box(0,-.49,.253,.311,.069,.263,b).box(0,-.529,.287,.171,.024,.072,r);
    h.box(s*.43,-.19,.105,.13,.22,.49,w).box(s*.45,-.196,.079,.116,.127,.247,b);
    h.build(shin,mat);
    h=new Hull();
    h.tube(0,.035,0,.447,.491,.30,panel,12).tube(0,.035,.168,.481,.426,.151,shadow,12).tube(0,.035,.26,.398,.384,.055,led,12,1).tube(0,.035,.294,.302,.296,.034,'e6ffff',12,1);
    for(let i=0;i<9;i++){
      const a=TAU*i/9;
      h.box(cos(a)*.459,.035+sin(a)*.459,.068,.070,.092,.163,steel);
    }
    h.build(ankle,mat);
    const emitter=node(ankle,0,.035,.327);nozzles.push(emitter);
    const foot=node(ankle);h=new Hull();h.section([[-.20,.326,.25,0],[.29,.362,.31,0],[.61,.334,.42,.23]],b);
    h.section([[.287,.344,.26,.142],[.54,.319,.446,.332]],w).box(0,.787,.432,.627,.291,.224,r).build(foot,mat);
    const shoulder=node(body),elbow=node(shoulder,0,0,.976);
    h=new Hull();
    h.section([[-.607,.204,.26,.035],[-.139,.469,.332,.054],[.49,.427,.347,.03],[.87,.307,.248,0]],[w,g,b,b,ink,b,w,w]);
    h.section([[-.285,.398,.166,.318],[.152,.44,.179,.30],[.689,.33,.128,.211]],w);
    h.section([[.191,.439,.125,.319],[.320,.42,.124,.31]],r);
    h.box(0,0,.875,.51,.51,.509,ink);
    h.section([[-.341,.32,.131,-.184],[-.013,.524,.213,-.237],[.37,.461,.175,-.229],[.622,.322,.122,-.165]],[g,b,b,g,w,w,g,b]);
    h.box(s*.363,-.143,.006,.351,.517,.511,w).box(s*.49,-.173,.178,.107,.362,.167,r);
    h.box(s*.517,.018,.362,.12,.174,.353,b).box(s*.53,.041,.413,.13,.085,.108,led,.1,1);
    if(light){
      h.fin([[.21,-.56],[.76,-.38],[1.00,.11],[.55,.63],[.18,.45]],s*.27,.12,r,w);
      h.fin([[.34,-.23],[.79,-.16],[.56,.24],[.29,.40]],s*.34,.08,g,b);
    }
    if(heavy){
      h.section([[-.69,.34,.23,.27],[-.39,.62,.37,.29],[.56,.67,.34,.29],[.96,.39,.23,.25]],[r,w,g,b,b,g,w,r]);
      h.box(0,.655,.16,.84,.118,.62,ink);
      for(let i=0;i<4;i++)h.box(0,.73,-.081+i*.126,.69,.041,.055,i%2?g:led,.1,.2);
    }
    h.build(shoulder,mat);
    h=new Hull();
    h.section([[-.112,.227,.213,0],[.21,.332,.302,.01],[.917,.256,.241,0]],[w,g,b,ink,shadow,b,g,w]);
    h.box(0,0,1.059,.411,.427,.4,ink).box(0,.282,.44,.193,.092,.392,b);
    if(s===1){
      h.section([[-1.4,.086,.098,.376],[-.59,.182,.19,.376],[.79,.233,.24,.392],[1.64,.156,.17,.362]],ink);
      h.tube(0,.37,-1.56,.106,.105,.615,shadow,8).tube(0,.37,-1.906,.128,.119,.178,panel,8);
      h.box(0,.599,.445,.132,.051,.55,led,.1,1);
    }else h.box(0,.26,.517,.448,.287,.981,b).box(0,.414,.59,.241,.047,.652,r);
    h.section([[.082,.265,.081,-.211],[.444,.304,.107,-.213],[.935,.219,.082,-.178]],w);
    h.box(0,-.291,.578,.211,.067,.375,b).box(0,-.314,.653,.161,.028,.099,led,.12,1);
    h.build(elbow,mat);
    const hand=node(elbow,0,.33,-1.98);handles.push(hand);
    parts.push({s,wing,tail,hip,shin,ankle,foot,shoulder,elbow});
  }
  const vents=[node(body,-.386,.11,2.98),node(body,.386,.11,2.98)];
  function transform(a,bend=0,attack=0){
    const m=ease(clamp(a-1)), v=ease(clamp(a)), k=.5*v+.5*m;
    body.rotation.x=lerp(0,-.16,m);
    cockpit.rotation.x=-.093*v-1.26*m;cockpit.position.y=.13+.417*m;cockpit.position.z=-.72+.16*m;
    cockpit.scale.set((1-.18*m)*(light?.78:heavy?1.21:1),(1-.16*m)*(light?.86:heavy?1.13:1),(1-.11*v-.528*m)*(light?1.18:heavy?.84:1));
    neck.position.set(0,.037+.898*m,-.173-.16*m);
    neck.scale.setScalar(.105+.965*m);
    for(let {s,wing,tail,hip,shin,ankle,foot,shoulder,elbow} of parts){
      wing.position.set(s*(1.083-.172*m),.19+.749*m,.072+.45*m);
      wing.rotation.order='YXZ';wing.rotation.y=-s*(.024+.027*v+.453*m);
      wing.rotation.z=s*(-.016+.068*v-.766*m);wing.rotation.x=.103*m;
      wing.scale.setScalar(1-.21*m);tail.rotation.z=-s*(.352-.128*v-.26*m);
      tail.scale.set(light?.72:heavy?1.16:1,light?1.24:heavy?.72:1,light?1.11:1);
      hip.position.set(s*(1.057-.226*m),-.064-.309*v-.364*m,.088-.067*v+.10*m);
      hip.rotation.order='YXZ';hip.rotation.y=s*(.035+.309*v-.279*m);
      hip.rotation.x=1.448*v+.443*m+.051*sin(bend*4+s)*v;
      hip.rotation.z=s*(.169*v+.138*m);
      shin.rotation.x=-1.168*v+.536*m;ankle.rotation.x=.321*v-.156*m;
      shin.scale.set(light?.85:heavy?1.23:1,light?.85:heavy?1.13:1,1);
      foot.scale.setScalar(.06+.817*v+.188*m);foot.position.y=.03+.26*v;
      shoulder.position.set(s*(1.687+.192*v-.326*m),-.244+.337*v+.452*m,-.282-.264*v+.27*m);
      shoulder.rotation.order='ZXY';
      shoulder.rotation.x=.089+1.533*v-.192*m-(s<0?attack*.834:.714*v);
      shoulder.rotation.z=s*(.03+.28*v+.112*m);shoulder.rotation.y=s*(.09+.078*v-.144*m);
      elbow.rotation.x=.074+.794*v-.149*m+(s<0?attack*1.55:.672*v);
    }
  }
  transform(0);
  return {id,root,body,mat,scheme,nozzles,wingtips,vents,handles,transform,parts};
}
// Cross-section geometry for the opposing 'Lattice' drones.
export function buildDrone(type=0,mat=standard){
  const root=node(), h=new Hull(), shell=type===1?'b05663':type===2?'5b648a':'435479', trim=type===1?'ffd445':'ff3b60', engine='ff593e';
  h.section([[-2.55,.04,.05,.0],[-.673,.48,.34,0],[.38,.533,.411,-.018],[1.4,.266,.203,0]],[shell,steel,ink,shadow,shadow,ink,steel,shell]);
  h.section([[-2.05,.052,.159,.034],[-.76,.28,.282,.175],[.30,.29,.144,.326]],[trim,ink,shadow,shadow,ink,ink,ink,'d29b9c']);
  h.box(0,.379,.436,.414,.147,.496,ink).box(0,.464,.436,.144,.043,.429,trim,.25,1);
  h.tube(0,.017,1.36,.308,.27,.381,ink,8).tube(0,.017,1.574,.232,.245,.057,engine,8,1);
  h.box(0,.057,-1.63,.574,.147,.111,trim,.1,1);
  for(let s of [-1,1]){
    const P=a=>a.map(([x,z,y=0])=>[s*x,z,y]);
    h.plate(P([[.13,-1.24],[1.35,-.507],[1.98,-.676],[2.69,.965],[2.34,.887],[1.338,.606],[.23,.981]]),.039,.226,shell,shadow);
    h.panel(P([[.424,-1.018],[1.018,-.68],[1.707,.617],[1.451,.692]]),.083,trim);
    h.panel(P([[1.49,-.466],[1.93,-.584],[2.483,.79],[2.225,.62]]),.084,ink);
    h.panel(P([[1.857,-.598],[1.984,-.666],[2.69,.96],[2.345,.847]]),.09,trim);
    h.section([[-1.176,.10,.083,.072,s*.87],[-.19,.227,.232,.105,s*.84],[1.321,.168,.134,.091,s*.77]],ink);
    h.fin([[.194,.047],[.864,1.24,s*.28],[.811,1.493,s*.274],[.117,1.063]],s*.719,.121,shell,ink);
    h.fin([[.67,.891,s*.21],[.864,1.24,s*.28],[.811,1.493,s*.274],[.703,1.352,s*.224]],s*.719,.134,trim,trim);
    h.tube(s*.769,.117,1.366,.141,.128,.14,engine,7,1);
    if(type!==0){
      h.section([[-1.973,.164,.23,-.221,s*1.24],[-1.064,.413,.435,-.107,s*1.281],[.842,.331,.31,-.134,s*1.25],[1.16,.19,.17,-.158,s*1.171]],shell);
      h.box(s*1.23,-.126,-1.99,.29,.123,.119,trim,.2,1);
      h.tube(s*1.251,.018,-1.65,.121,.163,.921,ink,7);
    }
  }
  h.build(root,mat);
  return root;
}
export function buildCarrier(){
  const root=node(), tower=node(root), h=new Hull();
  h.section([[-17,1.3,1.1,1],[-9,7,3.25,.7],[-1,10,5,.27],[5.6,9.4,4.5,.31],[11.65,5.56,2.8,-.37],[14.9,3.1,1.81,-.41]],[panel,'425980',indigo,'1b2843',shadow,ink,indigo,'40597b']);
  h.section([[-10,3.3,2.7,-2.5],[2,6.2,4.33,-2.04],[7,4.4,3.3,-2.74],[11.9,2.2,1.61,-2.95]],ink);
  h.section([[-6,5.5,1.34,4.01],[1,7.01,1.63,4.1],[7,5.07,.86,4.02],[10.4,2.35,.43,3.1]],panel);
  h.section([[-7,2.5,1.44,5.2],[-2,4.1,1.95,5.47],[5,2.74,1.1,5.1]],indigo);
  h.box(0,7,-1.5,5.9,2.21,4.7,ink).box(0,8.48,-1.5,6.6,1.09,4.3,panel);
  h.box(0,7.97,.751,5.4,.32,.27,amber,.02,1);
  h.box(0,9,-1.8,3.7,1.43,3.01,indigo).box(0,10.87,-2,.72,3.69,.99,panel);
  h.box(0,12.63,-2,.26,2.87,.34,steel).box(0,10.63,-2,5.2,.33,.36,steel);
  for(let i=0;i<7;i++) h.box(0,2.267-i*.3,12.96+i*.178,6.928,.13,.13,ink);
  h.tube(0,-.44,14.01,3.58,3.9,2.35,shadow,12).tube(0,-.44,15.33,3.64,3.44,.533,panel,12).tube(0,-.44,15.61,3.08,2.98,.374,ink,12);
  let hardpoints=[];
  for(let s of [-1,1]){
    const P=a=>a.map(([x,z,y=0])=>[s*x,z,y]);
    h.plate(P([[3,-9],[18,-13],[33,-9],[43,-12],[40,-1],[28,8],[4,6]]),.4,3.8,'3d537c',ink,.38);
    h.plate(P([[5,-5],[25,-8],[38,-7],[35,2],[17,7],[4,9]]),1.1,1.22,panel,indigo,.45);
    h.panel(P([[27,-5],[39,-8],[33,1],[26,4]]),1.16,ink);
    h.panel(P([[27,2.5],[34.35,-5.12],[37,-5.68],[31.58,2.46]]),1.173,'b44156');
    h.section([[-16,1.65,1.48,-1,s*17],[-6,4.84,3.69,-.12,s*17.5],[5.4,4.8,3.83,-.34,s*16.31],[13.73,2.53,2.19,-1.1,s*16.02],[17.42,1.13,.98,-.96,s*15.67]],[panel,'4c6688',indigo,ink,shadow,ink,indigo,panel]);
    h.section([[-6,3.66,1.22,3,s*17.41],[2,3.21,1.47,3.15,s*16.751],[7.1,2.86,.78,2.43,s*16.29]],indigo);
    h.section([[-12,1.51,.918,1,s*28],[-1,2.73,2.37,-.359,s*27.34],[6,2.514,2.44,-.959,s*27.15],[10.31,1.57,1.33,-.837,s*26.83]],[steel,'425778',indigo,ink,ink,indigo,panel,steel]);
    h.section([[-12,.48,1.61,-2,s*33],[-4,1.83,2.11,-1.22,s*34.7],[2,1.43,1.03,-1,s*34.68]],indigo);
    h.fin([[1.14,-4],[9.14,-12,s*3],[8.61,-7.31,s*3],[1.26,2]],s*26,1.4,indigo,panel);
    h.fin([[7.57,-10,s*2.41],[9.16,-12,s*3],[8.61,-7.31,s*3],[6.72,-5,s*2.19]],s*26,1.46,'c13c50','db5f61');
    for(let j=0;j<5;j++){
      h.box(s*(7+j*.83),1.29,7.34-j*.45,.631,.231,.74,amber,.13,1);
      h.box(s*(23.45+j*.62),-.861,7.63-j*.37,.281,.182,.561,amber,.1,1);
      h.box(s*(13.93+j*.96),2.656,7.13,.69,.79,1.53,ink);
      h.box(s*(14.1+j*.96),2.817,7.94,.48,.16,.28,'ff784b',.1,1);
      h.box(s*(30.44+j*.9),.262,4.87-j*.68,.71,.507,.53,indigo);
    }
    for(let j=0;j<4;j++){
      h.box(s*(7+j*.51),-1.12,9.25-j*.63,.34,.24,.26,amber,.12,1);
      h.box(s*(15+j*.629),-.8,17.101,.32,.19,.91,'ff3b54',.1,1);
    }
    h.box(s*2.117,9.87,-2.5,.33,4.347,.46,steel).box(s*2.117,12.116,-2.45,.35,.67,.46,'ff3b60',.1,1);
    h.box(s*5.01,5,4.932,1.2,2.443,1.15,ink).box(s*5.01,6.58,4.932,.49,1.11,.5,steel);
    h.box(s*16.16,-1.14,16.993,2.662,.522,1.481,ink);
    h.tube(s*27,-.78,10.37,1.327,1.464,1.13,ink,10).tube(s*27,-.78,11.01,1.124,1.041,.262,'da335d',10,.66);
    h.tube(s*8.45,-.26,9.33,1.8,1.67,3.319,shadow,8).tube(s*8.45,-.26,11.295,1.231,1.118,1.489,panel,8);
    h.box(s*11.22,1.57,5.35,1.9,1.79,2.85,ink);
    // Layered flight decks, bridge ribs, running lights and hull markings.
    for(let j=0;j<6;j++){
      const x=29.5+j*1.76,z=7.62-j*1.32;
      h.box(s*x,-.88,z,1.56,2.78,1.61,j%2?indigo:ink);
      h.box(s*x,-.37,z+.82,1.36,.113,.136,j%3===0?red:amber,.1,.93);
      h.box(s*x,-1.64,z+.83,1.26,.402,.167,panel);
      h.box(s*(13.06+j*1.16),-.984,13.76-j*.12,.98,.31,.35,panel);
      h.box(s*(2.89+j*.587),1.1+j*.16,12.6-j*.289,.39,.59,.54,indigo);
    }
    h.box(s*5.4,4.45,5.64,2.22,.823,.904,ink).box(s*5.4,4.494,6.098,1.61,.176,.11,amber,.16,.92);
    h.box(s*22.6,1.252,6.09,2.6,.266,2.82,steel).box(s*22.6,1.364,6.18,.44,.125,2.74,'cf4766');
    h.box(s*16.01,1.316,11.71,1.417,.41,3.92,ink);
    for(let j=0;j<5;j++)h.box(s*16.01,1.55,10.33+j*.737,1.16,.171,.452,panel);
    for(let i=0;i<2;i++){
      let mount=node(root,s*(i?25.84:11.32),i?1.76:3.807,i?7.719:6.401);
      let arm=new Hull();arm.box(0,0,0,4.9,2.44,5.161,indigo).box(0,.69,.344,4.084,1.868,4.24,panel);
      for(let j of [-1,1])arm.tube(j*1.09,.65,3.17,.428,.372,6.62,ink,7).tube(j*1.09,.65,6.56,.497,.438,.821,steel,7);
      arm.tube(0,1.44,2.304,1.49,1.397,1.82,ink,8).tube(0,1.44,3.228,1.116,1.232,.49,'ff1752',8,1);
      arm.box(0,1.53,3.51,1.177,.463,.164,'ffeca1',.04,1);
      arm.build(mount,makePaint()); hardpoints.push(mount);
    }
  }
  h.build(tower,standard);
  const core=node(root,0,-.44,15.86);
  const ring=new Hull();ring.tube(0,0,0,2.92,2.89,.45,'7d385f',12,1).tube(0,0,.26,2.27,2.22,.23,'fe3158',12,1);
  ring.tube(0,0,.424,1.55,1.36,.23,'ffdc93',8,1);
  for(let i=0;i<10;i++){const a=i*TAU/10;ring.box(cos(a)*2.598,sin(a)*2.598,.407,.53,.548,.36,ink);}
  ring.build(core,makePaint());
  return {root,tower,core,hardpoints};
}
export function buildCity(){
  const root=node(),h=new Hull();let seed=21676;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  // Tiered, winged arcology on a hexagonal levitation spine.
  const perimeter=(x,z,r,y=0,n=10)=>Array.from({length:n},(_,i)=>[x+cos(TAU*i/n)*r,y,z+sin(TAU*i/n)*r]);
  const deck=(r,R,y,d,c)=>h.rings([perimeter(0,0,r,y),perimeter(0,0,R,y+d)],c);
  deck(6,13,-9,4,ink);deck(13,16,-5,2,indigo);deck(16,17,-3,.56,blue);deck(17,20,-2.44,2.77,panel);deck(20,18.5,.33,.57,steel);deck(15.66,14.9,.91,1.1,ink);
  deck(14.87,14.67,2.01,.73,panel);deck(5.44,4.54,2.74,3.17,gray);
  for(let i=0;i<10;i++){
    const a=TAU*(i+.5)/10,dx=cos(a),dz=sin(a),P=(r,w)=>[dx*r-dz*w,dz*r+dx*w];
    h.plate([P(13.7,-4.22),P(18.7,-4.4),P(20.46,-3.4),P(20.46,3.4),P(18.7,4.4),P(13.7,4.22)],1.72,3.23,i%2?steel:gray,indigo);
    h.plate([P(15.36,-.49),P(20.44,-.49),P(20.44,.49),P(15.36,.49)],1.82,.127,i%3?'48698e':'f59554',panel);
    h.plate([P(17.1,-2.6),P(20.12,-2.64),P(20.12,-1.03),P(17.1,-1.06)],1.87,.13,panel,ink);
    h.plate([P(14.85,-2.6),P(18.05,-2.6),P(18.05,2.6),P(14.85,2.6)],-2.36,1.9,indigo,ink);
    h.plate([P(16.8,-2.326),P(18.17,-2.326),P(18.17,2.326),P(16.8,2.326)],-2.79,.39,blue,blue);
    if(i%2) {
      let x=dx*12.41,z=dz*12.41;
      h.box(x,-6.74,z,1.66,7.5,1.56,ink).box(x,-10.45,z,1.18,1.6,1.18,blue,.1,1);
    }
  }
  for(let i=0;i<29;i++){
    const r=3.15+Math.sqrt(rand())*9.31,a=TAU*i*.382,x=cos(a)*r,z=sin(a)*r;
    let H=2.77+(1-r/17)*rand()*14,w=1.28+rand()*1.91,d=1.49+rand()*1.45;
    h.box(x,2.5+H*.5,z,w,H,d,[steel,indigo,gray,panel][i%4]);
    h.box(x,H+2.59,z,w*.74,.53,d*.68,white);
    for(let j of [-1,1]){
      const zz=z+j*(d*.5+.02),xx=x+j*(w*.5+.02);
      for(let k=0;k<4;k++){
        let y=2.5+H*(.28+.168*k),color=k%3===0?'61cce3':'233d6b';
        h.face([[x-w*.344,y,zz],[x+w*.344,y,zz],[x+w*.344,y+.31,zz],[x-w*.344,y+.31,zz]],color,.55);
        h.face([[xx,y,z-d*.344],[xx,y,z+d*.344],[xx,y+.31,z+d*.344],[xx,y+.31,z-d*.344]],color,.55);
      }
    }
  }
  deck(3,2.25,5.91,10.41,indigo);deck(3.51,3.62,16.32,1.34,steel);deck(3.38,3.11,17.66,.53,blue);
  deck(2.77,1.75,18.19,2.49,white);deck(.76,.18,20.68,6.7,panel);
  h.box(0,27.47,0,.36,.41,.36,red,.12,1);
  h.build(root,makePaint(1.14));return root;
}
