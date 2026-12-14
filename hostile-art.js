// Cel-shaded special flights. Each variant is a single shared mesh just like
// the original drones, including on the game's CPU fallback.
import {Hull,node} from './airframe.js?v=frame1';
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
export function specialModels(){
  return [dart,guard,phase,cinder,vesper].map(make=>{
    const obj=node(),h=new Hull();make(h);h.build(obj);return obj;
  });
}
