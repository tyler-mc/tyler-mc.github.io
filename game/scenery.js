/* Scenery: the pixel tools and the terrain of the Hub and the Roots (the other biomes keep render.js buildLayer). Drawn in code,
   painted once per room and cached by render.js. Nothing here is read by collision and nothing here touches S.
   A room is four layers, back to front (game/backdrop.js paints the first two and the last):
     far   0.25x camera speed   misty, light and flat: the place itself
     mid   0.5x                 darker, shaded: big trunks or piers, one landmark a room
     room  1x                   the play layer: rock, its lip and its props, clear where there is air
     near  1.25x                black shapes along the bottom of the frame, only ever over solid floor
   The depth rule: the farther, the lighter and flatter. Only the play layer has a bright lip on top and an ink edge, so only
   the play layer reads as ground. Collision stays square: a surface's top row is always whole, and what is shaved off a
   side or a corner is a pixel or two. */
import {T} from './state.js';
import {B4} from './mascot.js';

export const PAD=3;   /* rows painted above the room: the camera may look up to 32 px (and a shake) over an open ceiling */
export const hash=(x,y)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
export const bay=(x,y)=>(B4[(y&3)*4+(x&3)]+.5)/16;
/* '#rrggbb' -> the pixel word of an ImageData (little-endian ABGR) */
export const pk=h=>{const v=parseInt(h.slice(1),16);return ((255<<24)|((v&255)<<16)|(v&0xff00)|((v>>16)&255))>>>0};
export const ramp=(...a)=>a.map(pk);
const sm=f=>f*f*(3-2*f);
/* smooth value noise, 0..1, about one bump per unit */
export const n1=(x,s)=>{const i=Math.floor(x),f=sm(x-i),a=hash(i,s);return a+(hash(i+1,s)-a)*f};
export const n2=(x,y,s)=>{const i=Math.floor(x),j=Math.floor(y),f=sm(x-i),g=sm(y-j),k=s*57,a=hash(i,j+k),b=hash(i+1,j+k),c=hash(i,j+1+k),d=hash(i+1,j+1+k);return (a+(b-a)*f)*(1-g)+(c+(d-c)*f)*g};

/* a pixel buffer; 0 is clear */
export function buf(w,h){
  const a=new Uint32Array(w*h);
  return {w,h,a,set(x,y,c){if(x>=0&&y>=0&&x<w&&y<h)a[y*w+x]=c},get(x,y){return x>=0&&y>=0&&x<w&&y<h?a[y*w+x]:0},
    rect(x,y,W,H,c){for(let j=Math.max(0,y);j<Math.min(h,y+H);j++)for(let i=Math.max(0,x);i<Math.min(w,x+W);i++)a[j*w+i]=c}};
}
export function toCanvas(b,mk){const c=mk(b.w,b.h),x=c.getContext('2d'),img=x.createImageData(b.w,b.h);new Uint32Array(img.data.buffer).set(b.a);x.putImageData(img,0,0);return c}

/* a tube along points [[x,y],..]: rad(t) its half width at t 0..1, shade(lit,along,px,py,side) a colour or 0; lit -1..1, + toward
   the light (upper left), side -1..1 straight across it. Each pixel is shaded by its nearest point on the line, so bends and crossings stay clean */
let BD=new Float32Array(0),BI=new Int32Array(0),bid=0;
export function tube(b,pts,rad,shade){
  const N=b.w*b.h;if(BD.length<N){BD=new Float32Array(N);BI=new Int32Array(N)}
  const id=++bid,n=pts.length-1,hit=[],LX=-.5,LY=-.866;let along=0;
  const best=BD,own=BI,LT=new Map();
  for(let s=0;s<n;s++){
    const [x0,y0]=pts[s],[x1,y1]=pts[s+1],dx=x1-x0,dy=y1-y0,l2=dx*dx+dy*dy||1e-6,len=Math.sqrt(l2),r0=rad(s/n),r1=rad((s+1)/n),m=Math.max(r0,r1)+1;
    const ax=Math.max(0,Math.floor(Math.min(x0,x1)-m)),bx=Math.min(b.w-1,Math.ceil(Math.max(x0,x1)+m)),ay=Math.max(0,Math.floor(Math.min(y0,y1)-m)),by=Math.min(b.h-1,Math.ceil(Math.max(y0,y1)+m));
    for(let y=ay;y<=by;y++)for(let x=ax;x<=bx;x++){
      const ex=x+.5-x0,ey=y+.5-y0;let k=(ex*dx+ey*dy)/l2;k=k<0?0:k>1?1:k;
      const qx=ex-dx*k,qy=ey-dy*k,d=Math.sqrt(qx*qx+qy*qy),r=r0+(r1-r0)*k;if(d>r)continue;
      const u=d/r,i=y*b.w+x;if(own[i]===id&&best[i]<=u)continue;
      if(own[i]!==id)hit.push(i);own[i]=id;best[i]=u;LT.set(i,[d<1e-3?0:(qx*LX+qy*LY)/r,along+len*k,(dx*ey-dy*ex)/len/r]);
    }
    along+=len;
  }
  for(const i of hit){const v=LT.get(i),x=i%b.w,c=shade(v[0],v[1],x,(i-x)/b.w,v[2]);if(c)b.a[i]=c}
}
/* points along a curve f(t)->[x,y] */
export const curve=(f,n=24)=>Array.from({length:n+1},(_,i)=>f(i/n));
/* a quadratic bend through three points */
export const bend=(a,c,b,n=20)=>curve(t=>{const u=1-t;return [u*u*a[0]+2*u*t*c[0]+t*t*b[0],u*u*a[1]+2*u*t*c[1]+t*t*b[1]]},n);

