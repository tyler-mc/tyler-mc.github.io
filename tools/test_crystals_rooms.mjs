// Crystals rooms (R1 K1-K5, 2026-11-07; R2 appends K6-K10): the tower's layout, the way up from the hub, the rooms by
// bot, the Undo and Echo locks, the leak proofs and the fairness invariant (CL6), on the real step.
// Contract: ~/.claude/plans/wake-up-crystals-beat-sheet.md sections 1, 4, 5, 6. Search: tools/crystals_reach.mjs (never with
// Undo owned; a rewind restores a past state, it never gives distance, so rewinds are scripted, not searched).
// Distance and claw leaks that are too big to exhaust are searched with a fixed budget steered at the target and labelled
// "evidence"; the gates are also proved by a tile flood fill (exact). Plain node, no deps: node tools/test_crystals_rooms.mjs
// QUICK=1 skips the slow leak searches and the fairness sweeps (QUICK=1 FAIR=1: the fairness sweeps only).
const G=new URL('../game/',import.meta.url).href;
const {T,PIECES,PERCH,snapshot,restore,newState}=await import(G+'state.js');
const E=await import(G+'engine.js');
const {ROOMS,ORDER,NEXT,parse,roomAtTile,perchOf}=await import(G+'rooms/index.js');
const U=await import(G+'undo.js');
const EC=await import(G+'echo.js');
const FMT=await import(G+'dev/roomfmt.js');
const fs=await import('node:fs');
const RK=await import('./crystals_reach.mjs'),{explore}=await import('./explore.mjs'),RD=await import('./roomdata.mjs');
const {reach,playState,I,go,waitGo,noUndo,hidden,at,toward,into,onPlate,solutionA}=RK;
await U.undoReady;
let fails=0,passes=0;
const ok=(c,msg)=>{if(c){passes++;console.log('  ok  ',msg)}else{fails++;console.log('  FAIL',msg)}};
const note=msg=>console.log('  ..  ',msg);
const QUICK=!!process.env.QUICK;
const PW=18,PH=24,MK=PIECES.indexOf('molten');
const ft=S=>S.p.y+PH,sec=n=>(n/60).toFixed(1);
const run=(S,n,f)=>{const evs=[];for(let i=0;i<n;i++)evs.push(...E.step(S,typeof f==='function'?f(i,S):f,[]));return evs};
const ALL={root:1,board:1,claws:1,forged:1};
const tm=()=>{const t=Date.now();return ()=>((Date.now()-t)/1000).toFixed(0)+' s'};
/* at, toward, into (standing on a row at a column; distances for the search's priority): tools/crystals_reach.mjs */

const IDS=['k1','k2','k3','k4','k5'],NAMES=['Quiet Gallery','Shard Steps','Rewind Walk','Echo Hall','Still Pool'];
const AT=[-19,-38,-57,-76,-95],FLOORH=[[4,8],[31,35],[4,8],[31,35],[4,8]],CEILH=[[31,35],[4,8],[31,35],[4,8],[31,35]];
const RM=IDS.map(id=>ROOMS[id]);
const SRC={};for(const id of IDS)SRC[id]=(await import(G+`rooms/crystals_${id}.js`)).default;
const span=(a,b)=>{const o=[];for(let x=a;x<=b;x++)o.push(x);return o};

