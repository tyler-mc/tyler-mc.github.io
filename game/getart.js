/* The pickup moments: he takes a power, lifts it over his head, and it goes into him. One small story per item, in that
   item's own material, and each ends in the move the engine's demo already makes, so the item is seen to cause it:
     root   the seed sprouts tendrils in his hands; at the top of the demo's jump it drops into his head, his leaf grows, and
            the roots burst out of his boots (game/rootart.js)
     board  held up streaming water; he hops, it flips down beside him and he lands on it as the demo's dash goes
     claws  (no demo: he keeps control) it rips three tears in the air; it splits, and a set of claws snaps onto each hand with a swipe
     undo   the ring's clock ticks run backward over his head while the floor goes; as he lands they widen into the meter ring
   The forged board plays the board's in its own iron. Timing is read from the engine's demos (p.demo, p.bd, S.undo.dp) and
   never set. Lives OUTSIDE S like fx.js: render.js steps it once per world step and clears it on a room or S.t jump, and only
   the engine's 'item' event starts it. Whole pixels; nothing covers his face. Reduced motion: the pose and the item, still. */
import {BODY} from '../mascot/body.js';
import {compose,MB} from '../mascot/atlas.js';
import {CX,SOLE,IDLE_TURN,IDLE_LEAN,B4} from './mascot.js';
import {BOARD,BOARD_UP,BP,BPF} from './floodart.js';
import {CLAWS,CLAWS_P} from './lavaart.js';
import {UNDO_IT,UP} from './crystalart.js';
import {strokes} from './rootart.js';

const SET={root:6,board:9,forged:9,claws:8,undo:14},TAIL={root:0,board:1,forged:1,claws:26,undo:0};   /* steps the item takes to go into him; steps after that */
const HOLD={claws:32};   /* claws: no demo to follow, so a count */
const POP=6;   /* steps from its tile to over his head */
const bay=(x,y)=>(B4[(y&3)*4+(x&3)]+.5)/16,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,out=u=>1-(1-u)*(1-u);

export const newGet=()=>({k:'',a:0,s:0,x:0,y:0,prev:null,bits:[],n:0,trail:[],fl:[false,false]});
export function clearGet(q){q.k='';q.a=q.s=0;q.prev=null;q.bits.length=0;q.trail.length=0}
const rnd=q=>{let h=(++q.n)>>>0;h^=h>>>16;h=Math.imul(h,0x7feb352d)>>>0;h^=h>>>15;h=Math.imul(h,0x846ca68b)>>>0;return ((h^h>>>16)>>>0)/4294967296};
const bit=(q,c,x,y,vx,vy,life,w=2,gr=.18)=>q.bits.push({c,x,y,vx,vy,t:0,life,w,gr});
const held=q=>!!q.k&&q.s<SET[q.k];
/* the item's centre over his head, world px */
const TOP=-16;
const headX=p=>Math.round(p.x)+9+p.face*IDLE_LEAN;