/* ---------- the play layer ---------- */
export const hasScenery=R=>R.biome==='hub'||R.biome==='roots';

/* per pixel of the room (PAD rows above it): px to the air above, below, left and right in a straight line, and to the nearest
   air at all. Past the room's edge counts as rock, as its own edge tiles do. up/dn/lf/rt are 255 in air */
function fields(R,rock){
  const W=R.w*T,H=(R.h+PAD)*T,N=W*H,up=new Uint8Array(N),dn=new Uint8Array(N),lf=new Uint8Array(N),rt=new Uint8Array(N),deep=new Uint16Array(N),air=new Uint8Array(N);
  const S=[];for(let ty=-PAD;ty<R.h;ty++){const r=[];for(let tx=0;tx<R.w;tx++)r.push(rock(tx,ty)?1:0);S.push(r)}
  for(let y=0;y<H;y++){const r=S[(y/T)|0],o=y*W;
    for(let x=0,k=200;x<W;x++){if(r[(x/T)|0]){lf[o+x]=k;if(k<250)k++}else{k=0;lf[o+x]=255;air[o+x]=1}}
    for(let x=W-1,k=200;x>=0;x--){if(r[(x/T)|0]){rt[o+x]=k;if(k<250)k++}else{k=0;rt[o+x]=255}}}
  for(let x=0;x<W;x++){
    for(let y=0,k=200;y<H;y++){const i=y*W+x;if(!air[i]){up[i]=k;if(k<250)k++}else{k=0;up[i]=255}}
    for(let y=H-1,k=200;y>=0;y--){const i=y*W+x;if(!air[i]){dn[i]=k;if(k<250)k++}else{k=0;dn[i]=255}}}
  for(let i=0;i<N;i++)deep[i]=air[i]?0:999;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;let v=deep[i];if(!v)continue;if(x)v=Math.min(v,deep[i-1]+3);if(y){v=Math.min(v,deep[i-W]+3);if(x)v=Math.min(v,deep[i-W-1]+4);if(x<W-1)v=Math.min(v,deep[i-W+1]+4)}deep[i]=v}
  for(let y=H-1;y>=0;y--)for(let x=W-1;x>=0;x--){const i=y*W+x;let v=deep[i];if(!v)continue;if(x<W-1)v=Math.min(v,deep[i+1]+3);if(y<H-1){v=Math.min(v,deep[i+W]+3);if(x<W-1)v=Math.min(v,deep[i+W+1]+4);if(x)v=Math.min(v,deep[i+W-1]+4)}deep[i]=v}
  return {W,H,up,dn,lf,rt,deep,air};
}

/* how thick the rock is at a pixel, up-down and left-right, px (200+: it runs off the room) */
const thickV=(F,i)=>F.up[i]+F.dn[i]+1,thickH=(F,i)=>F.lf[i]+F.rt[i]+1;

/* the dark recess: under the ceilings and beside the walls (never along a floor) the cave's own back wall, ragged, giving way to the
   mist. It spreads down and out from the rock, less and less toward a lip, hardly from a trunk,
   and not at all from a thin ledge */
