/* Flood art, drawn in code: water (heightfield surface, depth dither, current streaks, droplets), the board (item, under
   his feet, HUD), the chase's tide and its eel (the other creatures: game/enemyart.js). Called
   from render.js. Fixed meanings: yellow = pickup (the board), red only inside the eel's mouth (danger);
   nothing here glows (the eel reads by its shape). */
import {T,VW,VH,PIECES} from './state.js';
import {B4} from './mascot.js';
import {CW,isLiq,tideCol} from './liquid.js';
import {CHASES,ROOMS} from './rooms/index.js';
import {WITHER,EEL as EEL_T,surgeAt,reachOf} from './chases.js';
import {leadX} from './tide.js';
import {painter,frame,put} from './spritekit.js';
import {BDEMO} from './board.js';
import {ANIM_DASH} from '../mascot/anim_dash.js';   /* the board under him is the one in his dash frames */

const INK='#1A1716',YEL='#FFD94A',YEL2='#F6B92B';
const bay=(x,y)=>(B4[(y&3)*4+(x&3)]+.5)/16;
const hash=(x,y)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
function blit(ctx,rows,x,y,pal,flip){for(let j=0;j<rows.length;j++){const r=rows[j];for(let i=0;i<r.length;i++){const c=r[i];if(c==='.')continue;ctx.fillStyle=pal[c];ctx.fillRect(x+(flip?r.length-1-i:i),y+j,1,1)}}}

/* ---------- water ---------- */
const W={top:'#123e69',deep:'#0b2a4a',abyss:'#081d35',streak:'#2b6aa3',crest:'#8fd2ff',crestD:'#3f80b8',hi:'#d6f1ff',drop:'#bfe6ff'};
const surfOf=(S,tx,ty)=>S.liq&&S.liq.s.find(s=>s.ty===ty&&tx>=s.tx&&tx<s.tx+s.n*CW/T);
/* before the light pass (so the dark dithers it): bodies by depth, current streaks, and each surface's column line */
export function waterBody(ctx,S,R,ox,oy,t){
  const x0=Math.max(0,Math.floor(ox/T)),x1=Math.min(R.w-1,Math.floor((ox+VW)/T)),y0=Math.max(0,Math.floor(oy/T)),y1=Math.min(R.h-1,Math.floor((oy+VH)/T));
  for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){
    if(R.g[ty][tx]!=='~')continue;   /* water only: lava is game/lavaart.js's */
    let d=0;while(d<3&&ty-d-1>=0&&R.g[ty-d-1][tx]==='~')d++;
    const x=tx*T-ox,y=ty*T-oy,top=d===0;
    if(top&&surfOf(S,tx,ty))continue;   /* drawn column by column below */
    ctx.fillStyle=d>=2?W.abyss:d?W.deep:W.top;ctx.fillRect(x,y,T,T);
    if(d===1){ctx.fillStyle=W.abyss;for(let j=0;j<T;j+=2)for(let i=(j>>1)&1;i<T;i+=4)if(bay(i,j)<j/T)ctx.fillRect(x+i,y+j,1,1)}
    if(top){ctx.fillStyle=W.crestD;for(let i=0;i<T;i++)ctx.fillRect(x+i,y+Math.round(1+Math.sin((tx*T+i)*.5+t*.08)),1,1)}   /* no sim (editor swatches) */
  }
  if(!S.liq)return;
  for(const s of S.liq.s){const by=(s.ty+1)*T-oy;if(s.lava||by<0||s.ty*T-oy>VH)continue;
    for(let i=0;i<s.n;i++){const x=s.tx*T+i*CW-ox;if(x<-CW||x>VW)continue;const y=s.ty*T+Math.round(s.h[i])-oy;
      ctx.fillStyle=W.top;ctx.fillRect(x,y+1,CW,by-y-1)}}
  /* currents: short streaks drifting with the flow, two per tile at their own heights */
  for(const k in S.liq.flow){const f=S.liq.flow[k],tx=k%R.w,ty=(k/R.w)|0,x=tx*T-ox,y=ty*T-oy;if(x<-T||x>VW||y<-T||y>VH)continue;
    for(let n=0;n<2;n++){const hy=3+((hash(tx,ty*3+n)*7)|0),off=((hash(ty,tx+n*9)*T+t*f*.8)%T+T)%T;ctx.fillStyle=W.streak;
      for(let i=0;i<3;i++){const px=Math.floor(off+i*Math.sign(f));if(px>=0&&px<T)ctx.fillRect(x+px,y+hy,1,1)}}}
}
/* after the light pass: the surface line itself, so water reads in the dark (dim outside his light), and the droplets */
export function waterCrest(ctx,S,ox,oy,t,L,amb,reduce){
  if(!S.liq)return;
  for(const s of S.liq.s)if(!s.lava)for(let i=0;i<s.n;i++){const x=s.tx*T+i*CW-ox;if(x<-CW||x>=VW)continue;const h=s.h[i],y=s.ty*T+Math.round(h)-oy;if(y<0||y>=VH)continue;
    {const q=tideCol(S.liq,s.tx*T+i*CW);if(q&&q.top<s.ty*T)continue}   /* under a chase's tide: its line is the tide's */
    const lit=(L?L[y*VW+Math.max(0,Math.min(VW-1,x))]:1)+amb;
    ctx.fillStyle=lit>.55?W.crest:W.crestD;ctx.fillRect(x,y,CW,1);
    if(lit>.55&&((i+(t>>3))%9===0||h<-1.2)){ctx.fillStyle=W.hi;ctx.fillRect(x,y,1,1)}
    const v=s.v[i];if(!reduce&&v<-.7&&i%3===0){ctx.fillStyle=W.drop;ctx.fillRect(x,y-2-Math.round(-v*3),1,1);if(v<-1.4)ctx.fillRect(x+1,y-4-Math.round(-v*4),1,1)}}
}

