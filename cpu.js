// Low-overhead software fallback. Project the same articulated scene as WebGL.
// Flat-lit facets are opaque, making direct span writes considerably cheaper than
// thousands of per-face path calls. Inverse depth preserves overlapping panels.
import * as T from './three.module.js';
const {max,min,abs,ceil,sqrt}=Math;
const mv=new T.Matrix4(),normal=new T.Matrix3(),light=new T.Vector3(),up=new T.Vector3(),tmp=new T.Vector3();
const packed=new WeakMap();
const tx=new Float64Array(48),ty=new Float64Array(48),tz=new Float64Array(48);
function pack(geo){
  if(packed.has(geo))return packed.get(geo);
  const polys=geo.userData.faces;
  const data=new Float32Array(polys.reduce((a,[pts])=>a+8+pts.length*3,0));let i=0;
  for(const [pts,rgb,em,n] of polys){
    const c=parseInt(rgb,16);data[i++]=pts.length;
    data[i++]=n[0];data[i++]=n[1];data[i++]=n[2];data[i++]=c>>16;data[i++]=(c>>8)&255;data[i++]=c&255;data[i++]=em;
    for(const v of pts){data[i++]=v[0];data[i++]=v[1];data[i++]=v[2];}
  }
  packed.set(geo,data);return data;
}
export function rasterizer(ctx){
  let image,buf,depth,w,h,fx,fy,cx,cy;
  function spans(y1,y2,ax,bx,az,bz,sx,tx,sz,tz,col){
    let y=max(0,ceil(y1)),bottom=min(h,ceil(y2)),dy=y-y1;
    if(y>=bottom)return;
    ax+=sx*dy;az+=sz*dy;bx+=tx*dy;bz+=tz*dy;
    for(let offset=y*w;y<bottom;y++,offset+=w,ax+=sx,bx+=tx,az+=sz,bz+=tz){
      let l=ax,r=bx,lz=az,rz=bz;
      if(l>r){l=bx;r=ax;lz=bz;rz=az;}
      const x=max(0,ceil(l)),end=min(w,ceil(r));if(end<=x)continue;
      const step=(rz-lz)/(r-l),stop=offset+end;
      let z=lz+(x-l)*step;
      for(let i=offset+x;i<stop;i++,z+=step){
        if(z>=depth[i]){depth[i]=z;buf[i]=col;}
      }
    }
  }
  function tri(a,b,c,col){
    let t;
    if(ty[b]<ty[a]){t=a;a=b;b=t;}
    if(ty[c]<ty[b]){t=b;b=c;c=t;}
    if(ty[b]<ty[a]){t=a;a=b;b=t;}
    const y0=ty[a],y1=ty[b],y2=ty[c];
    if(y2<=0||y0>=h||ceil(y0)>=ceil(y2))return;
    const x0=tx[a],x1=tx[b],x2=tx[c],z0=tz[a],z1=tz[b],z2=tz[c];
    const dy=y2-y0,sx=(x2-x0)/dy,sz=(z2-z0)/dy,m=y1-y0,n=y2-y1;
    if(m>0)spans(y0,y1,x0,x0,z0,z0,sx,(x1-x0)/m,sz,(z1-z0)/m,col);
    if(n>0)spans(y1,y2,x0+sx*m,x1,z0+sz*m,z1,sx,(x2-x1)/n,sz,(z2-z1)/n,col);
  }
  function draw(mesh,cam){
    const geo=mesh.geometry;
    if(!geo?.userData.faces)return;
    if(!geo.boundingSphere)geo.computeBoundingSphere();
    mv.multiplyMatrices(cam.matrixWorldInverse,mesh.matrixWorld);
    const scale=mv.getMaxScaleOnAxis(),rad=geo.boundingSphere.radius*scale;
    const ctr=tmp.copy(geo.boundingSphere.center).applyMatrix4(mv),d=-ctr.z;
    if(d+rad<.5||d-rad>760)return;
    const mx=ctr.x*fx,my=-ctr.y*fy,rx=(fx+w)*rad,ry=(fy+h)*rad;
    if(mx+rx < -cx*d||mx-rx>(w-cx)*d||my+ry< -cy*d||my-ry>(h-cy)*d)return;
    const e=mv.elements,e0=e[0],e1=e[1],e2=e[2],e4=e[4],e5=e[5],e6=e[6],e8=e[8],e9=e[9],e10=e[10],e12=e[12],e13=e[13],e14=e[14];
    const fog=min(.91,max(0,(d-14)*.00245*mesh.material.uniforms.fogScale.value)),flash=mesh.material.uniforms.flash.value;
    const N=normal.getNormalMatrix(mv).elements,faces=pack(geo);
    const blend=(1-fog)*(1-flash),rf=fog*163+(1-fog)*flash*255,gf=fog*202+(1-fog)*flash*243,bf=fog*253+(1-fog)*flash*218;
    const lx=light.x,ly=light.y,lz=light.z,ux=up.x,uy=up.y,uz=up.z;
    const iv=1/max(.001,ctr.length()),vx=-ctr.x*iv,vy=-ctr.y*iv,vz=d*iv;
    const il=1/sqrt(max(.01,2+2*(lx*vx+ly*vy+lz*vz)));
    const hx=(vx+lx)*il,hy=(vy+ly)*il,hz=(vz+lz)*il;
    for(let i=0;i<faces.length;){
      const count=faces[i],na=faces[i+1],nb=faces[i+2],nc=faces[i+3],red=faces[i+4],green=faces[i+5],blue=faces[i+6],em=faces[i+7];
      i+=8;
      let left=w,right=0,top=h,bot=0,skip=false;
      for(let j=0;j<count;j++){
        const x=faces[i++],y=faces[i++],z=faces[i++];
        const dep=-(x*e2+y*e6+z*e10+e14);
        if(dep<.34){skip=true;i+=(count-j-1)*3;break;}
        const iz=1/dep,X=cx+(x*e0+y*e4+z*e8+e12)*fx*iz,Y=cy-(x*e1+y*e5+z*e9+e13)*fy*iz;
        tx[j]=X;ty[j]=Y;tz[j]=iz;left=min(left,X);right=max(right,X);top=min(top,Y);bot=max(bot,Y);
      }
      if(skip||ceil(left)>=ceil(right)||ceil(top)>=ceil(bot))continue;
      let nx=na*N[0]+nb*N[3]+nc*N[6],ny=na*N[1]+nb*N[4]+nc*N[7],nz=na*N[2]+nb*N[5]+nc*N[8];
      const view=vx*nx+vy*ny+vz*nz,nn=1/sqrt(nx*nx+ny*ny+nz*nz),k=view<0?-nn:nn;
      nx*=k;ny*=k;nz*=k;
      const diff=lx*nx+ly*ny+lz*nz,height=ux*nx+uy*ny+uz*nz;
      const lum=.77+.17*height+(diff>-.07?.19:0)+(diff>.68?.075:0);
      let rim=1-abs(view*nn),spec=max(0,hx*nx+hy*ny+hz*nz);
      rim=rim*rim*rim;spec*=spec;spec*=spec;spec*=spec;spec*=spec;spec*=spec;
      const shade=max(0,-height),a=1-em;
      const R=min(255,(red*(lum*.97*a+em)+a*(30*rim+54*spec+8*shade))*blend+rf),
            G=min(255,(green*(lum*a+em)+a*(46*rim+56*spec+12*shade))*blend+gf),
            B=min(255,(blue*(lum*1.045*a+em)+a*(61*rim+48*spec+21*shade))*blend+bf);
      const col=0xff000000|(B<<16)|(G<<8)|R;
      for(let j=2;j<count;j++)tri(0,j-1,j,col);
    }
  }
  return (scene,cam)=>{
    if(!image||ctx.canvas.width!==w||ctx.canvas.height!==h){
      w=ctx.canvas.width;h=ctx.canvas.height;
      image=ctx.createImageData(w,h);buf=new Uint32Array(image.data.buffer);depth=new Float32Array(w*h);
    } else {buf.fill(0);depth.fill(0);}
    const e=cam.projectionMatrix.elements;
    fx=w*.5*e[0];fy=h*.5*e[5];cx=w*.5*(1-e[8])-.5;cy=h*.5*(1+e[9])-.5;
    light.set(-.65,1,-.36).transformDirection(cam.matrixWorldInverse);up.set(0,1,0).transformDirection(cam.matrixWorldInverse);
    scene.updateMatrixWorld(true);scene.traverseVisible(o=>{if(o.isMesh)draw(o,cam);});
    ctx.putImageData(image,0,0);
  };
}
