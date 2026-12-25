/* How the board, the claws and Undo look on him: which authored pose plays when, and what they leave in the world (afterimages, wake, spray, claw marks,
   the rewind's ghosts). render.js keeps one of these beside its other renderer-side state (fx, rub, trail): nothing here is in S, so Undo and saves never
   hold it, and nothing here moves him. step(S,ev,...) once per world step; pose(S,...) from look(); back/front/rewind from draw().
     dash    coil 2 steps -> fly while p.dt runs -> recover REC steps (mascot/anim_dash.js), afterimages every 3 steps, wind streaks, a puff where he kicked off
     surf    mascot/anim_surf.js: mount, a pump (ride, ride2, rideFast, fast2) while he holds a line, brake, nose up / down on a wave, wobble as it dies, sink;
             the wake is SURF_FOAM in the liquid's colours, left behind in the world. In the air with the board out: the same rider, nose up then down
     claws   mascot/anim_claws.js: grab, a scrabbling slide, the drill, the wall jump's kick and leap; scratches and grit where the hooks drag
     undo    his real past poses (kept per live step beside S.undo.buf) played backward, in full colour while the world drains; where he is headed stands ahead
             of him in cold ghosts, what he takes back comes apart behind him, and he snaps home
   Reduced motion: one held pose per state, no ghosts, no particles, no shake. */
import {T,VW,VH} from './state.js';
import {sprite,B4,CX,SOLE} from './mascot.js';
import {SURF_FOAM} from '../mascot/anim_surf.js';
import {SURF,DASH,BURN,BDEMO,under} from './board.js';
import {isLiq,surfAt} from './liquid.js';

const COIL=2,REC=8,STOW=8,LEAP=26,KICK=4,MAXP=90;
const bay=(x,y)=>(B4[(y&3)*4+(x&3)]+.5)/16;
const hash=(x,y)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
/* foam in water, and on lava under the heat-forged board: slag and sparks */
const FOAM={w:'#ffffff',B:'#d6f1ff',b:'#8fd2ff',T:'#3f80b8'},SLAG={w:'#ffe7a8',B:'#ffb04a',b:'#c2501a',T:'#5e2210'};
/* dash: his own red going dark behind him, line work kept so each one still reads as him. cold: Undo's, drawn as pale line work over a dark fill */
const GHOST={dash:[{f:'#96202c',k:'#2c0c14',l:'#e88a86'},{f:'#661a26',k:'#1f0a11',l:'#a84a50'},{f:'#40141e',k:'#170910',l:'#66262f'}],
  cold:[{f:'#27416e',k:'#bff2ff',l:'#4f78ad'},{f:'#20345a',k:'#6fb6dd',l:'#355a8a'},{f:'#192746',k:'#41679c',l:'#263d66'}]},WHITE=flat('#ffffff'),RIM=flat('#bff2ff'),SPENT=flat('#b4454e'),STOWED=flat('#F6B92B');
const WIND='#eaf6ff',WIND2='#8fb4cc';

/* a sprite in flat ghost colours {f: fill, k: its ink lines, l: its lights (eyes)}, thinned by the Bayer grid (keep: 0..1 of its pixels), once per sprite canvas */
const TINT=new WeakMap();
function tint(c,C,keep){
  let m=TINT.get(c);if(!m)TINT.set(c,m=new Map());const id=C.f+C.k+C.l+'|'+Math.round(keep*16);if(m.has(id))return m.get(id);
  const o=mk(c.width,c.height),x=o.getContext('2d'),d=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height).data;
  for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i++){const q=(j*c.width+i)*4;if(d[q+3]<128||bay(i,j)>=keep)continue;const r=d[q],g=d[q+1],b=d[q+2];x.fillStyle=r+g+b<110?C.k:r+g+b>700?C.l:C.f;x.fillRect(i,j,1,1)}
  m.set(id,o);return o;
}
function flat(c){return {f:c,k:c,l:c}}

