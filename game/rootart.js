/* The root double jump's art: four thick roots out of his boot soles, drawn live and always BEHIND him.
   The move reads as: coil (a knot of roots bunched under a squashed body) -> whip (they snap down and out, tips a beat late)
   -> trail while he rises -> hang (they curl up and out like a parachute) -> curl back into the boots -> short hooks under the
   boots for the rest of the fall (the root is spent) -> landing: they splay along the floor, grip, and draw in.
   A root is a chain of J joints. Its shape is a few numbers (POSE); step() springs them toward the phase's pose and keeps the
   last LAG steps, and joint i reads the shape a few steps back, so every tip follows through. A root that the engine's burst
   has on a wrapped enemy, or on ground, stretches from the boot to that hold instead.
   Lives OUTSIDE S, like fx.js: render.js calls step() once per world step and clears it on a room or S.t jump. Everything is
   whole pixels, seeded by a counter (no Math.random). Reduced motion: one still pose, no bits.
   Colours: the mascot's root palette (atlas MB: u A a V e, tips g G). */
import {T} from './state.js';
import {FEET} from '../mascot/feet.js';
import {W as CW,CX,SOLE} from './mascot.js';
import {MB} from '../mascot/atlas.js';

const D=Math.PI/180,J=12,LAG=14;
/* shapes. L: length px. o, i: the outer and inner root's heading at the boot, degrees out from straight down.
   bo, bi: how far each has turned by its tip (positive = outward and up). w: wave, degrees. */
const POSE={
  coil: {L:19,o:66,i:34,bo:-330,bi:-210,w:0},
  whip: {L:33,o:34,i:8,bo:-20,bi:-10,w:2},
  trail:{L:31,o:18,i:4,bo:30,bi:16,w:9},
  hang: {L:24,o:26,i:8,bo:215,bi:190,w:8},
  back: {L:14,o:30,i:8,bo:250,bi:230,w:4},
  spent:{L:10,o:34,i:10,bo:200,bi:190,w:6},
  land: {L:24,o:122,i:96,bo:-74,bi:-14,w:0},
};
const KEYS=['L','o','i','bo','bi','w'];
export const COIL=3,WHIP=7,LAND=12;   /* burst steps: 1..COIL knotted, ..WHIP snapping out; LAND: steps the roots stay on the floor */

/* which phase, from S alone (look() uses it for the body too): '' when no burst is live */
export function rootPhase(S){
  const p=S.p,b=S.items.root&&!p.dead&&S.mode!=='intro'?S.roots[S.roots.length-1]:null;
  if(!b||p.ground)return '';
  return b.t<=COIL?'coil':b.t<=WHIP?'whip':p.vy<-1?'trail':p.vy<=1.2&&b.t<24?'hang':'back';
}
/* his body for the phase, over look()'s fields: plain body levels, so the face, leaf and hats are the usual ones */
export function rootLook(S,s,reduce){
  const f=reduce&&rootPhase(S)?'hang':rootPhase(S),face=S.p.face;
  if(!f||f==='back')return false;   /* falling: the ordinary fall pose, with the hooks under his boots */
  if(f==='coil'){s.lv='S2';s.ft='tuck';s.arms=[180,0];s.dir=[face,1]}
  else if(f==='whip'){s.lv='T3';s.ft='together';s.arms=[150,30];s.dir=[face,-1];s.mouth=1}
  else if(f==='trail'){s.lv='T1';s.ft='together';s.arms=[150,30];s.dir=[face,-1]}
  else{s.lv='rest';s.ft='loose';s.arms=[180,0];s.dir=[face,0];s.happy=1}
  s.blink=0;return true;
}

/* ---------- state ---------- */
export const newRoots=()=>({on:0,land:0,c:null,v:null,h:[],bits:[],n:0,lb:0,vx:0,x:0,y:0});
export function clearRoots(r){r.on=0;r.land=0;r.c=r.v=null;r.h.length=0;r.bits.length=0;return r}
function rnd(r){let h=(++r.n)>>>0;h^=h>>>16;h=Math.imul(h,0x7feb352d)>>>0;h^=h>>>15;h=Math.imul(h,0x846ca68b)>>>0;return ((h^h>>>16)>>>0)/4294967296}

