// Crystals-aware reachability for room tests (R1, 2026-11-07): tools/test_molten.mjs's best-first search over short macro
// inputs on the REAL engine step, with the Crystals state in its key (which shard steps have started and whether each has
// fallen, the platforms' phases, the Echo's index and wrap, the gate, the latch count), so a search never merges a state where
// a step has fallen with one where it has not. Options as in molten_reach.mjs, plus loose:true (drop the platform phases and
// the Echo from the key: much faster, may miss routes, found routes are real), tb:n (a time bucket of n frames in the key,
// so a loose search can still wait), bad(ev,S) (prune as if he died; it may also mark the clone, as the K4 pit proof does) and
// xkey(S) (a string added to the key, for such a mark).
// Undo: never search with it owned (A1: every snapshot copies the 181-frame buffer). noUndo(S) gives a clone without it, and
// with the Undo item hidden so the search cannot re-pick it; go()/waitGo() are bot stages that search on such a clone and
// replay the inputs on the real state. A rewind is never searched: it restores a past state, so it gives no distance.
// Import it; it runs nothing on its own.
const G=new URL('../game/',import.meta.url).href;
const {snapshot,newState,T,PERCH}=await import(G+'state.js');
const E=await import(G+'engine.js');
const {VINE}=await import(G+'claws.js');
const {ROOMS}=await import(G+'rooms/index.js');
const CR=await import(G+'crystals.js');
const EC=await import(G+'echo.js');
const U=await import(G+'undo.js');
const {explore}=await import('./explore.mjs');
export const I=(o={})=>({l:0,r:0,u:0,d:0,j:0,jp:0,b:0,bp:0,z:0,zp:0,drag:null,any:0,...o});
export function playState(room,x,y,items={}){const S=newState();Object.assign(S,{lit:1,litT:60,match:1,mode:'play'});Object.assign(S.items,items);
  S.placed=[1,1,1,0];E.enterRoom(S,room,{x,y});if(items.root)S.p.root=1;if(items.board)S.p.dc=1;return S}
const MAC=o=>{const out=[];for(const d of [-1,0,1])for(const j of [0,1,2])out.push({d,j,b:0,dn:0});if(o.dash)for(const d of [-1,1])out.push({d,j:0,b:1,dn:0});if(o.drop)out.push({d:0,j:0,b:0,dn:1});return out};
export const inputAt=(m,i)=>I({l:m.d<0?1:0,r:m.d>0?1:0,j:m.j?1:0,jp:m.j===2&&i===0?1:0,b:m.b&&i===0?1:0,bp:m.b&&i===0?1:0,d:m.dn});
export function key(S,q,tq,loose){const p=S.p,r=v=>Math.round(v/q);
  const v=(S.vines||[]).map(v=>[Math.round(v.by/8),Math.round(v.fx),Math.round(v.len/VINE.gap),Math.ceil((VINE.life-v.t)/tq)].join(',')).sort().join(';');
  const qd=(ROOMS[S.room]&&ROOMS[S.room].qd)||{},cq=S.cr&&S.cr.q?Object.keys(S.cr.q).sort().map(k=>{const d=qd[k]>0?qd[k]:24,t=S.cr.q[k];return k+':'+(t>=d?'x':Math.ceil((d-t)/12))}).join(';'):'';
  const pl=loose?'':S.ens.map(e=>e.k==='plat'?Math.round(e.u/q)+(e.dir>0?'+':'-')+Math.ceil(e.wt/6):e.k==='prism'?Math.round(e.ph*10)+'.'+e.lens:'').join(',');
  const ec=loose?'':S.echo&&S.echo.on?Math.round(S.echo.i/6)+'w'+Math.ceil((S.echo.wrap||0)/12):'';
  return [S.room,r(p.x),r(p.y),Math.round(p.vx),p.ground?0:Math.round(p.vy),p.ground,p.cl,p.root,p.sj,p.dc,p.bo,p.surf,p.burn>0?1:0,p.bd>0?1:0,
    p.wj?Math.round(p.wy/q):'',p.vc>0?Math.ceil(p.vc/tq):0,v,(S.drilled||[]).length,S.gate>=.5?1:0,Object.keys(S.latch||{}).length,cq,pl,ec,S.items.undo?1:0].join('|')}