export function stepGet(q,S,ev,{R,solid,frozen,reduce}){
  const p=S.p,was=q.prev;q.prev={...S.items};
  if(p.dead){q.k='';q.bits.length=0;return}
  if(ev.includes('item')&&was)for(const id in SET)if(S.items[id]&&!was[id]){
    const it=R&&R.items.find(i=>i.id===id);q.k=id;q.a=q.s=0;q.trail.length=0;q.x=headX(p)+p.face*15;q.y=it?it.ty*12+6:p.y}   /* from beside him, so it never crosses his face */
  if(frozen)return;
  let j=0;for(const b of q.bits){b.t++;b.vy+=b.gr;b.x+=b.vx;b.y+=b.vy;if(b.t<b.life)q.bits[j++]=b}q.bits.length=j;
  if(q.k&&!S.items[q.k])q.k='';   /* Undo took it back */
  if(!q.k)return;
  q.a++;const k=q.k,cx=headX(p),foot=p.y+p.h;
  q.fl=[-1,1].map(s=>[18,31].every(d=>R&&solid(R,Math.floor((cx+s*d)/12),Math.floor((foot+2)/12))));   /* floor each side for the wave to stand on */
  if(p.cl||p.surf){q.k='';return}   /* another pose has him */
  const go=k==='root'?(p.demo>24&&p.vy>-2.2)||!p.demo||S.roots.length>0:k==='board'||k==='forged'?p.bd>=14||!p.bd:k==='claws'?q.a>=HOLD.claws:!S.undo||S.undo.dp>=2||!S.undo.demo;
  if(q.s||go)q.s++;
  if(q.s>=SET[k]+TAIL[k]+1){q.k='';return}
  if(reduce){if(q.s)q.k='';return}   /* still: held up, then his */
  if(k==='root'&&q.s===SET.root-1)for(let n=0;n<4;n++)bit(q,n&1?'#9fd45a':'#6a9a3c',cx+(n-1.5)*2,p.y-6,(n-1.5)*.7,-1.1-rnd(q)*.6,26,2,.09);
  if((k==='board')&&held(q)&&q.a>POP&&q.a%3===0){const s=q.a%2?1:-1;bit(q,q.a%4?'#7fe0ff':'#3a8ad5',cx+s*(9+rnd(q)*2),p.y+TOP+4,s*.25,.2,22,1)}
  if((k==='board'||k==='forged')&&q.s===SET.board)for(let n=0;n<8;n++){const s=n&1?1:-1;bit(q,k==='forged'?(n%3?'#ff8a3a':'#8a3a10'):n%3?'#7fe0ff':'#ffffff',cx+s*(9+(n>>1)*1.5),foot-1,s*(.5+(n>>1)*.35),-1.6-rnd(q)*1.1,24)}
  if(k==='claws'&&q.s===SET.claws)for(let n=0;n<6;n++){const s=n&1?1:-1;bit(q,n%3?'#a6e070':'#ffffff',cx+s*17,p.y+10,s*(.8+rnd(q)),-1+rnd(q)*1.4,16,1,.05)}
  if(k==='undo'&&held(q)&&q.a%4===0){q.trail.unshift([cx,p.y+TOP]);if(q.trail.length>4)q.trail.pop()}
}

/* 0..1: how far the room draws back (its own dithered light steps down) while he holds it up */
export const dimGet=(q,reduce)=>!q.k||reduce?0:held(q)?cl(q.a/8)*(q.s?1-q.s/SET[q.k]:1):0;
export const holdsBoard=q=>(q.k==='board'||q.k==='forged')&&held(q);
export const holdsRing=q=>q.k==='undo'&&held(q);
/* px he is drawn above his box: the little hop onto the board */
export const hopGet=(q,reduce)=>reduce||!holdsBoard(q)||!q.s?0:-Math.round(Math.sin(cl(q.s/SET.board)*Math.PI)*7);