function recess(b,F,A,seed,reach){
  const {W,H,air,up}=F,dist=new Float32Array(W*H).fill(99);
  for(let y=0;y<H;y++){const o=y*W;
    for(let x=0;x<W;x++){const i=o+x;if(!air[i]){dist[i]=thickV(F,i)<=26?99:Math.max(thickH(F,i)<=38?17:0,up[i]<44?(44-up[i])*.7:0);continue}
      if(y){let v=dist[i-W]+1;if(x)v=Math.min(v,dist[i-W-1]+1.5);if(x<W-1)v=Math.min(v,dist[i-W+1]+1.5);dist[i]=v}}
    for(let x=1;x<W;x++)if(air[o+x])dist[o+x]=Math.min(dist[o+x],dist[o+x-1]+1.8);
    for(let x=W-2;x>=0;x--)if(air[o+x])dist[o+x]=Math.min(dist[o+x],dist[o+x+1]+1.8)}
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(!air[i]||dist[i]>=4+reach)continue;
    const n=n2(x/13,y/13,seed)*.7+n2(x/5,y/5,seed+3)*.3,q=dist[i]-(4+n*n*reach);
    if(q<-7)b.a[i]=A[0];else if(q<0)b.a[i]=A[1]}
}

/* ----- Roots: packed earth, bark and moss ----- */
const MO=ramp('#1b3419','#2d5423','#46772f','#72a540','#a9d862');              /* moss, dark to light */
const SO=ramp('#0f0b09','#1d140e','#2f2016','#48331f','#64482d','#83623e');    /* earth, core to lit */
const BK=ramp('#130d0a','#291b12','#442f1e','#5f4429','#7d5b38','#a07a4c');    /* bark */
const ST=ramp('#14130f','#26251e','#3b3a30','#545243','#6f6b57','#8f8a70');    /* stones in the earth */
const RINK=pk('#080605'),RREC=ramp('#0c1510','#11201a');
const RVINE=ramp('#1a2c1b','#2a4726','#3c6330'),RSTR=ramp('#1c140e','#33241a');

/* earth: rounded clods (one point per jittered cell), each lit on its upper left, a dark seam between two; a few are stones */
const CW=13,CH=9,cx=(i,j)=>i*CW+hash(i,j*3+1)*12,cy=(i,j)=>j*CH+hash(i*5+2,j)*8;
let QX,QY,QN=0;   /* this room's points, from cell (-2,-6) on */
function clods(W,H){QN=Math.ceil(W/CW)+5;const m=Math.ceil(H/CH)+9;QX=new Float32Array(QN*m);QY=new Float32Array(QN*m);for(let j=0;j<m;j++)for(let i=0;i<QN;i++){QX[j*QN+i]=cx(i-2,j-6);QY[j*QN+i]=cy(i-2,j-6)}}
function soil(x,y,d,seed){
  if(d>=44)return SO[0];
  const ci=Math.floor(x/CW),cj=Math.floor(y/CH);let d1=1e9,d2=1e9,ax=0,ay=0,qi=0,qj=0;
  for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const k=(cj+b+6)*QN+ci+a+2,ex=x-QX[k],ey=(y-QY[k])*1.25,q=ex*ex+ey*ey;
    if(q<d1){d2=d1;d1=q;ax=ex;ay=ey;qi=ci+a;qj=cj+b}else if(q<d2)d2=q}
  const e=Math.sqrt(d2)-Math.sqrt(d1),h=hash(qi+seed,qj*7),lit=(-ax*.55-ay*.83);let t=h<.3?2:3;
  const st=h>.9;if(e<1.3)t=st||lit<-1.5||h<.16?1:t-1;else if(st&&lit>1.8&&e<4.2)t++;else if(lit>1.5&&e<2.6)t++;else if(lit<-2.2&&e<2.8)t--;
  if(!st&&hash(x,y>>1)<.035)t--;
  const fall=d<8?0:d<8+18?((d-8)/9+bay(x,y)*.8)|0:9;   /* detail lives by the air; the inside of the rock is quiet */
  if(fall>=3)return e<1.1&&h>.5?SO[1]:SO[0];
  t=Math.max(0,t-fall);return h>.9?ST[Math.min(5,t+(fall?0:1))]:SO[t+(fall?0:0)];
}
/* big roots buried in the earth: slow bands that cross every mass, so a wall is one thing and not a repeat */
let WX,WY;
function waves(W,H,seed){WX=new Float32Array(W);WY=new Float32Array(H);for(let x=0;x<W;x++)WX[x]=Math.sin(x*.031+seed*2)*13+Math.sin(x*.093+seed)*4;for(let i=0;i<H;i++){const y=i-PAD*T;WY[i]=Math.sin(y*.045+seed)*9+Math.sin(y*.13)*2}}
function buried(x,y,d,seed){
  if(d>=60)return 0;
  for(let k=0;k<2;k++){
    const gap=k?71:83,v=k?x+WY[y+PAD*T]:y+WX[x],c=Math.floor(v/gap),r=3+hash(c,seed+k*9)*2.2;
    const o=v-(c*gap+gap*.5+(hash(c,seed+k)-.5)*26);if(Math.abs(o)>r)continue;
    const u=o/r,g=((k?y:x)+Math.floor(o)*3)%9<2?1:0;let t=u<-.72?1:u<-.2?5:u<.35?4:u<.75?3:1;if(t>2)t-=g;
    const fall=d<9?0:d<22?1:d<34?2:4;return BK[Math.max(0,t-fall)]}
  return 0;
}
/* bark: long grain that wanders along the trunk, a dark furrow every few px, a knot here and there. a: along, c: across (0..w) */
function bark(a,c,w,seed,lit){
  const g=c+Math.sin(a*.09+seed)*1.6+Math.sin(a*.031+seed*3)*2.2,f=((g%5)+5)%5,row=Math.floor(g/5);
  const kn=Math.floor(a/37),ka=kn*37+10+hash(kn,seed)*18,kc=w*(.3+hash(kn,seed+5)*.4),kd=Math.hypot((a-ka)*.7,c-kc);
  if(hash(kn,seed+9)<.55&&kd<4.4)return kd<1.3?0:kd<2.4?3:kd<3.3?1:4;
  let t=f<1?1:f<2.2?4:3;if(hash(Math.floor(a/7)+row*5,seed)<.24&&f<1)t=3;
  if(lit)t+=lit;return t<0?0:t>5?5:t;
}

