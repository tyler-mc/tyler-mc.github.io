// Crystals-aware reachability for room tests (R1, 2026-11-07): tools/test_molten.mjs's best-first search over short macro
// inputs on the REAL engine step, with the Crystals state in its key (which shard steps have started and whether each has
// fallen, the platforms' phases, the gates and plates, the latch count), so a search never merges a state where
// a step has fallen with one where it has not. Options as in molten_reach.mjs, plus loose:true (drop the platform phases
// from the key: much faster, may miss routes, found routes are real), tb:n (a time bucket of n frames in the key,
// so a loose search can still wait), bad(ev,S) (prune as if he died) and xkey(S) (a string added to the key).
// Undo: never search with it owned (every snapshot copies its history). noUndo(S) gives a clone without it, and
// with the Undo item hidden so the search cannot re-pick it; go()/waitGo() are bot stages that search on such a clone and
// replay the inputs on the real state. A rewind is never searched: it restores a past state, so it gives no distance.
// Import it; it runs nothing on its own.
const G=new URL('../game/',import.meta.url).href;
const {snapshot,newState,T,PERCH}=await import(G+'state.js');
const E=await import(G+'engine.js');
const {VINE}=await import(G+'claws.js');
const {ROOMS}=await import(G+'rooms/index.js');
const CR=await import(G+'crystals.js');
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
  const pg=S.cr&&(S.cr.g||S.cr.pd)?JSON.stringify([S.cr.g,S.cr.pd]):'';   /* gates and plates by id */
  return [S.room,r(p.x),r(p.y),Math.round(p.vx),p.ground?0:Math.round(p.vy),p.ground,p.cl,p.root,p.sj,p.dc,p.bo,p.surf,p.burn>0?1:0,p.bd>0?1:0,
    p.wj?Math.round(p.wy/q):'',p.vc>0?Math.ceil(p.vc/tq):0,v,(S.drilled||[]).length,S.gate>=.5?1:0,Object.keys(S.latch||{}).length,cq,pl,pg,S.items.undo?1:0].join('|')}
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
/* one use of Undo as a player does it: a press, let go, and on till he is down and his shadow has done its part. play(i) steps */
export function undoOnce(S,play,frames=20){let n=0;for(let i=0;i<frames;i++){play(I({z:1,zp:i===0}));if(S.undo.on)n++}while(S.undo.on&&n<900){play(I());n++}for(let i=0;i<900&&S.echo.on&&!S.echo.rest;i++)play(I());return n}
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
  /* K2: the item and its demo; through the gate his shadow holds; the same again by himself at the second plate; up */
  let ok2=ok1&&stage('k2 item',()=>{const r=explore(snapshot(B),S=>S.items.undo===1,{stay:['k2']});if(!r.found)return -1;for(const i of r.inputs)rstep(B,i);return r.frames});
  const stand=(id,p)=>()=>go(B,at(id,p.tx+.5,(p.ty+1)*T,6),{budget:40000,prio:toward(p.tx+.5,(p.ty+1)*T)}),one=()=>undoOnce(B,i=>play(B,[i]));
  out.demo=null;
  if(ok2){const x0=B.p.x;let f=0;const ev=[];while(B.undo.demo&&f<1000){ev.push(...play(B,[I()]));f++}
    out.demo={f,x0,x1:B.p.x,rewound:ev.includes('undo_end'),holds:!!(B.echo.on&&B.echo.rest&&B.plate&&B.gate===1),done:!B.undo.demo}}
  const p2=ROOMS.k2.plates.find(p=>p.id),g2=ROOMS.k2.gates.find(g=>g.id);
  ok2=ok2&&stage('k2 first gate',()=>find(B,on('k2',S=>!!S.latch.k2),{stay:['k2']}))&&stage('k2 second plate',stand('k2',p2))&&stage('k2 undo',one)&&
    stage('k2 second gate',()=>go(B,on('k2',S=>!!S.latch['k2:G:'+g2.id]),{budget:20000,prio:S=>S.p.x}));
  out.ok2=ok2=ok2&&next('k2','k3');
  out.ok3=ok2&&next('k3','k4');
  /* K4: both plates at once */
  const [P,Q]=ROOMS.k4.plates.slice().sort((a,b)=>b.tx-a.tx);
  const ok4=out.ok3&&stage('k4 near plate',stand('k4',P))&&stage('k4 undo',one)&&stage('k4 far plate',stand('k4',Q))&&stage('k4 lock',()=>{play(B,[I(),I()]);return B.latch['k4:D:'+P.id]?0:-1})&&next('k4','k5');
  out.ok4=ok4;
  out.sat=ok4&&perch('k5');out.ok5=out.sat&&next('k5','k6');
  return out}

/* R2's search (test_crystals_rooms2.mjs): the same best-first search with a finer key (shard timers, receiver rings, this
   room's latches, every drifter's lens, wrap, grace and pulse, the platforms, the plates). Its leak
   proofs' "exhausted" claims rest on this key, so it is kept apart from key() above */
