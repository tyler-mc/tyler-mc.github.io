// Crystals rooms (R1 K1-K5, 2026-11-07; R2 appends K6-K10): the tower's layout, the way up from the hub, the rooms by
// bot, the two Undo puzzles (K2, K4) and that nothing else solves them, and the fairness invariant (CL6), on the real step.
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
const FMT=await import(G+'dev/roomfmt.js');
const fs=await import('node:fs');
const RK=await import('./crystals_reach.mjs'),{explore}=await import('./explore.mjs'),RD=await import('./roomdata.mjs');
const {reach,playState,I,go,noUndo,hidden,at,toward,into}=RK;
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
  ok(['k1','k5'].every(id=>!ROOMS[id].g.some((r,y)=>y>0&&/[\^LYW]/.test(r))&&!ROOMS[id].spawns.length&&!ROOMS[id].crys.length),'the calm rooms (K1, K5) have no hazard, no platform and no drifter');
  ok(ROOMS.k2.items.length===1&&ROOMS.k2.items[0].id==='undo'&&IDS.every(id=>id==='k2'||!ROOMS[id].items.length),'the Undo item lies only in Shard Steps (K2)');
  ok(['k2','k4'].every(id=>!ROOMS[id].g.some(r=>/[\^LYWZ]/.test(r))&&!ROOMS[id].spawns.length&&!ROOMS[id].crys.length&&ROOMS[id].g.every((r,y)=>[...r].every((c,x)=>c!=='Q'||ROOMS[id].qh[x+','+y]))),'the rooms that teach Undo (K2, K4): nothing in them can hurt him, and the hatch holds until the chase, so stopping to think is always safe');
  ok(ROOMS.k2.plates.length===2&&ROOMS.k4.plates.length===2&&ROOMS.k4.locks.length===5&&!ROOMS.k4.gates.length,'K2 has two plates, each with its gate; K4 two plates for one crystal lock');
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
const {ok1,ok2,ok3,ok4,ok5,demo}=C1;
ok(ok1,`K1 Quiet Gallery: up through the hub's ceiling, and up into Shard Steps`);
/* the pickup demo is one use of the whole rule (no text): back the way he came, and his shadow walks up and holds the gate */
if(demo)ok(demo.rewound&&demo.holds&&demo.done&&demo.x1-demo.x0>=2*T&&demo.f<420,`the Undo pickup plays one use of it: he runs back ${((demo.x1-demo.x0)/T).toFixed(1)} tiles, his shadow walks to the plate and the gate stands open; then control is his (${sec(demo.f)} s)`);
ok(ok2,'K2 Shard Steps: the item, through the first gate, then plate, Undo and through the second by himself, and on up into Rewind Walk');
ok(ok3,'K3 Rewind Walk: over its moving platforms and up into Echo Hall');
ok(ok4,'K4 Echo Hall: the near plate, Undo, the far plate while his shadow holds the near one: the lock opens; up into Still Pool');
ok(ok5,'K5 Still Pool: the seat by the pool, and up into Prism Gallery (K6)');
RK.REC.on=null;
{ const ids=['k1','k2','k3','k4','k5','k6'],tt=[];for(let i=0;i<5;i++){const a=marks[ids[i]],b=marks[ids[i+1]];if(a!==undefined&&b!==undefined)tt.push(`${ids[i]} ${sec(b-a)} s`)}
  note(`bot time per room (entry to the next room's floor, perches included): ${tt.join(', ')}; total ${sec(REC.length)} s from the hub floor`)}
/* the run replays exactly from its recording (the fairness sweep below depends on it) */
{ const C=snapshot(start);const ev=RK.replayRec(C,REC);ok(ok5&&C.room==='k6'&&!ev.includes('die')&&JSON.stringify(C.p)===JSON.stringify(B.p),'the recorded run replays exactly (same end state)')}