/* a search clone with Undo dropped (no buffer to copy) and the item it would re-pick hidden: noUndo(S) */
export function noUndo(S){const C=snapshot(S);C.items.undo=0;C.undo.buf=[];C.undo.demo=0;C.__hide=1;return C}
export function hidden(fn){const keep={};for(const id in ROOMS){if(ROOMS[id].items.some(i=>i.id==='undo')){keep[id]=ROOMS[id].items;ROOMS[id].items=ROOMS[id].items.filter(i=>i.id!=='undo')}}try{return fn()}finally{for(const id in keep)ROOMS[id].items=keep[id]}}
export function reach(S0,target,o={}){
  if(S0.__hide){const keep={};for(const id in ROOMS){if(ROOMS[id].items.some(i=>i.id==='undo')){keep[id]=ROOMS[id].items;ROOMS[id].items=ROOMS[id].items.filter(i=>i.id!=='undo')}}
    try{return reach0(S0,target,o)}finally{for(const id in keep)ROOMS[id].items=keep[id]}}
  return reach0(S0,target,o)}
function reach0(S0,target,o={}){
  const k=o.k??4,q=o.q??4,tq=o.tq??30,budget=o.budget??60000,maxF=o.maxFrames??3600,bad=o.bad||(()=>false);
  const ms=MAC({dash:o.dash??!!S0.items.board,drop:o.drop??!!S0.items.claws}),score=o.prio||(S=>S.p.y);
  const heap=[],push=n=>{heap.push(n);let i=heap.length-1;while(i>0){const j=(i-1)>>1;if(heap[j].s<=n.s)break;heap[i]=heap[j];heap[j]=n;i=j}};
  const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;for(;;){const a=2*i+1,b=a+1;let m=i;if(a<heap.length&&heap[a].s<heap[m].s)m=a;if(b<heap.length&&heap[b].s<heap[m].s)m=b;if(m===i)break;[heap[i],heap[m]]=[heap[m],heap[i]];i=m}}return top};
  const lo=!!o.loose,xk=o.xkey?S=>'|'+o.xkey(S):()=>'',seen=new Set([key(S0,q,tq,lo)+xk(S0)]),nodes=[{snap:snapshot(S0),par:-1,m:null,f:0}];push({s:score(S0),id:0});let n=0;
  if(target(S0))return {found:true,exhausted:false,nodes:1,inputs:[],frames:0};
  while(heap.length&&n<budget){const {id}=pop(),nd=nodes[id];n++;if(nd.f>=maxF)continue;
    for(const m of ms){const C=snapshot(nd.snap);let dead=false,won=false;
      for(let i=0;i<k;i++){const ev=E.step(C,inputAt(m,i),[]);if(o.dieOk&&(ev.includes('die')||C.p.dead)){won=true;break}if(ev.includes('die')||C.p.dead||bad(ev,C)){dead=true;break}if(target(C)){won=true;break}}
      if(dead)continue;const kk=key(C,q,tq,lo)+(o.tb?'|'+Math.floor((nd.f+k)/o.tb):'')+xk(C);if(!won&&seen.has(kk))continue;seen.add(kk);
      const nid=nodes.length;nodes.push({snap:won?null:C,par:id,m,f:nd.f+k});
      if(won)return won_(S0,nodes,nid,k,target,o,n)
      push({s:score(C)+nodes[nid].f*1e-3,id:nid})}
    nd.snap=null}
  return {found:false,exhausted:!heap.length,nodes:n};
}
/* the found path, replayed on a copy of the start (a death ends it when dieOk: a death is a respawn, never a soft lock) */
function won_(S0,nodes,nid,k,target,o,n){const path=[];for(let x=nid;nodes[x].par>=0;x=nodes[x].par)path.unshift(nodes[x].m);const inputs=[];for(const pm of path)for(let i=0;i<k;i++)inputs.push(inputAt(pm,i));
  const R=snapshot(S0);let used=0,died=false;for(const inp of inputs){const ev=E.step(R,inp,[]);used++;if(o.dieOk&&(ev.includes('die')||R.p.dead)){died=true;break}if(target(R))break}
  return {found:true,exhausted:false,nodes:n,inputs:inputs.slice(0,used),frames:used,state:R,died}}
export const trace=(S0,inputs)=>hidden(()=>{const C=snapshot(S0);const tr=[];inputs.forEach((inp,i)=>{const ev=E.step(C,inp,[]).filter(e=>e!=='footstep');if(i%12==0||ev.length)tr.push(`${i}:${(C.p.x/12).toFixed(1)},${((C.p.y+24)/12).toFixed(1)}${C.p.cl?'c':''}${ev.join('+')}${C.room}`)});return tr.join(' ')});
/* REC.on: an array to record every frame the bot stages below play on the real state, [input, items he had] (a stage may
   lend him fewer items), so the tests' fairness sweep can replay a run exactly: replayRec(S, rec, from, to) */
