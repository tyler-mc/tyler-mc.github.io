/* Sprite kit: the creatures' pixel tools (game/enemyart.js draws with them). A creature is described in its own space: u along the way
   it heads, v toward the surface it stands on, 0,0 the middle of its hit box. The painter turns that into screen pixels for any heading,
   so light always falls from the upper left, on a floor, a wall, a ceiling or halfway round a corner, and every outline is drawn after
   the turn and stays one clean pixel. A frame is painted once, kept as a small canvas, and drawn with one drawImage after that.
   Nothing here reads S, the clock or randomness. */
import {B4} from './mascot.js';

export const INK='#1A1716';
export const hash=(x,y)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
export const bay=(x,y)=>(B4[(y&3)*4+(x&3)]+.5)/16;
const LX=-.5,LY=-.866;
export const clamp=(v,a,b)=>v<a?a:v>b?b:v;

/* w,h: the frame's canvas; cx,cy: the hit box's middle in it (whole px); a: the turn in radians (0: heading right on a floor); flip: -1 heads left */
export function painter(w,h,cx,cy,a=0,flip=1){
  let mx,my,gx,gy;   /* m: its heading, g: down to its surface, on screen */
  const face=(a,f)=>{const cs=Math.cos(a),sn=Math.sin(a);mx=cs*f;my=sn*f;gx=-sn;gy=cs};face(a,flip);
  let cur=new Array(w*h).fill(null);const st=[];
  const P={w,h,cx,cy,face,bend:null,dx:0,dy:0,
    /* its own space -> the frame's pixels */
    to(u,v){u+=P.dx;v+=P.dy;if(P.bend)v+=P.bend(u);return [cx+u*mx+v*gx,cy+u*my+v*gy]},
    get:(X,Y)=>X>=0&&Y>=0&&X<w&&Y<h?cur[Y*w+X]:null,
    set(X,Y,c){if(X>=0&&Y>=0&&X<w&&Y<h)cur[Y*w+X]=c},
    /* the pixel (or n by m block of them) whose corner is at u,v */
    px(u,v,c,n=1,m=1){for(let j=0;j<m;j++)for(let i=0;i<n;i++){const [x,y]=P.to(u+i+.5,v+j+.5);P.set(Math.floor(x+1e-6),Math.floor(y+1e-6),c)}},
    /* every pixel of a box in its own space: f(u,v,X,Y) a colour, or null for none */
    area(u0,v0,u1,v1,f){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const B=P.bend?4:0;for(const [u,v] of [[u0,v0-B],[u1,v0-B],[u0,v1+B],[u1,v1+B]]){const b=P.bend;P.bend=null;const [x,y]=P.to(u,v);P.bend=b;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
      for(let Y=Math.max(0,Math.floor(y0));Y<=Math.min(h-1,Math.ceil(y1));Y++)for(let X=Math.max(0,Math.floor(x0));X<=Math.min(w-1,Math.ceil(x1));X++){
        const dx=X+.5-cx,dy=Y+.5-cy,u=dx*mx+dy*my-P.dx;let v=dx*gx+dy*gy-P.dy;if(P.bend)v-=P.bend(u+P.dx);const c=f(u,v,X,Y);if(c)P.set(X,Y,c)}},
    /* how lit a surface facing (nu,nv) in its own space is, -1..1 */
    lit:(nu,nv)=>(nu*mx+nv*gx)*LX+(nu*my+nv*gy)*LY,
    /* a rounded body: ramp dark to light, o.n squareness (2 an ellipse), o.ang its own turn, o.flat how little it curves, o.dith, o.f(u,v,tone,X,Y) may
       replace a pixel's colour (return undefined to keep it, null to cut it away) */
    ell(u,v,ru,rv,ramp,o={}){const n=o.n||2,c=Math.cos(o.ang||0),s=Math.sin(o.ang||0),r=Math.max(ru,rv)+1,N=ramp.length,di=o.dith??.55,up=o.up||0;
      P.area(u-r,v-r,u+r,v+r,(U,V,X,Y)=>{const du=U-u,dv=V-v,a=(du*c+dv*s)/ru,b=(-du*s+dv*c)/rv,q=Math.abs(a)**n+Math.abs(b)**n;if(q>1)return null;
        const z=Math.sqrt(Math.max(0,1-Math.min(1,a*a+b*b))),nu=a*c-b*s,nv=a*s+b*c,tone=P.lit(nu,nv)*.8+z*.42+up;
        const k=clamp(Math.floor((tone*.5+.5)*N+(bay(X,Y)-.5)*di),0,N-1);
        if(o.f){const q=o.f(a,b,tone,X,Y,k);if(q!==undefined)return q}
        return ramp[k]})},
    /* a stroke along points, r0 to r1 half thick, lit across by a ramp (or one flat colour) */
    limb(pts,r0,r1,ramp,o={}){const R=Array.isArray(ramp)?ramp:null,len=pts.length-1,m=Math.max(r0,r1)+1;let u0=1e9,v0=1e9,u1=-1e9,v1=-1e9;for(const [u,v] of pts){u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}
      P.area(u0-m,v0-m,u1+m,v1+m,(U,V,X,Y)=>{let best=9,bn=null,bt=0;
        for(let i=0;i<len;i++){const [ax,ay]=pts[i],[bx,by]=pts[i+1],dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy||1e-6,t=clamp(((U-ax)*dx+(V-ay)*dy)/l2,0,1),qx=U-ax-dx*t,qy=V-ay-dy*t,d=Math.hypot(qx,qy),T=(i+t)/len,r=r0+(r1-r0)*T;if(d<=r&&d/r<best){best=d/r;bn=[qx/r,qy/r];bt=T}}
        if(!bn)return null;if(o.f){const q=o.f(bt,best,X,Y);if(q!==undefined)return q}
        if(!R)return ramp;const k=P.lit(bn[0],bn[1])*.9+.1;return R[clamp(Math.floor((k*.5+.5)*R.length),0,R.length-1)]})},
    /* a filled polygon, c a colour or f(u,v,X,Y) */
    poly(pts,c){let u0=1e9,v0=1e9,u1=-1e9,v1=-1e9;for(const [u,v] of pts){u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}
      P.area(u0,v0,u1,v1,(U,V,X,Y)=>{let on=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [xi,yi]=pts[i],[xj,yj]=pts[j];if((yi>V)!==(yj>V)&&U<(xj-xi)*(V-yi)/(yj-yi)+xi)on=!on}return on?(typeof c==='function'?c(U,V,X,Y):c):null})},
    /* pixel rows with their corner at u,v, turned with it */
    rows(rows,u,v,pal){rows.forEach((r,j)=>{for(let i=0;i<r.length;i++)if(r[i]!=='.')P.px(u+i,v+j,pal[r[i]])})},
    /* a part on its own layer: painted, outlined in ink (or c; null: no line), then laid over what is there */
    part(f,c=INK,under=false){st.push(cur);const lay=cur=new Array(w*h).fill(null);f(P);if(c)P.outline(c);cur=st.pop();for(let i=0;i<lay.length;i++)if(lay[i]&&!(under&&cur[i]))cur[i]=lay[i]},
    outline(c=INK){const o=[];for(let Y=0;Y<h;Y++)for(let X=0;X<w;X++){if(cur[Y*w+X])continue;if(P.get(X-1,Y)||P.get(X+1,Y)||P.get(X,Y-1)||P.get(X,Y+1))o.push(Y*w+X)}for(const i of o)cur[i]=c},
    /* change pixels already there: f(colour,X,Y) -> colour, null to clear */
    each(f){for(let Y=0;Y<h;Y++)for(let X=0;X<w;X++){const i=Y*w+X;if(cur[i])cur[i]=f(cur[i],X,Y)}},
    data:()=>cur};
  return P;
}