/* over him (and the fish) once drawn: the water in front, a half-dither below the line, so a swimmer is in it, not on it */
export function waterFront(ctx,S,R,ox,oy,b){
  if(!S.liq)return;
  const x0=Math.floor(b.x)-2,x1=Math.ceil(b.x+b.w)+2;
  for(let x=x0;x<=x1;x+=1){const sx=x-ox;if(sx<0||sx>=VW)continue;
    for(const s of S.liq.s){if(s.lava||x<s.tx*T||x>=s.tx*T+s.n*CW)continue;const top=s.ty*T+Math.round(s.h[Math.floor((x-s.tx*T)/CW)]);if(top>b.y+b.h+2||top+T*2<b.y)continue;
      for(let y=Math.max(top+1,Math.floor(b.y)-4);y<=Math.min(b.y+b.h+4,top+T*3);y++){const sy=y-oy;if(sy<0||sy>=VH||!isLiq(R.g[Math.floor(y/T)]?.[Math.floor(x/T)]??'#')&&y>top+2)continue;
        if((sx+sy)&1){ctx.fillStyle=y-top<3?W.crestD:W.top;ctx.fillRect(sx,sy,1,1)}}
      ctx.fillStyle=W.crest;ctx.fillRect(sx,top-oy,1,1)}}
}

/* ---------- the board ---------- */
/* a surfboard, one design everywhere (mascot/anim_dash.js, anim_surf.js): yellow, a pale glint on the deck, two teal stripes under the nose, a fin */
export const BP={k:INK,o:YEL,Y:YEL2,B:'#FFF6C8',T:'#3FC2B5',n:'#0B5A55'};
/* heat-forged (Molten): the same board in dark iron with an ember edge (no glow). Burnt: game/mascot.js */
export const BPF={k:'#5a1c0c',o:'#ff8a3a',Y:'#3a2e2a',B:'#ffcf73',T:'#8a3310',n:'#241a17'};
export const BOARD=ANIM_DASH.frames[1].board.rows;
export const BOARD_UP=['...kk...','..kook..','..koYk..','.kBoYok.','.kBoYok.','.kBoYok.','kBooYook','kBooYook','kBooYook','kBooYook','kBooYook','kTTTTTnk','kTTTTTnk','kBooYook','kBooYook','.kBoYok.','.kBoYok.','.kooYok.','..koYk..','..kkkk..','...knk..','....k...'];   /* the board standing: pointed nose, stringer, one band, a fin */
const BOARD_HUD=['......kk.','.kkkkkok.','koBoToYk.','.kYYnYk..','..kkkk...'];
export function boardItem(ctx,x,y,t,forged){const b=Math.round(Math.sin(t*.06)*1.5);blit(ctx,BOARD_UP,x+2,y-10+b,forged?BPF:BP);if((t>>3)%5===0){ctx.fillStyle='#fff';ctx.fillRect(x+1+((t>>3)%3)*4,y-11+b,1,1)}}
export const boardHud=(ctx,x,y,forged)=>blit(ctx,BOARD_HUD,x,y-1,forged?BPF:BP);
/* the plain board, for the moments his own frame does not carry one (inFrame: the surf and dash poses do): just picked up (board.js boardDemo) it slides
   in along the ground from behind his heel, then he hops on; and under a root burst. Wind, wake and afterimages are game/abilities.js's */
export function boardUnder(ctx,S,ox,oy,t,reduce,inFrame){
  const p=S.p,demo=p.bd>0&&p.bd<BDEMO.go;
  if(inFrame||!(demo||p.bo&&!p.ground)||p.dead||p.hide)return;
  const k=demo&&!reduce?Math.max(0,1-p.bd/12):0,W=BOARD[0].length,x=Math.round(p.x+9)-(W>>1)-ox-p.face*Math.round(26*k*k),y=Math.round(p.y+p.h)-(demo?BOARD.length:3)-oy;
  blit(ctx,BOARD,x,y,S.items.forged&&S.items.board?BPF:BP,p.face<0);
}

/* ---------- the chase's tide and the eel (game/tide.js, game/chases.js) ----------
   The tide is water like a pool's, inset where it runs: the same depth colours under the light pass, dithered darker
   toward its floor, with a current dragging west through it; its line over the light (so it reads in the dark), foam
   riding it, a churn round the eel, and at its leading edge a breaking bore: a foam lip over the level, foam down its
   face, spray thrown ahead and bits of debris tumbling in it. The ripples are the sim's (tide.js stirTide); spray,
   foam and debris are drawn from the clock only, so nothing here is state.
   The eel draws after the light, like the thorns, and gives none: it reads by its shape and by his light on its belly. A
   rearing neck with a pale plated belly toward him and a spined fin down its back, a hooked snout over a jutting chin (red only
   inside the mouth, where a second jaw waits), a pale slit eye under a heavy brow, a frill that spreads as it rears; behind it a
   blotched back that undulates in humps through the water, under the water itself in the water's blues. Honest to the hit (chases.js): its head's
   top is exactly reachOf() over the water, nothing is drawn above it, and its snout is drawn 0..4 px behind S.chase.x,
   so it always touches him where it kills him and nowhere it does not. Its surge (chases.js EEL, from the chase clock):
   cruising jaw half open, then it rears back with the jaw gaping (the telegraph), then the snap: snout to the line, jaw
   shut, spray. Asleep in its lair: coiled under the water, an eye that opens now and then, bubbles.
   Cost: the head is one cached sprite per jaw opening and frill (lazily built), the body is horizontal and vertical runs, about
   1-2k fillRect a frame up close. Reduced motion: no surge, sway, spray or flicker. */
const EEL={ink:'#05080d',r:['#0a101a','#121c2a','#1d2d3f','#2e455a','#4a6779','#7b98a2','#b4c7c1'],bel:['#3a4440','#69725c','#98a07c','#c3c7a0'],
  fin:'#1b3346',finL:'#2b5063',finD:'#10202e',finR:'#5f8796',eye:'#e8eed6',gum:'#c23240',mo:'#7a101c',deep:'#2c050b',t:'#f4efdf',tD:'#a59f8c'};
const FOAM={hi:'#e8f7ff',lo:'#9fcbe8',dim:'#4f86b4',deb:'#5a4630',shell:'#c9b79a'};
/* a 50% checker of colour c, as a pattern (anchored to the canvas, so dithers stay put on screen); one per context */
const PATS=new WeakMap();
function pat(ctx,c){let m=PATS.get(ctx);if(!m)PATS.set(ctx,m={});if(m[c])return m[c];
  const k=document.createElement('canvas');k.width=k.height=2;const x=k.getContext('2d');x.fillStyle=c;x.fillRect(0,0,1,1);x.fillRect(1,1,1,1);return m[c]=ctx.createPattern(k,'repeat')}