export const REC={on:null,tick:null};
const IT=['root','board','claws','forged'];
const rstep=(S,i)=>{if(REC.on)REC.on.push([i,IT.map(k=>S.items[k]?1:0).join('')]);const ev=E.step(S,i,[]);if(REC.tick)REC.tick(S,ev);return ev};
export function replayRec(S,rec,a=0,b=rec.length){const keep={...S.items},ev=[];
  try{for(let n=a;n<b;n++){const [i,it]=rec[n];IT.forEach((k,j)=>S.items[k]=+it[j]);ev.push(...E.step(S,i,[]))}}finally{for(const k of IT)S.items[k]=keep[k]}return ev}
export const play=(S,inputs)=>{const ev=[];for(const i of inputs)ev.push(...rstep(S,i));return ev};
export {E,snapshot};
/* a bot stage on the real state S (Undo owned or not): search on a clone with `items` overriding his items (default: as he
   is), replay the found inputs on S with the same items, then put his items back. Returns the frames used or -1 */
export function go(S,target,o={},items=null,rec=true){const keep={...S.items};if(items){for(const k of ['root','board','claws','forged'])S.items[k]=items[k]?1:0}
  try{const C=S.items.undo?noUndo(S):snapshot(S);if(S.items.undo)C.__hide=1;const r=reach(C,target,o);if(!r.found)return -1;
    const rp=()=>{for(const i of r.inputs)rec?rstep(S,i):E.step(S,i,[])};if(S.items.undo)hidden(rp);else rp();return r.frames}finally{Object.assign(S.items,keep)}}
/* wait-then-search: idle w frames (w = 0, step, 2*step, ... max), then a short search; the first that works is played on S */
export function waitGo(S,target,o={},items=null,{step=4,max=480,stay=null}={}){
  for(let w=0;w<=max;w+=step){const C=snapshot(S);let ok=true;for(let i=0;i<w;i++){const ev=E.step(C,I(),[]);if(ev.includes('die')||(stay&&!stay(C))){ok=false;break}}if(!ok)break;
    const f=go(C,target,o,items,false);if(f>=0){for(let i=0;i<w;i++)rstep(S,I());const g=go(S,target,o,items);return g>=0?w+g:-1}}
  return -1}

/* a bot stage by exploration (tools/explore.mjs): finds a way to target on an Undo-free clone and plays it on the real state S.
   No coordinates to go stale: for the ways through the rooms that a map edit reshapes. Returns the frames used or -1 */
export function find(S,target,o={}){const C=S.items.undo?noUndo(S):snapshot(S);return hidden(()=>{const r=explore(C,target,o);if(!r.found)return -1;for(const i of r.inputs)rstep(S,i);return r.frames})}
/* where the Undo item lies */
export const undoAt=()=>{for(const id in ROOMS){const i=ROOMS[id].items.find(i=>i.id==='undo');if(i)return {id,tx:i.tx,ty:i.ty}}return null};

/* ---------------- shared bot helpers (Fixer A, 2026-11-07): R1's climb (hub to K6) and R2's rooms (K6 to K10), factored
   out of test_crystals_rooms.mjs and test_crystals_rooms2.mjs so tools/test_crystals_chain.mjs can walk the whole tower on
   one carried state. Moved verbatim (same searches, same priorities, same order), so both suites' bots are unchanged ---------------- */
export const PW=18,PH=24;
export const ft=S=>S.p.y+PH,wyp=S=>ROOMS[S.room].at[1]*T+S.p.y,wxp=S=>ROOMS[S.room].at[0]*T+S.p.x;
export const on=(id,f)=>S=>S.room===id&&f(S);
/* standing on the tile row whose top is at feet f (room px), his middle within r px of column x (tiles) */
export const at=(id,x,f,r=8)=>S=>S.room===id&&S.p.ground&&Math.abs(ft(S)-f)<.5&&Math.abs(S.p.x+PW/2-x*T)<r;
export const toward=(x,f)=>S=>Math.hypot(S.p.x+PW/2-x*T,ft(S)-f);
export const into=(id,x,f)=>S=>S.room===id?-1e6:toward(x,f)(S);
const R2I={root:1,board:1};
/* K4 Echo Hall (Fixer C, 2026-11-07): the plate sits on a lone shard at the foot of a thorn-walled pit east of the gate's
   front. On the plate (pressed, standing on the shard), and solution A: stand s frames (the shard gives way after its delay),
   a full rewind, the Echo replays the stand and holds the gate, walk through it. K4GATE: the gate's front, pressed against the gate */