export function createAbilities({reduce=false}={}){
  const A={};
  const clear=()=>Object.assign(A,{room:null,t:NaN,d:null,sf:null,sink:0,cl:null,wj:null,air:0,wet:0,log:[],ghosts:[],past:[],parts:[],stow:null,snap:0,px:0,py:0,pcl:0,psurf:0,pvx:0,run:0});
  clear();
  const add=o=>{if(A.parts.length>=MAXP)A.parts.shift();A.parts.push({t:0,vx:0,vy:0,g:0,...o})};
  const foam=(k,x,y,dir,fr,life,o)=>add({k:'foam',s:k,x,y,dir,fr,life,...o});

  /* pick a move up in the middle (after a rewind, or through a door): it carries on, it does not start again */
  function resume(p){
    if(p.dt>0)A.d={t:DASH.n-p.dt,dir:p.dd,end:-1,x:p.x};
    if(p.surf){A.sf={t:9,f:0,h:0,u:0,fast:0,y:p.y,trav:0,pal:0};A.psurf=1}
    if(p.cl)A.cl={s:p.cl,t:5,y:p.y}}

  /* one world step, after the engine's. look: render.js look(), for the poses the ghosts and the rewind keep */
  function step(S,ev,frozen,R,look){
    const p=S.p,room=S.room!==A.room||S.t!==A.t+1;
    if(room){const n=A.n|0,door=A.room!==null&&S.t===A.t+1;clear();A.n=n;if(door)resume(p)}
    A.room=S.room;A.t=S.t;
    if(frozen)return;
    A.n=(A.n|0)+1;const n=A.n,cx=p.x+9,feet=p.y+24,has=e=>ev.includes(e);
    for(const q of A.parts){q.t++;q.x+=q.vx;q.y+=q.vy;q.vy+=q.g;if(q.drag){q.vx*=q.drag;q.vy*=q.drag}}
    A.parts=A.parts.filter(q=>q.t<q.life);
    for(const g of A.ghosts)g.t++;A.ghosts=A.ghosts.filter(g=>g.t<g.life);
    for(const g of A.past)g.t++;A.past=A.past.filter(g=>g.t<g.life);
    if(A.stow&&++A.stow.t>=STOW)A.stow=null;
    if(A.snap)A.snap--;
    const rw=S.undo&&S.undo.on;
    /* ---- Undo: his looks, one per kept frame; a rewind step takes back what it takes from S.undo.buf ---- */
    if(rw){
      const L=S.undo.buf.length;A.d=A.sf=A.cl=A.wj=null;A.sink=A.air=0;A.stow=null;A.ghosts=[];A.run++;
      const was=A.log[A.log.length-1];while(A.log.length>1&&A.log[A.log.length-1].n>S.undo.buf[L-1].n)A.log.pop();
      if(!reduce&&was&&A.run%4===1&&Math.hypot(was.x-p.x,was.y-p.y)>1)A.past.push({st:was.st,x:was.x,y:was.y,t:0,life:14});
      A.pcl=p.cl;A.psurf=p.surf;A.pvx=p.vx;A.px=p.x;return}
    if(A.run){A.run=0;A.snap=10;resume(p)}
    if(p.dead||p.hide||S.mode==='intro'){   /* p.dt, p.surf and p.cl can stay set until he is back: none of them is a move now */
      A.d=A.sf=A.cl=A.wj=A.stow=null;A.sink=A.air=A.snap=A.pcl=A.psurf=0;A.pvx=p.vx;A.px=p.x;keep(S,look);return}
    const row=R&&R.g[Math.floor((p.y+12)/T)];A.wet=row&&isLiq(row[Math.floor(cx/T)])?1:0;
    /* ---- the dash ---- */
    if(p.dt>0||has('dash')){
      if(!A.d||A.d.end>=0||has('dash')){A.d={t:0,dir:p.dd,end:-1,x:p.x};A.cl=null;A.wj=null;A.stow=null;
        if(!reduce){const bx=p.x+9-p.dd*DASH.v,on=p.ground||solidUnder(R,bx,feet);
          for(let i=0;i<5;i++)add({k:'puff',x:bx-p.dd*(4+i*3),y:feet-3-hash(n,i)*(on?4:14),vx:-p.dd*(.5+hash(i,n)*.9),vy:-.1-hash(i,n+7)*.4,drag:.9,r:i<2?3:2,life:12+i*2});
          add({k:'arc',x:bx-p.dd*8,y:p.y+12,dir:p.dd,life:7})}}
      else A.d.t++}
    else if(A.d){if(A.d.end<0)A.d.end=0;else A.d.end++;
      if(A.d.end>=REC||has('jump')||has('root')||has('cling')||p.cl||p.surf||p.burn>0||(p.ground&&p.vx*A.d.dir<-.3)){
        if(!p.surf&&!p.burn&&!p.cl&&!p.bo&&!reduce)A.stow={t:0,x:p.x,y:p.y,dir:A.d.dir};A.d=null}}
    if(A.d&&A.d.end<0&&!reduce){const dr=A.d.dir,back=p.x+9-dr*17;
      if(A.d.t%3===0)A.ghosts.push({k:'dash',st:null,x:p.x,y:p.y,t:0,life:12,want:1});
      for(let i=0;i<2;i++){const h=hash(n*3+i,5);add({k:'wind',x:back+dr*4,y:p.y+[1,16][i]+Math.round(h*7)-2,len:9+Math.round(h*8),dir:dr,life:9,c:i?WIND2:WIND})}
      if(solidUnder(R,cx,feet)&&n%2===0)add({k:'grit',x:back,y:feet-1,vx:-dr*(.4+hash(n,2)),vy:-.8-hash(n,3)*.9,g:.12,life:14,c:hash(n,9)<.4?'#fff6c8':'#b9b2c6'})}
    /* ---- the wall jump: he was clinging, and is now flying off that wall ---- */
    if(p.cl)A.cl=A.cl&&A.cl.s===p.cl?{...A.cl,t:A.cl.t+1}:{s:p.cl,t:0,y:p.y};
    else{if(A.cl&&A.pcl&&p.vx*A.pcl<0&&p.vy<-3&&!p.dt){A.wj={t:0,dir:-A.pcl};
        if(!reduce){const wx=A.pcl>0?A.px+18:A.px;for(let i=0;i<4;i++)add({k:'puff',x:wx-A.pcl*2,y:p.y+12+i*4,vx:-A.pcl*(.3+hash(n,i)*.6),vy:.1+hash(i,n)*.5,drag:.9,r:i&1?2:3,life:11+i*2});
          chips(wx,p.y+20,-A.pcl,5,n)}}
      A.cl=null}
    if(A.wj&&(++A.wj.t>LEAP||p.ground||p.cl||p.dt||p.surf||has('root')||has('die')||A.wet||p.vy>1.4||p.vx*A.wj.dir<.2))A.wj=null;
    if(A.cl&&!reduce){const s=A.cl.s,wx=s>0?p.x+18:p.x,c=A.cl;
      if(c.t===0){chips(wx,p.y+2,-s,3,n);chips(wx,p.y+13,-s,2,n+3)}
      if(S.crack){if(n%3===0){chips(wx,p.y+(n%6?4:14),-s,2,n);add({k:'spark',x:wx-s,y:p.y+(n%6?4:14),vx:-s*(.8+hash(n,4)*1.6),vy:-.9+hash(n,6)*1.4,g:.1,life:8})}}
      else{if(n%9===0)chips(wx,p.y+(n%18?2:14),-s,1,n);
        if(n%5===0){const hi=(n/5|0)&1;add({k:'mark',x:wx+(s>0?1:-3),y:p.y+(hi?-3:8),life:70})}}}
    /* ---- the board on a liquid ---- */
    const w=p.surf?under(S,p):null,pal=w&&w.s.lava?1:0;
    if(p.surf){
      if(!A.sf||!A.psurf){A.sf={t:0,f:0,h:0,u:0,fast:0,y:p.y,trav:0,pal};A.d=null;A.sink=0;
        if(!reduce){for(const dx of [-16,-2,12])foam('splash',cx+dx-6+hash(n,dx)*4,-8,1,4,16,{pal,vy:0});
          for(let i=0;i<7;i++)add({k:'drop',x:cx-14+i*4.5,y:feet-2,vx:(i-3)*.35+p.vx*.3,vy:-1.6-hash(i,n)*1.3,g:.16,life:22,pal})}}
      const f=A.sf,ax=Math.abs(p.vx),dy=p.y-f.y,dir=Math.sign(p.vx)||p.face;f.t++;f.y=p.y;f.u++;f.pal=pal;
      if(ax>SURF.v+.15)f.fast=1;else if(ax<SURF.v)f.fast=0;
      if(f.h>0)f.h--;
      else if(f.t>6&&Math.abs(A.pvx)-ax>SURF.dec*2.4&&ax<SURF.v){f.f=2;f.h=9}
      else if(dy<-.5){f.f=3;f.h=6}else if(dy>.5){f.f=4;f.h=6}
      else if(ax<1.5){f.f=(f.u>>3)&1?5:6}
      else{const k=f.u%76;f.f=f.fast?(f.u>>3)&1?1:12:k<18?0:k<28?11:k<58?((k>>3)&1?12:1):k<68?11:0}   /* the pump: up, down into a low fast tuck, up again */
      if(!reduce){const tail=cx-dir*18,nose=cx+dir*15;f.trav+=ax;
        const gap=f.fast?7:10;if(f.trav>=gap&&f.f!==2){f.trav-=gap;const v=(n*7)%5;foam('cloud',tail-8-dir*3,-7-(v===2?1:0),dir,5+(v&1),v&1?24:20,{pal,vx:p.vx*.12})}
        if(n%4===0)foam('wake',tail-6-dir*10,-3,dir,3,26,{pal});
        if(n%(f.fast||f.f===4?7:13)===0&&f.f!==2){foam('spray',tail-4-dir*2,-10,dir,4,16,{pal,vx:p.vx*.25});add({k:'drop',x:tail,y:feet-3,vx:-dir*(.2+hash(n,1)),vy:-1.5-hash(n,2),g:.15,life:20,pal})}
        if(f.f===2&&n%2===0){for(let i=0;i<2;i++)add({k:'drop',x:nose,y:feet-1,vx:dir*(.8+hash(n,i)*1.8)+p.vx*.4,vy:-1.2-hash(i,n)*1.8,g:.17,life:20,pal});if(n%6===0)foam('spray',nose-4,-9,-dir,4,16,{pal,vx:p.vx*.6})}
        if((f.f===3||f.f===4)&&f.h===5)for(let i=0;i<4;i++)add({k:'drop',x:nose,y:feet-1,vx:dir*(i*.4)+p.vx*.6,vy:-1-hash(i,n)*1.4,g:.16,life:18,pal})}}
    else{
      if(A.sf){const f=A.sf;
        if(!reduce&&has('jump')){for(let i=0;i<8;i++)add({k:'drop',x:cx-12+i*3,y:feet+2,vx:p.vx*.35+(i-3.5)*.25,vy:-1.4-hash(i,n)*1.8,g:.17,life:24,pal:f.pal});foam('splash',cx-6,-8,1,4,16,{pal:f.pal})}
        else if(!p.bo&&!p.ground&&!p.burn){A.sink=14;if(!reduce)for(const dx of [-15,4])foam('splash',cx+dx,-8,1,5,20,{pal:f.pal})}}
      A.sf=null}
    if(A.sink&&(--A.sink<=0||p.ground||p.surf||p.dt||!A.wet&&p.vy<-2))A.sink=0;
    if((A.air||A.psurf)&&p.ground&&!p.dt&&!A.d&&!reduce)A.stow={t:0,x:p.x,y:p.y,dir:p.face};   /* down off it: it slides away under him */
    A.air=!p.surf&&!p.dt&&p.bo&&!p.ground&&!p.burn&&!p.cl&&!A.wet?1:0;
    A.pcl=p.cl;A.psurf=p.surf;A.pvx=p.vx;A.px=p.x;
    keep(S,look);
  }
  /* the looks the ghosts and the rewind keep (this step's own) */
  function keep(S,look){
    const p=S.p,st=look(S);if(st.raise!==undefined){delete st.raise;st.arms=[150,30]}
    for(const g of A.ghosts)if(g.want){g.st=st;g.want=0}
    if(S.items.undo&&S.undo){const n=S.undo.n|0,q={x:p.x,y:p.y,st,n};if(A.log.length&&A.log[A.log.length-1].n===n)A.log[A.log.length-1]=q;else A.log.push(q);if(A.log.length>900)A.log.splice(0,180)}   /* n: the history entry it goes with (standing still keeps one) */
  }
  const solidUnder=(R,x,y)=>{const r=R&&R.g[Math.floor((y+3)/T)],c=r&&r[Math.floor(x/T)];return c==='#'||c==='='||c==='X'||c==='G'};
  const chips=(x,y,dir,k,n)=>{for(let i=0;i<k;i++)add({k:'chip',x,y:y+hash(i,n)*6,vx:dir*(.35+hash(n,i)*1.1),vy:-1-hash(n+i,3)*.9,g:.17,life:20+i*3,c:i%3})};

  /* look()'s part: a partial look for him, or null when neither the board nor the claws own his body. rf: a root frame is due */
  function pose(S,live,rooting){
    const p=S.p,t=S.t,forged=S.items.forged&&S.items.board?1:0,fl=d=>d<0?1:0;
    const wave=reduce?0:1+[0,1,2,1][(t>>2)&3];
    if(live&&A.run&&A.log.length){const q=A.log[A.log.length-1];if(q.st)return {...q.st,blink:0,undo:1}}
    if(p.dt>0||(live&&A.d)){
      const d=live&&A.d?A.d:{t:DASH.n-p.dt,dir:p.dd,end:-1},k=reduce?1:d.end>=0?3:d.t<COIL?0:1+((d.t>>1)&1);
      return {pose:'dash:'+k,dy:k===3?-2:0,flip:fl(d.dir),dir:[d.dir,0],arms:undefined,face:'',lid:k===1||k===2?1:0,ls:reduce||k===3?0:1+(d.t%3),board:1,forged}}
    if(p.surf){
      const f=A.sf,k=reduce||!live||!f?(Math.abs(p.vx)<1.5&&!reduce?5:0):f.t<6?7:f.f,w=k===5||k===6;
      return {pose:'surf:'+k,flip:fl(p.face),dir:[p.face,0],arms:undefined,face:w?'worry':'',ls:k===7||w||k===2?0:wave,sp:k===2?-2*p.face:0,board:1,forged}}
    if(p.burn>0){const u=1-p.burn/BURN.hold;return {pose:'surf:'+(reduce?5:5+((t>>1)&1)),flip:fl(p.face),dir:[p.face,1],arms:undefined,face:'scared',blink:0,board:1,forged:2+Math.min(3,Math.floor(u*4)),dy:Math.round(u*2)}}
    if(p.bd>0&&p.bd<BDEMO.go&&p.ground)return p.bd<13&&!reduce?null:{pose:'surf:'+(!reduce&&(t>>4)&1?11:0),flip:fl(p.face),dir:[p.face,0],arms:undefined,face:'',happy:1,board:1,forged,dy:-3};
    if(p.cl){
      const s=p.cl>0?1:-1,c=live&&A.cl,k=reduce||!c?1:S.crack?5+((t/3|0)&1)-1:c.t<5?0:[1,2,3,2][(c.t/11|0)&3];
      return {f:'cling',pose:'claws:'+k,flip:fl(s),dir:[s,k===3?0:-1],arms:undefined,face:S.crack?'strain':'',ls:0,dx:S.crack&&!reduce&&(t&2)?s:0}}
    if(live&&A.wj&&!reduce){const j=A.wj;return {pose:'claws:'+(j.t<=KICK?6:7+((j.t>>2)&1)),flip:fl(j.dir),dir:[j.dir,-1],arms:undefined,face:'',ls:1+((t>>1)%3)}}
    if(rooting)return null;
    if(live?A.air:p.bo&&!p.ground&&!p.dead){const k=p.vy<-1.2?3:p.vy>1.8?4:0;return {pose:'surf:'+(reduce?0:k),flip:fl(p.face),dir:[p.face,k===4?1:0],arms:k===4?[150,30]:undefined,face:'',ls:wave,board:1,forged,dy:-2}}
    if(live&&A.sink>5)return {pose:'surf:9',flip:fl(p.face),dir:[p.face,0],arms:!reduce&&(t>>2)&1?[150,0]:[180,30],face:'scared',ls:0,board:1,forged};
    if(live&&A.snap&&p.ground&&!p.walk&&!reduce)return A.snap>6?{lv:'S2',ft:'splay',arms:[180,0]}:A.snap>3?{lv:'T1',ft:'together',arms:[150,30]}:null;
    return null;
  }

  const at=(x,y,ox,oy)=>[Math.round(x)+9-CX-ox,Math.round(y)+23-SOLE-oy];
  /* the wake's foam, riding the liquid's line */
  function foamy(ctx,S,ox,oy){const p=S.p,px=(x,y,c)=>{if(x<0||y<0||x>=VW||y>=VH)return;ctx.fillStyle=c;ctx.fillRect(x,y,1,1)};
    for(const q of A.parts){const u=q.t/q.life,P=q.pal?SLAG:FOAM;
      if(q.k==='foam'){const F=SURF_FOAM[q.s],a=Math.floor(q.t/q.fr),fr=F[q.s==='wake'?a%F.length:Math.min(F.length-1,a)],W=fr[0].length;
        for(let i=0;i<W;i++){const wx=Math.round(q.x)+i,w=surfAt(S.liq,wx,p.y+6,p.y+60)||surfAt(S.liq,wx,q.sy||-99,(q.sy||-99)+1);if(!w)continue;q.sy=w.top;
          const top=Math.round(w.y)+q.y;for(let j=0;j<fr.length;j++){const c=fr[j][q.dir<0?W-1-i:i];if(c==='.'||bay(wx,top+j)<(u-.55)*2)continue;px(wx-ox,top+j-oy,P[c])}}}
    }
  }
  /* behind him, so nothing loose ever crosses his face: scratches, afterimages, wind, puffs, drops, grit, sparks, the stowed board */
  function back(ctx,S,ox,oy){
    if(S.room!==A.room||S.t!==A.t||reduce)return;
    if(!S.p.surf)foamy(ctx,S,ox,oy);
    const px=(x,y,c,w=1,h=1)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
    for(const q of A.parts){const u=q.t/q.life,x=Math.round(q.x)-ox,y=Math.round(q.y)-oy,P=q.pal?SLAG:FOAM;
      if(q.k==='mark'){for(let i=0;i<3;i+=2)for(let j=0;j<4;j++)if(bay(x+i,y+j)>u)px(x+i,y+j,'#a79fba')}
      else if(q.k==='wind'){const L=Math.round(q.len*(1-u*u));for(let i=0;i<L;i++){const X=x-q.dir*i;if(i>L*.5&&bay(X,y)<.45)continue;px(X,y,q.c)}}
      else if(q.k==='puff')puff(px,x,y,q.r+(u<.35?1:0)-(u>.75?1:0),u);
      else if(q.k==='drop'){px(x,y,u<.5?P.w:P.B);if(u<.45)px(x,y+(q.vy<0?1:-1),P.b)}
      else if(q.k==='grit')px(x,y,q.c);
      else if(q.k==='chip'){px(x,y,q.c?'#8b86a0':'#d8d2e4',q.c===2?1:2,q.c===1?1:2)}
      else if(q.k==='spark'){px(x,y,u<.5?'#ffffff':'#FFD94A');px(Math.round(q.x-q.vx)-ox,Math.round(q.y-q.vy)-oy,'#FFD94A')}
      else if(q.k==='arc'){const r=6+q.t*2;for(let j=-r;j<=r;j++){const i=Math.round(Math.sqrt(Math.max(0,r*r-j*j))*.45);if(bay(i+x,j+y)<u)continue;px(x-q.dir*i,y+j,j&1?WIND:WIND2)}}}
    for(const g of A.ghosts){if(!g.st)continue;const u=g.t/g.life,[x,y]=at(g.x,g.y,ox,oy),C=GHOST.dash;
      if(g.t<2)continue;   /* it opens up behind him, never on him */
      ctx.drawImage(tint(sprite(g.st),C[u<.4?0:u<.7?1:2],u<.55?1:1.5*(1-u)),x,y+(g.st.dy|0))}
    if(A.stow){const u=A.stow.t/STOW,c=sprite({pose:'dash:1',flip:A.stow.dir<0?1:0,only:'board',forged:S.items.forged&&S.items.board?1:0});const [x,y]=at(A.stow.x-A.stow.dir*Math.round(u*8),A.stow.y+3,ox,oy);ctx.drawImage(u<.45?c:tint(c,STOWED,1.5*(1-u)),x,y)}
  }
  function puff(px,x,y,r,u){for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const d=i*i+j*j;if(d>r*r+.5||bay(x+i,y+j)<u*1.1-.1)continue;px(x+i,y+j,i+j<-1?'#f4f1fa':d>r*r-r?'#8d87a0':'#c9c4d6')}}
  /* in front: only the foam on the water line, and the liquid lapping over the hull */
  function front(ctx,S,ox,oy){
    if(S.room!==A.room||S.t!==A.t)return;const p=S.p;
    const px=(x,y,c,w=1,h=1)=>{if(x<0||y<0||x>=VW||y>=VH)return;ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
    if(p.surf&&A.sf){const P=A.sf.pal?SLAG:FOAM,x0=Math.round(p.x)-9;   /* the hull sits in the liquid: a broken line of foam along it, thickest at the tail */
      for(let i=0;i<36;i++){const x=x0+i,w=surfAt(S.liq,x,p.y+14,p.y+38);if(!w)continue;const y=Math.round(p.y)+25,k=(x+(reduce?0:S.t*2*-Math.sign(p.vx||1))&15),tail=p.vx>=0?i<9:i>26;
        if(k<(tail?13:7))px(x-ox,y-oy,tail||k===2?P.w:P.B);if(tail&&(k&3)!==1)px(x-ox,y-1-oy,P.b);if(k>8&&k<14)px(x-ox,y+1-oy,P.b)}}
    if(!reduce&&p.surf)foamy(ctx,S,ox,oy);
  }
  /* over the drained view (crystalart rewindLook): the ghosts of where he was, then him, in his own colours with a cold rim; after the hold, the snap */
  function rewind(ctx,S,ox,oy,st,x,y){
    if(S.room!==A.room||S.t!==A.t)return;const p=S.p,c=()=>sprite(st);
    if(A.run&&!p.hide&&!p.dead){
      if(!reduce){
        for(const g of A.past){const u=g.t/g.life,[gx,gy]=at(g.x,g.y,ox,oy),im=tint(sprite(g.st),SPENT,.5*(1-u)+.03);   /* what he takes back comes apart in rows */
          for(let j=0;j<im.height;j+=2){const s=Math.round((hash(j,g.life+(g.x|0))-.5)*g.t*1.6);ctx.drawImage(im,0,j,im.width,2,gx+s,gy+j,im.width,2)}}
        let lx=p.x,ly=p.y,m=0;const L=A.log,G=[];
        for(let i=L.length-7;i>=0&&m<4;i--){const q=L[i];if(Math.hypot(q.x-lx,q.y-ly)<15)continue;lx=q.x;ly=q.y;G.push(q);m++}
        for(let i=G.length-1;i>=0;i--){const q=G[i],[gx,gy]=at(q.x,q.y,ox,oy);ctx.drawImage(tint(sprite(q.st),GHOST.cold[Math.min(2,i)],i>2?.5:1),gx,gy+(q.st.dy|0))}}
      const rim=tint(c(),RIM,1);for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])ctx.drawImage(rim,x+a,y+b);
      ctx.drawImage(c(),x,y)}
    else if(A.snap&&!reduce&&!p.hide&&!p.dead){const k=10-A.snap;   /* home: two frames flecked white, a ring thrown off him */
      ctx.drawImage(c(),x,y);if(k<2)ctx.drawImage(tint(c(),WHITE,k<1?.7:.35),x,y);   /* he stays in colour while the world comes back */
      const X=Math.round(p.x+9)-ox,Y=Math.round(p.y+8)-oy,r=16+k*3;
      for(let i=0;i<72;i++){const a=i/72*Math.PI*2,qx=Math.round(X+Math.cos(a)*r),qy=Math.round(Y+Math.sin(a)*r);if(bay(qx,qy)<k/10)continue;ctx.fillStyle=k<4?'#ffffff':'#7fe8f4';ctx.fillRect(qx,qy,1,1)}}
  }
  return {step,pose,back,front,rewind,state:A,safe:S=>S.room===A.room&&!!(S.undo&&S.undo.ago<24)};
}