console.log('layout (the geometry contract)');
{ ok(RM.every(Boolean)&&RM.map(R=>R.name).join(',')===NAMES.join(',')&&RM.every(R=>R.biome==='crystals'),`five rooms: ${IDS.map((id,i)=>id+' '+NAMES[i]).join(', ')}`);
  ok(RM.every((R,i)=>R.at[0]===RM[0].at[0]&&R.at[1]===AT[i]&&R.w===40&&R.h===19),`one column: each at x ${RM[0].at[0]}, 40 x 19, at y ${AT.join(', ')}`);
  /* the openings in each room's bottom and top rows: the contract hole, the chase hatch (cols 18-20), nothing else */
  const opens=(R,y)=>span(0,39).filter(x=>!'#='.includes(R.g[y][x]));
  const want=(i,top)=>{const h=top?CEILH[i]:FLOORH[i],o=span(h[0],h[1]);if(top||i>0)o.push(18,19,20);return o.sort((a,b)=>a-b).join(',')};
  ok(RM.every((R,i)=>opens(R,0).join(',')===want(i,1)),`ceiling holes: ${RM.map((R,i)=>R.id+' '+CEILH[i].join('-')).join(', ')}, plus the hatch slot at cols 18-20`);
  ok(RM.every((R,i)=>i===0||opens(R,18).join(',')===want(i,0)),`floor holes: ${RM.slice(1).map((R,i)=>R.id+' '+FLOORH[i+1].join('-')).join(', ')}, plus the hatch at cols 18-20`);
  { const up=RD.doorway('hub','t','k1');ok(opens(ROOMS.k1,18).join(',')===span(4,8).join(',')&&up.length>=3,`K1's floor hole (cols 4-8) meets an opening in the hub's ceiling, hub cols ${up[0]} to ${up[up.length-1]} (open from the start: the owner took the seals out)`)}
  ok(RM.every(R=>R.g.every((row,y)=>(y===0||y===18?[...row]:[row[0],row[39]]).every(c=>'#=.'.includes(c)))),"edge rows and columns hold only rock, rubble or air (Q, R, D on an edge read differently to test_game and roomfmt)");
  ok(RM.every(R=>R.g.every(row=>row[0]==='#'&&row[39]==='#')),'side walls closed');
  let clash=0;for(const R of RM)for(let y=0;y<R.h;y++)for(let x=0;x<R.w;x++)if(roomAtTile(R.at[0]+x,R.at[1]+y)!==R)clash++;
  ok(!clash,'no Crystals room overlaps any room');
  let bad=[];for(const R of RM){const sides=[];for(let y=0;y<R.h;y++){sides.push([-1,y,0,y]);sides.push([R.w,y,R.w-1,y])}for(let x=0;x<R.w;x++){sides.push([x,-1,x,0]);sides.push([x,R.h,x,R.h-1])}
    for(const [ox,oy,ix,iy] of sides){const N=roomAtTile(R.at[0]+ox,R.at[1]+oy),io=!'#=GX'.includes(R.g[iy][ix]);
      if(io&&!N)bad.push(R.id+' '+ix+','+iy+' to nowhere');
      if(N){const nc=N.g[R.at[1]+oy-N.at[1]][R.at[0]+ox-N.at[0]];if(io!==!'#=GX'.includes(nc))bad.push(R.id+' '+ix+','+iy+' vs '+N.id)}}}
  ok(!bad.length,`every edge matches its neighbour: an opening only where the room above or below opens too${bad.length?': '+bad.slice(0,4).join('; '):''}`);
  ok(RM.every(R=>R.torches.length>=1)&&ROOMS.k5.perches.length>=1,'every room has a torch; Still Pool (K5) a seat');
  const pool=R=>R.g.flat().join('').split('~').length-1;ok(pool(ROOMS.k1)>=20&&pool(ROOMS.k5)>=30,`still pools: K1 ${pool(ROOMS.k1)} water tiles (the reflection), K5 ${pool(ROOMS.k5)} (the surf lane)`);
  const inset=[];for(const R of RM)R.g.forEach((row,y)=>[...row].forEach((c,x)=>{if(c!=='~')return;const b=(R.g[y+1]||'#')[x],l=row[x-1]??'#',r=row[x+1]??'#',u=(R.g[y-1]||'')[x];if(!'#~'.includes(b)||!'#~'.includes(l)||!'#~'.includes(r))inset.push(R.id+':'+x+','+y)}));
  ok(!inset.length,`every water tile is inset (rock or water below and beside)${inset.length?': '+inset.join(' '):''}`);
  /* R19: no hazard within 3 tiles of a hole cell (where he comes in) */
  const near=[];for(const R of RM){const holes=[];for(const y of [0,18])for(let x=0;x<40;x++)if(!'#'.includes(R.g[y][x]))holes.push([x,y]);
    R.g.forEach((row,y)=>[...row].forEach((c,x)=>{if('^LYZ'.includes(c)&&c!=='Z'&&holes.some(([hx,hy])=>Math.abs(hx-x)<=3&&Math.abs(hy-y)<=3))near.push(R.id+':'+x+','+y)}))}
  ok(!near.length,`no thorn, lava or drifter within 3 tiles of a hole (R19)${near.length?': '+near.join(' '):''}`);
  ok(['k1','k5'].every(id=>!ROOMS[id].g.some((r,y)=>y>0&&/[\^LYW]/.test(r))&&!ROOMS[id].spawns.length&&!ROOMS[id].crys.length&&!ROOMS[id].echo),'the calm rooms (K1, K5) have no hazard, no platform, no drifter and no Echo');
  ok(ROOMS.k2.items.length===1&&ROOMS.k2.items[0].id==='undo'&&IDS.every(id=>id==='k2'||!ROOMS[id].items.length),'the Undo item lies only in Shard Steps (K2)');
  ok(ROOMS.k4.echo&&ROOMS.k4.echo.lag===120&&IDS.every(id=>id==='k4'||!ROOMS[id].echo)&&ROOMS.k4.plates.length===1&&ROOMS.k4.gates.length>=2,'the Echo (Z, lag 120), the plate and the gate are in Echo Hall (K4) only');
  ok(ROOMS.k3.crys.filter(c=>c.k==='W').length===3,'Rewind Walk has three moving platforms');
  ok(ROOMS.k5.locks.length>=1&&ROOMS.k5.rx.length>=1&&!ROOMS.k5.crys.some(c=>c.k==='Y'),'Still Pool: a crystal lock and its receiver, and no drifter to light it (the two-item tell, S5)');
  const srcs=IDS.map(id=>{const text=fs.readFileSync(new URL(`rooms/crystals_${id}.js`,G),'utf8');return {text,mod:SRC[id]}});
  ok(srcs.every(({text,mod})=>FMT.serialize(mod,FMT.headerComment(text))===text&&!FMT.check(mod,FMT.headerComment(text))),"every file is in the editor's format byte for byte and passes its checks");
  const all=[];for(const f of fs.readdirSync(new URL('rooms/',G)).filter(f=>f.endsWith('.js')&&f!=='index.js'))all.push((await import(G+'rooms/'+f)).default);
  const pr=FMT.problems(ORDER.map(id=>all.find(r=>r.id===id)).filter(Boolean)).filter(p=>IDS.includes(p.id));ok(!pr.length,`the editor's checks find nothing in K1-K5${pr.length?': '+pr.slice(0,3).map(p=>p.id+' '+p.msg).join('; '):''}`);
  const src=fs.readFileSync(new URL('rooms/index.js',G),'utf8'),blk=/\/\* rooms:begin[^\n]*\*\/\n([\s\S]*?)\/\* rooms:end \*\//.exec(src)[1];
  const lst=/const LIST=\[([^\]]*)\]/.exec(blk)[1].split(',');
  ok(IDS.every(id=>new RegExp(`import R_${id} from '\\./crystals_${id}\\.js';\\n`).test(blk))&&lst.indexOf('R_k1')===lst.indexOf('R_m11')+1&&IDS.every((id,i)=>lst.indexOf('R_'+id)===lst.indexOf('R_k1')+i)&&lst.indexOf('R_k5')<lst.indexOf('R_f1'),
    'the registry lists crystals_k1.js .. k5.js right after m11 and before f1');
  const nx=n=>NEXT.find(e=>e.need===n),iu=nx('item:undo'),pm=nx('placed:molten'),ui=ROOMS.k2.items[0];
  ok(iu&&iu.room==='k2'&&iu.tile[0]===ROOMS.k2.items[0].tx&&iu.tile[1]===ROOMS.k2.items[0].ty&&pm&&pm.room==='hub'&&NEXT.indexOf(pm)===NEXT.indexOf(nx('piece:molten'))+1&&NEXT.indexOf(iu)>NEXT.indexOf(pm),
    "the stuck hint: after the Molten fragment, the hub door, then the Undo item's tile in K2");
}