/* over look()'s fields */
export function lookGet(q,S,s){
  const p=S.p,k=q.k;if(!k||p.cl||p.surf||p.dead||s.mac)return;
  if(k==='root'&&held(q))s.stage=0;   /* his leaf grows only when the seed is in */
  if(held(q)){
    if(s.pose){s.pose=undefined;s.lv='rest';s.ft=p.ground?'stand':'loose';s.dx=0}
    s.dy=0;s.board=0;s.lid=0;s.ls=0;   /* nothing left of a board or dash pose under the hold */
    if(!p.walk){s.turn=IDLE_TURN;s.lean=IDLE_LEAN}
    s.flip=p.face<0?1:0;s.sp=0;s.face='';s.blink=0;s.mouth=0;s.happy=1;s.dir=[0,-1];
    if(p.ground&&!p.walk)s.lv=q.a<3?'S2':q.a<9?'T1':(q.a>>4)&1?'breath':'rest';
    if(q.a<3){s.arms=p.face>0?[210,30]:[150,330];s.happy=0;s.dir=[p.face,0];return}   /* reaching for it */
    if(holdsBoard(q)&&q.s){s.arms=q.s<3?[120,60]:[180,0];s.dir=[p.face,1];s.ft=q.s<8?'tuck':'stand';s.lv=q.s<8?'T1':'S1';return}
    if(k==='claws'&&q.s){s.arms=[180,0];s.dir=[0,0];return}
    s.arms=[false,false];s.raise=k==='undo'&&q.s?1-q.s/SET.undo:k==='root'&&q.s?1-q.s*.1:cl((q.a-2)/4)*(q.a<9&&q.a>5?1.12:1);
  }else if(k==='claws'){const u=q.s-SET.claws;if(!String(s.pose).startsWith('move:'))s.arms=u<10?[180,0]:u<18?[150,30]:[180,0];   /* a move: frame has its own hands */
    s.happy=1;s.face='';s.blink=0;if(p.ground&&!p.walk&&!s.pose)s.lv=u<5?'S1':u<14?'T1':'rest'}
}

/* ---------- the raised arms: his own hands, reaching up. Built once per body level from the composed grid ---------- */
const armC=new Map();
function arms(s){
  const u=Math.round(cl(s.raise,0,1.2)*8)/8,key=s.lv+'|'+u+'|'+(s.lean|0);let A=armC.get(key);if(A)return A;
  const L=BODY[s.lv]||BODY.rest,g=compose({lv:s.lv,ft:'stand',arms:[false,false],air:1,lean:s.lean,turn:0,stage:0,dir:[0,0]}),mx=CX+(s.lean|0),y0=L.tip[1]+7,m=new Map();
  for(const d of [-1,1]){
    const x0=mx+d*8-.5,hx=mx+d*(9+3*u)-.5,hy=y0-1-9.5*u,f=(x,y)=>{   /* a short arm and a round hand */
      const vx=hx-x0,vy=hy-y0,t=cl(((x-x0)*vx+(y-y0)*vy)/(vx*vx+vy*vy||1));
      return Math.min(Math.hypot(x-x0-vx*t,y-y0-vy*t)-2.3,Math.hypot(x-hx,y-hy)-3.7)};
    for(let y=Math.floor(hy)-6;y<=y0+4;y++)for(let x=mx-18;x<=mx+18;x++){
      const c=(g[y]&&g[y][x])||'.',q=f(x,y);if('rpR'.includes(c))continue;
      if(q<=0)m.set(x+','+y,y<hy+1&&f(x-1,y-1)>0&&x<=hx?'p':f(x+1,y+.8)>0?'R':'r');
      else if(q<=1&&c!=='k'&&m.get(x+','+y)===undefined)m.set(x+','+y,'k')}
  }
  A=[...m].map(([k,c])=>{const [x,y]=k.split(',').map(Number);return [x,y,MB[c]]});armC.set(key,A);return A;
}

/* ---------- drawing ---------- */
const DIAG=['..........kkk.','.........kYYYk','........kYYYyk','.......kYYYyk.','......kwYYyk..','.....kYwwyk...','....kYYYwk....','...kYYYyk.....','..kYYYyk......','.kYYYyk.......','kYYYyk........','kYYyk.........','.kkk..........'].map(r=>r.replace(/[Yyw]/g,c=>({Y:'o',y:'Y',w:'B'})[c]));
/* one set of claws as it sits on a hand: three hooked thorns, facing right */
const PAW=['kkkkk....','kGGGGkk..','kVGGGGYk.','kkVkkkYk.','kGGGGGkk.','kVGGGGGYk','kkVkkkkYk','kGGGGkkk.','kVGGGGYk.','.kkkkkYk.','......kk.'];
const spr=(ctx,rows,pal,cx,cy,fl=0,dith=0)=>{const w=rows[0].length,x0=Math.round(cx-w/2),y0=Math.round(cy-rows.length/2);
  rows.forEach((r,j)=>{for(let i=0;i<w;i++){const c=r[fl?w-1-i:i];if(c==='.'||(dith&&bay(x0+i,y0+j)<dith))continue;ctx.fillStyle=pal[c];ctx.fillRect(x0+i,y0+j,1,1)}})};