export const K4GATE=[10.6,84];
export const onPlate=S=>S.room==='k4'&&S.p.ground&&S.plate===1;
export function solutionA(S,s,play,{full=false}={}){const ev=[];const P=i=>{ev.push(...play(S,i))};for(let i=0;i<s&&!S.p.dead;i++)P(I());
  /* rewind till he stands on the rim again east of the pit (where he dropped in), then let go; full: to the buffer's start */
  let n=0;for(let i=0;i<100;i++){P(I({z:1,zp:i===0}));if(S.undo.on)n++;else if(i>2)break;if(!full&&i>4&&S.p.ground&&ft(S)<=8*T+.1&&S.p.x>12.5*T){P(I());break}}
  const t0=S.t;const g1=go(S,at('k4',K4GATE[0],K4GATE[1],5),{budget:20000,prio:S=>toward(...K4GATE)(S)+(ft(S)>8*T+.5?600:0),loose:1},{});   /* steered off the floors below the rim (the pit, the hall) */
  let w=0;while(S.gate<.5&&w<600&&!S.p.dead){P(I());w++}
  let k=0;while(!(S.latch&&S.latch.k4)&&k<60&&!S.p.dead){P(I({l:1}));k++}
  return {n,g1,w,latched:!!(S.latch&&S.latch.k4),dead:ev.includes('die')||!!S.p.dead,f:S.t-t0}}
/* R1's climb by bot on B (from the hub floor, all items but Undo) up to standing in K6. len(): frames played so far (marks
   per room are indexes in it). Returns what test_crystals_rooms.mjs asserts */
export function climbR1(B,{len=()=>0,log=console.log}={}){
  const marks={},out={marks};
  const stage=(name,fn)=>{if(B.room&&marks[B.room]===undefined)marks[B.room]=len();const r=fn();if(r<0||B.p.dead){log(`    bot stuck at ${name} (${B.room} ${(B.p.x/T).toFixed(1)},${(ft(B)/T).toFixed(1)})`);return false}if(marks[B.room]===undefined)marks[B.room]=len();return true};
  const idle=n=>play(B,Array(n).fill(I()));
  const perch=id=>{const s=ROOMS[id].perches[0],x=s.tx+.5,f=(s.ty+1)*T;return stage(id+' seat',()=>{const a=find(B,at(id,x,f,24));if(a<0)return -1;const b=go(B,at(id,x,f,2),{budget:40000,prio:toward(x,f)},R2I);return b<0?-1:a+b})&&(idle(PERCH.wait+PERCH.drift+10),B.sit>0)};
  const next=(id,to)=>stage(`${id} to ${to}`,()=>find(B,S=>S.room===to&&S.p.ground));
  const legs=(id,list,items=R2I,next)=>list.every(([x,f])=>stage(`${id} ${x},${f}`,()=>go(B,at(id,x,f),{budget:40000,prio:toward(x,f)},items)))&&
    (!next||stage(id+' exit',()=>go(B,S=>S.room===next&&S.p.ground,{budget:60000,prio:into(next,next==='k2'||next==='k4'||next==='k6'?33:6,-12)},items)));
  let ok1=stage('hub',()=>find(B,S=>S.room==='k1'&&S.p.ground));
  out.ok1=ok1=ok1&&next('k1','k2');
  /* K2: the item, its demo, the way out */
  let ok2=ok1&&stage('k2 item',()=>{const r=explore(snapshot(B),S=>S.items.undo===1);if(!r.found)return -1;for(const i of r.inputs)rstep(B,i);return r.frames});
  out.demo=null;
  if(ok2){const pick=U.frameOf(B),y0=B.p.y;let drop=0,back=null,f=0,ev=[],undoStart=-1,minM=1;
    while(B.undo.demo&&f<400){const e=play(B,[I()]);ev.push(...e);f++;drop=Math.max(drop,B.p.y-y0);if(e.includes('undo_start'))undoStart=f;if(B.undo.on&&B.undo.buf.length===1)back=U.frameOf(B);minM=Math.min(minM,B.undo.m)}
    out.demo={f,drop,y0,ok:back===pick,back,pick,undoStart,done:!B.undo.demo}}
  out.ok2=ok2=ok2&&next('k2','k3');
  out.ok3=ok2&&next('k3','k4');
  /* K4: the Echo Hall, solution A */
  let ok4=out.ok3&&legs('k4',[[23.5,168],[28.5,132],[24.5,96],[22,96],[14.5,84]],{})&&stage('k4 plate',()=>go(B,onPlate,{budget:20000,prio:toward(12.5,192),loose:1},{}));
  out.plateF=-1;out.rA=null;
  if(ok4){out.plateF=len()-marks.k4;const r=out.rA=solutionA(B,16,(S,i)=>play(S,[i]));
    ok4=r.latched&&!r.dead&&next('k4','k5')}
  out.ok4=ok4;
  out.sat=ok4&&perch('k5');out.ok5=out.sat&&next('k5','k6');
  return out}

