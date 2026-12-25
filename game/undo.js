/* Undo (item 'undo'; L or Z held, or the band's undo button). The whole rule, for the player:
   Hold Undo and he goes back the way he came, as far as he likes, and always comes to rest on safe ground. Then his shadow
   does what he just undid, and stays where it ends (game/echo.js). It works after a death too.
   History: S.undo.buf, one entry per live frame of this visit to the room, back to the moment he came in: {s (a JSON string
   of exactly KEEP: him and the room's own state), x,y,f (his place and face), g (1: standing on safe ground), r (the room),
   n (its serial number), d (1: the frame before a death)}. Plain data, so a snapshot mid-rewind replays exactly; never saved.
   - Standing still is not remembered (the last entry is replaced), so thinking costs no history and the shadow never idles.
     Where something in the room moves by itself, every UNDO.idle-th still frame is kept, so it runs back smoothly.
   - There is no time limit and no meter. Past UNDO.cap entries the older ones are thinned (every second one goes, the first
     footing never does), so the far past runs back quicker, but he can always get back to where he came in.
   - The rewind runs UNDO.pop entries a step, faster the longer it is held. Let go in mid-air and it runs on to the last safe
     ground; a tap takes back at least UNDO.step px of the way, so it always does something you can see. Safe ground is solid rock:
     never a shard, a platform or an enemy.
   - A death and the return to the torch are part of the history (engine.js respawn() keeps the buffer): from either he goes
     back to the last safe ground before it, and the shadow ends where he died.
   - A second press at once (UNDO.again frames, before he has moved) adds to the first: the shadow then does all of it.
   Anchored, never rewound: items, pieces, placed, torches, cp, seen, the chase, the camera, and S.latch: what is lit, unlocked
   or latched stays so. During the delete chase the front does not wait, and no stop above it (sweepClamp) counts.
   S.undo: on 1 on a rewind frame; m how much of the history is left (1..0 through a hold, for the ring); flash frames left of
   the ring's "nothing to undo" flash; ago frames since a rewind last ended (0 while rewinding, capped at 999); lock 1 once a
   hold has nothing further back, until the key is let go; to the entry it is going to; er what it has taken back (newest
   first); jx,jy where the last rewind put him; demo/dp/dk the pickup demo.
   Events: 'undo_start', 'undo_end' (he is down), 'undo_empty' (the key with nothing to undo).
   No DOM, no clock, no randomness. */
import {T,newUndo} from './state.js';
import {ROOMS,CHASES} from './rooms/index.js';
import {solid} from './engine.js';
import {newLiquid} from './liquid.js';
import {sweepClamp,speedAt} from './sweep.js';
import {startEcho,echoOff} from './echo.js';
const PW=18,PH=24;   /* player.js PW, PH (a cycle-free copy) */

/* pop: entries per rewind step for the first `quick` of them, then twice and (past 4x quick) four times that; step: px a tap goes back at
   least; cap/fresh: entries before the old ones are thinned, and the newest ones never touched; idle: a still frame kept
   every so many; inv: frames he is safe after; flash: the ring's flash; above: px his box top must stay below a sweep's front;
   again: a second press this soon adds to the first */
export const UNDO={pop:2,quick:120,step:24,cap:720,fresh:300,idle:6,inv:45,flash:24,above:60,again:45};
/* the exact rewound subset */
export const KEEP=['p','ens','roots','vines','drilled','crack','gate','plate','cr'];
export {newUndo};
const U0=S=>S.undo||(S.undo=newUndo());

/* one frame's entry: a single stringify of the subset */
export const frameOf=S=>JSON.stringify({p:S.p,ens:S.ens,roots:S.roots,vines:S.vines,drilled:S.drilled,crack:S.crack,gate:S.gate,plate:S.plate,cr:S.cr});
/* a new visit to a room starts a new history (engine enterRoom()); a return to the torch keeps it (undoKeep around that call) */
export function undoClear(S){const U=U0(S);U.buf=[];U.on=0;U.er=[];U.jx=null}
export function undoKeep(S,fn){const U=U0(S),b=U.buf;fn();U0(S).buf=b}
/* the engine's die(): the shadow's path will end here */
export function undoDeath(S){const U=U0(S),b=U.buf;if(U.on)U.lock=1;U.on=0;U.er=[];if(b.length)b[b.length-1].d=1}