/* ---------------- locks and leak proofs ---------------- */
console.log('locks and leaks');
const flood=(id,from,S)=>{const R=ROOMS[id],seen=new Set([from.join()]),q=[from];while(q.length){const [x,y]=q.pop();for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+a,ny=y+b;if(nx<0||ny<0||nx>=R.w||ny>=R.h||seen.has(nx+','+ny)||E.solid(S,R,nx,ny))continue;seen.add(nx+','+ny);q.push([nx,ny])}}return seen};
const above=(id,to)=>S=>S.room===to&&S.p.ground&&S.p.x<12*T;
{ /* K2: two gates in a row, each across the only way */
  const R=ROOMS.k2,A=RD.boxOn(29,15),S=playState('k2',A.x,A.y,ALL),g2=R.gates.find(g=>g.id),p1=R.plates.find(p=>!p.id),p2=R.plates.find(p=>p.id),it=R.items[0],a=flood('k2',[33,15],S);
  S.gate=1;const b=flood('k2',[33,15],S);S.cr.g={[g2.id]:1};const c=flood('k2',[33,15],S);
  ok(!a.has('19,15')&&b.has('19,15')&&!b.has('6,0')&&c.has('6,0'),'K2 (tile flood fill, exact): the first gate is the only way out of the arrival, the second the only way on to the exit');
  /* the item cannot be left behind: under a ceiling three rows high its tile fills his whole path */
  ok(it.tx<p1.tx&&it.tx>R.gates.find(g=>!g.id).tx&&R.g[it.ty+2][it.tx]==='#'&&R.g[it.ty-2][it.tx]==='#','he cannot pass the item: it hangs between the plate and the gate in a passage 36 px high, his box is 24');
  /* the second gate: he leaves the plate, and the gate is a wall 5 frames later */
  const gap=p2.tx*T+1-PW-(g2.tx+1)*T;
  const D=playState('k2',p2.tx*T-3,17*T-PH,ALL);D.latch.k2=1;run(D,20,I());let n=0;while(D.cr.pd['16,16']&&n<60){E.step(D,I({l:1}),[]);n++}let open=0;while(D.cr.g[g2.id]>=.5&&open<60){E.step(D,I({l:1}),[]);open++}
  const dash=Math.max(...[0,1,2,3,4,5,6].flatMap(w=>[0,1].map(j=>{const Q=playState('k2',p2.tx*T-3,17*T-PH,ALL);Q.latch.k2=1;Q.p.dc=1;run(Q,20,I());run(Q,w,I({l:1}));for(let i=0;i<30&&(Q.cr.g[g2.id]>=.5||i<2);i++)E.step(Q,I({l:1,b:1,bp:i===0,j:j,jp:j&&i===0}),[]);return p2.tx*T+1-PW-Q.p.x})));
  ok(open<=6&&dash<gap-12,`K2's second gate is ${gap} px from its plate and shuts ${open} frames after he steps off; the best dash off the plate gets ${dash.toFixed(0)} px`);
  if(!QUICK){const t=tm(),P0=playState('k2',20*T,17*T-PH,ALL);P0.latch.k2=1;const r=hidden(()=>explore(P0,above('k2','k3'),{iters:80000,stay:['k1','k2','k3']}));ok(!r.found,`K2's second gate without Undo (every other tool): no way past (evidence: ${r.cells} cells) [${t()}]`);
    P0.latch['k2:G:'+g2.id]=1;const c=hidden(()=>explore(P0,above('k2','k3'),{iters:80000,stay:['k1','k2','k3']}));ok(c.found,`(control: with the gate latched the same search is up in K3 in ${c.found?sec(c.frames)+' s':'NOT FOUND'})`)}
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
{ /* K4: one lock, two plates, both at once */
  const R=ROOMS.k4,S=playState('k4',...Object.values(RD.boxOn(29,16)),ALL),id=R.locks[0].id,shut=flood('k4',[33,16],S),xs=R.plates.map(p=>p.tx).sort((a,b)=>a-b);
  S.latch['k4:D:'+id]=1;const open=flood('k4',[33,16],S);
  ok(!shut.has('6,0')&&open.has('6,0'),'K4 (tile flood fill, exact): the crystal lock is the only way up to the exit');
  const gap=(xs[1]-xs[0]-1)*T+2;ok(gap>PW&&!R.spawns.length&&!R.crys.length&&!R.items.length,`...and nothing but he and his shadow can press its plates: they are ${gap} px apart, he is ${PW} px wide, and the room holds no creature (so without Undo it cannot open: a proof, not a search)`);
  if(!QUICK){const t=tm(),r=explore(playState('k4',...Object.values(RD.boxOn(29,16)),ALL),above('k4','k5'),{iters:60000,stay:['k3','k4','k5']});ok(!r.found,`K4 without Undo (every other tool): no way up (evidence besides: ${r.cells} cells) [${t()}]`)}
}

/* the two puzzles as a player might play them: stands and waits of any length, a tap or a long hold, off-centre by up to 5 px,
   either plate first */
console.log('the two puzzles, sloppily');
{ let sd=1;const rnd=()=>{sd=(Math.imul(sd,1664525)+1013904223)>>>0;return sd/4294967296},J=(a,b)=>a+Math.floor(rnd()*(b-a+1));
  const walk=(S,x)=>{for(let i=0;i<900&&!(S.p.ground&&Math.abs(S.p.x-x)<=2);i++)E.step(S,I({l:S.p.x>x+2,r:S.p.x<x-2}),[])},one=S=>RK.undoOnce(S,i=>E.step(S,i,[]),J(1,120)),N=QUICK?40:200;
  let ok2=0,ok4=0;for(let k=0;k<N;k++){
    const A=playState('k2',20*T,17*T-PH,{...ALL,undo:1});A.latch.k2=1;run(A,J(0,60),I());walk(A,16*T-3+J(-5,5));run(A,J(0,240),I());one(A);run(A,J(0,240),I());walk(A,7*T);if(A.latch['k2:G:b'])ok2++;
    const B=playState('k4',28*T,17*T-PH,{...ALL,undo:1}),p=rnd()<.5?[9,3]:[3,9];walk(B,p[0]*T-3+J(-5,5));run(B,J(0,240),I());one(B);run(B,J(0,240),I());walk(B,p[1]*T-3+J(-5,5));run(B,J(1,60),I());if(B.latch['k4:D:x'])ok4++}
  ok(ok2===N&&ok4===N,`K2's second gate ${ok2} of ${N}, K4's lock ${ok4} of ${N}`);
}

/* ---------------- fairness (CL6): Undo at many frames of the run never leaves him stuck ---------------- */
console.log('fairness (CL6): Undo at many frames of the run, then on from there');
if((!QUICK||process.env.FAIR)&&ok5){
  const NEXTI={k2:'k3',k3:'k4',k4:'k5'};
  for(const id of ['k2','k3','k4']){const bad=[],t=tm();let tried=0,own=0,out=0;const a=marks[id],b=marks[NEXTI[id]],C0=snapshot(start);RK.replayRec(C0,REC,0,a+10);const at=[];let q=a+10;
    for(let f=a+20;f<b;f+=30){while(q<f){at.push([q,C0.undo.n]);RK.replayRec(C0,REC,q,q+1);q++}if(C0.room!==id||!C0.items.undo||C0.undo.demo)continue;const C=snapshot(C0);tried++;
      RK.undoOnce(C,i=>E.step(C,i,[]),tried%2?2:60);if(C.p.dead){bad.push('+'+(f-a)+' dead');continue}if(C.room!==id){out++;continue}   /* in mid-air over the seam with no footing yet: Undo refuses, he is on his way out alive */
      const n=C.undo.buf.at(-1).n,back=(at.findLast(e=>e[1]<=n)||at[0])[0],D=snapshot(C),ev=RK.replayRec(D,REC,back,b+30);if(!ev.includes('die')&&!D.p.dead&&ORDER.indexOf(D.room)>ORDER.indexOf(id)){own++;continue}
      const r=RK.hidden(()=>explore(noUndo(C),S=>S.room!==id,{iters:40000}));if(r.found)out++;else bad.push(`+${f-a} (${(C.p.x/T).toFixed(1)},${(ft(C)/T).toFixed(1)})`)}
    ok(tried>5&&!bad.length,`${id}: Undo (a tap, or held a second) at ${tried} points of the run: the run's own inputs from there still finish the room (${own}) or he gets out of it alive (${out})${bad.length?'; STUCK at '+bad.join(', '):''} [${t()}]`)}
}

console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails?1:0);