/* R2's search (test_crystals_rooms2.mjs): the same best-first search with a finer key (shard timers, receiver rings, this
   room's latches, every drifter's lens, wrap, grace and pulse, the platforms, the plate, the Echo's exact index). Its leak
   proofs' "exhausted" claims rest on this key, so it is kept apart from key() above */
export function keyFine(S,q,tq){const p=S.p,r=v=>Math.round(v/q);
  const v=(S.vines||[]).map(v=>[Math.round(v.by/8),Math.round(v.fx),Math.round(v.len/VINE.gap),Math.ceil((VINE.life-v.t)/tq)].join(',')).sort().join(';');
  const C=S.cr||{},qs=Object.entries(C.q||{}).map(([k,t])=>k+':'+(t<CR.CRY.delay?Math.floor(t/6):'g')).sort().join(';');
  const rx=Object.entries(C.rx||{}).map(([k,n])=>k+':'+Math.floor(n/5)).sort().join(';');
  const la=Object.keys(S.latch||{}).filter(k=>k===S.room||k.startsWith(S.room+':')).sort().join(';');
  const en=S.ens.map(e=>e.k==='prism'?[e.lens,e.wrap>0?Math.ceil(e.wrap/tq):0,e.grace>0?Math.ceil(e.grace/10):0,e.ret,Math.round(e.y/q),Math.round(e.x/q),e.per?Math.floor((e.t%e.per)/6):''].join(','):e.k==='plat'?[Math.round(e.u/q),e.dir,Math.ceil(e.wt/10)].join(','):'').join('/');
  const ec=S.echo&&S.echo.on?[S.echo.i,S.echo.wrap>0?Math.ceil(S.echo.wrap/tq):0].join(','):'';
  return [S.room,r(p.x),r(p.y),Math.round(p.vx),p.ground?0:Math.round(p.vy),p.ground,p.cl,p.root,p.sj,p.dc,p.bo,p.surf,p.burn>0?1:0,p.bd>0?1:0,
    p.wj?Math.round(p.wy/q):'',p.vc>0?Math.ceil(p.vc/tq):0,v,(S.drilled||[]).length,S.crack?Math.floor(S.crack[2]/6):'',S.gate>=.5?1:0,S.plate,qs,rx,la,en,ec,S.items.forged,S.items.claws].join('|')}