function rootsRoom(b,R,F,seed,api){
  const {W,H,up,dn,lf,rt,deep,air}=F,P=PAD*T,cell=(x,y)=>{const ty=((y/T)|0)-PAD,tx=(x/T)|0;return ty<0?'.':R.g[ty][tx]};
  recess(b,F,RREC,seed,34);clods(W,H);waves(W,H,seed);
  const MS=Float32Array.from({length:W},(_,x)=>3+Math.abs(Math.sin(x*.37+Math.sin(x*.05)*2))*2.4+n1(x*.13,seed)*2.6);
  /* the plate's vein (render.js links()) runs 3 px down in the floor: a dark groove for it, so it reads before it is lit */
  const vein=new Uint8Array(W*R.h);for(const p of R.plates)for(const g of R.gates)if(g.id===p.id&&g.ty===p.ty&&p.ty+1<R.h)vein.fill(1,(p.ty+1)*W+Math.min(g.tx,p.tx)*T+T,(p.ty+1)*W+Math.max(g.tx,p.tx)*T);
  const M=new Uint8Array(W*H);   /* the rock's real silhouette, after the shaping below */
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(air[i])continue;
    const u=up[i],d=dn[i],l=lf[i],r=rt[i],s=Math.min(l,r),hv=thickV(F,i)<=26&&thickH(F,i)>30;
    if(u===0&&s===0)continue;                                   /* the top corners lose one px */
    if(d+s<(hv?5:3)&&u>3)continue;                              /* undersides are round */
    if(s===0&&u>5&&d>3&&cell(x-1,y)!=='~'&&cell(x+1,y)!=='~'&&n1(y*.21,seed+(l<r?1:2)+((x/T)|0))>.56)continue;   /* walls waver by a px, but never away from water */
    M[i]=1}
  /* lumps under a ceiling or a ledge */
  for(let x=0;x<W;x++)for(let ty=0;ty<R.h+PAD-1;ty++){const y=ty*T+T-1,i=y*W+x;if(!M[i]||dn[i]!==0)continue;
    const L=Math.round((n1(x*.17,seed+ty)-.42)*6);for(let k=1;k<=L;k++)if(y+k<H&&air[i+k*W]){M[i+k*W]=2}}
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(!M[i])continue;
    const ry=y-P;
    if((x&&!M[i-1])||(x<W-1&&!M[i+1])||(y<H-1&&!M[i+W])){if(up[i]>2||M[i]===2){b.a[i]=RINK;continue}}
    if(M[i]===2){b.a[i]=SO[1];continue}
    const u=up[i],d=dn[i],l=lf[i],r=rt[i],tv=thickV(F,i),th=thickH(F,i),dd=deep[i]/3;let c;
    if(tv<=26&&th>30){   /* a thin ledge is one fat root lying across the cave */
      const v=u/tv;c=BK[bark(x,u*1.1,tv,seed+((y/T)|0)%2*0,v<.45?1:v>.78?-2:v>.62?-1:0)]}
    else if(th<=38&&tv>40){   /* a thin wall is a trunk */
      const v=l/th;c=BK[bark(ry,l,th,seed+7,v<.2?1:v>.8?-2:v>.62?-1:0)]}
    else{c=buried(x,ry,dd,seed)||soil(x,ry,dd,seed);
      if(l<3&&u>4&&c===SO[3])c=SO[4];if(r<3&&(c===SO[3]||c===SO[4]))c=SO[2]}
    if(d<3&&u>6)c=c===BK[4]||c===BK[5]?BK[2]:d<2?SO[1]:c;
    /* the moss: a bright lip, scalloped clumps, a dark hem and the shadow it throws. It turns down over a corner */
    const s=Math.min(l,r),m=MS[x]+(s<4&&tv>14?(4-s)*1.1:0);
    if(u<m){const q=u/m,cl=Math.abs(Math.sin(x*.37+Math.sin(x*.05)*2));
      c=u===0?(hash(x>>1,seed)<.1?MO[3]:MO[4]):u===1?MO[3]:q>.74?MO[0]:cl<.24?MO[1]:u===2&&hash(x,seed)<.5?MO[3]:MO[2]}
    else if(u<m+1.6)c=SO[1];
    if(u===3&&ry>=0&&vein[((ry/T)|0)*W+x])c=RINK;
    b.a[i]=c}
  /* ---- what grows on it ---- */
  const open=(tx,ty)=>tx>=0&&tx<R.w&&ty>=0&&ty<R.h&&(R.g[ty][tx]==='.'||'MOS'.includes(R.g[ty][tx]));
  const free=(x,y,n)=>{for(let k=0;k<n;k++){if(y+k>=H||!air[(y+k)*W+x])return false}return true};
  const put=(x,y,c)=>{if(x>=0&&y>=0&&x<W&&y<H&&air[y*W+x]&&cell(x,y)!=='~')b.a[y*W+x]=c};
  for(let ty=0;ty<R.h;ty++)for(let tx=0;tx<R.w;tx++){
    if(!open(tx,ty))continue;const y=(ty+PAD+1)*T-1;
    if(air[Math.min(H-1,y+1)*W+tx*T+5]===0&&y+1<H){   /* a floor: blades, and now and then something bigger */
      for(let i=0;i<T;i++){const x=tx*T+i,g=n1(x*.09,seed+4),h=g>.45&&hash(x,ty+seed)<.55?1+((hash(x,ty*3)*(g>.7?4:2.2))|0):0;
        for(let k=0;k<h;k++)put(x+(k>1&&hash(x,5)<.5?1:0),y-k,k===h-1?MO[3]:MO[2])}
      const busy='TPFBIG^'.split('').some(c=>[-1,0,1].some(o=>(R.g[ty][tx+o]||'')===c)),h=hash(tx*3+seed,ty*5);
      if(!busy){if(h<.12)fern(put,tx*T+6,y,seed+tx,7+hash(tx,ty)*7);else if(h<.2)caps(put,tx*T+3,y,seed+tx);else if(h<.235)loop(put,tx*T-3,y,seed+tx)}
    }
    if(ty>0&&!open(tx,ty-1)&&'#'===R.g[ty-1][tx]){   /* a ceiling: root hairs, and vines with leaves */
      const y0=(ty+PAD)*T;for(let n=0;n<2;n++){const h=hash(tx*2+n,ty*9+seed);if(h>.62)continue;
        const x0=tx*T+((hash(tx,n+ty)*11)|0),vine=h<.16,L=(vine?16+hash(tx,ty)*34:4+hash(ty,tx+n)*16)|0;if(!free(x0,y0,L+10))continue;
        for(let k=0;k<L;k++){const x=x0+Math.round(Math.sin(k*(vine?.13:.24)+tx)*(vine?2:1.3)*Math.min(1,k/8)),q=k/L;
          put(x,y0+k,vine?RVINE[q<.5?0:1]:RSTR[q<.35?1:0]);if(!vine&&q<.3)put(x+1,y0+k,RSTR[0]);
          if(vine&&k>4&&k%5===((tx*3)%5)){const s=(k/5|0)&1?1:-1;put(x+s,y0+k,RVINE[2]);put(x+2*s,y0+k,RVINE[1]);put(x+s,y0+k+1,RVINE[1])}}}}
  }
}
/* a fern: fronds arching out from one root, darker than the lip so it sits behind it */
function fern(put,x,y,s,h){
  for(let n=0;n<5;n++){const a=(n-2)*.55+(hash(s,n)-.5)*.3,L=h*(1-Math.abs(n-2)*.13);
    for(let k=0;k<L;k++){const q=k/L,X=Math.round(x+Math.sin(a)*k*1.05+Math.sign(a)*q*q*3),Y=Math.round(y-k*Math.cos(a)*.9+q*q*q*4);
      put(X,Y,MO[1]);if(k>2&&k%2===0){put(X-1,Y+1,MO[n&1?0:1]);put(X+1,Y+1,MO[n&1?1:0])}}}
}
/* two or three small dull toadstools (no red, no violet: those mean something here) */
const CP=ramp('#2a2217','#54452d','#756443','#95845d');
function caps(put,x,y,s){
  for(let n=0;n<3;n++){const X=x+n*3+(hash(s,n)*2|0),h=2+((hash(n,s)*4)|0),w=n===1?2:1;
    for(let k=0;k<h;k++)put(X,y-k,CP[1]);for(let i=-w;i<=w;i++){put(X+i,y-h,CP[i<0?3:2]);if(Math.abs(i)<w)put(X+i,y-h-1,CP[3])}put(X+w,y-h,CP[1]);}
}
/* a root end that surfaces and dives again */
function loop(put,x,y,s){
  const w=13+((hash(s,1)*9)|0),h=2+hash(s,2)*2;for(let i=0;i<=w;i++){const j=Math.round(Math.sin(Math.pow(i/w,.7)*Math.PI)*h);put(x+i,y-j,BK[i<w*.6?4:3]);put(x+i,y-j+1,BK[2]);if(j>2)put(x+i,y-j+2,BK[1])}
}