const dot=(ctx,c,x,y,w=1,h=w)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)};
/* a soft disc in the game's own dither; bands: 1 water (rows breathe sideways), 2 scanlines */
function halo(ctx,cx,cy,r,c0,c1,t,bands){
  for(let y=-r;y<=r;y++){const w=bands===1?Math.round(Math.sin(y*.55+t*.16)*2):0;if(bands===2&&(y+(t>>2))%3===0)continue;
    for(let x=-r;x<=r;x++){const d=Math.hypot(x,y)/r;if(d>1)continue;const X=Math.round(cx)+x+w,Y=Math.round(cy)+y,k=(1-d)*1.05;
      if(k>bay(X,Y)+.12){ctx.fillStyle=k>.62?c1:c0;ctx.fillRect(X,Y,1,1)}}}
}
const VINE=[0,'#16240c','#3d7a2c','#5f9a3a','#8fc850','#9fd45a','#d8f59a'],WATER=[0,'#1d4f94','#2f74c0','#3a8ad5','#7fe0ff','#bff0ff','#ffffff'],EMB=[0,'#241a17','#8a3a10','#c2561a','#ff8a3a','#ffb060','#ffe2a8'];
const LEAF=['.ee..','eGGe.','egGGe','.eee.'],LEAFP={e:'#16240c',G:'#9fd45a',g:'#5f9a3a'};