export function keyFine(S,q,tq){const p=S.p,r=v=>Math.round(v/q);
  const v=(S.vines||[]).map(v=>[Math.round(v.by/8),Math.round(v.fx),Math.round(v.len/VINE.gap),Math.ceil((VINE.life-v.t)/tq)].join(',')).sort().join(';');
  const C=S.cr||{},qs=Object.entries(C.q||{}).map(([k,t])=>k+':'+(t<CR.CRY.delay?Math.floor(t/6):'g')).sort().join(';');
  const rx=Object.entries(C.rx||{}).map(([k,n])=>k+':'+Math.floor(n/5)).sort().join(';');
  const la=Object.keys(S.latch||{}).filter(k=>k===S.room||k.startsWith(S.room+':')).sort().join(';');
  const en=S.ens.map(e=>e.k==='prism'?[e.lens,e.wrap>0?Math.ceil(e.wrap/tq):0,e.grace>0?Math.ceil(e.grace/10):0,e.ret,Math.round(e.y/q),Math.round(e.x/q),e.per?Math.floor((e.t%e.per)/6):''].join(','):e.k==='plat'?[Math.round(e.u/q),e.dir,Math.ceil(e.wt/10)].join(','):'').join('/');
  return [S.room,r(p.x),r(p.y),Math.round(p.vx),p.ground?0:Math.round(p.vy),p.ground,p.cl,p.root,p.sj,p.dc,p.bo,p.surf,p.burn>0?1:0,p.bd>0?1:0,
    p.wj?Math.round(p.wy/q):'',p.vc>0?Math.ceil(p.vc/tq):0,v,(S.drilled||[]).length,S.crack?Math.floor(S.crack[2]/6):'',S.gate>=.5?1:0,S.plate,JSON.stringify([C.g,C.pd]),qs,rx,la,en,S.items.forged,S.items.claws].join('|')}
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
/* R2's bot: plays on S and records codes; leg() searches (reachFine) on an Undo-free copy and replays */
export function Bot(S){const B={S,rec:[],ok:true,marks:{},log:[]};
  B.play=ins=>{for(const i of ins){const ev=E.step(S,i,[]);B.rec.push(enc(i));if(REC.tick)REC.tick(S,ev);if(ev.includes('die')){B.ok=false;B.log.push(`died (${S.flash}) in ${S.room} at ${(S.p.x/T).toFixed(1)},${(ft(S)/T).toFixed(1)}`);return false}}return true};
  B.idle=n=>B.play(Array(n).fill(I()));
  /* by exploration (tools/explore.mjs), on the state as it is but Undo-free, the Undo item hidden */
  B.find=(name,target,o={})=>{if(!B.ok)return false;const C=noUndo(S);const r=hidden(()=>explore(C,target,o));
    if(!r.found){B.ok=false;B.log.push(`stuck before ${name} in ${S.room} at ${(S.p.x/T).toFixed(1)},${(ft(S)/T).toFixed(1)} (${r.cells} cells explored)`);return false}
    B.marks[name]=B.rec.length;return hidden(()=>B.play(r.inputs))};
  B.leg=(name,target,o={})=>{if(!B.ok)return false;const C=snapshot(S);C.items.undo=0;C.undo.buf=[];
    const r=(o.coarse?reach:reachFine)(C,target,{budget:60000,...o});   /* coarse: key() */
    if(!r.found){B.ok=false;B.log.push(`stuck before ${name} in ${S.room} at ${(S.p.x/T).toFixed(1)},${(ft(S)/T).toFixed(1)} (${r.nodes} nodes)`);return false}
    B.marks[name]=B.rec.length;return B.play(r.inputs)};
  return B}
/* K6 Prism Gallery: from the arrival beside the floor hole into K7 (the receiver has to light first: it opens the exit) */
export function k6Bot(B){B.find('k7',S=>S.room==='k7'&&S.p.ground);return B.ok}
/* K7 Atrium: PANE is the glass step (one pane) under the trapdoor, between a lens and its ring; FLOOR the chamber's floor row */
export const PANE=(()=>{const R=ROOMS.k7,k=Object.keys(R.qp||{}).map(k=>k.split(',').map(Number)).sort((a,b)=>a[0]-b[0]);if(!k.length)throw new Error('k7: no pane');
  const [x,row]=k[0],w=k.length;let floor=row+1;while(R.g[floor][x]!=='#')floor++;return {x,w,row,floor}})();
export const paneWhole=S=>{for(let i=0;i<PANE.w;i++)if(!E.solid(S,ROOMS.k7,PANE.x+i,PANE.row))return false;return true};
/* above the trapdoor, on the chamber's roof */
export const k7roof=S=>S.room==='k7'&&S.p.ground&&ft(S)<=ROOMS.k7.locks[0].ty*T+.1;
/* on the chamber's floor, beside the glass. Returns the frame the trick starts */
export function k7Approach(B){B.find('the chamber',on('k7',S=>S.p.ground&&Math.abs(ft(S)-PANE.floor*T)<.5&&S.p.x>(PANE.x+PANE.w)*T));return B.rec.length}
/* onto the glass; it breaks, the beam crosses and the trapdoor opens for good; one press of Undo mends the glass */
export function k7trick(B){const S=B.S;B.find('onto the glass',on('k7',S=>S.p.ground&&Math.abs(ft(S)-PANE.row*T)<.5));
  let w=0;while(B.ok&&!S.latch['k7:D:x']&&w<240){B.play([I()]);w++}
  const latched=!!S.latch['k7:D:x'],gone=!paneWhole(S),n=S.items.undo&&B.ok?undoOnce(S,i=>B.play([i]),2):0;
  return {latched,gone,wait:w,steps:n,whole:paneWhole(S)}}