/* k: 'clod' (heavy: a short hop, one bounce, gone) or 'leaf' (light: slows at once, rocks down) */
const bit=(r,k,x,y,vx,vy,life)=>r.bits.push({k,x,y,vx,vy,t:0,life,s:rnd(r)*7,b:0});
export function stepRoots(r,S,ev,{R,solid,frozen,reduce}){
  const p=S.p;
  if(reduce||p.dead||S.undo&&S.undo.on){clearRoots(r);return}
  if(frozen)return;
  const cx=p.x+p.w/2,fy=p.y+p.h,b=S.roots[S.roots.length-1];
  if(b&&!p.ground&&b.t<=1&&b!==r.b){   /* a new burst: straight into the knot */
    r.on=1;r.land=0;r.c={...POSE.coil,L:12};r.v={};for(const k of KEYS)r.v[k]=0;r.h=[];r.b=b;
  }
  if(r.on&&!p.ground&&(p.surf||p.cl||p.dt))r.on=0;
  if(r.on&&p.ground){r.on=0;if(ev.includes('land')){r.land=LAND;r.x=cx;r.y=fy;
    for(const s of [-1,1])for(let n=0;n<2;n++)bit(r,'clod',cx+s*(13+n*4),fy-2,s*(.5+rnd(r)*.6),-1.3-rnd(r)*.8,26)}}
  else if(r.land>0)r.land--;
  if(r.on){
    const f=rootPhase(S)||'spent',P=POSE[f],whip=f==='whip',k=f==='coil'?.5:whip?.6:f==='trail'?.2:.14,d=whip?.62:.68;
    for(const q of KEYS){r.v[q]=(r.v[q]+(P[q]-r.c[q])*k)*d;r.c[q]+=r.v[q]}
    r.c.L=Math.max(3,r.c.L);
    r.vx+=(p.vx-r.vx)*.25;
    r.h.unshift({...r.c,d:r.vx,k:r.n});if(r.h.length>LAG)r.h.pop();
    if(b&&b===r.b&&b.t===COIL+1){   /* the snap throws its soil and leaves down and out, never up over him */
      for(const s of [-1,1]){bit(r,'clod',cx+s*6,fy+4,s*(1.1+rnd(r)*.7)+p.vx*.4,1+rnd(r),34);bit(r,'clod',cx+s*10,fy+2,s*(1.9+rnd(r)*.5)+p.vx*.4,-.1+rnd(r)*.5,34);
        bit(r,'leaf',cx+s*(9+rnd(r)*7),fy+5+rnd(r)*7,s*(1+rnd(r)*1.4)+p.vx*.3,-.5+rnd(r),40+rnd(r)*26)}
    }
  }
  let j=0;
  for(const q of r.bits){q.t++;
    if(q.k==='leaf'){q.vx*=.9;q.vy+=(.42-q.vy)*.12;q.x+=q.vx+Math.sin(q.t*.17+q.s)*.35}
    else{q.vy=Math.min(4,q.vy+.2);q.x+=q.vx}
    q.y+=q.vy;
    if(R&&solid(R,Math.floor(q.x/T),Math.floor((q.y+1)/T))&&q.vy>0){
      q.y=Math.floor((q.y+1)/T)*T-1;if(q.k==='clod'&&!q.b){q.b=1;q.vy*=-.35;q.vx*=.5}else{q.vy=q.vx=0;q.life=Math.min(q.life,q.t+8)}}
    if(q.t<q.life)r.bits[j++]=q}
  r.bits.length=j;
}

/* ---------- drawing ---------- */
const GW=112,GH=96,GX=56,GY=36,g=new Uint8Array(GW*GH),dst=new Float32Array(GW*GH);
const CH=['','e','a','A','u','g','G'],E=1,SH=2,MD=3,LT=4,OL=5,GR=6;
/* boots: where the roots leave the soles, cell px facing right ([x, y] per boot, left then right on screen) */
const soles=(ft,flip)=>{const F=FEET[ft]||FEET.stand;
  return F.feet.map(([x,y,rows])=>{const c=x+rows[0].length/2;return [(flip?CW-c:c)-CX,y+rows.length-3-SOLE]}).sort((a,b)=>a[0]-b[0])};
/* one root into the grid: pts [x,y] from boot to tip (grid px), w0 px thick at the boot. Its own outline goes under it, so a
   root crossing another stays a separate root. Light from the upper left: lit edge, bark, shaded edge; green at the tip. */