console.log('the way up from the hub');
{ /* a ledge or two and the hole in the hub's ceiling; what holds a newcomer back is the abilities */
  const climb=(it,from,to,iters=60000)=>{const S=from==='hub'?playState('hub',ROOMS.hub.start.tx*T,(ROOMS.hub.start.ty+1)*T-PH,it):(()=>{const t=ROOMS[from].torches[0];return playState(from,t.tx*T+T/2-PW/2,(t.ty+1)*T-PH,it)})();return explore(S,S=>S.room===to&&S.p.ground,{iters,stay:[from,to]})};
  for(const it of [{root:1,claws:1},{root:1},{claws:1}]){const r=climb(it,'hub','k1');ok(r.found,`with ${Object.keys(it).join(' + ')}: from the hub's floor up through its ceiling onto Quiet Gallery's floor (${r.found?sec(r.frames)+' s of wandering':'NOT FOUND'})`)}
  if(!QUICK){const r=climb({},'hub','k1');ok(!r.found,`with no item there is no way up (evidence: ${r.cells} cells explored)`);
    const c=climb({root:1,claws:1},'k1','k2'),n=climb({root:1,board:1,forged:1},'k1','k2');
    ok(c.found&&!n.found,`Quiet Gallery takes the claws: with them he climbs into Shard Steps (${c.found?sec(c.frames)+' s':'NOT FOUND'}), without (root + both boards) no way is found (evidence: ${n.cells} cells explored)`)}
  /* the way back down (and the chase's last fall): walk off the edge of the hole in K1 */
  const D=playState('k1',2*T,216-PH,ALL);const ev=run(D,240,i=>I({r:i<30}));
  ok(D.room==='hub'&&D.p.ground&&!ev.includes('die')&&!D.p.dead,`walking east off Quiet Gallery's west floor he drops through the hole and lands on the hub floor, alive (col ${(D.p.x/T).toFixed(0)}, feet ${ft(D)})`);
  const D2=playState('k1',19*T,150,ALL);const wet=S=>(ROOMS.k1.g[Math.floor((S.p.y+PH/2)/T)]||'')[Math.floor((S.p.x+PW/2)/T)]==='~';const ev2=[];for(let i=0;i<500&&!(D2.room==='hub'&&D2.p.ground);i++)ev2.push(...E.step(D2,I({l:1,j:wet(D2)&&i%24<6,jp:wet(D2)&&i%24===0}),[]));   /* stops at the first landing: the hub's west wing would carry him on to Seedbed */
  ok(D2.room==='hub'&&D2.p.ground&&!ev2.includes('die'),`from K2's hatch landing in the pool he swims west, strokes out onto the bank, walks on and drops through the hole into the hub, alive (${D2.room})`);
}