export function k7Bot(B){const k0=k7Approach(B),tr=k7trick(B);B.find('k8',S=>S.room==='k8'&&S.p.ground);return {k0,tr}}
/* K8 Vault Gate: down onto the plate, one press of Undo (before the beam or after it, late: 1), and his shadow holds it: the lens
   shows, its beam goes through the shadow to the ring, and the vault door opens for good */
export const k8=f=>on('k8',f);
export const k8Plate=()=>{const p=ROOMS.k8.plates[0];return k8(S=>S.p.ground&&!!(S.cr.pd&&S.cr.pd[p.tx+','+p.ty]))};
export function k8trick(B){const S=B.S;B.find('the plate',k8Plate(),{stay:['k8']});B.idle(12);const n=B.ok?undoOnce(S,i=>B.play([i]),2):0;
  let w=0;while(B.ok&&!S.latch['k8:D:v']&&w<240){B.play([I()]);w++}return {steps:n,open:!!S.latch['k8:D:v']}}
export function k8Out(BD){BD.find('k9',S=>S.room==='k9'&&S.p.ground);return BD.ok}
/* K10 Delete Core: from K9 up into it, through the glass lid onto the plate, one press of Undo, over the mended lid and through the gate */
export function k10Bot(B){const S=B.S;B.find('k10',S=>S.room==='k10'&&S.p.ground);B.find('down the well',on('k10',S=>S.p.ground&&S.plate===1));B.idle(12);
  const n=B.ok?undoOnce(S,i=>B.play([i]),2):0;B.find('through the gate',on('k10',S=>!!S.latch.k10));return {steps:n}}
/* K9 Delete Hush: in from below, the seat (the hush), then (from K10's hatch) the fragment in its cell (piece index ck) */
export function k9Seat(B){const S=B.S,seat=ROOMS.k9.perches[0],x=seat.tx+.5,f=(seat.ty+1)*T;
  B.find('near the seat',at('k9',x,f,24));B.leg('to the seat',at('k9',x,f,3),{prio:toward(x,f)});B.idle(140);return S.sit>0}
export function crystalsFrag(B,ck){B.find('the fragment',S=>S.pieces[ck]===1);return B.ok}

/* ---------------- fairness (CL6), the escape bar (Fixer A, 2026-11-07) ----------------
   A rewound state is fair if from that exact state he can reach the next room, or leave the room any other way (the hatch or
   the arrival: the room resets when he comes back), or die (a death respawns him at the last torch with the room reset: never a soft lock). Only
   "stuck alive" fails. Every search runs on an Undo-free clone (noUndo; a snapshot of a full buffer costs ~1.5 ms), from
   the exact rewound state R0. Classes, tried in this order with their own steered searches:
     route   the run's own inputs from the rewound frame (replay) or a search reach the next room alive
     leave   a search leaves the room alive (to the previous room through the hatch or the arrival)
     dies    only a death was found
     stuck   none of them, even on the re-check (3x budget, steered at the hatch and at the door, both keys) */
export const hazardPrio=id=>{const R=ROOMS[id],hz=[];R.g.forEach((row,y)=>[...row].forEach((c,x)=>{if('^L'.includes(c))hz.push([x*T+T/2,y*T+T/2])}));
  return S=>{if(S.room!==id)return 1e6;const cx=S.p.x+PW/2,cy=S.p.y+PH/2;let d=1e5;for(const [x,y] of hz)d=Math.min(d,Math.hypot(x-cx,y-cy));return d}};
export function escapeClass(R0,{id,next,routePrio,leavePrio,diePrio=hazardPrio(id),budget=30000,routeBudget=12000,leaveBudget=60000,replay=null,after=null}){
  const out={tries:[]};let replayDied=false;
  if(replay){const C=snapshot(R0);const ev=replay(C);const died=ev.includes('die')||C.p.dead;
    if(!died&&C.room===next)return {...out,cls:'route',how:'replay'};
    if(!died&&after){const r=after(C);if(r&&r.found)return {...out,cls:'route',how:'replay+search',frames:r.frames}}
    replayDied=died;out.tries.push(died?'replay dies':'replay ends in '+C.room)}
  const nu=()=>noUndo(R0);
  const r1=reach(nu(),S=>S.room===next,{budget:routeBudget,prio:routePrio,loose:1,tb:12});if(r1.found)return {...out,cls:'route',how:'search',frames:r1.frames,nodes:r1.nodes};   /* loose and short: a found route is real, a miss only moves the point on to the leave search */
  out.tries.push(`route ${r1.nodes}${r1.exhausted?'x':''}`);
  /* leave: loose first (a found route is real), then the full key */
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