const N4=[[1,0],[-1,0],[0,1],[0,-1]];
function root(pts,w0,tip=1){
  dst.fill(9);const px=[];let len=0;const cum=[0];
  for(let i=1;i<pts.length;i++){len+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);cum.push(len)}
  if(len<1)return;
  for(let i=1;i<pts.length;i++){const [x0,y0]=pts[i-1],[x1,y1]=pts[i],sl=cum[i]-cum[i-1];if(sl<=0)continue;
    const nx=-(y1-y0)/sl,ny=(x1-x0)/sl,n=Math.ceil(sl*2);
    for(let s=0;s<=n;s++){const f=s/n,x=x0+(x1-x0)*f,y=y0+(y1-y0)*f,u=(cum[i-1]+sl*f)/len,k=Math.round(u*len);
      const r=Math.max(.5,w0/2*(1-u*.78)+(k%9<2&&u>.1&&u<.7?.4:0));   /* knuckles every 9 px */
      for(let Y=Math.floor(y-r);Y<=Math.floor(y+r);Y++)for(let X=Math.floor(x-r);X<=Math.floor(x+r);X++){
        if(X<1||Y<1||X>=GW-1||Y>=GH-1)continue;const dx=X+.5-x,dy=Y+.5-y,q=Math.hypot(dx,dy);if(q>r+.2)continue;
        const j=Y*GW+X;if(q>=dst[j])continue;if(dst[j]===9)px.push(j);dst[j]=q;
        const lit=-(dx*.6+dy*.8)/r;   /* + toward the light */
        let c=lit>.25?LT:lit<-.4?SH:MD;if(k%9===5&&c===MD)c=SH;
        if(tip&&u>.9)c=GR;else if(tip&&u>.78)c=OL;
        g[j]=c|128}}}
  for(const j of px)for(const [a,b] of N4){const m=j+a+b*GW;if(dst[m]===9)g[m]=E}
  for(const j of px)g[j]&=127;
}
/* a small paired leaf where a root ends or forks; d: which way it points (1 right) */
const LEAFS=['.ee..','eGGe.','egGGe','.eee.'];
function leafAt(x,y,d){x=Math.round(x);y=Math.round(y);LEAFS.forEach((r,j)=>{for(let i=0;i<5;i++){const c=r[d>0?i:4-i];if(c==='.')continue;const X=x+(d>0?i:i-4),Y=y+j-2;
  if(X>0&&Y>0&&X<GW&&Y<GH)g[Y*GW+X]=c==='e'?E:c==='G'?GR:OL}})}