const ease=k=>k*k*(3-2*k);
export function tideBody(ctx,S,R,ox,oy){
  const D=S.liq&&S.liq.tide;if(!D)return;const t=S.t;
  const band=(x,a,b,c)=>{if(b>a){ctx.fillStyle=c;ctx.fillRect(x,a,CW,b-a)}};
  for(let i=Math.max(0,Math.floor(ox/CW));i<=Math.min(D.n-1,Math.ceil((ox+VW)/CW));i++){const top=D.top[i];if(top<0)continue;
    const x=i*CW-ox,y=Math.round(top+D.h[i])-oy,b=Math.min(VH,D.bot[i]-oy),y0=Math.max(0,y+1),cl=(a,c)=>Math.max(y0,Math.min(b,y+a));
    /* depth: the top water, a dithered step to the deep, another to the abyss at its floor */
    band(x,y0,cl(9),W.top);band(x,cl(9),cl(13),W.top);band(x,cl(13),cl(22),W.deep);band(x,cl(22),b,W.abyss);
    ctx.fillStyle=pat(ctx,W.deep);ctx.fillRect(x,cl(9),CW,cl(13)-cl(9));ctx.fillStyle=pat(ctx,W.abyss);ctx.fillRect(x,cl(18),CW,cl(22)-cl(18));
  }
  /* the current it drags west: short streaks at hashed depths in its top water, per 12 px of it */
  for(let i=Math.max(0,Math.floor(ox/T)*6);i<=Math.min(D.n-1,Math.ceil((ox+VW)/CW));i+=6){if(D.top[i]<0)continue;
    const top=Math.round(D.top[i]+D.h[i]),dep=D.bot[i]-top;
    for(let n=0;n<2;n++){const hy=3+((hash(i,n*5)*Math.min(18,dep-4))|0);if(hy>=dep-2)continue;const off=((hash(n,i)*T-t*1.3)%T+T)%T,y=top+hy-oy;
      ctx.fillStyle=W.streak;ctx.fillRect(i*CW+Math.floor(off)-ox,y,Math.min(3,T-Math.floor(off)),1)}}
}
export function tideCrest(ctx,S,ox,oy,t,L,amb,reduce){
  const D=S.liq&&S.liq.tide;if(!D)return;
  const c=S.chase,C=c&&CHASES[c.id],R=ROOMS[S.room],rx=R?R.at[0]*T:0,b=C?-(C.dir||1):1;
  const sn=c&&C?c.x-rx:-1e9,lead=c&&C&&C.tide?leadX(c,C)-rx:-1e9,edge=C&&C.tide?C.tide.edge:24;
  const tt=reduce?0:t;
  for(let i=Math.max(0,Math.floor(ox/CW));i<=Math.min(D.n-1,Math.ceil((ox+VW)/CW));i++){const top=D.top[i];if(top<0)continue;
    const wx=i*CW,x=wx-ox,y=Math.round(top+D.h[i])-oy;if(y<1||y>=VH||x<0||x>=VW)continue;
    const lit=(L?L[y*VW+x]:1)+amb,on=lit>.55,end=(i>0&&D.top[i-1]<0)||(i<D.n-1&&D.top[i+1]<0);
    const u=(wx-lead)*b,v=(wx-sn)*b;   /* u: px behind the bore's front; v: px behind the eel's snout */
    ctx.fillStyle=on?W.crest:W.crestD;ctx.fillRect(x,y,CW,1);
    const fo=on?FOAM.hi:FOAM.dim,fl=on?FOAM.lo:W.crestD;
    if(u>=0&&u<edge+14){   /* the bore: foam thick on its face, a lip standing over the level behind it */
      const k=u<edge?1:1-(u-edge)/12,v2=u-edge+5,hl=v2>=0&&v2<19?Math.round((v2<5?8*v2/5:8*(1-(v2-5)/14))+(reduce?0:hash(i,tt>>2)*1.5)):0;   /* the lip: steep in front, long behind */
      if(hl>0){ctx.fillStyle=on?W.top:W.deep;ctx.fillRect(x,y-hl+1,CW,hl);ctx.fillStyle=on?W.crest:W.crestD;ctx.fillRect(x,y-hl,CW,1)}
      if(v2<9){ctx.fillStyle=fo;ctx.fillRect(x,y-hl-(v2<5?1:0),CW,v2<5?3:1)}   /* foam capping its front */
      if(v2>=0&&v2<3&&!reduce){ctx.fillStyle=fl;ctx.fillRect(x-b*(3-v2)*CW,y-hl+2+v2,CW,2)}   /* the curl tumbling over in front */
      {const h=Math.min(Math.round(2+3*k),D.bot[i]-oy-y-1);if(h>0){ctx.fillStyle=pat(ctx,fo);ctx.fillRect(x,y+1,CW,h)}}
      if(u<edge&&!reduce&&hash(i>>1,(tt>>2)+i)<.5){const h=Math.min(Math.round(4+6*hash(i,tt>>3)),D.bot[i]-oy-y-4);if(h>0){ctx.fillStyle=pat(ctx,fl);ctx.fillRect(x,y+3,CW,h)}}   /* foam pouring down the face */
      continue}
    if(end){ctx.fillStyle=W.hi;ctx.fillRect(x,y-1-(reduce?0:((t>>2)+i)&1),CW,1);continue}   /* foam where it laps a wall */
    const near=v>-18&&v<60,dens=near?.55:.14;
    if(hash(Math.floor((wx+tt*.6)/4),near?3:7)<dens){ctx.fillStyle=fo;ctx.fillRect(x,y-(near&&hash(i,tt>>2)<.4?1:0),CW,1);if(near){ctx.fillStyle=pat(ctx,fl);ctx.fillRect(x,y+1,CW,2)}}
    else if(on&&(i+(t>>3))%9===0){ctx.fillStyle=W.hi;ctx.fillRect(x,y,1,1)}
  }
  if(reduce||!c||!C||!C.tide||lead<-1e8)return;
  /* spray thrown ahead off the lip, and debris tumbling in the face (clock-only arcs) */
  const yAt=wx=>{const q=tideCol(S.liq,wx);return q?Math.round(q.top+D.h[q.i])-oy:null};
  const ly=yAt(lead+b*edge);if(ly===null)return;
  for(let k=0;k<9;k++){const p=(t+k*11)%30,x=Math.round(lead+b*(edge-2-p*(.7+hash(k,1)*.6)))-ox,y=Math.round(ly-6-p*(1.3+hash(k,2))+p*p*.075);
    if(y>=ly+4||x<0||x>=VW||y<0)continue;ctx.fillStyle=p<8?FOAM.hi:FOAM.lo;ctx.fillRect(x,y,1,1)}
  for(let k=0;k<2;k++){const u=5+k*10+Math.round(Math.sin(t*.09+k*2)*2),wx=lead+b*u,y0=yAt(wx);if(y0===null)continue;const x=Math.round(wx)-ox,y=y0+4+k*2+((t>>4)&1);
    ctx.fillStyle=k?FOAM.shell:FOAM.deb;if((t>>3)&1)ctx.fillRect(x,y,3,1);else ctx.fillRect(x+1,y-1,1,3)}
}
/* over him: the tide in front of his feet (waterFront's dither) */
export function tideFront(ctx,S,ox,oy,b){
  const D=S.liq&&S.liq.tide;if(!D)return;
  for(let x=Math.floor(b.x)-2;x<=Math.ceil(b.x+b.w)+2;x++){const i=Math.floor(x/CW),sx=x-ox;if(i<0||i>=D.n||D.top[i]<0||sx<0||sx>=VW)continue;
    const top=Math.round(D.top[i]+D.h[i]);if(top>b.y+b.h+2||top<b.y-4)continue;
    for(let y=top+1;y<=Math.min(b.y+b.h+2,D.bot[i]-1);y++){const sy=y-oy;if(sy>=0&&sy<VH&&(sx+sy)&1){ctx.fillStyle=y-top<3?W.crestD:W.top;ctx.fillRect(sx,sy,1,1)}}
    ctx.fillStyle=W.crest;ctx.fillRect(sx,top-oy,1,1)}
}