/* standing on rock (or a gate, a lock, a receiver): not even partly a shard, nor a platform, a wrapped enemy or a vine's flower */
export function safeGround(S,R){
  const p=S.p;if(!p.ground||p.dead||p.inv>0||p.on>=0||p.surf||p.dt>0)return 0;   /* inv: he may be standing in spikes */
  const fy=Math.floor((p.y+p.h+.5)/T),row=R.g[fy];if(!row||Math.abs(p.y+p.h-fy*T)>=1)return 0;
  let on=0;for(let tx=Math.floor(p.x/T);tx<=Math.ceil((p.x+p.w)/T)-1;tx++){if(row[tx]==='Q')return 0;if(row[tx]!==undefined&&solid(S,R,tx,fy))on=1}
  return on;
}
/* end of a live step: keep this frame, once he owns Undo (or the room holds it: its demo needs the walk up to it) */
export function undoRecord(S){
  const p=S.p,R=ROOMS[S.room];
  if(S.mode!=='play'||p.dead||!(S.items.undo||(R.items.length&&R.items.some(i=>i.id==='undo'))))return;
  const U=U0(S),b=U.buf,l=b[b.length-1],still=l&&!l.d&&l.r===S.room&&l.x===p.x&&l.y===p.y&&p.ground&&!p.vx&&!p.vy;
  U.st=still?(U.st|0)+1:0;
  if(still&&(!S.ens.length||U.st%UNDO.idle)){l.s=frameOf(S);l.f=p.face;l.g=l.g||safeGround(S,R);return}   /* the footing a rewind has just stood him on stays one while he is safe (inv) on it */
  b.push({s:frameOf(S),x:p.x,y:p.y,f:p.face,g:safeGround(S,R),r:S.room,n:U.n=(U.n|0)+1,d:0});
  if(b.length>UNDO.cap)thin(U);
}
/* the older entries lose every second one; the first entry, the first footing, deaths and landings stay (landings only while they are few) */
function thin(U){
  const cut=U.buf.length-UNDO.fresh,g0=U.buf.findIndex(e=>e.g);
  const go=land=>{U.buf=U.buf.filter((e,i,b)=>i===0||i===g0||i>=cut||i&1||e.d||(land&&e.g&&!b[i-1].g))};
  go(1);if(U.buf.length>UNDO.cap*.85){const c=U.buf.length-UNDO.fresh,g1=U.buf.findIndex(e=>e.g);U.buf=U.buf.filter((e,i)=>i===0||i===g1||i>=c||i&1)}
}

/* put an entry back: the player in place (step() holds S.p), the rest replaced */
function apply(S,e){
  const f=JSON.parse(e.s),p=S.p;
  if(e.r!==S.room){const R=ROOMS[S.room=e.r];S.liq=newLiquid(R,R.flows);if(S.feed)Object.assign(S.feed,{drops:[],shed:[],spit:[],pop:[]});S.cam.gy=null}   /* his torch was in another room */
  for(const k of Object.keys(p))if(!(k in f.p))delete p[k];Object.assign(p,f.p);
  S.ens=f.ens;S.roots=f.roots;S.vines=f.vines;S.drilled=f.drilled;S.crack=f.crack??null;S.gate=f.gate;S.plate=f.plate;S.cr=f.cr||{};
  if(S.latch&&S.latch[S.room])S.gate=1;   /* a latched gate is anchored: a rewind never shuts it, not even for a frame */
  if(S.drillNow&&S.drillNow.length)S.drillNow=[];
}

/* the sweep clamp (game/sweep.js): true for a place he may not go back to while the delete front runs. clampFallback is the
   same rule, kept for tests; undoReady stays for callers that awaited the old lazy load */