export function reachFine(S0,target,o={}){
  const k=o.k??4,q=o.q??4,tq=o.tq??30,budget=o.budget??60000,maxF=o.maxFrames??3600,bad=o.bad||(()=>false);
  const ms=MAC({dash:o.dash??!!S0.items.board,drop:o.drop??!!S0.items.claws}),score=o.prio||(S=>S.p.y);
  const heap=[],push=n=>{heap.push(n);let i=heap.length-1;while(i>0){const j=(i-1)>>1;if(heap[j].s<=n.s)break;heap[i]=heap[j];heap[j]=n;i=j}};
  const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;for(;;){const a=2*i+1,b=a+1;let m=i;if(a<heap.length&&heap[a].s<heap[m].s)m=a;if(b<heap.length&&heap[b].s<heap[m].s)m=b;if(m===i)break;[heap[i],heap[m]]=[heap[m],heap[i]];i=m}}return top};
  const xk=o.xkey?S=>'|'+o.xkey(S):()=>'',seen=new Set([keyFine(S0,q,tq)+xk(S0)]),nodes=[{snap:snapshot(S0),par:-1,m:null,f:0}];push({s:score(S0),id:0});let n=0;
  if(target(S0))return {found:true,exhausted:false,nodes:1,inputs:[],frames:0};
  while(heap.length&&n<budget){const {id}=pop(),nd=nodes[id];n++;if(nd.f>=maxF)continue;
    for(const m of ms){const C=snapshot(nd.snap);let dead=false,won=false;
      for(let i=0;i<k;i++){const ev=E.step(C,inputAt(m,i),[]);if(o.dieOk&&(ev.includes('die')||C.p.dead)){won=true;break}if(ev.includes('die')||C.p.dead||bad(ev,C)){dead=true;break}if(target(C)){won=true;break}}
      if(dead)continue;const kk=keyFine(C,q,tq)+xk(C);if(!won&&seen.has(kk))continue;seen.add(kk);
      const nid=nodes.length;nodes.push({snap:won?null:C,par:id,m,f:nd.f+k});
      if(won)return won_(S0,nodes,nid,k,target,o,n);
      push({s:score(C)+nodes[nid].f*1e-3,id:nid})}
    nd.snap=null}
  return {found:false,exhausted:!heap.length,nodes:n};
}
export const enc=i=>(i.l?1:0)|(i.r?2:0)|(i.j?4:0)|(i.jp?8:0)|(i.b?16:0)|(i.bp?32:0)|(i.d?64:0)|(i.z?128:0)|(i.zp?256:0);
export const dec=c=>I({l:c&1,r:(c>>1)&1,j:(c>>2)&1,jp:(c>>3)&1,b:(c>>4)&1,bp:(c>>5)&1,d:(c>>6)&1,z:(c>>7)&1,zp:(c>>8)&1});
/* R2's bot: plays on S and records codes; leg() searches (reachFine) on an Undo-free copy (optionally with the Echo asleep) and replays */
export function Bot(S){const B={S,rec:[],ok:true,marks:{},log:[]};
  B.play=ins=>{for(const i of ins){const ev=E.step(S,i,[]);B.rec.push(enc(i));if(REC.tick)REC.tick(S,ev);if(ev.includes('die')){B.ok=false;B.log.push(`died (${S.flash}) in ${S.room} at ${(S.p.x/T).toFixed(1)},${(ft(S)/T).toFixed(1)}`);return false}}return true};
  B.idle=n=>B.play(Array(n).fill(I()));
  /* by exploration (tools/explore.mjs), on the state as it is but Undo-free, the Undo item hidden */
  B.find=(name,target,o={})=>{if(!B.ok)return false;const C=noUndo(S);const r=hidden(()=>explore(C,target,o));
    if(!r.found){B.ok=false;B.log.push(`stuck before ${name} in ${S.room} at ${(S.p.x/T).toFixed(1)},${(ft(S)/T).toFixed(1)} (${r.cells} cells explored)`);return false}
    B.marks[name]=B.rec.length;return hidden(()=>B.play(r.inputs))};
  B.leg=(name,target,o={})=>{if(!B.ok)return false;const C=snapshot(S);C.items.undo=0;C.undo.buf=[];if(o.noEcho)C.echo={on:0,log:[],i:0};
    const r=(o.coarse?reach:reachFine)(C,target,{budget:60000,bad:o.ram?()=>false:ev=>ev.includes('echo_ram')||ev.includes('echo_wrap'),...o});   /* coarse: key() (with loose:1, the Echo out of it), for a leg where the Echo's index in the key starves the search */
    if(!r.found){B.ok=false;B.log.push(`stuck before ${name} in ${S.room} at ${(S.p.x/T).toFixed(1)},${(ft(S)/T).toFixed(1)} (${r.nodes} nodes)`);return false}
    B.marks[name]=B.rec.length;return B.play(r.inputs)};
  return B}
/* K6 Prism Gallery: from the arrival beside the floor hole into K7 (the receiver has to light first: it opens the exit) */
export function k6Bot(B){B.find('k7',S=>S.room==='k7'&&S.p.ground);return B.ok}
/* K7 Atrium: a springboard of shards over a drifter that aims up at the trapdoor's receiver. SPRING: its row, its middle column
   (the drifter's), the wall west of it he waits on */
