// Both the pilot cut-in and meter use the game clock, just like the other
// HUD elements. There are no UI timers that can keep running while paused.
import {clamp} from './airframe.js?v=frame1';
import {W,H,narrow,unit as U,canTouch,hud as h,reducedMotion as motion} from './view.js?v=frame1';
import {LIMIT_SECONDS} from './battle.js?v=frame1';
const {min,max,round}=Math;
import {findPilot} from './pilot-roster.js?v=frame1';
const font='px Chakra,Arial,"Yu Gothic",sans-serif';
const gold='#ffde75',ink='#1c1730',white='#fff';
import {RELEASE_AT,CUT_SECONDS as CUT} from './overdrive-cue.js?v=frame1';
export const cutting=g=>g.limit>LIMIT_SECONDS-CUT;
export const ignited=g=>g.limit>0&&LIMIT_SECONDS-g.limit>=RELEASE_AT;
export function limitRect(){
  if(canTouch&&narrow){
    // Fourth slot on the transform row. See #touchForms in game.css.
    const w=min(.334*W,166),d=40;
    return {x:W*.5+min(W*.4725,240)-w,y:H-max(H*.07,45)-d,w,d};
  }
  if(canTouch){
    const w=min(max(184,246*U),max(112,.88*W-334)),d=max(40,42*U);
    return {x:(W-w)*.5,y:H-H*.04-45-d,w,d};
  }
  const d=max(34,45*U);
  if(narrow||H<440){
    const w=min(narrow?220:180,W*.47);
    return {x:narrow?(W-w)*.5:W-w-11,y:H-9-54*U-d-6,w,d};
  }
  return {x:W-321*U,y:H-118*U-d,w:296*U,d};
}
function text(str,x,y,size,fill,align='left',italic=false,width){
  h.font=(italic?'italic ':'')+'700 '+max(10,round(size))+font;
  h.textAlign=align;h.textBaseline='middle';h.fillStyle=fill;
  h.fillText(str,x,y,width||W);
}
function poly(points,fill){
  h.fillStyle=fill;h.beginPath();h.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)h.lineTo(points[i],points[i+1]);
  h.closePath();h.fill();
}
function grad(x1,x2,stops){
  const v=h.createLinearGradient(x1,0,x2,0);
  for(const [s,c] of stops)v.addColorStop(s,c);
  return v;
}
export function limitMeter(g){
  if(g.dead||g.clear)return;
  const {x,y,w,d}=limitRect(),ready=g.od>=100,active=g.limit>0;
  const hue=ready?gold:active?'#ffbd56':'#b6caff',p=active?g.limit/LIMIT_SECONDS:g.od*.01;
  const compact=w<169,edge=d*.2,r=d*.13;
  h.save();h.translate(x,y);
  const face=ready?grad(0,w,[[0,'#fff1ab'],[.52,'#ffca49'],[1,'#ff9955']])
    :active?'#281832f5':'#051733e3';
  poly([edge,0,w,0,w,d-edge,w-edge,d,0,d,0,edge],face);
  h.clip();
  h.fillStyle=ready?white:hue;h.fillRect(0,0,w,max(1,d*.035));
  const fg=ready?ink:white,bg=ready?ink:active?gold:'#7295dc';
  const size=min(d*.38,w*(compact?.109:.077));
  const cy=d*.424,kx=d*.52;
  let left=d*.26;
  if(!compact||!canTouch){
    const key=canTouch?'':g.device==='pad'?'LT':'R';
    if(active||!key){
      poly([kx+d*.04,cy-d*.254,kx-d*.147,cy+.026*d,kx-.017*d,cy+.026*d,kx-.067*d,cy+.228*d,kx+d*.163,cy-d*.053,kx+d*.021,cy-d*.053],bg);
    }else{
      const s=d*.27;
      h.lineWidth=max(1,d*.034);h.strokeStyle=bg;
      h.strokeRect(kx-s,cy-s,s*2,s*2);
      text(key,kx,cy+.02*d,d*(key==='LT'?.3:.39),ready?ink:hue,'center');
    }
    left=d*.97;
  }
  const name=active?'OVERDRIVE':compact?(ready?(canTouch?'タップで解除':'解除'):'リミッター'):'リミッター解除';
  const value=active?g.limit.toFixed(1)+'s':ready?(compact?'▶':'READY'):Math.floor(g.od)+'%';
  const countWidth=(compact?ready?.15:active?.30:.27:ready?.258:.218)*w;
  text(name,left,cy,size,active?gold:fg,'left',active,w-left-d*.35-countWidth);
  text(value,w-d*.25,cy,size*1.08,ready?ink:active?white:hue,'right',true,countWidth);
  const gy=d*.765,dw=w-2*edge;
  h.fillStyle=ready?'#4c3149':'#405578';h.fillRect(edge,gy,dw,r);
  h.fillStyle=ready?ink:grad(edge,w-edge,active?[[0,'#ff8f41'],[1,gold]]:[[0,'#7073ef'],[1,'#c0baff']]);
  h.fillRect(edge,gy,p*dw,r);
  h.fillStyle=ready?'#ffcf58':'#031c3b';
  for(let i=1;i<10;i++)h.fillRect(edge+dw*i*.1,gy,1.5*U,r);
  if(ready&&!motion.matches){
    const a=((g.time*.66)%1)*1.8-.4;
    h.fillStyle=grad((a-.18)*w,(a+.18)*w,[[0,'#ffffff00'],[.5,'#ffffff69'],[1,'#ffffff00']]);
    h.fillRect(0,0,w,d);
  }
  h.restore();
}
export function cutIn(g){
  if(!cutting(g))return;
  const age=LIMIT_SECONDS-g.limit;
  const ignition=age>=RELEASE_AT, pulse=ignition&&!motion.matches?Math.exp(-(age-RELEASE_AT)*9):0;
  const entry=clamp(age/.16),out=clamp((CUT-age)/.22);
  const slide=motion.matches?0:Math.pow(1-entry,3)-Math.pow(1-out,2);
  const tilt=min(.033*H,.047*W),top=narrow?13+(g.boss?146:77)*U:99*U;
  let full=min(.239*H,.354*W);
  if(narrow&&g.boss)full=min(full,max(H*.14,.40*H-top-2*tilt-10));
  const d=full*(motion.matches?1:1-Math.pow(1-min(entry,out),3));
  if(d<1)return;
  const cy=max(H*(narrow?.239:.231),top+full*.56+(narrow&&g.boss?tilt:-tilt*.4));
  const y=cy+tilt,left=y-d*.5,right=left-2*tilt;
  h.save();
  h.globalAlpha=clamp(min(entry*1.72,out*1.53));
  // Thin, hard-edged warm and cool streaks frame the diagonal opening.
  const band=(a,b,color)=>poly([0,left+a,W,right+a,W,right+b,0,left+b],color);
  band(-.055*full,d+.06*full,'#04132ee3');
  band(-.042*full,-.013*full,ignition?grad(0,W,[[0,'#ff4a44'],[.4,gold],[.75,white],[1,'#ff8238']]):'#5777a5');
  band(d+.013*full,d+.041*full,grad(0,W,[[0,'#0daaff'],[.4,white],[.75,'#75faff'],[1,'#1b54c7']]));
  band(0,d,'#05132e');h.clip();
  // Scale by the vertical eye-to-mouth distance, not viewport width. This
  // keeps the pilot's expression intact on ultrawide and portrait screens.
  const z=full/326*(motion.matches?1:.98+age*.027),iw=1280*z,ih=854*z;
  const faceX=min(.811*W,max(.718*W,W-iw*.418))+.14*W*slide;
  // Hide the open mouth until the line breaks, then reveal the full expression.
  const composure=motion.matches?0:.44*full*(1-clamp((age-RELEASE_AT)/.12));
  const ix=faceX-iw*.58,iy=cy+tilt*(1-2*faceX/W)-ih*.446+composure;
  const profile=findPilot(g.pilotId),pilot=document.getElementById('portrait-'+profile.id);
  if(pilot?.naturalWidth){
    h.drawImage(pilot,ix,iy,iw,ih);
    h.fillStyle=grad(ix,ix+iw,[[0,'#06132e'],[.24,'#06132e00'],[.936,'#06132e00'],[1,'#06132e']]);
    h.fillRect(ix-1,iy,iw+2,ih);
  }
  h.fillStyle=grad(0,W,[[0,'#081535'],[.24,'#071533f5'],[.53,'#091d4869'],[.61,'#091d4800']]);
  h.fillRect(0,0,W,H);
  if(pulse>.03){
    const width=W*(1-pulse*.34);
    band(d*.18,d*.92,grad(W-width,W,[[0,'#ffcf6500'],[1,'rgba(255,209,121,'+(pulse*.34)+')']]));
  }
  const a=motion.matches?.48:(age*.86)%1;
  if(W/H>1.5){
    for(let i=0;i<3;i++){
      const x=W*.497+full*(i*.16+a*.032);
      poly([x,cy-.27*full,x+.12*full,cy,x-.04*full,cy+.27*full,x+.05*full,cy],
        ['#31558077','#3773a45a','#67caff42'][i]);
    }
  }
  for(let i=0;i<9;i++){
    const px=W*((a+i*.311)%1)*.51,py=left+d*(i%2?.908:.091)-px*2*tilt/W;
    const b=full*(.003+i%3*.004);
    poly([px,py,px+W*.22,py-tilt*.44-b,px+W*.22,py-tilt*.44+b],i%2?'#70eeff8e':'#ffc070b5');
  }
  const tx=.058*W-.13*W*slide,ty=cy+tilt*.58;
  const size=min(W*.059,full*.37);
  h.translate(tx,ty);h.transform(1,-tilt*2/W,-.128,1,0,0);
  h.fillStyle=gold;
  for(let j=0;j<3;j++)h.fillRect(.05*size+j*.217*size,-.964*size,.135*size,.268*size);
  text(profile.call+'    /    OVERDRIVE',.805*size,-.817*size,.362*size,profile.accent);
  h.font='900 '+round(size)+font;h.textAlign='left';h.textBaseline='middle';
  h.lineJoin='round';h.lineWidth=size*.08;h.strokeStyle='#00102f';
  const title=ignition?'リミッター解除！':'リミッター……';
  h.strokeText(title,0,.194*size,8*size);
  h.fillStyle=ignition?'#dc532a':'#34497d';h.fillText(title,0,.236*size,8*size);
  h.fillStyle=white;h.fillText(title,0,.18*size,8*size);
  h.fillStyle=grad(0,7.6*size,[[0,'#71faff'],[.41,'#b1f8ff'],[1,'#71faff00']]);
  h.fillRect(0,.814*size,7.6*size,.033*size);
  h.restore();
}