/* ----- Hub: cut stone ----- */
const HS=ramp('#0c0b11','#17151e','#24222d','#343140','#484456','#5f5a70','#7b758f','#9d97b2');   /* cool violet stone, core to lip */
const HINK=pk('#07060a'),HREC=ramp('#0f0e16','#151420');
/* each way out leaks into the hall: moss in the west (Roots), wet slate in the east (Flood), rust round the floor shaft (Molten), frost round
   the ceiling shaft (Crystals). 0..1 at a room px */
const near=(v,a,b)=>v<a||v>b?Math.max(0,1-Math.min(Math.abs(v-a),Math.abs(v-b))/110):1;
export const leak={
  roots:(x,y)=>Math.max(0,1-Math.hypot(x-10,(y-170)*.9)/210),
  flood:(x)=>Math.max(0,1-(864-x)/150),
  molten:(x,y)=>near(x,684,780)*Math.max(0,1-(216-y)/70),
  crystals:(x,y)=>Math.max(0,1-Math.hypot((x-114)*.8,y-6)/92)};
const TINT={flood:ramp('#070c11','#0f1820','#1a2832','#273a47','#36505d','#48666f','#648a8f','#8dbab6'),
  molten:ramp('#0e0807','#1c110f','#2e1c18','#442a23','#5e3b2e','#7a4d39','#9a6648','#c48a5c'),
  crystals:ramp('#0d0e18','#181a28','#272a3e','#383d57','#4b5271','#636c90','#8794bd','#b4c2e4')};