export const undoReady=Promise.resolve();
export const clampSource=()=>'sweep.js';
export function clampFallback(S){
  const c=S.chase,C=c&&c.on&&CHASES[c.id];if(!C||C.kind!=='sweep'||!Number.isFinite(c.y))return false;
  return ROOMS[S.room].at[1]*T+S.p.y<c.y+UNDO.above;
}
/* n: how many entries back e is; the front does not wait while they run back, so it is judged where it will be by then */
const travel=n=>{const q=UNDO.quick,v=UNDO.pop;return Math.ceil(Math.min(n,q)/v+Math.max(0,Math.min(n,4*q)-q)/(2*v)+Math.max(0,n-4*q)/(4*v))};
function blocked(S,e,n,low){
  const c=S.chase;if(!c||!c.on)return false;const p0=S.p,r0=S.room,y0=c.y;
  if(CHASES[c.id].kind==='sweep'&&Number.isFinite(c.y))c.y=Math.max(c.y,CHASES[c.id].seen?low-CHASES[c.id].seen:c.y)+travel(n)*speedAt(CHASES[c.id],c.y+UNDO.above);
  S.p=e;S.room=e.r;try{return !!sweepClamp(S)}finally{S.p=p0;S.room=r0;c.y=y0}
}

/* a history entry within a tile of its room's edge: he was coming in there */
function atEdge(e){const R=ROOMS[e.r];return e.x<T||e.y<T||e.x+PW>(R.w-1)*T||e.y+PH>(R.h-1)*T}

/* the nearest place to stop at or before entry i: safe ground, once the way back has led at least UNDO.step px from where he
   pressed the key (so out and back again counts: down off K7's glass step and back under it). Never that far: the first safe ground there
   is, if that is anywhere else (dead, even here). -1: nowhere */
/* rock the front had deleted stands again once a death has sent it back up: no footing inside that */
function buried(S,e){
  if(!S.chase||!S.chase.on)return false;const R=ROOMS[e.r],r0=S.room;S.room=e.r;
  try{for(let y=Math.floor(e.y/T);y<=Math.floor((e.y+PH-.01)/T);y++)for(let x=Math.floor(e.x/T);x<=Math.floor((e.x+PW-.01)/T);x++)if(R.g[y]&&(R.g[y][x]==='#'||R.g[y][x]==='G')&&solid(S,R,x,y))return true;return false}finally{S.room=r0}
}
function stopAt(S,i){
  const U=S.undo,b=U.buf;let near=-1,low=ROOMS[S.room].at[1]*T+S.p.y+PH;   /* low: his feet at the lowest of the way back: the front hurries down after him even there (sweep.js pace()) */
  for(;i>=0;i--){const e=b[i];low=Math.max(low,ROOMS[e.r].at[1]*T+e.y+PH);if(blocked(S,e,b.length-1-i,low))break;if(e.d){U.ox=e.x;U.oy=e.y;U.or=e.r;U.og=0;U.od=1;near=-1}   /* over a death: a step back from where he died */
    if(e.r!==U.or||Math.hypot(e.x-U.ox,e.y-U.oy)>=UNDO.step)U.og=1;
    if(!e.g||buried(S,e))continue;if(U.og)return i;if(U.od||Math.hypot(e.x-U.ox,e.y-U.oy)>=4)near=i}
  return near;
}

/* one step of the key (engine step(), after hit-stop, before anything moves; also while he is glitching out). True: this was
   a rewind frame (the caller then runs only the anchored things: the chase, the camera). False: a live frame */