{ /* K1: the glass bridge (a run of Q over the pool): standing on it, it gives way; the swim is harmless */
  const R=ROOMS.k1,qy=R.g.findIndex(r=>r.includes('Q')),q0=R.g[qy].indexOf('Q'),q1=R.g[qy].lastIndexOf('Q'),mid=(q0+q1)>>1;
  /* he cannot be here with nothing (above), so with each tool that gets him up */
  for(const it of [{root:1},{claws:1}]){const S=playState('k1',mid*T,qy*T-PH,it);const ev=run(S,80,I()),wet=!S.p.ground&&ft(S)>qy*T,r=explore(S,S=>S.p.ground&&ft(S)<=qy*T+.1&&(S.p.x+PW<q0*T||S.p.x>(q1+1)*T),{iters:20000,stay:['k1']});
    ok(ev.includes('shard_fall')&&wet&&!ev.includes('die')&&r.found,`K1: the glass bridge (cols ${q0}-${q1}) gives way under him, he lands in the pool alive, and climbs out with the ${Object.keys(it)[0]} alone (${r.found?sec(r.frames)+' s':'stuck'})`)}}

{ /* crystals.js fix (R1): a shard under only the last fraction of a pixel of his box cracks too. The old column range
     (x+1 .. x+w-1) missed it, so he could stand on a lone shard's edge pixel and it never fell */
  const q=Array.from({length:14},(_,y)=>y===0||y===13?'#'.repeat(40):'#'+'.'.repeat(38)+'#').map(r=>[...r]);q[8][10]='Q';
  ROOMS.kq1=parse({id:'kq1',name:'kq1',biome:'crystals',at:[71000,70000],grid:q.map(r=>r.join('')),ents:[]});
  const S=playState('kq1',120-PW+.2,8*T-PH,{});const ev=run(S,40,I());
  ok(ev.includes('shard_crack')&&ev.includes('shard_fall')&&!E.solid(S,ROOMS.kq1,10,8)&&S.p.y>8*T-PH,'a lone shard under only the last 0.2 px of his box cracks and falls with him (crystals.js shard columns now match the collision)');
  delete ROOMS.kq1}

/* ---------------- the climb by bot ---------------- */
console.log('the climb, room by room (bot; every frame recorded)');
RK.REC.on=[];const REC=RK.REC.on;
const B=playState('hub',32*T,192-PH,{...ALL});const start=snapshot(B);
/* the bot stages (the same searches, priorities and order as before) live in tools/crystals_reach.mjs climbR1, so the chain
   test (tools/test_crystals_chain.mjs) walks the same climb on one carried state */
const C1=RK.climbR1(B,{len:()=>REC.length}),marks=C1.marks,R2={root:1,board:1};
const {ok1,ok2,ok3,ok4,ok5,demo,plateF}=C1;
ok(ok1,`K1 Quiet Gallery: up through the hub's ceiling, and up into Shard Steps`);
/* the pickup demo is Undo's only lesson (no text): what he stands on gives way, he drops, and the demo holds Undo till the room
   has run back to the pickup. It waits for the floor under him to fall (game/undo.js undoDemo), so the item must lie over shards */
if(demo){const {drop:rise,y0,undoStart,back,pick,f}=demo,ui=ROOMS.k2.items[0],fl=RD.floorUnder('k2',ui.tx,ui.ty),under=ROOMS.k2.g.slice(ui.ty).findIndex(r=>'#Q='.includes(r[ui.tx])),gl=ROOMS.k2.g[ui.ty+under][ui.tx],drop=y0+PH+rise-(ui.ty+under)*T;   /* px below the shards */
  ok(gl==='Q'&&drop>=T&&drop<=5*T&&undoStart>0&&undoStart<=180&&back===pick,`the Undo pickup shows a rewind: what is under the item (${ui.tx},${ui.ty}) is ${gl==='Q'?'a shard':'solid rock (row '+fl+')'}; he drops ${drop.toFixed(0)} px, the rewind starts ${undoStart>0?'after '+undoStart+' frames':'NEVER'}${back===pick?' and brings back the pickup frame exactly':''}`);
  ok(demo.done&&f<300,`...then control is his (${f} frames, ${sec(f)} s)`)}
ok(ok2,'K2 Shard Steps: the Undo item, and on up into Rewind Walk');
ok(ok3,'K3 Rewind Walk: over its moving platforms and up into Echo Hall');
if(C1.rA){const r=C1.rA;ok(r.latched&&!r.dead&&r.n>0,`K4 solution A: on the plate (${plateF} live frames after he came in), stands as the shard cracks, rewinds ${r.n} steps till he is back on the pit's east rim, hops to the gate's front, and the Echo, replaying the stand, holds the gate; he walks through and it latches ${r.f} frames after the rewind`)}
ok(ok4,'K4 Echo Hall: stair, bridge, the east rim, the drop to the plate, solution A, the vault climb into Still Pool');
ok(ok5,'K5 Still Pool: the seat by the pool, and up into Prism Gallery (K6)');
RK.REC.on=null;
{ const ids=['k1','k2','k3','k4','k5','k6'],tt=[];for(let i=0;i<5;i++){const a=marks[ids[i]],b=marks[ids[i+1]];if(a!==undefined&&b!==undefined)tt.push(`${ids[i]} ${sec(b-a)} s`)}
  note(`bot time per room (entry to the next room's floor, perches included): ${tt.join(', ')}; total ${sec(REC.length)} s from the hub floor`)}