/* the chain: each joint reads the shape a little further back in time */
function chain(h,bx,by,s,inner,ph,t,len=1,add=0){
  const pts=[[bx,by]];let x=bx,y=by;
  for(let i=0;i<J;i++){const q=h[Math.min(h.length-1,Math.floor(i*.4))],u=i/(J-1),seg=q.L*len*(inner?.86:1)/J;
    const a=((inner?q.i:q.o)+add+(inner?q.bi:q.bo)*u+Math.sin(t*.28+ph-i*.7)*q.w*(.3+u))*D;
    x+=Math.sin(a)*seg*s-(q.d||0)*u*.55;y+=Math.cos(a)*seg;pts.push([x,y])}
  return pts;
}
/* from the boot to a hold (an enemy the burst wrapped, or the ground it met): taut, bowed a little outward */
function taut(x0,y0,x1,y1,s){
  const pts=[],mx=(x0+x1)/2+s*6,my=(y0+y1)/2;
  for(let i=0;i<=J;i++){const u=i/J;pts.push([(1-u)*(1-u)*x0+2*u*(1-u)*mx+u*u*x1,(1-u)*(1-u)*y0+2*u*(1-u)*my+u*u*y1])}
  return pts;
}
const FAN=[[-1,.4],[-.6,1],[.6,1],[1,.4]];   /* the burst's reach (engine burst()): left outer, left inner, right inner, right outer */
function holds(S,R,b,solid){
  if(!b||b.t>20||b.t<3)return [];
  const n=Math.min(b.t,10),hw=8+n*.9,hh=6+n*3,out=FAN.map(([fx,fy])=>{const dx=fx*hw,dy=fy*hh-4,d=Math.hypot(dx,dy);
    for(let s=3;s<=d;s++){const x=b.x+dx*s/d,y=b.y+dy*s/d;if(solid(R,Math.floor(x/T),Math.floor(y/T)))return {x,y,wx:b.x+dx,wy:b.y+dy}}
    return {x:null,wx:b.x+dx,wy:b.y+dy}});
  const cl=(v,a,c)=>v<a?a:v>c?c:v,p=S.p,taken=new Set();
  for(const i of b.hit){const e=S.ens[i];if(!e)continue;const ex=e.x+e.w/2,ey=e.y+e.h/2;
    [0,1,2,3].filter(k=>!taken.has(k)).sort((a,c)=>Math.hypot(out[a].wx-ex,out[a].wy-ey)-Math.hypot(out[c].wx-ex,out[c].wy-ey)).slice(0,2)
      .forEach(k=>{taken.add(k);out[k].x=cl(p.x+p.w/2,e.x+2,e.x+e.w-2);out[k].y=cl(p.y+p.h,e.y+1,e.y+e.h-1)})}
  return out.map(q=>q.x===null?null:[q.x,q.y]);
}
/* a falling leaf rocking: flat, edge on, flat the other way */
const LEAF3=[['.ee...','eGGee.','egGGGe','.eegge','...ee.'],['..ee.','.eGGe','eGGge','egge.','.ee..'],['...ee.','.eeGGe','eGGGge','eggee.','.ee...']];
const spr=(ctx,rows,x,y)=>rows.forEach((r,j)=>{for(let i=0;i<r.length;i++)if(r[i]!=='.'){ctx.fillStyle=MB[r[i]];ctx.fillRect(x+i,y+j,1,1)}});
const CLOD=[['.ee.','euAe','eAae','.ee.'],['.eee.','euuAe','eAAae','.eae.','..e..']];
/* behind him, after the light: r from newRoots(); st the look() he is drawn with; live: r belongs to this S */
export function drawRoots(ctx,r,S,R,st,ox,oy,t,{solid,reduce,live}){
  const p=S.p;
  if(live)for(const q of r.bits){const x=Math.round(q.x)-ox,y=Math.round(q.y)-oy;
    if(q.life-q.t<8&&(q.t&1))continue;
    if(q.k==='leaf')spr(ctx,LEAF3[[0,1,2,1][((q.t>>3)+(q.s|0))&3]],x-3,y-2);else spr(ctx,CLOD[q.s>4?1:0],x-2,y-3)}
  if(p.dead||p.hide||(!reduce&&p.inv>0&&!p.rez&&(p.inv>>2)&1))return;   /* they blink with him */
  const f=rootPhase(S),run=live&&r.on&&r.h.length;
  const still=reduce&&f&&!p.dt&&!p.cl&&!p.surf;   /* reduced motion keeps one standing shape; else once another move has him the roots are gone for good */
  if(!run&&!(live&&r.land)&&!still)return;
  g.fill(0);
  const land=live&&r.land&&p.ground,cx=Math.round(p.x)+9,sy=Math.round(p.y)+23,B=soles(st.ft,st.flip);
  const h=land?[{...POSE.land,L:POSE.land.L*Math.min(1,r.land/(LAND-4)),d:0}]:run?r.h:[{...POSE[reduce?'hang':f],d:0}];
  const hd=land?[]:holds(S,R,S.roots[S.roots.length-1],solid),tt=reduce?0:t,long=land?0:h[0].L;
  /* back to front: the outer pair, then the inner pair over it */
  for(const k of land?[0,3]:[0,3,1,2]){const s=k<2?-1:1,inner=k===1||k===2,[bx,by]=B[k<2?0:1],x0=GX+bx+(inner?-s*1.5:s*1.5),y0=GY+by-(land?1:0),hk=hd[k];
    const pts=chain(h,x0,y0,s,inner,k*1.7,tt),w=inner?3.4:4.2,b=S.roots[S.roots.length-1];
    /* a held root gives as it is stretched (30..46 px) or late in the burst, and springs back into the free one */
    if(hk){const hx=GX+hk[0]-cx,hy=GY+hk[1]-sy,m=Math.min(1,Math.max(0,(46-Math.hypot(hx-x0,hy-y0))/16),(b.t-2)/2,(21-b.t)/5);
      if(m>0){const q=taut(x0,y0,hx,hy,s);root(pts.map(([x,y],i)=>[x+(q[i][0]-x)*m,y+(q[i][1]-y)*m]),w);continue}}
    if(long>20){   /* side shoots, under their root */
      const a=pts[5],c=pts[8],q=(P,add,l)=>{const z=chain(h.slice(Math.min(3,h.length-1)),P[0],P[1],s,inner,k*2.3+1,tt,l,add);root(z,2,1);return z[z.length-1]};
      const e1=q(a,inner?-42:48,.36);if(!inner)leafAt(e1[0],e1[1],s);if(!inner)q(c,-50,.26)}
    root(pts,w);
    if(long>20&&inner){const e=pts[pts.length-1];leafAt(e[0],e[1],s)}}
  /* on the floor one root a side arches out and grips it: nothing is drawn below his soles' row */
  flush(ctx,cx-GX-ox,sy-GY-oy,ROOTC,land?GY+1:GH);
}
const ROOTC=CH.map(c=>c&&MB[c]);
/* the grid onto the canvas in runs; cols by index: outline, shade, mid, light, then the two tip colours */
function flush(ctx,X0,Y0,cols,yMax=GH){
  for(let y=0;y<yMax;y++)for(let x=0;x<GW;x++){const c=g[y*GW+x];if(!c)continue;let e=x+1;while(e<GW&&g[y*GW+e]===c)e++;
    if(cols[c]){ctx.fillStyle=cols[c];ctx.fillRect(X0+x,Y0+y,e-x,1)}x=e-1}
}
/* the same outlined, lit, tapering stroke for other art (game/getart.js: tendrils, water): lists of points in screen px round
   (cx, cy). yMax: grid rows drawn (48 = nothing below cy) */
export function strokes(ctx,cx,cy,list,cols,yMax=GH){
  g.fill(0);for(const {pts,w,tip} of list)root(pts.map(([x,y])=>[x+GX,y+GH/2]),w,tip?1:0);
  flush(ctx,Math.round(cx)-GX,Math.round(cy)-GH/2,cols,Math.min(GH,yMax));
}