/* the head, facing west: snout tip at x 0, crown at y 0; the lower jaw hinged at (HX,HY), open by g 0..1; the frill behind it laid back
   (fr 0), half up (1) or spread (2). mode 0 lit, 1 white (his death's flash), 2 under the water, in its blues. Built once each */
const HX=31,HY=18,JL=32,HW=72,HH=50,GN=9,HEADS={};
const lerpPts=(P,x)=>{for(let k=1;k<P.length;k++)if(x<=P[k][0]){const [x0,y0]=P[k-1],[x1,y1]=P[k];return y0+(y1-y0)*(x-x0)/(x1-x0)}return P[P.length-1][1]};
/* a hooked snout, a dip behind it, a heavy brow, and the skull running down into the nape */
const TOP=[[0,11],[2,8],[5,6.6],[8,7.4],[13,6.8],[17,3],[20,.4],[24,0],[31,.3],[38,2.2],[46,7],[52,13],[54,17]],LIP=[[0,18],[3,19],[6,16],[12,14.5],[20,15.5],[27,18],[31,19]],THROAT=[[31,19],[38,24],[46,27],[54,25]];
const UPT=[[1,4],[4,7],[8,4],[11,5],[15,3],[18,4],[22,3],[25,2]],LOT=[[4,2],[8,3],[12,3],[16,4],[20,3],[24,5],[28,7]];
/* its hide: dark blots in a paler net, a cell every n px; how deep in a blot a point is, 0 none */
const blot=(x,y,n)=>{const i=Math.floor(x/n),j=Math.floor(y/n);let m=9;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const I=i+a,J=j+b,dx=x-(I+.3+hash(I,J)*.4)*n,dy=y-(J+.3+hash(J,I+9)*.4)*n;m=Math.min(m,Math.hypot(dx,dy*1.1)/n)}return m<.3?2:m<.42?1:0};
const LR=['#040810','#071120','#0c1c30','#122b46','#1d4668'],DEEP=h=>{const l=(parseInt(h.slice(1,3),16)*.3+parseInt(h.slice(3,5),16)*.59+parseInt(h.slice(5,7),16)*.11)/255;return h===EEL.eye?'#7f95a0':h===EEL.mo||h===EEL.gum||h===EEL.deep?'#1a0f1e':LR[Math.min(4,l*8|0)]};
/* the same, looked up: its neck and back ask for a few thousand of these a frame */
const BLOTS={},blotAt=(x,y,n)=>{if(x<0||x>255||y<0||y>255)return 0;const B=BLOTS[n]||(BLOTS[n]=new Uint8Array(65536)),i=y<<8|x;return (B[i]||(B[i]=blot(x,y,n)+1))-1};
function headSprite(gi,mode,fr=0){
  const key=gi*9+fr*3+mode;if(HEADS[key])return HEADS[key];
  const c=document.createElement('canvas');c.width=HW;c.height=HH;const x2=c.getContext('2d'),img=x2.createImageData(HW,HH),d=img.data;
  const g=gi/(GN-1),th=g*.62,cs=Math.cos(th),sn=Math.sin(th),R=EEL.r;
  const cols={};const rgb=h=>cols[h]||(cols[h]=[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]);
  const put=(x,y,h,keep)=>{x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=HW||y>=HH)return;const [r,gg,b]=rgb(mode===1?'#ffffff':mode===2&&!keep?DEEP(h):h),o=(y*HW+x)*4;d[o]=r;d[o+1]=gg;d[o+2]=b;d[o+3]=255};
  /* the frill first: spines from behind the gill, a torn web between them */
  {const rx=46,ry=12,N=6,sp=n=>{const q=n/(N-1),an=[.75,.32,-.12][fr]+q*[.5,.95,1.4][fr];return [Math.cos(an),Math.sin(an),(fr===2?25:fr?21:17)*(1-.3*Math.abs(q-.4))]},S=[];for(let n=0;n<N;n++)S.push(sp(n));
    for(let y=0;y<HH;y++)for(let x=rx;x<HW;x++){const dx=x-rx,dy=y-ry,r=Math.hypot(dx,dy),an=Math.atan2(dy,dx);for(let n=0;n<N-1;n++){const a0=Math.atan2(S[n][1],S[n][0]),a1=Math.atan2(S[n+1][1],S[n+1][0]);if(an<a0||an>a1)continue;const q=(an-a0)/(a1-a0),e=(S[n][2]*(1-q)+S[n+1][2]*q)*(1-.75*q*(1-q));
        if(r<e)put(x,y,r>e-1.3?EEL.finR:q<.3?EEL.finD:r>e-5&&((x+y)&1)?R[4]:EEL.finL)}}
    for(const [a,b,l] of S)for(let k=6;k<l+2;k++)put(rx+a*k,ry+b*k,k>l-3?R[6]:k>l*.55?R[5]:R[4])}
  const jaw=(x,y)=>{const dx=HX-x,dy=y-HY,s=dx*cs+dy*sn,n=-dx*sn+dy*cs,tk=8.6-s*.17+2.4*Math.exp(-(((s-27)/4)**2));if(s<-3||s>JL||n<0||n>tk)return null;if(s>JL-4&&(n-tk*.45)**2/(tk*tk*.32)+((s-JL+4)/4.4)**2>1)return null;return {s,n,tk}};
  for(let y=0;y<HH;y++)for(let x=0;x<56;x++){
    const yt=lerpPts(TOP,x),yl=x<=HX?lerpPts(LIP,x):lerpPts(THROAT,x),t0=Math.round(yt);
    if(y>=t0&&y<=yl){   /* the skull and upper jaw: lit from over his side, dark under the brow and along the lip */
      const v=(y-yt)/(yl-yt);if(mode===2&&y===t0){put(x,y,W.streak,1);continue}
      let k=5-v*4.3-Math.max(0,x-34)*.045+(x<10?.5:0)+(bay(x,y)-.5)*.9;const cheek=((x-37)/8)**2+((y-17)/6)**2;if(cheek<1)k+=(1-cheek)*2.1-(y>19?1:0);   /* the jaw's muscle */
      if(x>12&&v>.12){const q=blot(x,y+3,7);if(q)k-=q*.75}
      if(x<=HX&&yl-y<2)k=yl-y<1?.4:Math.min(k,1.4);if(x>HX+2&&yl-y<3)k=Math.min(k,1);
      put(x,y,y===t0?R[x>2&&x<34?6-(hash(x,3)<.3?1:0):5]:R[Math.max(0,Math.min(5,Math.floor(k)))]);continue}
    const j=jaw(x,y);
    if(j){const q=j.n/j.tk;put(x,y,j.n<1.1?(g>.1?EEL.gum:R[1]):q>.86?EEL.bel[0]:q>.6?EEL.bel[j.s>20?2:1]:R[Math.max(1,Math.min(4,Math.floor(3.6-q*2.4+(j.s-16)*.05+(bay(x,y)-.5))))]);continue}   /* the lower jaw: a jutting chin, pale beneath */
    if(x>=1&&x<=HX+2&&y>yl){const dx=HX-x,dy=y-HY,n=-dx*sn+dy*cs;if(n<0&&g>.05){const r=Math.hypot(dx,dy),e=Math.min(y-yl,-n);   /* inside: gum, ribbed palate, a black gullet; a web of skin at the corner */
      put(x,y,r<6+g*2?EEL.gum:e<1.3?EEL.gum:r<17?EEL.deep:y-yl<4&&(x&3)===0?EEL.gum:EEL.mo)}}
  }
  /* the second jaw, down its throat, comes forward as it gapes */
  if(g>.55){const m=th*.5,l=10+(g-.55)*18,cx=Math.cos(m),sx=Math.sin(m);for(let k=6;k<=l;k++)for(let w=-2;w<=2;w++){if(k>l-3&&w===0)continue;put(HX-k*cx+w*sx,HY+k*sx+w*cx,Math.abs(w)===2?EEL.mo:k>l-1?EEL.t:w<0?'#e0646c':EEL.gum)}}
  /* nostril, brow, the eye set back in its socket, folds and a round gill behind the jaw */
  put(4,9,EEL.ink);put(5,9,EEL.ink);put(4,8,R[6]);
  for(const [y,a,b] of [[5,19,27],[6,18,28],[7,18,28],[8,18,28],[9,19,27],[10,21,26]])for(let x=a;x<=b;x++)put(x,y,EEL.ink);
  for(const [y,a,b] of [[6,22,26],[7,20,26],[8,20,26],[9,21,25]])for(let x=a;x<=b;x++)put(x,y,EEL.eye);
  for(let y=6;y<10;y++)put(22,y,EEL.ink);put(23,7,EEL.ink);put(23,8,EEL.ink);put(26,8,EEL.tD);put(25,9,EEL.tD);put(24,9,EEL.tD);
  for(let x=16;x<=30;x++){const y=Math.round(6.4-(x-16)*.2);put(x,y,EEL.ink);put(x,y-1,R[x<27?5:4])}for(const [x,y] of [[20,11],[21,11],[22,12],[23,12],[24,12],[25,12],[26,11]])put(x,y,R[4]);
  for(let k=0;k<8;k++)put(44+(k>4?-1:k<2?-1:0),12+k,EEL.ink);for(let k=1;k<7;k++)put(45,12+k,R[4]);for(let k=0;k<6;k++)put(48+(k>3?-1:0),13+k,R[0]);
  /* teeth: hooked needles, the fang under the snout and the one in the chin the longest */
  const tooth=(x,y,dx,dy,len)=>{for(let k=0;k<len;k++){const X=x+dx*k+(len>4?k*k*.05:0),Y=y+dy*k;put(X,Y,k===len-1?EEL.tD:EEL.t);if(len>4&&k<len-3)put(X+1,Y,EEL.t)}};
  for(const [x,len] of UPT)tooth(x,Math.floor(lerpPts(LIP,x))+1,.12,1,len);
  for(const [s,len] of LOT)tooth(HX-s*cs-sn,HY+s*sn-cs,-sn+.1,-cs,len);
  /* two barbels off the chin */
  for(const [s,l] of [[22,5],[26,7]]){const tk=8.6-s*.17+1.6,bx=HX-s*cs+tk*sn,by=HY+s*sn+tk*cs;for(let k=0;k<l;k++)put(bx+k*k*.09,by+k,k<l-2?R[4]:R[6])}
  x2.putImageData(img,0,0);return HEADS[key]=c;
}
/* the surge's look at a chase: back (px the snout is drawn behind the line, 0..4), the jaw's opening, coil (rearing) */
function surgeLook(c,C,t,reduce){
  if(reduce)return {back:2,gape:.35,coil:0};
  if(!c.on)return {back:2,gape:.15,coil:0};
  if(c.t<=0)return {back:2,gape:.6+.3*Math.sin(t*.16),coil:.5};   /* rising out of the lair, it roars */
  const p=surgeAt(c),W0=EEL_T.wind,SN=EEL_T.snap,ST=SN-2;
  if(p<W0)return {back:2,gape:.3+.1*Math.sin(p*.2),coil:0};
  if(p<ST){const k=ease((p-W0)/(ST-W0));return {back:2+2*k,gape:.3+.7*k,coil:k}}   /* the telegraph: rearing back, the jaw gaping */
  if(p<=SN)return {back:0,gape:p===SN?0:p===ST?.75:.35,coil:.4};   /* the snap */
  const k=(p-SN)/(EEL_T.surge-SN);return {back:2*k,gape:.3*k,coil:0};
}
/* the eel's head top (world px y): the hit's reach over the water, then sinking away once outrun */
function eelTop(c,C){const wk=c.on?0:Math.min(1,c.w/WITHER);return {top:c.y-reachOf(c,C)+wk*(C.tide.reach+24),wk}}
export const eelGeom=(c,C)=>eelTop(c,C);   /* tests: the drawn head's top */
const hardT=(S,c)=>c===undefined||c==='#'||c==='='||c==='X'||(c==='G'&&S.gate<.5);
/* clip to the open tiles in a screen box, so the eel never draws over rock */
function clipOpen(ctx,S,R,ox,oy,x0,y0,x1,y1){
  ctx.beginPath();const tx0=Math.floor((x0+ox)/T),tx1=Math.floor((x1+ox)/T),ty0=Math.floor((y0+oy)/T),ty1=Math.floor((y1+oy)/T);
  for(let ty=ty0;ty<=ty1;ty++){let a=-1;for(let tx=tx0;tx<=tx1+1;tx++){const open=tx<=tx1&&(ty<0||ty>=R.h||tx<0||tx>=R.w||!hardT(S,R.g[ty][tx]));
    if(open&&a<0)a=tx;else if(!open&&a>=0){ctx.rect(a*T-ox,ty*T-oy,(tx-a)*T,T);a=-1}}}
  ctx.clip();
}
/* the visible water line (room px y) at room px x near level y: the tide's there, else a pool surface above it */
function waterAt(S,x,y){let w=y;const L=S.liq;if(!L)return w;const q=tideCol(L,x);if(q)return Math.min(w,q.top);
  for(const s of L.s)if(!s.lava&&x>=s.tx*T&&x<s.tx*T+s.n*CW&&s.ty*T<w&&s.ty*T>y-3*T)w=s.ty*T;return w}