export const SPRING=(()=>{const R=ROOMS.k7,rx=R.rx[0],y=R.g.findIndex((r,i)=>i>rx.ty&&r[rx.tx]==='Q'),x=rx.tx;let wx=x;while(R.g[y+3][wx]!=='Q')if(--wx<0)throw new Error('k7: no shard west of the springboard, three rows under it');const wy=R.g.findIndex((r,i)=>i>y&&r[wx]==='Q');return {x,row:y,wall:wx,wallRow:wy}})();
export const k7chamber=id=>on(id,S=>S.p.ground&&ft(S)<=3*T+.1);
const onSpring=S=>S.p.ground&&Math.abs(ft(S)-SPRING.row*T)<.5&&Math.abs(S.p.x+PW/2-(SPRING.x+.5)*T)<1.6*T;
export function k7trick(B,id='k7'){   // from the shard wall's top: onto the springboard (the middle shard cracks), back to the wall, wait for the latch, rewind onto the springboard
  const S=B.S,q=SPRING.x+','+SPRING.row,wall=on(id,S=>(S.p.ground||S.p.cl)&&S.p.x<(SPRING.wall+2)*T&&ft(S)<=(SPRING.wallRow+1)*T);
  B.find('onto springboard',on(id,S=>S.p.ground&&S.cr.q&&S.cr.q[q]!==undefined));
  B.leg('back to the wall',wall,{prio:S=>Math.abs(S.p.x-(SPRING.wall-1)*T)+Math.abs(S.p.y-(SPRING.wallRow-2)*T),ram:1});
  let w=0;while(B.ok&&!S.latch[id+':D:x']&&w<240){B.play([I(S.p.cl?{l:S.p.cl<0?1:0,r:S.p.cl>0?1:0}:{})]);w++}
  const latched=!!S.latch[id+':D:x'],gone=!E.solid(S,ROOMS[id],SPRING.x,SPRING.row);
  /* rewind until he is back on the whole springboard with time to jump: the first such step from which he gets up */
  let n=0;if(S.items.undo)for(;n<100&&B.ok;n++){B.play([I({z:1,zp:n===0})]);if(!S.undo.on)break;
    if(onSpring(S)&&E.solid(S,ROOMS[id],SPRING.x,SPRING.row)&&n%3===0){const C=noUndo(S);E.step(C,I(),[]);if(hidden(()=>explore(C,k7chamber(id),{iters:4000,stay:[id]})).found){B.play([I()]);break}}}
  return {latched,gone,steps:n};
}
/* the climbs from K7's entry to the shard wall's top (k0: the frame the trick starts), the trick, the chamber, into K8 */
export function k7Approach(B){B.find('shard wall top',on('k7',S=>S.p.ground&&Math.abs(ft(S)-SPRING.wallRow*T)<.5&&S.p.x+PW>(SPRING.wall-1)*T&&S.p.x<(SPRING.wall+1)*T));return B.rec.length}
export function k7Bot(B){const k0=k7Approach(B),tr=k7trick(B);
  /* the springboard gives him under a second and the Echo is on his heels, so one search can miss: a few seeds, on a copy, the first that gets up */
  const up=S=>S.room==='k8'&&S.p.ground;let seed=7;if(B.ok)for(let s=7;s<13;s++){const C=noUndo(B.S);if(hidden(()=>explore(C,up,{iters:20000,seed:s})).found){seed=s;break}}
  B.find('k8',up,{iters:20000,seed});return {k0,tr}}
/* K8 Vault Gate: four receivers (runes) open the vault door. rune(i): his latch for receiver i of the room's list, left to right */
export const k8=f=>on('k8',f);
export const runeKey=(x,y)=>`k8:R:${x},${y}`;
export const RUNES={corner:0,pit:0,moat:0,closet:0};
{const R=ROOMS.k8,gx=R.gates[0].tx,by=R.rx.slice().sort((a,b)=>a.tx-b.tx),liq=R.g.findIndex(r=>r.includes('L'));   /* the closet behind the gate, the thorn pit, the bank past the lava moat, the cracked corner */
  const key=r=>runeKey(r.tx,r.ty);RUNES.closet=key(by.find(r=>r.tx<gx));RUNES.corner=key(by.find(r=>R.g.some((row,y)=>row[r.tx]==='X')));RUNES.moat=key(by.find(r=>r.ty>liq-6&&r.tx>gx));RUNES.pit=key(by.find(r=>![RUNES.closet,RUNES.corner,RUNES.moat].includes(key(r))))}
const lit=k=>k8(S=>!!S.latch[k]&&S.p.ground);
const crabOf=S=>S.ens.find(e=>e.k==='crab');
export function k8Rune(B,name){return B.find('rune '+name,lit(RUNES[name]),{stay:['k8']})}
/* the gate: the crab, rammed into its shell on the plate, holds it while he goes round and in (that latches it), then the closet's switch */
export function k8Gate(B){const c=S=>`${crabOf(S).wrap>0?1:0}.${Math.round(crabOf(S).x/T)}`,pl=ROOMS.k8.plates[0];
  B.find('the crab on the plate',k8(S=>S.plate===1&&crabOf(S).wrap>200&&Math.abs(crabOf(S).x-pl.tx*T)<14),{stay:['k8'],extra:c});
  /* the shell lasts 5 s, about as long as the way round: keep the quickest ways (fast) */
  B.find('through the gate',S=>!!S.latch.k8,{stay:['k8'],extra:S=>crabOf(S).wrap>0?1:0,iters:40000,fast:1});return k8Rune(B,'closet')}
export function k8Out(BD){BD.find('k9',S=>S.room==='k9'&&S.p.ground);return BD.ok}
/* K9 Delete Hush: in from below, the seat (the hush), then the fragment in its cup (piece index ck) */
export function k9Seat(B){const S=B.S,seat=ROOMS.k9.perches[0],x=seat.tx+.5,f=(seat.ty+1)*T;
  B.find('near the seat',at('k9',x,f,24));B.leg('to the seat',at('k9',x,f,3),{prio:toward(x,f)});B.idle(140);return S.sit>0}
