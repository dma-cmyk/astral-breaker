// Cel-shaded special flights. Each variant is a single shared mesh just like
// the original drones, including on the game's CPU fallback.
import {Hull,node} from './airframe.js?v=aces1';
const ink='101227',dark='222443',slate='445074',bone='e4d9ff',white='ffffff';
const {cos,sin,PI}=Math;
const prism=(z,r,x=0,y=0,n=6)=>Array.from({length:n},(_,i)=>[x+r*cos(i*PI*2/n),y+r*sin(i*PI*2/n),z]);
function mirror(h,fn){
  for(const s of [-1,1])fn(s,a=>a.map(([x,...p])=>[s*x,...p]));
}
function fin(h,pts,col,edge=ink){
  h.plate(pts,0,.28,col,edge);
}
function eye(h,x,y,z,r,light){
  h.tube(x,y,z,r,.78*r,.42*r,dark,8).tube(x,y,z-.25*r,.65*r,.85*r,.21*r,light,8,1)
   .tube(x,y,z-.37*r,.37*r,.44*r,.077*r,white,6,1);
}
function dart(h){
  const shell='f95a24',light='ffcc45';
  h.section([[-3.8,.04,.06,.07],[-.15,.53,.48],[1.3,.26,.27]],[light,shell,dark,ink,ink,ink,dark,shell]);
  mirror(h,(s,P)=>{
    fin(h,P([[.14,-2.24],[.98,.12],[1.72,2.43],[.43,1.03]]),shell);
    h.panel(P([[.48,-1.06],[1.68,2.29],[1.13,1.51]]),.08,light,1);
    h.fin([[0,-1],[1.33,1.78,s*.25],[.58,1.39],[0,.54]],s*.31,.16,shell);
    h.tube(s*.52,.05,.42,.27,.21,1.88,dark,6);
    h.tube(s*.52,.05,1.38,.21,.24,.1,light,6,1);
  });
  eye(h,0,.29,-1.05,.34,light);
}
function guard(h){
  const col='277aa9',light='5ef9ff';
  h.section([[-1.83,.76,.66],[-.36,1.54,.98],[1.5,1.09,.65]],[slate,dark,col,dark,ink,dark,col,slate]);
  mirror(h,(s,P)=>{
    fin(h,P([[.71,-1.23],[2.84,-.91],[3.43,.91],[1.31,1.5]]),slate);
    h.section([[-1.38,.45,.84,.24,s*2.23],[-.63,.97,1.36,.13,s*2.18],[.03,.71,1.2,.22,s*2.12]],col);
    h.box(s*2.29,.15,-1.06,.58,1.69,.86,dark).box(s*2.29,.17,-1.55,.18,1.18,.16,light,.12,1);
    h.box(s*1.3,.37,.63,.81,.59,2.6,dark);
    h.box(s*1.3,.39,1.92,.55,.31,.19,light,.11,1);
  });
  eye(h,0,0,-1.86,.75,light);
}
function phase(h){
  const shell='a16cff',light='f2adff';
  h.section([[-1.93,.12,.21],[-.21,.43,.49],[1.33,.25,.24]],[shell,dark,ink,ink,dark,ink,dark,shell]);
  mirror(h,(s,P)=>{
    for(const n of [-1,1]){
      const pts=P([[.16,-.57,0],[1.83,-1.29,n*1.16],[2.57,-.09,n*1.89],[1.23,1.08,n*.8],[.2,.86,0]]);
      fin(h,pts,n>0?shell:'553993');
      h.panel(P([[.46,-.44,n*.25],[1.77,-.91,n*1.16],[2.39,-.13,n*1.85],[1.33,-.34,n*1.0]]),.12,light,1);
    }
    h.fin([[0,-.81],[1.41,.27,s*.29],[.13,1.88]],s*.48,.23,dark);
  });
  eye(h,0,0,-1.37,.42,light);
}
function cinder(h){
  const shell='cc3850',gold='ffb928';
  h.rings([prism(-1.09,.88),prism(-.16,1.32),prism(1.1,.77)],[dark,slate,ink]);
  for(let i=0;i<6;i++){
    const a=PI*i/3,b=a+PI/6;
    const q=(k,r,z)=>[cos(k)*r,sin(k)*r,z];
    h.face([q(a,1.31,-.24),q(b,2.24,.08),q(a+PI/3,1.31,-.24),q(b,1.06,-1.13)],shell);
    h.face([q(b,2.24,.08),q(a+PI/3,1.31,-.24),q(b,.8,1.32)],ink);
    h.face([q(b-.26,1.15,-1.07),q(b,1.96,-.37),q(b+.26,1.15,-1.07)],gold,1);
  }
  eye(h,0,0,-1.12,1.03,gold);
}
// An uneven deep-sea silhouette: plated rays, a diagonal dorsal tower,
// triangular mouth and twin banks of four extending whip sockets.
function vesper(h){
  const shell='654088',rose='ea3695',aqua='5affed',edge='9a74c4';
  h.section([[-4.61,1.1,.81,-.26],[-2.94,3.12,1.86],[-.17,4.04,2.6,.29],[3.53,3.21,1.97,.18],[6.66,1.49,.84]],
    [edge,shell,dark,ink,ink,dark,shell,edge]);
  h.section([[-4.12,1.51,.18,-1.25],[-1.18,3.12,.57,-1.8],[3.4,2.66,.63,-1.76]],'2e184c');
  h.box(.07,1.7,1.13,3.74,1.31,4.53,slate);
  h.fin([[1.48,-2.1],[5.84,1.93,1.44],[6.03,3.56,1.53],[2.1,2.91,.63],[.86,6.72]],-.7,.87,shell);
  h.fin([[2.62,-.44,.37],[5.79,1.97,1.43],[5.32,2.77,1.27],[3.51,1.22,.59]],-.7,.96,aqua);
  h.fin([[1.21,-.54],[3.86,1.76,-.8],[2.41,3.11,-.49],[1.24,5.36]],.82,.44,dark);
  h.tube(0,0,5.6,1.66,1.24,3.7,dark,8);
  h.tube(0,0,7.53,1.31,1.32,.16,aqua,8,1);
  mirror(h,(s,P)=>{
    const length=s<0?1:.85;
    const finP=P([[1.97,-3.1,.35],[5.91,-2.32,1.39],[10.13,-4.4,1.47],[13.74*length,-2.7,2.38],
      [10.78,2.81,1.31],[6.48,4.8,.32],[2.71,3.35,1.1]]);
    h.plate(finP,0,1.23,shell,ink,.32);
    h.plate(P([[2.11,-2.3,1.32],[5.69,-2.17,2.07],[8.81,-1.76,2.07],[6.8,3.37,1.13],[2.16,2.42,1.73]]),0,.68,'372950',dark);
    h.panel(P([[3.81,-1.8,2.01],[5.78,-1.92,2.14],[7.78,-1.64,2.17],[6.9,-1.11,2.1]]),0,rose,1);
    h.panel(P([[7.44,-2.69,1.51],[10.08,-4.1,1.61],[13.3*length,-2.67,2.46],[11.34*length,-2.22,2.24]]),0,edge);
    h.panel(P([[9.44,-3.43,1.76],[10.17,-4.04,1.73],[12.97*length,-2.61,2.52],[11.96*length,-2.3,2.33]]),0,aqua,1);
    for(let j=0;j<4;j++){
      const x=s*(2.86+j*2.26),y=-.89+j*.38,z=-2.25-j*.14;
      h.section([[z-.73,.62,.55,y,x],[z+.39,1.09,.89,y+.21,x],[1.9,.75,.64,y+.28,x]],j%2?slate:dark);
      eye(h,x,y,z-.82,.51,rose);
      h.box(x,y+1.22,.47,.57,.14,2.27,edge);
    }
    h.fin([[-.46,-5.98],[1.11,-2.68],[1.62,-.41],[.13,.96],[-1.74,-2.98]],s*1.85,.67,slate);
    h.fin([[-.29,-5.85],[.53,-3.94],[.16,-3.13],[-.57,-5.13]],s*1.86,.71,rose);
  });
  eye(h,0,-.15,-4.59,1.29,rose);
  h.box(0,-.16,-5.13,.27,1.53,.22,'fff0b1',.25,1);
}
// A swept long-wing crescent, a twin tower and a split jade sight. These
// are separate hulls, not recolours of the escort or player meshes.
function wraith(h){
  const enamel='6d38b0',light='ff9dff';
  h.section([[-3.77,.12,.15],[-2.07,.74,.61],[-.4,1.04,.76],[1.8,.48,.35]],[bone,enamel,dark,ink,dark,ink,enamel,bone]);
  mirror(h,(s,P)=>{
    h.plate(P([[.36,-1.61,.2],[2.91,-1.36,.57],[4.87,-3.21,2.29],[4.02,-.08,1.23],[1.42,1.93,.11],[.32,1,.07]]),0,.46,enamel,ink);
    h.face([[s*.38,-.21,-1.79],[s*2.96,.19,-1.57],[s*4.87,2.29,-3.22],[s*3.88,.64,-.64],[s*2.42,-.53,.11]],'45216d');
    h.face([[s*.62,-.11,-1.86],[s*2.91,.38,-1.71],[s*4.85,2.28,-3.24],[s*3.15,.66,-1.58],[s*.38,.7,-1.4]],light,1);
    h.face([[s*1.04,-.44,-.73],[s*3.86,.26,-1.36],[s*2.84,-1.21,-.58],[s*1.21,-1.61,.18]],enamel);
    h.face([[s*1.04,-.48,-.79],[s*3.86,.26,-1.39],[s*1.82,-1.15,-.51]],'cd81ed',1);
    h.fin([[.3,-.47],[1.9,1.44,s*.74],[1.61,2.25,s*.61],[.03,1.47]],s*.71,.22,bone);
    h.tube(s*1.4,.11,.62,.42,.32,2.72,dark,6);
    eye(h,s*1.4,.11,-.84,.36,light);
  });
  eye(h,0,.2,-2.64,.54,light);
}
function bulwark(h){
  const shell='c54c23',gold='ffbf41',light='fff4a1';
  h.section([[-2.34,1.13,.8],[-.81,2.1,1.21],[2.45,1.74,1.07]],[gold,shell,dark,ink,dark,ink,shell,gold]);
  h.box(0,1.16,.04,2.31,.58,2.76,slate).box(0,1.47,.07,1.05,.34,1.91,dark);
  mirror(h,(s,P)=>{
    const x=s*3.04;
    h.box(s*2.37,.24,.49,2.69,1.23,3.41,dark);
    h.section([[-2.01,.79,1.62,.1,x],[-1.07,1.39,2.24,.23,x],[1.81,.91,1.76,.31,x]],[gold,shell,'803335',dark,ink,dark,shell,gold]);
    h.box(x,.16,-2.09,1.04,2.71,.51,ink);
    for(let i=-1;i<=1;i++)h.box(x,.19+i*.85,-2.39,.63,.51,.11,i===0?light:gold,.27,1);
    for(let i=-1;i<=1;i+=2){
      h.fin([[1.2*i,-1.38],[2.92*i,-.08],[3.1*i,1.76],[1.31*i,1.62]],x+s*.64,.61,shell);
      h.face([[s*2.57,i*1.56,-2.07],[s*3.59,i*1.56,-2.07],[s*4.04,i*2.34,-1.35],[s*2.08,i*2.15,-1.35]],gold);
      h.tube(s*1.57,i*.66,-1.34,.29,.51,2.33,slate,6);
      eye(h,s*1.57,i*.66,-2.58,.28,light);
    }
    h.plate(P([[.52,-2.41,.83],[2.25,-1.14,1.11],[1.44,1.96,1.27],[.65,1.11,1.32]]),0,.3,shell,ink);
  });
  eye(h,0,-.03,-2.37,.88,gold);
  h.box(0,-.03,-2.79,1.24,.22,.17,light,.12,1);
}
function needle(h){
  const shell='1d847b',light='58ffbf';
  h.section([[-4.44,.08,.09],[-2.01,.48,.66],[.7,.91,.91],[3.66,.32,.42]],[bone,shell,dark,ink,dark,ink,shell,bone]);
  for(let i=0;i<4;i++){
    const a=i*PI*.5+PI*.25;
    const q=(r,y,z)=>[cos(a)*r-sin(a)*y,sin(a)*r+cos(a)*y,z];
    h.face([q(.28,.12,-2.42),q(2.37,.64,-.88),q(3.18,.06,1.73),q(1.19,-.31,2.11)],shell);
    h.face([q(.28,.12,-2.42),q(2.87,-.54,-.23),q(3.18,.06,1.73),q(2.37,.64,-.88)],dark);
    h.face([q(2.13,.58,-1.16),q(4.11,1.04,-.34),q(5.13,-.82,-2.14),q(3.07,-.54,-1.42)],bone);
    h.face([q(2.37,.31,-1.31),q(3.64,.05,-.99),q(5.13,-.82,-2.17),q(2.98,-.44,-1.49)],light,1);
    h.face([q(2.78,-.68,-1.06),q(4.01,-1.09,.72),q(3.93,-.91,1.76),q(2.12,.45,.13)],shell);
    const [x,y]=q(2.82,0,0);
    h.tube(x,y,-.96,.21,.49,3.35,dark,6);
    eye(h,x,y,-2.68,.24,light);
  }
  eye(h,0,0,-3.29,.84,light);
  h.tube(0,0,-4.51,.06,.17,2.04,'f6ffed',6,1);
}
export function specialModels(){
  return [dart,guard,phase,cinder,vesper,wraith,bulwark,needle].map(make=>{
    const obj=node(),h=new Hull();make(h);h.build(obj);return obj;
  });
}