/* the run replays exactly from its recording (the fairness sweep below depends on it) */
{ const C=snapshot(start);const ev=RK.replayRec(C,REC);ok(ok5&&C.room==='k6'&&!ev.includes('die')&&JSON.stringify(C.p)===JSON.stringify(B.p),'the recorded run replays exactly (same end state)')}

/* ---------------- locks and leak proofs ---------------- */
console.log('locks and leaks');
{ /* K2: the item can be passed by (the map edit opened the room), so what must hold is that Undo is needed later (K4's gate, below)
     and that he can always come back for it */
  const A=RD.boxOn(33,ROOMS.k2.h-2),el=S=>S.room==='k3'&&S.p.ground;
  { const r=explore(playState('k2',A.x,A.y,{...ALL}),el,{iters:40000,stay:['k2','k3'],bad:ev=>ev.includes('item')});note(`K2: past the Undo item without picking it up: ${r.found?'possible ('+sec(r.frames)+' s)':'not found ('+r.cells+' cells)'}`);
    const S=r.found?r.state:playState('k3',6*T,17*T-PH,{...ALL}),b=explore(S,S=>S.items.undo===1,{iters:60000,stay:['k3','k2']});
    ok(b.found,`K3 without Undo is no trap: he drops back into K2 and takes the item (${b.found?sec(b.frames)+' s':'NOT FOUND'})`)}
  /* the lone shard step over the item's floor, gone for this visit */
  const q=(()=>{const R=ROOMS.k2;for(let y=1;y<R.h-2;y++)for(let x=1;x<R.w-1;x++)if(R.g[y][x]==='Q'&&R.g[y][x-1]!=='Q'&&R.g[y][x+1]!=='Q')return [x,y]})();
  if(q){const it=ROOMS.k2.items[0],p=RD.boxOn(it.tx,RD.floorUnder('k2',it.tx,it.ty)-1),S=playState('k2',p.x,p.y,{...ALL,undo:1});S.undo.demo=0;S.cr.q={[q.join(',')]:999};S.items.undo=0;
    const r=hidden(()=>explore(S,el,{iters:80000,stay:['k2','k3']}));ok(r.found,`K2 with its lone shard step (${q}) fallen and no rewind: from the item's floor he still gets out and up into K3 (${r.found?sec(r.frames)+' s':'NOT FOUND'})`)}
}
{ /* K3: W1 to W2 needs the root or the board */
  const W=parse({id:'kj',name:'kj',biome:'crystals',at:[70000,70000],grid:['#'.repeat(40),...Array.from({length:12},()=>'#'+'.'.repeat(38)+'#'),'#'.repeat(40)],ents:[]});ROOMS.kj=W;
  let far=0;for(let gt=4;gt<=9;gt++){const d=gt*T,g=W.g.map(r=>[...r]);for(let x=1;x<=6;x++)g[10][x]='#';const x2=7+gt;for(let x=x2;x<=x2+3;x++)g[9][x]='#';
    ROOMS.kj=parse({id:'kj',name:'kj',biome:'crystals',at:[70000,70000],grid:g.map(r=>r.join('')),ents:[]});
    const S=playState('kj',2*T,10*T-PH,{});const r=reach(S,S=>S.p.ground&&ft(S)===9*T,{budget:20000,prio:toward(x2+1,9*T)});if(r.found)far=d}
  ok(far>0&&far<96,`with no root and no board, the widest gap a running jump crosses to a ledge one row higher is ${far} px; W1's east end to W2 is 96 px`);
  delete ROOMS.kj;
  if(!QUICK)for(const it of [{claws:1},{}]){const t=tm(),S=playState('k3',2*T,216-PH,it);const r=reach(S,S=>S.room==='k4',{budget:200000,bad:(ev,S)=>S.room!=='k3'&&S.room!=='k4',prio:into('k4',33,-12)});
    ok(!r.found,`K3 with ${Object.keys(it).join(' + ')||'no item'}: no way up to the exit (${r.exhausted?'exhausted':'evidence, '+r.nodes+' nodes'}) [${t()}]`)}
  /* the board alone: a jump from W1's east end and a dash at its top lands on W2 */
  const S0=playState('k3',9*T,144-PH,{board:1});E.step(S0,I(),[]);const Wp=(S,n)=>S.ens.filter(e=>e.k==='plat')[n];let hit=null;
  const onW=n=>S=>{if(S.room!=='k3')return false;const e=Wp(S,n);return S.p.ground&&Math.abs(ft(S)-e.y)<1&&S.p.x+PW>e.x&&S.p.x<e.x+e.w};
  for(let wait=0;wait<500&&!hit;wait+=4)for(const da of [8,10,12,14]){const S=snapshot(S0);run(S,wait,I());let j=0,dd=0;
    for(let f=0;f<160;f++){const w1=Wp(S,2),edge=S.p.x+PW>=w1.x+w1.w-1;let inp=I({r:1});if(!j&&edge&&S.p.ground){inp=I({r:1,j:1,jp:1});j=f||1}else if(j&&!dd&&f-j>=da){inp=I({r:1,j:1,b:1,bp:1});dd=1}else if(j)inp=I({r:1,j:1});E.step(S,inp,[]);if(j&&f>j+3&&S.p.ground)break}
    if(onW(1)(S)){hit={wait,da};break}}
  ok(!!hit,`with the board alone: a jump off W1's east end and a dash at its top lands on W2 (after ${hit&&hit.wait} frames on W1)`);
}
{ /* K4 (Fixer C, 2026-11-07): solution A is the only way. The plate lies at the foot of a narrow slot east of the gate's front
     (col 12, rows 9-16; its walls thorns, cols 11 and 13, rows 9-15), 120 px under the rim: once he has pressed it he never
     stands outside the slot again (the pit proof: nothing to cling to, too deep to jump out of, and the 24 px between the
     thorns leave no room to dash or to pass his Echo). The Echo holds the plate only while it replays his own stand, so with no
     rewind the plate is never held while he is out of the slot; it falls the same way and ends him. A rewind takes him back
     up, and the anchored Echo keeps the stand. The gate is the only way into the vault (a tile flood fill, exact) */
  const R=ROOMS.k4,fill=open=>{const S=newState();S.lit=1;S.gate=open?1:0;const seen=new Set(['36,17']),q=[[36,17]];while(q.length){const [x,y]=q.pop();for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+a,ny=y+b;if(nx<0||ny<0||nx>=R.w||ny>=R.h||seen.has(nx+','+ny)||E.solid(S,R,nx,ny))continue;seen.add(nx+','+ny);q.push([nx,ny])}}return seen};
  const shut=fill(0),open=fill(1);ok(!shut.has('8,1')&&!shut.has('8,0')&&open.has('8,0'),'K4: with the gate shut no open tile joins the arrival to the vault or its ceiling hole; with it open they join');
  const P=R.plates[0];
  ok(R.plates.length===1&&P.tx===12&&P.ty===16&&R.g[17].slice(10,15)==='#####'&&span(9,15).every(y=>R.g[y].slice(10,15)==='#^.^#')&&R.g[16].slice(10,15)==='#.P.#'&&R.g[7].slice(10,15)==='#...#'&&R.g[8].slice(10,15)==='#...#'&&R.gates.every(g=>g.tx===9),
    "K4's plate: on rock at the foot of a slot (col 12) walled with thorns from the rim down (cols 11 and 13, rows 9-15), 120 px under the rim; the gate (col 9) beside the slot's west rim, the gate's front (10,7)");
  const S=playState('k4',37*T,216-PH,{...ALL,undo:1});
  const legs4=S=>{for(const [x,f] of [[23.5,168],[28.5,132],[24.5,96],[22,96],[14.5,84]])if(go(S,at('k4',x,f),{budget:20000,prio:toward(x,f),loose:1},{})<0)return false;return go(S,onPlate,{budget:20000,prio:toward(12.5,192),loose:1},{})>=0};
  ok(legs4(S),'K4: the bot walks in, up the stair and the bridge, onto the slot\'s east rim and drops onto the plate');
  const atP=snapshot(S),win=[];
  for(const s of [4,16,28,40,60,80,100]){const A=snapshot(atP);const r=solutionA(A,s,(S,i)=>E.step(S,i,[]));if(r.latched&&!r.dead)win.push(s)}
  ok(win.length===7,`K4 solution A works for every stand on the plate from 4 to 100 frames: a rewind back up to the rim, a hop to the gate's front, the Echo replays the stand and the gate opens (latched for ${win.join(', ')})`);
  { const A=snapshot(atP);let died=-1;for(let i=0;i<300;i++)if(E.step(A,I(),[]).includes('die')){died=i;break}
    ok(died>90&&died<=125&&A.flash==='echo'&&!A.latch.k4,`K4 control: the same stand with no rewind: his Echo comes down the slot and ends him ${died} frames after he landed on the plate (${A.flash})`)}
  /* the pit proof on a cropped copy (cols 8-17, every row; solid edges): from the rim, every tool, no Undo, exhaustive. After he
     first presses the plate he never stands outside the slot again. Before the plate the search keeps him within two rows over
     the rim and off the walls (he only drops in: a cling or a vine out there holds nothing inside the slot, and a higher start
     only enters it faster) */
  const pitCopy=(echo)=>{const g=R.g.map((r,y)=>{let t=r.slice(8,18).replace(/Z/g,'.');if(y===0||y===18)t='#'.repeat(10);t='#'+t.slice(1,-1)+'#';if(echo&&y===1)t=t.slice(0,6)+'Z'+t.slice(7);return t});
    const ents=echo?[{at:[6,1],lag:120}]:[];const id='kpit'+(echo?'e':'');ROOMS[id]=parse({id,name:id,biome:'crystals',at:[80000+(echo?300:0),70000],grid:g,ents});return id};
  const inPit=S=>S.p.x+PW>3*T&&S.p.x<6*T&&ft(S)>7*T+1;
  const pit=(id,x,{fine=false,budget=3000000}={})=>{const S=playState(id,(x-8)*T,7*T-PH,ALL);E.step(S,I(),[]);
    const mark=(ev,C)=>{if(C.__e===undefined&&C.plate===1)C.__e=C.t;if(C.__e!==undefined&&ev.includes('echo_wrap'))C.__w=1;return C.__e===undefined&&(ft(C)<5*T||(C.vines&&C.vines.length>0)||!!C.p.cl)};
    return (fine?RK.reachFine:reach)(S,C=>C.__e!==undefined&&!C.p.dead&&((!inPit(C)&&C.p.ground)||!!C.__w),
      {budget,maxFrames:fine?520:900,bad:mark,xkey:C=>C.__e===undefined?'n':'e'+(C.__w?'w':''),prio:C=>C.__e===undefined?1e4+Math.abs(C.p.x-4*T):C.p.y})};
  if(!QUICK){const cid=pitCopy(0);for(const x of [10,14]){const t=tm(),r=pit(cid,x);
    ok(!r.found&&r.exhausted,`K4 pit proof (no Undo, every tool, exhaustive on a copy of cols 8-17): dropped in from the ${x<12?'gate\'s front':'east rim'}, once he has pressed the plate he never stands outside the slot again (${r.exhausted?'search exhausted after '+r.nodes+' nodes':'NOT exhausted, '+r.nodes+' nodes'}) [${t()}]`)}
    delete ROOMS[cid]}
  /* the same with the Echo awake (the fine key: its exact index, wrap and grace), wraps and rams allowed: after the plate no
     state where it is wrapped or he is out */
  if(!QUICK){const cid=pitCopy(1),t=tm(),r=pit(cid,14,{fine:true,budget:400000});
    ok(!r.found,`K4 pit proof with the Echo awake (fine key, wraps and rams allowed): no root burst reaches it and no route out (${r.exhausted?'search exhausted after '+r.nodes+' nodes':'evidence, '+r.nodes+' nodes'}) [${t()}]`);delete ROOMS[cid]}
  /* the whole room, steered (evidence): from the arrival with every tool and no Undo, the Echo awake, wraps and rams allowed */
  if(!QUICK){const A=playState('k4',37*T,216-PH,ALL),t=tm();const r=reach(A,S=>!!(S.latch&&S.latch.k4),{budget:60000,maxFrames:2400,prio:S=>S.room!=='k4'?1e6:Math.abs(S.p.x-10*T)+Math.abs(ft(S)-7*T),bad:(ev,S)=>S.room!=='k4'});
    ok(!r.found,`K4 without Undo (every tool, from the arrival, the Echo awake, wraps and rams allowed): the gate never latches (evidence, ${r.nodes} nodes) [${t()}]`)}
}

