// A chase rig for the AX-17. The play plane is also the plane of the
// projected hazard markers. The model can travel down the camera ray on a
// break, keeping its centre right on that plane's reticle throughout.
import {V,clamp,ease,lerp} from './airframe.js?v=frame1';
const {abs,sin,cos,hypot,PI,min,max,tan,atan,exp}=Math,TAU=2*PI;
export const halfLane=aspect=>clamp(23.5*aspect,15.5,26);
export const top=16,bottom=-14.5;

export function flightInput(g,p,aspect){
  const lim=halfLane(aspect),nx=clamp(p.x-.5,-.5,.5)*2,ny=clamp(.5-p.y,-.5,.5)*2;
  const x=clamp((nx*lim-g.p.x)*.28,-1,1),y=clamp((ny*(ny>0?top:-bottom)-g.p.y)*.35,-1,1);
  return {x,y};
}
export function arcFor(g,x,y,aspect){
  const {x:px,y:py}=g.p;
  const dx=abs(x)>.17,dy=abs(y)>.17;
  const tall=dy&&abs(y)>1.6*abs(x);
  const diagonal=dy&&dx&&!tall&&abs(x)<1.6*abs(y);
  let sx=dx?Math.sign(x):px>0?-1:1;
  let sy=dy?Math.sign(y):py>0?-1:1;
  if(px*sx>halfLane(aspect)-7)sx=-sx;
  if(py*sy>(sy>0?top:-bottom)-6.1)sy=-sy;
  const life=[.81,.73,.63][g.form]*(tall?1.085:1);
  return {sx,sy,tall,diagonal,life,k:0,ox:0,oy:0};
}
export function fly(g,x,y,dt,aspect){
  const f=g.form,p=g.p;
  const lim=halfLane(aspect);
  // Same top speed in a diagonal from keyboard or stick; short taps are
  // precise, but a hard reversal immediately catches the other side.
  const length=max(1,hypot(x,y));
  const speed=[32.8,44.6,33.7][f]*(g.frame?.move||1)*(1+.56*g.boost)*(g.limit?[1.17,1.21,1.13][f]:1);
  const gain=(g.easy?[16.8,25,20]:[13.9,25,17])[f]*(g.frame?.move||1);
  const axis=(v,a)=>lerp(v,a,1-exp(-dt*gain*(a*v<0?1.91:!a?1.36:1)));
  g.vx=axis(g.vx,x*speed/length);g.vy=axis(g.vy,y*speed*.80/length);
  let dx=0,dy=0;g.surge=0;
  const v=g.glide;
  if(v){
    const k=v.k=clamp(1-g.roll/v.life),bell=sin(PI*k),loop=bell*bell;
    const slide=1-(1-k)**3,sweep=sin(TAU*k)*bell;
    let ox,oy;
    if(v.tall){
      // Pull up or dive in a vertical plane, then exit above/below the
      // original line. Keep a lateral hook so a straight beam can be dodged.
      ox=4.2*loop+1.6*ease(k);
      oy=8.8*ease(k)+7.5*sin(TAU*ease(k));
    }else if(v.diagonal){
      ox=10.3*slide+4.9*sweep;oy=8.9*slide-2.2*sweep;
    }else{
      ox=13.4*slide+7.4*sweep;oy=7.8*loop+1.8*ease(k);
    }
    ox*=v.sx;oy*=v.sy;
    dx=ox-v.ox;dy=oy-v.oy;v.ox=ox;v.oy=oy;g.surge=bell;
    if(!g.roll)g.glide=null;
  }
  const steer=1-.64*g.surge;
  p.x=clamp(p.x+dx+dt*g.vx*steer,-lim,lim);
  p.y=clamp(p.y+dy+dt*g.vy*steer,bottom,top);
  // Don't bank in place against a wall or carry stale velocity out of it.
  if(p.x*g.vx>0&&abs(p.x)>=lim)g.vx=0;
  if((p.y===bottom&&g.vy<0)||(p.y===top&&g.vy>0))g.vy=0;
  const s=g.flight||(g.flight={x:0,y:0,rush:0});
  const follow=1-exp(-dt*11.5);
  s.x=lerp(s.x,clamp(g.vx/34,-1,1),follow);
  s.y=lerp(s.y,clamp(g.vy/27,-1,1),follow);
  s.rush=lerp(s.rush,clamp(hypot(g.vx,g.vy)/33),follow);
}

const ray=V();
export function follow(g,cam,ship,act,narrow,quiet){
  const v=g.glide,s=g.flight,p=g.p,aspect=cam.aspect;
  const X=p.x/halfLane(aspect),Y=p.y/(p.y>0?top:-bottom);
  const sx=s?.x||0,sy=s?.y||0,m=quiet?.22:1;
  const bank=(g.surge*2.45*g.sign+sx*4.45)*PI/180*m;
  const rush=(s?.rush||0),inward=max(abs(X),abs(Y));
  const energy=clamp(g.boost*.6+g.surge*.85+rush*.37);
  const lift=clamp(g.morph);
  const offset=(narrow?min(12,(1-aspect)*16):0)
    +3.3*clamp(1-abs(1-aspect)*2.3)+max(0,.46-aspect)*58;
  const sh=quiet?0:g.shake;
  const wide=clamp((aspect-.50)/1.05);
  cam.fov=55+(g.frame?.id==='bastion'?3:0)+min(16,max(0,(1.1-aspect)*30))+inward*3.2+act*4+m*(energy*12+g.surge*2.8);
  const yaw=.81*atan(p.x/64)-.018*sx*m;
  const pitch=-.134-.005*lift-.79*atan(p.y/66)+.021*sy*m;
  cam.rotation.order='YXZ';cam.rotation.set(pitch,yaw,bank);
  // Frame the flight path and the enemy formation together. A side slip
  // has a deliberate screen-space lead, but the camera never rolls over.
  const tx=.5+X*(.171+.069*wide)+sx*.04*m;
  const ty=(narrow?.598:.612)-Y*(Y>0?.202:narrow?.055:.095)-sy*.028*m;
  const lens=tan(cam.fov*PI/360);
  const radius=16.65+lift*1.17+clamp(g.morph-1)*1.39+offset+inward*(narrow?5:1.2)+g.surge*m*1.15;
  ray.set((2*tx-1)*aspect*lens,(1-2*ty)*lens,-1).applyQuaternion(cam.quaternion);
  cam.position.copy(p).addScaledVector(ray,-radius);
  cam.position.x+=sh*(Math.random()-.5);cam.position.y+=sh*(Math.random()-.5);
  const liftLoop=!!v?.tall;
  const phase=v?ease(v.k):0,twist=quiet?0:phase*TAU;
  const swing=v?sin(TAU*v.k)*g.surge*m:0;
  const z=(liftLoop?8.9:6.35)*g.surge**2+g.boost*2.9+1.15*rush;
  ship.position.copy(p).addScaledVector(ray,z*(quiet?.42:1));
  ship.position.y+=.071*sin(6*g.time);
  if(act)ship.position.addScaledVector(g.slashVec,act);
  ship.rotation.order='YXZ';
  ship.rotation.set(.084+.31*sy+.032*sin(3*g.time)-act*.17+(liftLoop?v.sy*twist:v?v.sy*swing*.36:0)+pitch+.134,
    yaw-sx*(g.form===0?.39:.24)+act*1.2-(v?v.sx*swing*.31:0),
    -.78*sx*(quiet?.54:1)*(g.form===0?1:.61)+(liftLoop?v.sx*swing*.46:-twist*g.sign)+act*.46);
  if(s)s.bank=bank;
}