export function drawEel(ctx,S,R,ox,oy,t,reduce,flash){
  const c=S.chase,C=c?CHASES[c.id]:CHASES[R.biome];if(!C||!C.tide)return;
  const f=C.dir||1,b=-f,ax=R.at[0]*T,ay=R.at[1]*T;
  if(!c)return lair(ctx,S,R,C,ax,ay,ox,oy,t,reduce,b);
  const g=eelTop(c,C),sx=Math.round(c.x-ax)-ox,top=Math.round(g.top-ay)-oy,wy=Math.round(waterAt(S,c.x-ax+(-(C.dir||1))*16,c.y-ay))-oy,wk=g.wk,tt=reduce?0:t;   /* wy: the water it rises from (a pool over the tide's level, in the lair) */
  const X0=Math.min(sx,sx+b*230),X1=Math.max(sx,sx+b*230);if(X1<-4||X0>VW+4||top>VH)return;
  const L=surgeLook(c,C,t,reduce),bk=Math.round(L.back);   /* his death's flash whitens only its head, the part that got him */
  const X=u=>sx+b*u,run=(u0,u1,y,h,n=1)=>{if(u1<u0)return;const a=X(u0),z=X(u1);ctx.fillStyle=h;ctx.fillRect(Math.min(a,z),y,Math.abs(z-a)+1,n)};
  const vrun=(u,y0,y1,h)=>{if(y1<y0)return;ctx.fillStyle=h;ctx.fillRect(X(u),y0,1,y1-y0+1)};
  const LV=(y,k)=>LR[Math.max(0,k-(y>wy+26?1:0))];   /* under the water: itself, in the water's blues, a step darker further down */
  ctx.save();clipOpen(ctx,S,R,ox,oy,X0-4,Math.max(0,top-72),X1+4,Math.min(VH,wy+48));   /* room for the spray over its head */
  /* the back: a segmented body behind the neck, long humps travelling back through the water (the swim), a finned ridge */
  const em=Math.max(0,Math.min(1,reachOf(c,C)/C.tide.reach))*(1-wk),u0=bk+12,len=200,lam=78,A=17*em*(1+.3*L.coil),om=(reduce?0:t*.07)+(c.on?0:c.w*.05);   /* em: how far it has come up out of the water */
  const spine=k=>{const q=k/len,env=k<24?k/24:q>.7?1-(q-.7)*1.4:1;return wy+9+(1-em)*16-A*env*Math.sin((k-6)*2*Math.PI/lam-om)};
  const H=EEL.r,lvl=v=>H[v<0?0:v>5?5:v|0];
  for(let k=0;k<=len;k++){const u=u0+k,q=k/len,yc=spine(k),th=Math.max(5,20*(1-.7*q)),yt=Math.max(top,Math.round(yc-th/2)),yb=Math.round(yc+th/2),x=X(u);if(x<-1||x>VW||yb<yt)continue;   /* never over its head's top: the reach line */
    if(yb>wy){const y0=Math.max(yt,wy+1),n=yb-yt;vrun(u,y0,yb,LV(y0,1));if(yt+n*.6>y0)vrun(u,y0,yt+Math.round(n*.6),LV(y0,2));if(yt+n*.3>y0)vrun(u,y0,yt+Math.round(n*.3),LV(y0,k%9<2?2:3));if(yt>wy+1)vrun(u,yt,yt,LV(y0,4))}if(yt>wy)continue;   /* under the water: its shadow, its back catching the light */
    const ya=Math.min(yb,wy),sl=spine(k+3)-spine(k-3),L0=4.4-Math.max(-1.2,Math.min(1.2,-sl*.09));   /* the side of a hump toward him takes the light */
    vrun(u,yt,ya,H[1]);for(let y=yt+1,n=0;y<=Math.min(ya,yt+15);y+=3,n++){const bl=blotAt(k,n*3+40,9);vrun(u,y,Math.min(ya,y+2),lvl(L0-n*.85-bl*.9+(k&1)*.35))}
    vrun(u,yt,yt,L0>4?H[6]:H[5]);
    if(ya===yb){vrun(u,Math.max(yt,yb-3),yb,EEL.bel[1]);vrun(u,yb,yb,EEL.bel[0])}   /* its belly, where a hump clears the water */
    /* the dorsal fin: long spines leaning back, a scalloped web */
    const fk=k%7,fh=k>6?Math.round((fk===0?7:4.4-Math.abs(fk-3.5)*-.35+Math.sin(k*.2-om*2))*(th/20)*(1-wk)):0;
    if(fh>0&&yt-fh>=top){vrun(u,yt-fh,yt-1,fk===0?H[4]:fk<3?EEL.finD:EEL.fin);vrun(u,yt-fh,yt-fh+(fk===0?1:0),fk===0?H[6]:EEL.finR)}
    if(yt<wy&&yb>=wy&&!reduce&&hash(k,t>>2)<.45){ctx.fillStyle=FOAM.hi;ctx.fillRect(x,wy-(hash(k,(t>>2)+1)<.3?1:0),1,1)}   /* foam where it breaks the water */
  }
  /* the tail fan at its end, mostly under the water */
  {const u=u0+len,yc=spine(len);for(let j=-8;j<=8;j++){const w=Math.round(8-Math.abs(j)*.55+(reduce?0:Math.sin(t*.2+j*.5)*1.2)),y=Math.round(yc+j);if(y>=top)run(u,u+w,y,y>wy?LV(y,(j&3)===0?3:2):Math.abs(j)>6||(j&3)===0?EEL.finR:EEL.fin)}}
  /* the neck: a thick chest out of the water tapering up to the head, rows from under the head to just below the line;
     its front (toward him, in his light) a pale plated belly, its back dark under a fin with a lit edge */
  const nh=Math.max(1,wy-top);
  let fl=wy+1;{const tx=Math.floor((c.x-ax+b*8)/T);while(fl<wy+120&&!hardT(S,R.g[Math.floor((fl+oy)/T)]?.[tx]))fl++}   /* the floor under its snout: the hit reaches all the way down */
  for(let y=top+12;y<fl;y++){const d=y-top,rel=Math.min(1,d/nh),sw=reduce?0:Math.max(0,1.2+1.2*Math.sin(d*.08-t*.05));
    const uf=bk+1+Math.round(3.5*Math.sin(Math.PI*Math.min(1,rel*1.1))+sw*(1-rel)*.6),ub=bk+Math.round(24+28*Math.max(0,Math.min(1,1-(d-22)/28))**1.7+17*rel**2.4+L.coil*5*Math.sin(Math.PI*rel)+(reduce?0:Math.sin(d*.06-t*.04)*1.3*(1-rel)));   /* a thick nape under the skull's back, a waist, a broad base */
    if(y>wy){const ue=Math.max(uf+14,ub-Math.round((y-wy)*.6));const m=d%5,bw=Math.min(8,ue-uf-6);run(uf,ue,y,LV(y,1));run(uf+bw+1,uf+Math.round((ue-uf)*.62),y,LV(y,2));run(uf,uf+bw,y,LV(y,m===0?1:m===1?4:3));run(ue-1,ue,y,LV(y,0));if(y===wy+1)run(uf,ub,y,W.streak);continue}   /* its front still on the line down there */
    const w=ub-uf,bw=5+Math.round(3*rel),m=d%5,m2=(d+4)%5;
    /* round: light down the side toward him, falling off to its dark back, a cold rim from the water on the far edge */
    const n0=uf+bw+1,q=(w-bw)/5;run(uf,ub,y,H[1]);run(n0,n0+Math.round(q*.8),y,H[4]);run(n0+Math.round(q*.8)+1,n0+Math.round(q*2),y,H[3]);run(n0+Math.round(q*2)+1,n0+Math.round(q*3.4),y,H[2]);
    if(y&1){run(n0+Math.round(q*.8)+1,n0+Math.round(q*.8)+1,y,H[4]);run(n0+Math.round(q*2)+1,n0+Math.round(q*2)+1,y,H[3]);run(n0+Math.round(q*3.4)+1,n0+Math.round(q*3.4)+1,y,H[2])}
    for(let u=n0+1,r=0;u<ub-2;u++){const k=blotAt(u-uf+20,d,8);if(k>1)r++;else if(r){run(u-r,u-1,y,(u-n0)<q*2?H[2]:H[0]);r=0}}   /* its blots */
    run(ub-1,ub,y,H[0]);if(y&1)run(ub,ub,y,H[3]);
    const pl=(u0,u1,k)=>run(u0,u1,y,EEL.bel[k===0?0:k===1?3:k===4?1:2]);pl(uf+1,uf+(bw>>1),m);pl(uf+(bw>>1)+1,uf+bw,m2);run(uf,uf,y,m===0?EEL.bel[0]:EEL.bel[1]);run(n0-1+(y&1),n0-1+(y&1),y,H[0]);   /* belly plates, curved, each lit along its upper edge */
    if(d>26){const fk=(d+(reduce?0:(t>>4)&1))%8,fw=Math.max(2,Math.round((fk===0?7:3.2+Math.abs(fk-4)*.5)*Math.min(1,(d-22)/16)*(1+L.coil*.25)));run(ub+1,ub+fw,y,fk===0?H[4]:fk<4?EEL.fin:EEL.finD);run(ub+fw,ub+fw,y,fk===0?H[6]:EEL.finR)}
  }
  /* the head, its crown on the reach line; under the water only its shadow */
  {const gi=Math.round(Math.max(0,Math.min(1,L.gape))*(GN-1)),hx=b>0?sx+bk:sx-bk-HW+1,fr=L.coil>.55?2:L.coil>.2||L.gape>.55?1:0;
    const one=(mode,y0,y1)=>{if(y1<=y0)return;ctx.save();ctx.beginPath();ctx.rect(hx-1,y0,HW+2,y1-y0);ctx.clip();
      if(b>0)ctx.drawImage(headSprite(gi,mode,fr),hx,top);else{ctx.translate(hx+HW,top);ctx.scale(-1,1);ctx.drawImage(headSprite(gi,mode,fr),0,0)}ctx.restore()};
    one(flash?1:0,top-1,wy+1);one(2,wy+1,top+HH+1)}
  /* the water at its neck: a foam collar, bow spray ahead of it, a burst at each snap and at the breach */
  if(top<wy){const a=bk+Math.round(17-15),z=bk+34;for(let u=a-3;u<=z;u++)if(reduce||hash(u,t>>2)<.6){ctx.fillStyle=hash(u,(t>>2)+5)<.5?FOAM.hi:FOAM.lo;ctx.fillRect(X(u),wy-(hash(u,t>>1)<.25?1:0),1,1)}}
  if(!reduce&&c.on&&c.t<0&&top>=wy-2){for(let k=0;k<5;k++){const p=(t+k*13)%40,y=Math.min(top+4,wy+30)-p;if(y>wy+1){ctx.fillStyle='#8fc3e6';ctx.fillRect(X(bk+8+k*7+Math.round(Math.sin(p*.2+k))),y,1,1)}}}   /* bubbles off its rising head */
  if(!reduce&&c.on&&top<wy){
    for(let k=0;k<6;k++){const p=(t+k*7)%22,x=X(bk+1-Math.round(p*(.5+hash(k,4)*.5))),y=wy-Math.round(p*(1.3+hash(k,5))-p*p*.08);if(y<wy){ctx.fillStyle=p<6?FOAM.hi:FOAM.lo;ctx.fillRect(x,y,1,1)}}
    const sp=surgeAt(c),q=sp<0?99:(sp-EEL_T.snap+EEL_T.surge)%EEL_T.surge,bt=c.t-BREACH(C);
    const burst=(tau,n,u0,u1,vy,sp2)=>{for(let k=0;k<n;k++){const u=u0+hash(k,11)*(u1-u0),vx=(hash(k,12)-.6)*sp2,v=vy*(.5+hash(k,13)*.7),y=wy-Math.round(v*tau-.11*tau*tau),x=X(Math.round(u+vx*tau));
      if(y<wy){ctx.fillStyle=tau<6||k%3===0?FOAM.hi:FOAM.lo;ctx.fillRect(x,y,k%4===0?2:1,k%4===0?2:1)}}};
    if(q<26)burst(q,14,bk,bk+30,3.2,1.6);
    if(bt>=0&&bt<50){burst(bt,40,bk-8,bk+48,5,2.6);burst(Math.max(0,bt-6),18,bk+4,bk+30,3.4,1.2);   /* the breach: a column of water thrown up, a second wave of it */
      if(bt<16)for(let u=bk-8;u<=bk+46;u++){const h=Math.round((12-bt*.75)*Math.sin(Math.PI*(u-bk+8)/54)*(.55+.45*hash(u,bt>>1)));if(h>0){ctx.fillStyle=FOAM.lo;ctx.fillRect(X(u),wy-h,1,h);ctx.fillStyle=FOAM.hi;ctx.fillRect(X(u),wy-h,1,Math.min(h,2))}}}   /* a dome of white water where it broke through */
  }
  ctx.restore();
}
const BREACH=C=>-Math.floor(C.beat*C.tide.reach/(C.tide.reach+24));   /* the chase clock frame its head breaks the water (chases.js eelBeats) */
/* asleep in its lair, before the chase: coiled under the water, its eye opening now and then, bubbles rising */
function lair(ctx,S,R,C,ax,ay,ox,oy,t,reduce,b){
  const k=PIECES.indexOf(R.biome);if(k<0||S.pieces[k]||!R.pedestals.length)return;
  const x=C.from*T-ax-ox;if(x<-80||x>VW+80)return;
  const pool=S.liq&&S.liq.s.find(s=>!s.lava&&C.from*T-ax>=s.tx*T&&C.from*T-ax<s.tx*T+s.n*CW),sy=pool?pool.ty*T-oy:C.tide.lv[0][1]-ay-oy,y=sy+27;
  const q=t%320,eye=reduce?2:q<8||q>=146&&q<154?1:q<150?2:0,br=reduce?0:wave4(t);
  ctx.save();clipOpen(ctx,S,R,ox,oy,x-80,Math.max(0,y-40),x+80,Math.min(VH,y+40));put(ctx,frame(`lair|${eye}|${br}|${b}`,()=>{const P=painter(104,48,30,24,0,-b);asleep(P,eye,br);return P}),x+(b<0?-1:0),y);ctx.restore();
  if(!reduce)for(let n=0;n<3;n++){const p=(t+n*97)%170,bx=Math.round(x+b*(10+n*13)+Math.sin(p*.15+n)*1.5),by=Math.round(y-8-p*.22);if(by>sy+1){ctx.fillStyle='#8fc3e6';ctx.fillRect(bx,by,1,1)}}
}
const wave4=t=>[0,1,2,1][Math.floor(t/26)&3];
/* the coil: three loops of it, back to front, each lit only along its top, and the head laid across them */
function asleep(P,eye,br){const B=br*.5;
  const loop=(u,v,ru,rv,r,a0,a1)=>P.part(()=>{const pts=[];for(let i=0;i<=14;i++){const a=a0+(a1-a0)*i/14;pts.push([u+Math.cos(a)*ru,v+Math.sin(a)*rv])}P.limb(pts,r,r*.8,LR,{f:(t,d,X,Y)=>undefined})},'#02050a');
  loop(-42,4-B,17,7,5.5,Math.PI*1.95,Math.PI*.9);loop(-24,1-B,21,8,7.5,Math.PI*2.05,Math.PI*.95);loop(-12,9,24,6,7,Math.PI*1.1,-Math.PI*.05);
  for(let i=0;i<9;i++)P.limb([[-40+i*5,-8.5-B-Math.sin(i/8*Math.PI)*3.5],[-42+i*5,-12-B-Math.sin(i/8*Math.PI)*3.5]],.6,.4,i&1?LR[3]:LR[4]);
  P.part(()=>{P.ell(0,-1+B,13,6.4,LR,{ang:.16});P.ell(10,2+B,6.5,3.6,LR,{ang:.1});P.poly([[-9,-5+B],[-18,-10+B],[-15,-4+B],[-20,-1+B],[-13,2+B],[-15,7+B],[-8,4+B]],(u,v)=>Math.floor(v)&1?LR[2]:LR[1])},'#02050a');
  for(let i=0;i<15;i++)P.px(16-i,Math.round(4.4+B-Math.sin(i/14*3)*.8),'#02050a');for(let i=0;i<5;i++)P.px(14-i*3,Math.round(5.2+B),'#8fa3a6',1,i&1?1:2);   /* its mouth, not quite shut */
  P.px(1,Math.round(-4+B),'#02050a',6,1);if(eye)P.px(2,Math.round(-3+B),'#aebba4',4,eye);else P.px(2,Math.round(-3+B),LR[0],4,1);if(eye>1)P.px(4,Math.round(-3+B),EEL.ink,1,2);
}