/* ---------- colour ---------- */
const RGB=new Map();
export const rgb=h=>{let c=RGB.get(h);if(!c)RGB.set(h,c=[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]);return c};
/* a bound creature: most of its colour gone, cool, a step lighter than the ink, so the living roots on it read */
const GREY=new Map();
function grey(h){let g=GREY.get(h);if(!g){const [r,gg,b]=rgb(h),l=r*.3+gg*.59+b*.11,k=h===INK?l:l*.62+34;g=[k*.86+r*.1|0,k*.9+gg*.1|0,Math.min(255,k*1.04+b*.1)|0];GREY.set(h,g)}return g}

/* ---------- frames, painted once ---------- */
/* mode: 0 its colours, 1 bound (grey), 2 half its colour back, 3 white (what got him) */
const FRAMES=new Map();
export const frameCount=()=>FRAMES.size;
function bake(P,mode){
  const {w,h}=P,d=P.data();let x0=w,y0=h,x1=-1,y1=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[y*w+x]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  if(x1<0)return {c:null,x:0,y:0,w:0,h:0};
  const W=x1-x0+1,H=y1-y0+1,o={c:null,x:x0-P.cx,y:y0-P.cy,w:W,h:H};
  if(typeof document==='undefined')return o;   /* node: no canvas to bake into */
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),img=g.createImageData(W,H),q=img.data;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=d[(y+y0)*w+x+x0];if(!k)continue;const live=k[0]==='!',h2=live?k.slice(1):k;   /* '!#rrggbb': a colour no mode but white changes (the roots on it) */
    const v=mode===3?[255,255,255]:live?rgb(h2):mode===1||(mode===2&&bay(x,y)<.5)?grey(h2):rgb(h2),j=(y*W+x)*4;q[j]=v[0];q[j+1]=v[1];q[j+2]=v[2];q[j+3]=255}
  g.putImageData(img,0,0);o.c=c;return o;
}
/* the frame called key, painted by make() (returns its painter) the first time it is asked for */
export function frame(key,make,mode=0){
  const k=mode?key+'#'+mode:key;let f=FRAMES.get(k);
  if(!f)FRAMES.set(k,f=bake(make(),mode));return f;
}
/* X,Y: its hit box's middle on screen. Without a canvas to bake into (node tests) it is one plain fill */
export function put(ctx,f,X,Y){
  if(!f.w)return;
  if(f.c)ctx.drawImage(f.c,X+f.x,Y+f.y);else{ctx.fillStyle=INK;ctx.fillRect(X+f.x,Y+f.y,f.w,f.h)}
}

/* ---------- what the art remembers ---------- */
/* steps since a creature's value `name` last changed, by S.t, and what it was. Kept beside S, never in it (as game/fx.js is), so a turn, a blow or a
   relight can be animated without the game knowing. First seen, off screen for a while, or restored by a rewind: 1e9, long settled */
const MEM=new WeakMap();
export function since(e,name,val,t){
  let m=MEM.get(e);if(!m)MEM.set(e,m={});const q=m[name];
  if(!q||t<q.at||t-q.at>4){m[name]={v:val,p:val,t:-1e9,at:t};return 1e9}
  q.at=t;if(q.v!==val){q.p=q.v;q.v=val;q.t=t}
  return t-q.t;
}
export const was=(e,name)=>MEM.get(e)?.[name]?.p;