/* which stone a block is cut from: whole blocks change, never part of one, so it reads as other masonry. x, y: the block's middle */
function stoneOf(x,y,k){for(const n of ['crystals','molten','flood']){const v=leak[n](x,y);if(v>.15+hash(k,n.length)*.6)return TINT[n]}return HS}

/* ashlar: courses one tile high, blocks 16..34 px long, bevelled: light on the top and left, dark under. -> [tone, block id] */
const blockAt=(x,c,seed)=>{let i=Math.floor(x/26),e=k=>k*26+((hash(k,c*7+seed)*14)|0);if(x<e(i))i--;else if(x>=e(i+1))i++;return [i,x-e(i),e(i+1)-e(i)]};
function ashlar(x,y,seed,out){
  const c=Math.floor(y/T),j=y-c*T,[i,u,w]=blockAt(x+(c&1)*13,c,seed),id=i*31+c*17,h=hash(id,seed);
  let t=h<.25?3:h>.86?5:4;
  if(j===T-1||u===0)t=1;else if(j===0)t+=1;else if(u===1&&j<T-2)t+=1;else if(j===T-2||u===w-1)t-=1;
  else{const p=hash(x>>1,y>>1);if(p<.045)t-=1;   /* a pock */
    if(h>.4&&h<.56){const k=u-w*.4-Math.round(Math.sin(j*.8+id)*1.4);if(k===0&&j>1)t=2;else if(k===1&&j>1)t=5}}   /* a crack down a few blocks */
  out[0]=t;out[1]=id;out[2]=x-u+w/2;out[3]=c*T+T/2}