export function crystalsFrag(B,ck){B.find('the fragment',S=>S.pieces[ck]===1);return B.ok}

/* ---------------- fairness (CL6), the escape bar (Fixer A, 2026-11-07) ----------------
   A rewound state is fair if from that exact state he can reach the next room, or leave the room any other way (the hatch or
   the arrival: the room resets when he comes back, and the meter refills meanwhile, so this also stands for "Undo again
   once the meter refills"), or die (a death respawns him at the last torch with the room reset: never a soft lock). Only
   "stuck alive" fails. Every search runs on an Undo-free clone (noUndo; a snapshot of a full buffer costs ~1.5 ms), from
   the exact rewound state R0. Classes, tried in this order with their own steered searches:
     route   the run's own inputs from the rewound frame (replay) or a search reach the next room alive
     leave   a search leaves the room alive (to the previous room through the hatch or the arrival)
     dies    only a death was found (the replay's death counts: the Echo is anchored and sits somewhere new)
     stuck   none of them, even on the re-check (3x budget, steered at the hatch and at the door, both keys) */
export const hazardPrio=id=>{const R=ROOMS[id],hz=[];R.g.forEach((row,y)=>[...row].forEach((c,x)=>{if('^L'.includes(c))hz.push([x*T+T/2,y*T+T/2])}));
  return S=>{if(S.room!==id)return 1e6;const cx=S.p.x+PW/2,cy=S.p.y+PH/2;let d=1e5;for(const [x,y] of hz)d=Math.min(d,Math.hypot(x-cx,y-cy));
    const b=EC.echoBox(S);if(b)d=Math.min(d,Math.hypot(b.x-S.p.x,b.y-S.p.y)+(EC.echoHarmless(S)?EC.echoHarmless(S)*2:0));return d}};
export function escapeClass(R0,{id,next,routePrio,leavePrio,diePrio=hazardPrio(id),budget=30000,routeBudget=12000,leaveBudget=60000,replay=null,after=null}){
  const out={tries:[]};let replayDied=false;
  if(replay){const C=snapshot(R0);const ev=replay(C);const died=ev.includes('die')||C.p.dead;
    if(!died&&C.room===next)return {...out,cls:'route',how:'replay'};
    if(!died&&after){const r=after(C);if(r&&r.found)return {...out,cls:'route',how:'replay+search',frames:r.frames}}
    replayDied=died;out.tries.push(died?'replay dies':'replay ends in '+C.room)}
  const nu=()=>noUndo(R0);
  const r1=reach(nu(),S=>S.room===next,{budget:routeBudget,prio:routePrio,loose:1,tb:12});if(r1.found)return {...out,cls:'route',how:'search',frames:r1.frames,nodes:r1.nodes};   /* loose (the Echo out of the key) and short: a found route is real, a miss only moves the point on to the leave search */
  out.tries.push(`route ${r1.nodes}${r1.exhausted?'x':''}`);
  /* leave: loose first (the Echo's index out of the key, so waiting in a local minimum of the priority does not starve the
     search; a found route is real), then the full key */
  for(const lo of [1,0]){const r2=reach(nu(),S=>S.room!==id,{budget:leaveBudget,prio:leavePrio,loose:lo});if(r2.found)return {...out,cls:'leave',to:r2.state.room,frames:r2.frames,nodes:r2.nodes};
    out.tries.push(`leave${lo?' loose':''} ${r2.nodes}${r2.exhausted?'x':''}`)}
  if(replayDied)return {...out,cls:'dies',how:'replay'};
  const r3=reach(nu(),S=>!!S.p.dead,{budget,prio:diePrio,dieOk:1});if(r3.found)return {...out,cls:'dies',how:'search',frames:r3.frames,src:r3.state.flash};
  out.tries.push(`die ${r3.nodes}${r3.exhausted?'x':''}`);
  /* the re-check: 3x the budget, any escape, steered at the hatch (leavePrio) and at the door (routePrio), coarse and fine keys */
  const any=S=>S.room!==id;
  for(const [nm,R] of [['coarse',reach],['fine',reachFine]])for(const [pn,pr] of [['hatch',leavePrio],['door',routePrio]]){
    const r=R(nu(),any,{budget:3*leaveBudget,prio:pr,dieOk:1});if(r.found)return {...out,cls:r.died?'dies':r.state.room===next?'route':'leave',how:`re-check ${nm} ${pn}`,frames:r.frames};
    out.tries.push(`${nm} ${pn} ${r.nodes}${r.exhausted?'x':''}`)}
  return {...out,cls:'stuck'}}