/* ---------------- fairness (CL6): every room is solvable from any state one 3 s rewind reaches ---------------- */
console.log('fairness (CL6): rewind 3 s at many frames of the run, then solve again');
const rewind=S=>{let n=0;for(let i=0;i<100;i++){E.step(S,I({z:1,zp:i===0}),[]);if(S.undo.on)n++;else if(i>2)break}E.step(S,I(),[]);return n};
if((!QUICK||process.env.FAIR)&&ok5){
  /* K2 (after the demo) and K3: no Echo, so a rewound state is an earlier state of the run (the meter and inv aside): replaying
     the run's own inputs from there must reach the next room alive */
  const at0=snapshot(start);const stateAt=n=>{const C=snapshot(start);RK.replayRec(C,REC,0,n);return C};
  const demoEnd=(()=>{const C=snapshot(start);for(let n=0;n<REC.length;n++){RK.replayRec(C,REC,n,n+1);if(C.room==='k2'&&C.items.undo&&!C.undo.demo)return n+1}return -1})();
  for(const [id,a,b] of [['k2',demoEnd,marks.k3],['k3',marks.k3,marks.k4]]){const bad=[];let tried=0;
    for(let f=a+10;f<b;f+=15){const C=stateAt(f);if(C.room!==id)continue;tried++;
      /* hold Undo for n steps, short of the buffer's start, so the next frame is a live one with the run's own input */
      U.undoFill(C);   /* one full 3 s rewind's meter (anchored: it changes nothing rewound) */
      const n=Math.min(89,Math.floor((C.undo.buf.length-2)/2));let on=0;for(let i=0;i<n;i++){E.step(C,I({z:1,zp:i===0}),[]);if(C.undo.on)on++}if(!on||C.room!==id){bad.push((f-a)+':rewind');continue}
      /* which frame of the run that is: two back per step, less the frames that are never recorded (the hit pause), so look for the same body near there */
      const same=M=>['x','y','vx','vy'].every(k=>Math.abs(M.p[k]-C.p[k])<1e-6)&&M.ens.every((e,i)=>Math.abs(e.x-C.ens[i].x)<1e-6);let back=-1;{const lo=Math.max(0,f-2*on-16),M=stateAt(lo);for(let q=lo;q<=f;q++){if(M.room===id&&same(M)){back=q;break}RK.replayRec(M,REC,q,q+1)}}
      if(back<0){bad.push((f-a)+':not a state of the run');continue}
      /* from the rewound state, the recorded inputs from frame `back` on */
      const ev=RK.replayRec(C,REC,back,b+30);if(ev.includes('die')||C.p.dead||ORDER.indexOf(C.room)<=ORDER.indexOf(id))bad.push(f-a)}
    ok(tried>5&&!bad.length,`${id}: rewound (up to 3 s) at ${tried} points of the run, the run's own inputs from the rewound frame still reach the next room alive${bad.length?' (fails at '+bad.join(',')+')':''}`)}
  /* K4: the Echo is anchored, so a rewind leaves it somewhere new. The bar (Fixer A, 2026-11-07; tools/crystals_reach.mjs
     escapeClass): from the exact rewound state he must reach K5, or leave the room (through the floor hole or the hatch
     under the plate into K3: the room resets when he comes back, and the meter refills on the way), or die (a respawn at
     the last torch, never a soft lock). Only "stuck alive" fails. Each point tries, in order: the run's own inputs from the
     rewound frame, a search to K5, a search out of the room, a search to a death; all on an Undo-free clone */
  const F4=new Set();for(let f=marks.k4+30;f<marks.k5;f+=30)F4.add(f);for(const d of [930,960])if(marks.k4+d<marks.k5)F4.add(marks.k4+d);
  const leave4=S=>S.room!=='k4'?-1e6:Math.min(toward(33.5,19*T)(S),toward(19.5,19*T)(S));
  const res4=[],t4=tm();
  for(const f of [...F4].sort((a,b)=>a-b)){const C=stateAt(f);if(C.room!=='k4')continue;
    const L0=C.undo.buf.length;rewind(C);const back=f-(L0-C.undo.buf.length)-2,R0=snapshot(C);   /* -2: rewind() ends on two live frames (the hold's last, an idle one) */
    const r=RK.escapeClass(R0,{id:'k4',next:'k5',routePrio:into('k5',6,-12),leavePrio:leave4,replay:C=>RK.replayRec(C,REC,Math.max(0,back),marks.k5+30)});
    res4.push({d:f-marks.k4,r,where:`${(R0.p.x/T).toFixed(1)},${(ft(R0)/T).toFixed(1)}${R0.latch.k4?' latched':''}`})}
  const cls4=k=>res4.filter(x=>x.r.cls===k).length;
  for(const {d,r,where} of res4)note(`k4 +${d} (at ${where}): ${r.cls}${r.how?' by '+r.how:''}${r.to?' to '+r.to:''}${r.frames!==undefined?' in '+sec(r.frames)+' s':''}${r.nodes?' ('+r.nodes+' nodes)':''}${r.tries.length?' ['+r.tries.join('; ')+']':''}`);
  ok(res4.length>=8&&!cls4('stuck'),`k4: rewound at ${res4.length} points of the run (every 30 frames in the room, with +930 and +960), the Echo replaying wherever it was: from each exact rewound state he reaches K5 (${cls4('route')}), leaves the room alive (${cls4('leave')}) or only dies (${cls4('dies')}); stuck alive at ${cls4('stuck')}${cls4('stuck')?': +'+res4.filter(x=>x.r.cls==='stuck').map(x=>x.d).join(' +'):''} [${t4()}]`);
  /* after the room's own things have fallen (K2's shards gone for this visit): out through the hatch or the arrival, and back */
  const S=playState('k2',33*T,17*T-PH,{...ALL,undo:1});S.cr.q={};ROOMS.k2.g.forEach((r,y)=>{for(let x=0;x<r.length;x++)if(r[x]==='Q')S.cr.q[x+','+y]=999});run(S,3,I());
  const down=RK.find(S,S=>S.room==='k1',{stay:['k2','k1']})>=0&&RK.find(S,S=>S.room==='k2'&&S.p.ground,{stay:['k1','k2']})>=0;
  const fresh=down&&Object.keys((S.cr&&S.cr.q)||{}).length<=1;
  ok(fresh&&RK.find(S,S=>S.room==='k3'&&S.p.ground,{stay:['k2','k3']})>=0,'K2 with every shard gone and no rewind left: down into K1, back up, and the room is whole again; he climbs out');
}

console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails?1:0);