const FROST=ramp('#4a5578','#7384b4','#a5b7e2','#e2edff');
function hubRoom(b,R,F,seed,api){
  const {W,H,up,dn,lf,rt,deep,air}=F,P=PAD*T,o=[0,0,0,0];
  recess(b,F,HREC,seed,24);
  if(R.id==='hub')facade(b,F,P);
  const M=new Uint8Array(W*H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(air[i])continue;
    const u=up[i],d=dn[i],s=Math.min(lf[i],rt[i]);
    if(u===0&&s===0)continue;
    if(d===0&&hash((x/5)|0,((y/T)|0)+seed)<.16&&hash(x,y)<.85)continue;   /* a chipped lower edge */
    if(d+s<2)continue;
    M[i]=1}
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(!M[i])continue;
    const ry=y-P,u=up[i],d=dn[i],l=lf[i],r=rt[i],s=Math.min(l,r),dd=deep[i]/3,tv=thickV(F,i),th=thickH(F,i);
    if(u>2&&((x&&!M[i-1])||(x<W-1&&!M[i+1])||(y<H-1&&!M[i+W]))){b.a[i]=HINK;continue}
    let t,k=0,bx=x,by=ry;
    if(u<6){   /* paving: slabs of uneven length, a worn bright edge, a shadow line under them */
      const [i2,q,w]=blockAt(x*1.05|0,900+((y/T)|0),seed);k=i2*13+5;bx=x-q+w/2;by=ry-u;const h=hash(i2,seed+77);
      t=u===0?(q===0?5:7):u===1?6:u===5?1:u===4?3:5;if(q===0&&u>0)t=1;else if(q===1&&u>0&&u<4)t=Math.min(6,t+1);if(u>1&&u<4&&h<.3)t--;
      if(u===0&&hash(x>>1,seed+6)<.13)t=6;if(u===2&&hash(x,seed+8)<.1)t=3}
    else if(tv<=26&&th>30&&th<190){   /* a hanging beam: one long stone, a sunk panel, a zigzag cut along it (the pedestal's) */
      const a=l,q=u-6,h=tv-6;k=99;bx=x-l+th/2;by=ry-u;t=q===0?5:4;if(q>=4&&q<=h-6&&a>6&&r>6){t=q===4||a===7?2:3;if(q===h-6||r===7)t=5;else if(q>4&&q<h-6&&q===Math.round((h-1)/2)+Math.abs((a%8)-4)-2)t=1}
      if(d<4)t=d===3?5:2;if(hash(x>>1,y>>1)<.04)t--}
    else{ashlar(x,ry,seed,o);t=o[0];k=o[1];bx=o[2];by=o[3];
      if((Math.floor(ry/T)&1)&&s<14&&t>1)t++;   /* quoins: the corner stones are paler, every second course */
      if(d<5&&u>10){t=d===4?6:d===3?4:d>=1&&(((x%6)+6)%6)<2?1:3}   /* the ceiling's cornice: a moulding over a row of teeth */
      const fall=dd<9?0:dd<30?((dd-9)/7+bay(x,y)*.9)|0:9;t=fall>3?(t<2?0:hash(k,3)<.25?1:0):Math.max(t<2?0:1,t-fall)}
    b.a[i]=stoneOf(bx,by,k)[t<0?0:t>7?7:t]}
  /* frost round the ceiling shaft: a pale crust on every face there, thick on the tops */
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(!M[i])continue;const g=leak.crystals(x,y-P);if(g<=.12)continue;
    const e=Math.min(up[i],dn[i]*1.6,lf[i]*1.4,rt[i]*1.4),m=(g*1.25+n1(x*.19+y*.07,seed)*.7+n1(y*.23,seed+2)*.35-1)*8;if(e>=m||(up[i]===255))continue;
    if(up[i]>2&&((x&&!M[i-1])||(x<W-1&&!M[i+1])||(y<H-1&&!M[i+W])))continue;
    b.a[i]=FROST[e<1?3:e<m*.45?2:e<m*.8?1:0]}
  /* ---- what has crept in ---- */
  const put=(x,y,c)=>{if(x>=0&&y>=0&&x<W&&y<H&&air[y*W+x])b.a[y*W+x]=c};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(!M[i]||up[i]>9)continue;
    const g=leak.roots(x,y-P);if(g<=0)continue;const cover=n1(x*.06,seed+9)*.75+.25*n1(x*.21,seed),m=(cover+g*1.1-1)*9;   /* moss, whole in the far west, then in patches, then none */
    if(m<1||up[i]>=m+Math.abs(Math.sin(x*.4))*2)continue;const u=up[i];b.a[i]=u===0?MO[3]:u===1?MO[2]:u<m-1?MO[1]:MO[0]}
  for(let ty=0;ty<R.h;ty++)for(let tx=0;tx<R.w;tx++){if(R.g[ty][tx]!=='.')continue;
    const yF=(ty+PAD+1)*T-1,yC=(ty+PAD)*T,x0=tx*T,floor=ty<R.h-1&&R.g[ty+1][tx]==='#',ceil=ty>0&&R.g[ty-1][tx]==='#',g=leak.roots(x0,ty*T),h=hash(tx*3+seed,ty*5);
    if(floor){
      if(g>.35)for(let i=0;i<T;i++)if(hash(x0+i,seed+ty)<g*.6)for(let k=0;k<1+hash(x0+i,ty)*3*g;k++)put(x0+i,yF-k,MO[k?2:1]);
      if(g>.5&&h<.3)fern(put,x0+6,yF,seed+tx,6+hash(tx,ty)*6);
      else if(tx!==46&&h>.62&&!(tx>26&&tx<46))grit(put,x0+2,yF,seed+tx,x0,ty*T)}
    if(ceil){
      if(g>.2)for(let n=0;n<2;n++){if(hash(tx*2+n,ty+seed)>g)continue;const L=(8+hash(tx,ty+n)*30*g)|0,X=x0+((hash(tx,n)*11)|0);for(let k=0;k<L;k++)put(X+Math.round(Math.sin(k*.17+tx)*1.6),yC+k,k<L*.4?RSTR[1]:RSTR[0])}
      else if(h<.14&&tx>14&&ty<6)chain(put,x0+5,yC,16+((hash(tx,ty)*34)|0))}
  }
}
/* loose stones, never more than 4 px high */
function grit(put,x,y,s,rx,ry){
  const P=stoneOf(rx,ry,s);for(let n=0;n<3;n++){const X=x+n*3+((hash(s,n)*2)|0),r=hash(n,s);if(r<.3)continue;const w=r>.75?4:2,h=r>.75?3:1;
    for(let j=0;j<h;j++)for(let i=(j===h-1&&h>1?1:0);i<w;i++)put(X+i,y-j,P[j===h-1?5:i===0?4:3])}
}
/* a hanging chain: links face on, then edge on */
const CI=ramp('#15141c','#2e2c3a','#4a4759');
function chain(put,x,y,L){for(let k=0;k<L;k++){const q=k%6;if(q<4){if(q===0||q===3){put(x,y+k,CI[2]);put(x+1,y+k,CI[1])}else{put(x-1,y+k,CI[2]);put(x+2,y+k,CI[1])}}else{put(x,y+k,CI[1]);put(x+1,y+k,CI[0])}}}