/* where the item is: [x, y] world px, its centre */
function at(q,S,reduce){
  const p=S.p,cx=headX(p),y=p.y+TOP;
  if(reduce)return [cx,y];   /* no flight in, no bob */
  if(q.a<=POP){const u=q.a/POP;return [q.x+(cx-q.x)*u*u,q.y+(y-3-q.y)*out(u)]}   /* up his side, then in over his head */
  return [cx,y+Math.round(Math.sin(q.a*.16))];
}
/* behind him */
export function drawGetBack(ctx,q,S,ox,oy,t,reduce){
  if(reduce)return;
  const p=S.p,k=q.k;
  if(held(q)&&q.a>2){
    const [ax,ay]=at(q,S),x=ax-ox,y=ay-oy,g=out(cl((q.a-3)/12))*(q.s?cl(1-q.s/(SET[k]*.7)):1),foot=p.y+p.h-oy;
    if(k==='root'){
      halo(ctx,x,y,Math.round(17*g),'#29501f','#7fae3c',t,0);
      /* tendrils out of the seed, arching over and curling, a leaf opening on each bend */
      const L=[],lv=[];for(const s of [-1,1])for(const hi of [0,1]){const n=Math.round((hi?13:18)*g),pts=[[0,0]];let a=hi?-1.15:-.35,px=0,py=0;
        for(let i=0;i<n;i++){px+=Math.cos(a)*1.7*s;py+=Math.sin(a)*1.7;a+=(hi?.17:.12)+i*.012+Math.sin(t*.1+i*.5+hi)*.02;pts.push([px,py]);
          if(i===(hi?7:6)||i===(hi?12:12))lv.push([px,py-2,i%5?s:-s])}
        if(n>1)L.push({pts,w:2.4,tip:1})}
      strokes(ctx,x,y,L,VINE);for(const [lx,ly,d] of lv)spr(ctx,LEAF,LEAFP,x+lx+d*2,y+ly,d<0);
    }else if(k==='board'||k==='forged'){
      const C=k==='forged'?EMB:WATER;halo(ctx,x,y+4,Math.round(20*g),k==='forged'?'#3a1c10':'#163a66',k==='forged'?'#7a3f22':'#2f74c0',t,1);
      /* a wave stands up on each side of him and curls away at the top */
      if(p.ground){const L=[];for(const s of [-1,1]){if(!q.fl[s<0?0:1])continue;const n=Math.round(17*g),pts=[[s*27,1]];let a=-Math.PI+.35,px=pts[0][0],py=1;   /* sweeps in along the floor, stands up, curls out */
          for(let i=0;i<n;i++){px+=Math.cos(a)*2.2*s;py+=Math.sin(a)*2.2;a+=i<5?.2:i<10?.1:.46;pts.push([px,py])}if(n>3)L.push({pts,w:10,tip:1});}
        strokes(ctx,x,foot,L,C,48);
        if(g>.7)for(const s of [-1,1])if(q.fl[s<0?0:1])for(let n=0;n<3;n++)dot(ctx,C[n?4:6],x+s*(30+n*3),foot-2-((t>>2)+n*2)%4,2)}
    }else if(k==='claws'){
      halo(ctx,x,y,Math.round(15*g),'#24481a','#69a83c',t,0);
      /* it rips the air behind him: three tears, one way and then the other */
      if(!q.s&&q.a>7){const v=(q.a-8)%13,d=((q.a-8)/13|0)&1?-1:1,a=cl((v+1)/4),z=cl((v-7)/5);
        for(let n=-1;n<=1;n++){const len=n?34:44;for(let i=Math.round(len*z);i<len*a;i++){const m=i/(len-1),w=Math.max(1,Math.round(Math.sin(m*Math.PI)*(n?3:4))),X=x+d*(i-len/2)*.8+n*8-w/2,Y=y-2+(i-len/2)*.8-n*d*2;if(Math.hypot(X+w/2-x,Y-y)<8)continue;   /* clear of the claws themselves */
          dot(ctx,'#24481a',X-1,Y,w+2,1);dot(ctx,v<3?'#ffffff':m>.75?'#ffd94a':'#a6e070',X,Y,w,1)}}}
    }else if(k==='undo'){
      halo(ctx,x,y,Math.round(15*g),'#5a4a20','#e0bc48',-t,2);
      if(q.s){const u=cl(q.s/SET.undo);ticks(ctx,x+(Math.round(p.x)+9-ox-x)*u,y+(Math.round(p.y+11)-oy-y)*u,11+6*out(cl(u*2)),q.a,u,1)}   /* widening round him, from behind */
      q.trail.forEach(([tx,ty],i)=>{if(i)spr(ctx,UNDO_IT,{k:'#5a4a20',Y:'#e0bc48',y:'#a08a3a'},tx-ox,ty-oy,0,.25+i*.18)});
    }
  }
  for(const b of q.bits)if(b.life-b.t>6||!(b.t&1))dot(ctx,b.c,b.x-ox,b.y-oy,b.w);
  /* the claws' swipe: three tears each side, open for a few steps */
  if(k==='claws'&&q.s>SET.claws){const u=q.s-SET.claws-9;if(u>=0&&u<9){const cx=headX(p)-ox,cy=p.y+8-oy,a=cl(u/3),z=cl((u-4)/5);
    for(const s of [-1,1])for(let n=0;n<3;n++)for(let i=Math.round(18*z);i<18*a;i++){const v=i/17,w=v>.2&&v<.8?2:1,X=cx+s*(17+n*5+Math.sin(v*Math.PI)*4-v*5),Y=cy-12+n*2+i;dot(ctx,n===1||v>.5?'#ffffff':'#a6e070',X,Y,w,1)}}}
}
/* over him: the raised arms, the item in them, and its way in. sx, sy: his cell's corner on screen; s: his look */
export function drawGetFront(ctx,q,S,s,sx,sy,ox,oy,t,reduce,drawSeed){
  const k=q.k,p=S.p;if(!k)return;
  if(s.raise!==undefined)for(const [x,y,c] of arms(s)){ctx.fillStyle=c;ctx.fillRect(sx+(s.flip?2*CX-1-x:x),sy+y,1,1)}
  const pal=k==='forged'?BPF:BP,cx=headX(p)-ox,foot=Math.round(p.y+p.h)-oy;
  if(held(q)){
    let [x,y]=at(q,S,reduce);x-=ox;y-=oy;const u=cl(q.s/SET[k]);
    if(k==='root'){if(q.s<SET.root-1)drawSeed(Math.round(x)-3,Math.round(y+u*u*18)-4);
      if(!reduce&&!q.s&&q.a>8&&(q.a>>2)%4===0)dot(ctx,'#ffffff',x-3+((q.a>>2)%3)*3,y-3)}
    else if(k==='board'||k==='forged'){const f=p.face<0?-1:1;
      if(reduce)spr(ctx,BOARD,pal,x,y+1,f<0);else if(q.a<4)spr(ctx,BOARD_UP,pal,x,y);else if(q.a<6)spr(ctx,DIAG,pal,x,y,f<0);
      else if(!q.s){spr(ctx,BOARD,pal,x,y+1,f<0);const g=(q.a-7)*3-10;if(!reduce&&g>-9&&g<9){dot(ctx,'#ffffff',x+g,y-1,2,1);dot(ctx,'#ffffff',x+g-1,y,2,1);dot(ctx,'#ffffff',x+g-2,y+1,2,1)}}
      else{   /* off his hands, down past his side, flat under his boots */
        const n=q.s,P=[[2,-42],[9,-41],[17,-34],[21,-25],[20,-15],[15,-6],[8,0],[2,1],[0,0]][Math.min(8,n-1)],A=n<2?BOARD:n<4||n===6?DIAG:n<6?BOARD_UP:BOARD;
        spr(ctx,A,pal,cx+f*P[0]-f*IDLE_LEAN,foot+P[1]+(A===BOARD?.5:0),(A===DIAG&&n<4)?f>0:f<0)}}
    else if(k==='claws'){if(!q.s)spr(ctx,CLAWS,CLAWS_P,x+((!reduce&&q.a>26&&q.a&1)?1:0),y);
      else for(const d of [-1,1]){const v=u*u;spr(ctx,PAW,CLAWS_P,x+d*(3+14*out(u)),y+(p.y+12-oy-y)*v-(1-u)*u*10,d<0)}}
    else if(k==='undo'){
      spr(ctx,UNDO_IT,UP,x,y+(p.y-5-oy-y)*u,0,u>.35?u:0);
      if(!reduce&&q.a>POP&&!q.s)ticks(ctx,x,y,11,q.a,0,cl((q.a-POP)/8));
    }
  }else if(k==='claws'){const v=q.s-SET.claws,n=v<10?0:v<18?-6:0,fade=cl((v-20)/6);
    for(const d of [-1,1])spr(ctx,PAW,CLAWS_P,cx+d*(v<10?18:v<18?17:18),p.y+12+n-oy,d<0,fade)}
}
/* the clock: 12 ticks, a bright hand running backward with a tail; u: turning from gold to the meter's own blue as it widens */
function ticks(ctx,cx,cy,r,a,u,open){
  const h=((a*.5)|0)%12;
  for(let i=0;i<12*open;i++){const an=-i/12*Math.PI*2-Math.PI/2,x=Math.round(cx+Math.cos(an)*r)-1,y=Math.round(cy+Math.sin(an)*r)-1,d=(h-i+12)%12;
    ctx.fillStyle='#1a1716';ctx.fillRect(x-1,y-1,4,4);ctx.fillStyle=u>.5?'#6fe0f8':d===0?'#ffffff':d<4?'#ffd94a':'#a08a3a';ctx.fillRect(x,y,2,2)}
}