export function undoStep(S,inp,ev){
  const U=U0(S),p=S.p;
  if(U.flash>0)U.flash--;
  if(!inp.z)U.lock=0;
  if(!U.on&&inp.z&&!U.lock&&S.items.undo&&S.mode==='play'&&!p.demo&&!p.bd&&!S.slot){   /* not over the seed's or the board's demo, nor the door */
    const b=U.buf;U.ox=p.x;U.oy=p.y;U.or=S.room;U.og=0;U.od=p.dead?1:0;U.to=stopAt(S,b.length-1-(p.dead?0:1));
    /* nowhere else to stand in this room (K10's well, reached without touching rock on the way): back through the way in */
    if(U.to<0&&p.ground&&!p.dead&&!(S.chase&&S.chase.on)&&b.length>1&&atEdge(b[0]))U.to=0;
    if(U.to<0||(U.to>=b.length-1&&!p.dead)){ev.push('undo_empty');U.flash=UNDO.flash;U.lock=1}
    else{   /* tap, tap: he has not moved since the last rewind, so this one adds to it, and the shadow will do all of it */
      const more=U.jx!==null&&U.jx!==undefined&&S.echo&&S.echo.on&&U.ago<UNDO.again&&p.ground&&Math.hypot(p.x-U.jx,p.y-U.jy)<1;
      U.er=[];if(more)for(let i=S.echo.log.length-3;i>=0;i-=3)U.er.push([S.echo.log[i],S.echo.log[i+1],S.echo.log[i+2],0]);
      U.on=1;U.rf=0;U.n0=b.length;echoOff(S);ev.push('undo_start');if(p.dead)S.quick=0}
  }
  if(U.on){
    const b=U.buf;let n=UNDO.pop*(U.rf<UNDO.quick?1:U.rf<4*UNDO.quick?2:4),stop=false;if(!inp.z)n=Math.max(n,3);   /* let go: it runs on to where he can stand */
    while(n-->0){
      if(b.length-1<=U.to){const k=inp.z?stopAt(S,b.length-2):-1;if(k>=0&&k<b.length-1)U.to=k;else{stop=true;if(inp.z)U.lock=1;break}}
      const e=b[b.length-1];if(e.d)U.er=[];   /* what he did after a death is not part of it: the shadow ends where he died */
      U.er.push([e.x,e.y,e.f]);b.pop();U.rf++}
    apply(S,b[b.length-1]);U.m=b.length/U.n0;U.ago=0;
    if(!stop)return true;
    /* he is down: the rewind is over, and his shadow sets off */
    U.on=0;Object.assign(p,{vx:0,vy:0,inv:UNDO.inv,buf:0,jq:0,db:0,walk:0});U.jx=p.x;U.jy=p.y;
    const log=[];for(let i=U.er.length-1;i>=0;i--)log.push(U.er[i][0],U.er[i][1],U.er[i][2]);U.er=[];
    U.m=1;ev.push('undo_end');startEcho(S,log,ev);return true;
  }
  if(U.ago<999)U.ago++;
  return false;
}

/* the pickup demo (engine touch() sets S.undo.demo=1; step() feeds this in place of his input). No text: it is one use of the
   whole rule. He stands where he took it (on the plate: the gate is open), then the demo holds the key: he runs back the way he
   came, and his shadow walks up, steps on the plate and stays. Then control is his. dp: 0 landing and a beat, 2 the item goes
   into him, 3 rewinding, 4 watching the shadow. Anchored in S.undo (a rewind must not rewind its own script). */
export const UDEMO={beat:24,take:20,back:44,hold:120,watch:300,after:24};
export function undoDemo(S){
  const U=U0(S),p=S.p,i={l:0,r:0,u:0,d:0,j:0,jp:0,b:0,bp:0,z:0,zp:0,drag:null,any:0};U.demo++;
  const go=dp=>{U.dp=dp;U.dk=0};U.dk++;
  if(U.dp===0){if(!p.ground)U.dk=0;else if(U.dk>=UDEMO.beat)go(2)}
  else if(U.dp===2){if(U.dk>=UDEMO.take){go(3);U.px=p.x;U.py=p.y;U.prm=S.room;i.z=i.zp=1}}
  else if(U.dp===3){const e=U.on?U.buf[U.to]:null,far=e&&(e.r!==U.prm||Math.abs(e.x-U.px)>=UDEMO.back);   /* the first footing far enough back to see the shadow walk */
    if((U.dk>2&&!U.on)||U.lock)go(4);else if(!far&&U.dk<UDEMO.hold)i.z=1}
  else if(U.dp===4){if(!(S.echo&&S.echo.on)||U.dk>UDEMO.watch)undoDemoEnd(S);else if(!S.echo.rest)U.wk=0;else if((U.wk=(U.wk|0)+1)>UDEMO.after)undoDemoEnd(S)}
  if(U.demo>900)undoDemoEnd(S);
  return i;
}
export function undoDemoEnd(S){const U=U0(S);U.demo=0;U.dp=0;U.dk=0;U.wk=0}