/* the wall the great door is set in (render.js paints the door over it): dim courses, no lit tops, its ends broken away so the hall shows */
const FW=ramp('#100f17','#171621','#1e1c2a','#272534');
function facade(b,F,P){
  const {W,H,air}=F,o=[0,0];
  for(let y=P;y<H;y++)for(let x=300;x<564;x++){const i=y*W+x;if(!air[i])continue;const ry=y-P,c=Math.floor(ry/T);
    const lo=322+hash(c,41)*20-(ry<60?(60-ry)*.5:0)-(ry>150?(ry-150)*.35:0),hi=541-hash(c,43)*20+(ry<60?(60-ry)*.5:0)+(ry>150?(ry-150)*.35:0);
    if(x<lo||x>=hi)continue;
    ashlar(x,ry,77,o);const e=Math.min(x-lo,hi-x);let t=o[0]>=5?3:o[0]===4?2:o[0]===3?1:o[0]===2?1:0;
    if(e<1.5)t=0;else if(t>1&&hash(o[1],5)<.35)t--;b.a[i]=FW[t]}
}

/* the room's own layer: a canvas PAD tiles taller than the room, clear where there is air.
   api: {mk, rock(tx,ty), thorns(put), door(put)}: put(x,y,[r,g,b]) in room px */
export function roomLayer(R,api){
  const rock=(tx,ty)=>api.rock(tx,ty),F=fields(R,rock),b=buf(F.W,F.H),seed=(Math.abs(R.at[0]*7+R.at[1]*13)%97)+3,P=PAD*T;
  const put=(x,y,c)=>b.set(x,y+P,((255<<24)|(c[2]<<16)|(c[1]<<8)|c[0])>>>0);
  if(R.biome==='hub'){hubRoom(b,R,F,seed,api);if(R.id==='hub')api.door(put)}
  else rootsRoom(b,R,F,seed,api);
  api.extra(put);
  return toCanvas(b,api.mk);
}
