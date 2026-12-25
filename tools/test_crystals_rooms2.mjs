// Crystals rooms K6..K10 and the delete chase (agent R2, 2026-11-07): Prism Gallery, Atrium, Vault Gate, Delete Hush,
// Delete Core, on the real step. Contract: ~/.claude/plans/wake-up-crystals-beat-sheet.md sections 5 and 7.
// The ways through come from tools/explore.mjs, so a map edit does not break them: a route it finds is real (replayed on the
// real state); a route it does not find is evidence, not a proof, and says how many cells it covered, with a control beside it.
// Bots search on an Undo-free copy and replay the inputs on the real state.
// Plain node, no deps: node --max-old-space-size=8000 tools/test_crystals_rooms2.mjs   (QUICK=1 skips the slow proofs;
// SECTIONS=layout,k6,k7,k8,k9,chase,fair picks sections)
const G=new URL('../game/',import.meta.url).href;
const {T,newState,snapshot,restore,PIECES}=await import(G+'state.js');
const E=await import(G+'engine.js');
const {ROOMS,ORDER,CHASES,NEXT,AMB,parse,roomAtTile,perchOf}=await import(G+'rooms/index.js');
const {VINE}=await import(G+'claws.js');
const CR=await import(G+'crystals.js');
const SW=await import(G+'sweep.js');
const CH=await import(G+'chases.js');
const FMT=await import(G+'dev/roomfmt.js');
const fs=await import('node:fs');
let fails=0,passes=0;
const ok=(c,msg)=>{if(c){passes++;console.log('  ok  ',msg)}else{fails++;console.log('  FAIL',msg)}};
const note=msg=>console.log('  ..  ',msg);
const QUICK=!!process.env.QUICK;
const SEC=process.env.SECTIONS?process.env.SECTIONS.split(','):null,want=n=>!SEC||SEC.includes(n);
const I=(o={})=>({l:0,r:0,u:0,d:0,j:0,jp:0,b:0,bp:0,z:0,zp:0,drag:null,any:0,...o});
const PW=18,PH=24,CK=PIECES.indexOf('crystals');
const IDS=['k6','k7','k8','k9','k10'],NAMES=['Prism Gallery','Atrium','Vault Gate','Delete Hush','Delete Core'];
const ALL={root:1,board:1,forged:1,claws:1};
function playState(room,x,y,items={},assist=0){const S=newState();Object.assign(S,{lit:1,litT:60,match:1,mode:'play',assist});Object.assign(S.items,items);S.placed=[1,1,1,0];S.pieces=[1,1,1,0];E.enterRoom(S,room,{x,y});if(items.root)S.p.root=1;if(items.board)S.p.dc=1;return S}
const run=(S,n,f)=>{const evs=[];for(let i=0;i<n;i++)evs.push(...E.step(S,typeof f==='function'?f(i,S):f,[]));return evs};
const ft=S=>S.p.y+PH,wxp=S=>ROOMS[S.room].at[0]*T+S.p.x,wyp=S=>ROOMS[S.room].at[1]*T+S.p.y;
const sec=n=>(n/60).toFixed(1);
const on=(id,f)=>S=>S.room===id&&f(S);

/* enc/dec and the bots per room are in tools/crystals_reach.mjs, shared with tools/test_crystals_chain.mjs */
const RK=await import('./crystals_reach.mjs'),{explore}=await import('./explore.mjs'),RD=await import('./roomdata.mjs');
const {enc,dec,Bot,k7trick,k7roof,k8,PANE}=RK;
const SRC={};for(const id of IDS)SRC[id]=(await import(G+`rooms/crystals_${id}.js`)).default;
/* a lock needs its tool: with it a way is found, without it none is (evidence) */
function needs(label,make,goal,without,o={}){
  if(QUICK){note(`(QUICK) skipped: ${label}`);return}
  const t0=Date.now(),c=explore(make(ALL),goal,{iters:80000,...o}),bad=[],cells=[];
  for(const it of without){const r=explore(make(it),goal,{iters:80000,...o});cells.push(r.cells);if(r.found)bad.push((Object.keys(it).join('+')||'nothing')+' '+sec(r.frames)+' s')}
  ok(c.found&&!bad.length,`${label}: with everything ${c.found?'found in '+sec(c.frames)+' s':'NOT FOUND'}; without: ${bad.length?'LEAK with '+bad.join(', '):'no way found (evidence: '+cells.join(', ')+' cells)'} [${((Date.now()-t0)/1000).toFixed(0)} s]`)}
const but=(...ks)=>{const o={...ALL};for(const k of ks)delete o[k];return o};
/* the floor under an opening in a room's bottom edge: where he stands as he comes in from below */
const entry=(id,items)=>{const R=ROOMS[id],hole=[...R.g[R.h-1]].map((c,x)=>c==='.'?x:-1).filter(x=>x>=0&&R.g[R.h-2][x]==='.'),x=hole[hole.length-1]+2;return playState(id,x*T,(R.h-2)*T-PH,items)};
const latchAll=S=>{for(const id of ORDER){const R=ROOMS[id];for(const g of R.gates)S.latch[CR.gateKey(R,g.id)]=1;for(const l of R.locks)S.latch[CR.lockKey(R,l.id)]=S.latch[CR.throughKey(R,l.id)]=1;for(const r of R.rx)S.latch[CR.rxKey(R,r.tx,r.ty)]=1}};
const TIMES={},REC={};

/* ---------------- layout ---------------- */
console.log('layout');
const RM=IDS.map(id=>ROOMS[id]);
if(want('layout')){
  ok(RM.every(Boolean)&&RM.map(R=>R.name).join(',')===NAMES.join(',')&&RM.every(R=>R.biome==='crystals'),`five rooms: ${IDS.map((id,i)=>id+' '+NAMES[i]).join(', ')}`);
  const AT={k6:-114,k7:-145,k8:-164,k9:-183,k10:-202},HT={k6:19,k7:31,k8:19,k9:19,k10:19};
  ok(RM.every(R=>R.at[0]===RM[0].at[0]&&R.at[1]===AT[R.id]&&R.w===40&&R.h===HT[R.id]),'the geometry contract: one column, width 40, at y -114/-145/-164/-183/-202, heights 19/31/19/19/19');
  const FL={k6:[31,35],k7:[4,8],k8:[31,35],k9:[4,8],k10:[31,35]},CE={k6:[4,8],k7:[31,35],k8:[4,8],k9:[31,35]};
  const open=c=>!'#=GX'.includes(c);
  ok(RM.every(R=>{const [a,b]=FL[R.id];for(let x=a;x<=b;x++)if(!open(R.g[R.h-1][x])||!open(R.g[R.h-2][x]))return false;return true}),'every floor hole is open through both floor rows at the contract columns (K6 31-35, K7 4-8, K8 31-35, K9 4-8, K10 31-35)');
  ok(RM.every(R=>{const c=CE[R.id];if(!c)return !R.g[0].split('').some(open);for(let x=c[0];x<=c[1];x++)if(!open(R.g[0][x]))return false;return true}),'every ceiling hole is open at the contract columns; K10 has a closed top');
  /* the drop hatch (cols 18-20): Q at row h-2 with row h-1 open, so his box is clear of it at the seam; the slot over it */
  const hatch=R=>[18,19,20].every(x=>R.g[R.h-2][x]==='Q'&&R.g[R.h-1][x]==='.'),slot=R=>[18,19,20].every(x=>R.g[0][x]==='.');
  ok(hatch(ROOMS.k10)&&slot(ROOMS.k9)&&hatch(ROOMS.k7)&&slot(ROOMS.k6)&&hatch(ROOMS.k6),'the drop column (cols 18-20): K10 hatch -> K9 slot; K7 hatch -> K6 slot; K6 hatch -> K5 (Q at row h-2, row h-1 open)');
  ok(!hatch(ROOMS.k8)&&!slot(ROOMS.k8)&&!hatch(ROOMS.k9)&&[18,19,20].every(x=>ROOMS.k7.g[0][x]==='#'),'(deviation) K8 has no hatch and no slot; the chase leaves K9 by its floor hole and K8 by the contract hole');
  let clash=0;for(const R of RM)for(let y=0;y<R.h;y++)for(let x=0;x<R.w;x++)if(roomAtTile(R.at[0]+x,R.at[1]+y)!==R)clash++;
  ok(!clash,'no overlap with any room');
  let bad=[];for(const R of RM){const sides=[];for(let y=0;y<R.h;y++){sides.push([-1,y,0,y]);sides.push([R.w,y,R.w-1,y])}for(let x=0;x<R.w;x++){sides.push([x,-1,x,0]);sides.push([x,R.h,x,R.h-1])}
    for(const [ox,oy,ix,iy] of sides){const N=roomAtTile(R.at[0]+ox,R.at[1]+oy),io=open(R.g[iy][ix]);if(io&&!N)bad.push(R.id+' to nowhere '+ix+','+iy);
      if(N){const nc=N.g[R.at[1]+oy-N.at[1]][R.at[0]+ox-N.at[0]];if(io!==open(nc))bad.push(R.id+' '+ix+','+iy+' vs '+N.id)}}
    for(let y=0;y<R.h;y++)for(let x=0;x<R.w;x++)if((x===0||y===0||x===R.w-1||y===R.h-1)&&!'#.'.includes(R.g[y][x]))bad.push(R.id+' edge glyph '+R.g[y][x]+' '+x+','+y)}
  ok(!bad.length,`edges match their neighbours and hold only rock or air${bad.length?': '+bad.slice(0,4).join('; '):''}`);
  const srcs=[];for(const id of IDS){const text=fs.readFileSync(new URL(`rooms/crystals_${id}.js`,G),'utf8');srcs.push({text,mod:SRC[id]})}
  ok(srcs.every(({text,mod})=>FMT.serialize(mod,FMT.headerComment(text))===text&&!FMT.check(mod,FMT.headerComment(text))),"every file is in the editor's format byte for byte and passes the server's checks");
  const all=[];for(const id of ORDER){const f=fs.readdirSync(new URL('rooms/',G)).filter(f=>f.endsWith('.js')&&f!=='index.js').find(f=>new RegExp(`id:'${id}'`).test(fs.readFileSync(new URL('rooms/'+f,G),'utf8')));if(f)all.push((await import(G+'rooms/'+f)).default)}
  const pr=FMT.problems(all).filter(p=>IDS.includes(p.id));ok(!pr.length,`the editor's checks find nothing in K6-K10${pr.length?': '+pr.slice(0,3).map(p=>p.id+' '+p.msg).join('; '):''}`);
  const blk=/\/\* rooms:begin[^\n]*\*\/\n([\s\S]*?)\/\* rooms:end \*\//.exec(fs.readFileSync(new URL('rooms/index.js',G),'utf8'))[1];
  ok(IDS.every(id=>new RegExp(`import R_${id} from '\\./crystals_${id}\\.js';\\n`).test(blk))&&blk.includes(IDS.map(id=>'R_'+id).join(','))&&ORDER.indexOf('k10')<ORDER.indexOf('f1')&&ORDER.indexOf('k6')>ORDER.indexOf('m11'),"the registry lists crystals_k6.js .. crystals_k10.js between m11 and f1, in the dev server's format");
  const K9=ROOMS.k9;ok(RM.every(R=>R.torches.length>=1)&&K9.perches.length===1&&K9.erase===.6&&!K9.spawns.length&&!K9.crys.length&&!K9.g.some(r=>/[L^]/.test(r)),'every room has a torch; K9, the calm room, has the seat, the dissolved corners (erase .6), and no creature, lava or thorn');
  { /* the fragment's cell: from beside the fragment, air reaches only the slot under K10's hatch (glass, rock and all that is solid shut) */
    const S=playState('k9',2*T,17*T-PH,ALL),f=K9.pedestals[0],seen=new Set([f.tx+','+f.ty]),q=[[f.tx,f.ty]],out=new Set();while(q.length){const [x,y]=q.pop();for(const [a,b] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){if(b<0){out.add(a);continue}if(b>=K9.h||a<0||a>=K9.w){out.add('?');continue}const k=a+','+b;if(!seen.has(k)&&!E.solid(S,K9,a,b)){seen.add(k);q.push([a,b])}}}
    ok([...out].sort().join()==='18,19,20',`K9: the fragment's cell is sealed; its only way in is the slot under K10's hatch (openings: ${[...out].join(' ')}; ${seen.size} tiles of air)`)}
  const [FR]=RD.pieceAt('crystals'),peds=IDS.filter(id=>ROOMS[id].pedestals.length);ok(peds.length===1&&FR&&peds[0]===FR.id,`one pedestal in the upper tower, the Crystals fragment's (${peds.join(' ')})`);
  const ped=ROOMS[FR.id].pedestals;
  const nx=NEXT.find(n=>n.need==='piece:crystals');ok(nx&&nx.room===FR.id&&nx.tile[0]===ped[0].tx&&nx.tile[1]===ped[0].ty&&NEXT.findIndex(n=>n.need==='piece:crystals')>NEXT.findIndex(n=>n.need==='item:undo'),'the stuck hint points at the pedestal, after the Undo item');
  const K8=ROOMS.k8,Y8=K8.crys.filter(c=>c.k==='Y'),ln=K8.gates.find(g=>g.ty===Y8[0].ty);
  ok(K8.rx.length===1&&Y8.length===1&&K8.plates.length===1&&K8.locks.length&&K8.locks.every(l=>l.id===K8.rx[0].id)&&K8.gates.every(g=>g.id===K8.plates[0].id)&&!K8.spawns.length,'K8: one plate, one lens behind a gate, one ring, the vault door; no creature');
  { const S=playState('k8',30*T,14*T-PH,ALL),b=()=>CR.beamSeg(S,K8,S.ens.find(e=>e.k==='prism')),z=b();S.cr.g={[ln.id]:1};const o=b(),P=K8.plates[0];
    ok((!z||!z.rx)&&o&&o.rx&&o.rx.join()===K8.rx[0].tx+','+K8.rx[0].ty&&P.ty*T+8-(o.y0)<PH&&o.y0>(P.ty+1)*T-PH+3,'K8: shut, the lens lights nothing; open, its beam crosses the pit through whoever stands on the plate, to the ring')}
}

/* ---------------- K6 Prism Gallery: his exit's lock is lit as he arrives; the climb takes more than one tool ---------------- */
console.log('K6 Prism Gallery');
if(want('k6')){
  const R=ROOMS.k6;
  { const S=entry('k6',ALL);let f=0;while(f<240&&!S.latch['k6:D:a']){E.step(S,I(),[]);f++}
    ok(S.latch['k6:D:a']&&!S.p.dead&&R.locks.every(l=>!E.solid(S,R,l.tx,l.ty)),`met safely first: as he arrives a beam fills the ring and the exit lock opens (${f} frames; the grammar K8 uses)`)}
  const S=entry('k6',ALL);run(S,3,I());const B=Bot(S);RK.k6Bot(B);
  TIMES.k6=B.rec.length;ok(B.ok,`K6 by bot with the items he has (root, board, forged, claws), from the arrival to standing in K7: ${sec(B.rec.length)} s${B.ok?'':' '+B.log.join('; ')}`);
  needs('K6 takes two tools (CL4)',it=>entry('k6',it),on('k7',S=>S.p.ground),[{},{root:1},{board:1},{claws:1}],{stay:['k6','k7']});
}

/* ---------------- K7 Atrium: a glass step under a trapdoor, a lens and its ring, Undo ---------------- */
console.log('K7 Atrium');
/* PANE, k7roof, k7trick, k7Bot: tools/crystals_reach.mjs */
const floor7=(it,x=PANE.x+PANE.w+2)=>playState('k7',x*T,PANE.floor*T-PH,it),opened=S=>{for(const r of ROOMS.k7.rx)S.latch[CR.rxKey(ROOMS.k7,r.tx,r.ty)]=1;S.latch['k7:D:x']=1;return S};
const broken=S=>{S.cr.q={};for(let i=0;i<PANE.w;i++)S.cr.q[(PANE.x+i)+','+PANE.row]=999;return S};
if(want('k7')){
  const R=ROOMS.k7,rx=R.rx[0],Y=R.crys.find(c=>c.k==='Y');
  ok(Y&&Y.aim==='r'&&Y.ty===PANE.row&&rx.ty===PANE.row&&Y.tx<PANE.x&&rx.tx>PANE.x&&PANE.w>=2&&R.locks.every(l=>l.id===rx.id&&l.ty<PANE.row&&l.tx>=PANE.x&&l.tx<PANE.x+PANE.w)&&R.brief&&R.brief[rx.id],
    `one glass step (${PANE.w} tiles, row ${PANE.row}) under the trapdoor, between a lens and its ring on the same row; the ring forgets (brief)`);
  ok((PANE.floor-R.locks[0].ty)*T-PH/2-T>70.1&&(PANE.floor-R.locks[0].ty)*T>70.1+T,`by the numbers: his highest jump (the root's double jump) lifts his feet 70.1 px; the roof is ${(PANE.floor-R.locks[0].ty)*T} px over the chamber floor, and even his middle stays under the trapdoor, so no claw reaches the rock beside it`);
  const wall=(x,y)=>'QRYD'.includes(R.g[y][x])&&R.g[y][x]!=='D';let slick=true;for(let y=R.locks[0].ty+1;y<PANE.floor;y++){let a=PANE.x+PANE.w;while(R.g[y][a]==='.'||R.g[y][a]==='T')a++;if(!wall(PANE.x-1,y)||!wall(a,y))slick=false}
  ok(slick,'the chamber is walled in glass from its floor to its roof: claws do not hold');
  /* the bot with Undo, from the entry */
  const S=entry('k7',{...ALL,undo:1});run(S,3,I());const B=Bot(S);const {k0,tr}=RK.k7Bot(B);
  TIMES.k7=B.rec.length;
  ok(B.ok&&tr.latched&&tr.gone&&tr.steps>0&&tr.whole,`by bot with Undo: up to the chamber, onto the glass; it breaks, the beam crosses and the trapdoor opens (${tr.wait} frames after he lands); one press of Undo mends the glass, the trapdoor stays open, and he goes up into K8: ${sec(B.rec.length)} s${B.ok?'':' '+B.log.join('; ')}`);
  if(B.ok)REC.k7={rec:B.rec.slice(),k0};
  /* the same trick without Undo: he is under an open trapdoor with no step */
  const N=floor7(ALL);run(N,3,I());const NB=Bot(N),tn=k7trick(NB);ok(NB.ok&&tn.latched&&tn.gone,'without Undo the same play leaves the trapdoor open and the step gone');
  if(QUICK)note('(QUICK) skipped: no way up without the rewind');
  else{const w=explore(opened(floor7(ALL)),k7roof,{iters:60000,stay:['k7']});let cells=0,leak=null;
    for(const [n,mk] of [['the trapdoor open and the step gone',()=>broken(opened(floor7(ALL)))],['nothing done yet',()=>floor7(ALL)]])for(let seed=7;seed<11;seed++){const g=explore(mk(),k7roof,{iters:50000,stay:['k7','k6'],seed});cells=Math.max(cells,g.cells);if(g.found)leak=n+', seed '+seed+', '+sec(g.frames)+' s'}
    ok(w.found&&!leak,`K7 takes Undo: with the trapdoor open and the step whole he reaches the roof (${w.found?sec(w.frames)+' s':'NOT FOUND'}); without Undo no way is found, from the start or with the step gone, 4 seeds each (evidence: up to ${cells} cells)${leak?' LEAK '+leak:''}`)}
  { /* leaving, or dying, is no way round it; and once he has been through, it is open for good */
    const lk=S=>!!S.latch['k7:D:x'],P=broken(opened(floor7(ALL)));E.enterRoom(P,'k7',{x:P.p.x,y:P.p.y});const a=!lk(P)&&RK.paneWhole(P);
    const V=opened(floor7({...ALL,undo:1}));V.p.x=PANE.x*T+9;V.p.y=R.locks[0].ty*T-10;V.p.vy=-2;run(V,4,I());const inn=lk(V);E.enterRoom(V,'k7',{x:30*T,y:PANE.floor*T-PH});
    ok(a&&inn&&lk(V),'coming back in before he has been through the trapdoor finds the step whole and the trapdoor shut again (no way round Undo); after it, the trapdoor stays open')}
}

/* ---------------- K8 Vault Gate: his shadow stands where he cannot ---------------- */
console.log('K8 Vault Gate');
if(want('k8')){
  const R=ROOMS.k8,S=entry('k8',{...ALL,undo:1});run(S,3,I());const B=Bot(S),shut=S=>R.locks.every(l=>E.solid(S,R,l.tx,l.ty)),s0=shut(S),r=RK.k8trick(B);
  ok(B.ok&&s0&&r.open&&!shut(S)&&r.steps>0,`by bot: onto the plate, one press of Undo, his shadow holds it, the beam goes through it to the ring and the vault door opens: ${sec(B.rec.length)} s${B.ok?'':' '+B.log.join('; ')}`);
  RK.k8Out(B);TIMES.k8=B.rec.length;if(B.ok)REC.k8={rec:B.rec.slice()};
  ok(B.ok&&S.room==='k9',`out through the vault door into Delete Hush; the whole room in one visit: ${sec(B.rec.length)} s`);
  { /* staying on the plate: the beam gets him, and not before half a second; Undo from there solves it as well */
    const P=R.plates[0],D=playState('k8',P.tx*T-3,(P.ty+1)*T-PH,{...ALL,undo:1});E.enterRoom(D,'k8',{x:16*T,y:14*T-PH});run(D,3,I());const DB=Bot(D);DB.find('the plate',RK.k8Plate(),{stay:['k8']});
    let f=0,died=false;while(f<300&&!died){died=E.step(D,I(),[]).includes('die');f++}const lit0=!!D.latch['k8:D:v'];
    let n=0;E.step(D,I({z:1,zp:1}),[]);while(D.undo.on&&n<400){E.step(D,I(),[]);n++}for(let i=0;i<400&&!D.latch['k8:D:v'];i++)E.step(D,I(),[]);
    ok(died&&f>=30&&!lit0&&D.latch['k8:D:v']&&!D.p.dead,`if he stays on the plate the lens gets him after ${f} frames (30 or more, the gate rising in front of it all the while); Undo then stands him on safe rock and his shadow has opened the door`)}
  if(QUICK)note('(QUICK) skipped: no way without the shadow');
  else{let cells=0,leak=0;for(let seed=7;seed<11;seed++){const g=explore(entry('k8',ALL),S=>!!S.latch['k8:D:v'],{stay:['k8'],iters:40000,seed});cells=Math.max(cells,g.cells);if(g.found)leak=seed}
    ok(!leak,`K8 takes the shadow: without Undo the door never opens (4 seeds, evidence: up to ${cells} cells)${leak?' LEAK seed '+leak:''}`)}
}

/* ---------------- K9 Delete Hush and K10 Delete Core ---------------- */
console.log('K9 Delete Hush, K10 Delete Core');
if(want('k9')){
  const [FR]=RD.pieceAt('crystals');
  const S=entry('k9',{...ALL,undo:1});run(S,3,I());const B=Bot(S),sat=RK.k9Seat(B);
  ok(B.ok&&sat,`K9 by bot: up from the vault, and sits on the seat (the hush): ${sec(B.rec.length)} s${B.ok?'':' '+B.log.join('; ')}`);
  const n0=B.rec.length,k10=RK.k10Bot(B);TIMES.k10=B.rec.length-n0;ok(B.ok&&k10.steps>0&&S.latch.k10,`K10 by bot: up into it, through the glass lid onto the plate, Undo out of the well, over the mended lid and through the gate his shadow holds: ${sec(B.rec.length-n0)} s${B.ok?'':' '+B.log.join('; ')}`);
  RK.crystalsFrag(B,CK);TIMES.k9=n0;
  const y0=S.chase&&S.chase.y;ok(B.ok&&S.pieces[CK]===1&&S.room===FR.id&&S.chase&&S.chase.on&&S.chase.id==='crystals'&&y0===CHASES.crystals.from,`${FR.id}: down the hatch into its cell, walking into the fragment lifts it and the delete starts`);
  if(y0!=null)note(`the front starts ${((wyp(S)-y0)/T).toFixed(0)} rows above him, over the ceiling: the first thing that comes down through it`);
  /* K9 alone never gives the fragment; K10 takes Undo */
  if(!QUICK){const n9=explore(entry('k9',ALL),S=>S.pieces[CK]===1,{stay:['k9'],iters:40000}),far=on('k10',S=>S.p.x<21*T),E0=()=>playState('k10',31*T,9*T-PH,ALL);let leak=0,cells=0;
    for(let seed=1;seed<7;seed++){const g=explore(E0(),far,{stay:['k10','k9'],iters:40000,seed});cells=Math.max(cells,g.cells);if(g.found)leak=seed}
    const G=E0();G.latch.k10=1;G.gate=1;const c=explore(G,far,{stay:['k10'],iters:40000});
    ok(!n9.found&&!leak&&c.found,`the fragment takes K10, and K10 takes Undo: no way to the fragment inside K9 (${n9.cells} cells), none past K10's gate without Undo (6 seeds, up to ${cells} cells)${leak?' LEAK seed '+leak:''}; with the gate open there is (${c.found?sec(c.frames)+' s':'NOT FOUND'})`)}
  { const R=ROOMS.k10,P=R.plates[0],top=R.g.findIndex(r=>r[P.tx]==='Q'),dep=(P.ty+1-top)*T;let slick=true;for(let y=top+1;y<=P.ty;y++)if(R.g[y][P.tx-2]!=='Q'||R.g[y][P.tx+2]!=='Q')slick=false;
    ok(dep>70.1&&slick,`by the numbers: the well is ${dep} px deep (his highest jump is 70.1) and walled in glass`)}
  { /* the cell lets him out again if he comes back after the fragment is his */
    const f=ROOMS.k9.pedestals[0],S=playState('k9',(f.tx+3)*T+3,(f.ty+1)*T-PH,ALL);S.pieces[CK]=1;run(S,150,I());ok(S.p.y>10*T,'no soft lock: back in the cell with the fragment already his, the glass floor lets him down')}
}

/* ---------------- the delete chase: K10 down to the hub ---------------- */
console.log('the delete chase');
const NEXTR={k10:'k9',k9:'k8',k8:'k7',k7:'k6',k6:'k5',k5:'k4',k4:'k3',k3:'k2',k2:'k1',k1:'hub'};
const CHROUTE=Object.keys(NEXTR);
/* ---- */
function chaseState(room,tx,ty,assist=0){const S=playState(room,0,0,ALL,assist);latchAll(S);S.cp={room,tx,ty};E.enterRoom(S,room,E.spot(S,ROOMS[room],tx,ty));run(S,2,I());return S}
/* at the pedestal's side, as he walks up to it (his torch is the fragment room's) */
const chaseLift=(assist=0)=>{const [FR]=RD.pieceAt('crystals'),t=ROOMS[FR.id].torches[0],fl=RD.floorUnder(FR.id,FR.tx,FR.ty),S=chaseState(FR.id,t.tx,t.ty,assist);S.pieces[CK]=0;S.p.x=(FR.tx-2)*T;S.p.y=fl*T-PH;run(S,3,I());
  const r=explore(S,S=>S.chase&&S.chase.on,{iters:20000,stay:[FR.id]});return r.found?r.state:S};
/* the run down: room by room, the quickest ways down that exploration finds (tools/explore.mjs, fast), keeping a few that come
   out at different places. pause: he stands still that long on entering every room */
function chaseRun(S,{pause=0,seeds=2,keep=3,iters=8000}={}){
  if(!(S.chase&&S.chase.on))return {ok:false,why:'no chase'};
  let beam=[{S:snapshot(S),rec:[],per:{}}],n=0;
  while(beam.length){const id=beam[0].S.room,nx=NEXTR[id];if(!nx)return {ok:false,why:'in '+id};
    const goal=nx==='hub'?S=>S.room==='hub'&&!(S.chase&&S.chase.on):S=>S.room===nx,out=[];let paused=0;
    for(const b of beam){const P=snapshot(b.S),pre=[];let dead=false;if(pause&&n){for(let i=0;i<pause;i++){if(E.step(P,I(),[]).includes('die')||P.p.dead){dead=true;break}pre.push(I());if(P.room!==id)break}}if(dead||P.room!==id){if(P.room===nx)out.push({S:P,rec:[...b.rec,...pre],per:{...b.per,[id]:pre.length}});continue}paused++;
      for(let seed=1;seed<=seeds;seed++){const r=explore(P,goal,{seed,iters,stay:[id,nx],fast:1});if(r.found)out.push({S:r.state,rec:[...b.rec,...pre,...r.inputs],per:{...b.per,[id]:pre.length+r.frames}})}}
    if(!out.length)return {ok:false,why:(paused?'no way down in time in ':'caught standing still in ')+id};
    out.sort((a,b)=>a.rec.length-b.rec.length);if(nx==='hub'){const w=out[0];return {ok:true,rec:w.rec.map(enc),per:w.per,secs:w.rec.length/60}}
    const seen=new Set();beam=out.filter(o=>{const k=Math.floor(o.S.p.x/48);return !seen.has(k)&&seen.add(k)}).slice(0,keep);n++}
}
/* the lead: frames until the front, at its speed now, reaches the line 3 px under his feet (where it glitches him out) */
function leads(start,rec,assist){const S=snapshot(start);S.assist=assist;const per={};let died=false;
  for(const c of rec){const ev=E.step(S,dec(c),[]);if(ev.includes('die')){died=true;break}const ch=S.chase;if(!ch||!ch.on||ch.t<=0)continue;
    const l=SW.leadOf(S)/60;if(!(S.room in per)||l<per[S.room])per[S.room]=l}
  return {per,died}}
if(want('chase')){
  const C=CHASES.crystals;
  ok(C.kind==='sweep'&&C.from>ROOMS.k10.at[1]*T&&C.from<ROOMS.k9.at[1]*T&&C.end===(ROOMS.hub.at[1]+16)*T&&C.path.length>=2&&C.path.every((s,i)=>!i||s[0]>C.path[i-1][0]),`CHASES.crystals: a sweep from inside K10, just over the fragment's ceiling (${C.from}) to the hub floor (${C.end}), stretches ${C.path.map(s=>s.length>1?s[0]/T+':'+s[1]:s[0]/T).join(' ')} (rows:px per frame)`);
  if(QUICK)note('(QUICK) skipped: the runs down');
  else{
  const start=chaseLift(),s0=snapshot(start),R=chaseRun(start,{seeds:3});
  ok(R.ok,`a clean bot outruns it from the lift to the hub floor: ${R.ok?R.secs.toFixed(1)+' s':R.why} (${Object.entries(R.per||{}).map(([k,v])=>k+' '+sec(v)).join(', ')})`);
  if(R.ok){
    ok(R.secs>=30&&R.secs<=40,`the chase runs ${R.secs.toFixed(1)} s (target 30 to 40 s)`);
    const ln=leads(s0,R.rec,0),la=leads(s0,R.rec,1),low=o=>Object.entries(o.per).map(([k,v])=>k+' '+v.toFixed(1)).join(', ');
    { const V=snapshot(s0);let n=0,v=0;const rooms=new Set();for(const c of R.rec){E.step(V,dec(c),[]);if(!V.chase||!V.chase.on)continue;n++;if(V.chase.t>0&&V.chase.y-ROOMS[V.room].at[1]*T>V.cam.y+4){v++;rooms.add(V.room)}}
      ok(v>=n*.2&&rooms.size>=7,`the front is seen: on screen for ${(100*v/n).toFixed(0)}% of the clean run, in ${rooms.size} of 10 rooms`)}
    ok(!ln.died&&Object.values(ln.per).every(v=>v>=2),`normal speed: his lead never drops under 2 s in any room (${low(ln)})`);
    ok(!la.died&&Object.values(la.per).every(v=>v>=2),`Assist (70%): the same run's lead (${low(la)})`);
    /* Undo in the chase: a press every quarter of a second of the run either does nothing or sets him down alive, on his feet, clear of the front */
    { const Q=snapshot(s0);Q.items.undo=1;let used=0,none=0;const bad=[];R.rec.forEach((c,i)=>{E.step(Q,dec(c),[]);if(i%15||!Q.chase||!Q.chase.on||Q.p.dead)return;const C=snapshot(Q),ev=[];ev.push(...E.step(C,I({z:1,zp:1}),[]));for(let k=0;k<200&&C.undo.on;k++)ev.push(...E.step(C,I(),[]));
        if(!ev.includes('undo_end')){none++;return}used++;if(ev.includes('die')||C.p.dead||!C.p.ground||ROOMS[C.room].at[1]*T+C.p.y<C.chase.y)bad.push(`${Q.room} +${i}`)});
      ok(!bad.length&&used>5,`Undo in the chase: pressed at ${used+none} moments of the run it sets him down alive below the front ${used} times and refuses ${none} times${bad.length?'; BAD at '+bad.slice(0,5).join(', '):''}`)}
  }
  for(const as of [0,1]){const H=chaseRun(chaseLift(as),{pause:as?60:15});ok(H.ok,`a hesitant bot (${as?'1 s':'a quarter of a second'} still on entering every room${as?', Assist':''}) clears it too: ${H.ok?H.secs.toFixed(1)+' s':H.why}`)}
  { const H=chaseRun(chaseLift(),{pause:60,seeds:3});ok(H.ok,`a hesitant bot (1 s still on entering every room, normal speed) clears it too: ${H.ok?H.secs.toFixed(1)+' s':H.why}`)}
  /* after a death: the front comes back `gap` px above his torch. From every torch in the tower (he may have lit any), normal and Assist */
  const bad=[],okk=[];for(const id of CHROUTE)for(const t of ROOMS[id].torches)for(const as of [0,1]){
    const S=chaseState(id,t.tx,t.ty,as);S.pieces[CK]=1;S.chase={id:'crystals',on:1,y:0,t:0,w:0,x:0,m:1};CH.resetChase(S);
    let r=chaseRun(S,{seeds:1,iters:5000});if(!r.ok)r=chaseRun(S,{seeds:3,iters:12000});(r.ok?okk:bad).push(`${id}:${t.tx},${t.ty}${as?' Assist':''}${r.ok?'':' '+r.why}`)}
  ok(!bad.length&&okk.length>=2,`restarted at every torch in the tower (normal and Assist) he clears it: ${bad.length?'FAILED '+bad.join('; '):okk.length+' starts'}`);
  }
  /* deleted walls and beams: beams trace through solid(), so a wall above the front no longer stops them; no beam may
     reach below the front further than it does with no chase */
  const leaks=[];for(const id of CHROUTE.filter(k=>k!=='hub')){const Rm=ROOMS[id];if(!Rm.crys.some(c=>c.k==='Y'))continue;
    for(let fy=Rm.at[1]*T;fy<=(Rm.at[1]+Rm.h)*T;fy+=6){const S=playState(id,0,0,ALL);latchAll(S);S.cr.q={};for(let y=0;y<Rm.h;y++)for(let x=0;x<Rm.w;x++)if(Rm.g[y][x]==='Q')S.cr.q[x+','+y]=999;S.drilled=[];for(let y=0;y<Rm.h;y++)for(let x=0;x<Rm.w;x++)if(Rm.g[y][x]==='X')S.drilled.push([x,y]);
      const base=S.ens.filter(e=>e.k==='prism').map(e=>CR.beamSeg(S,Rm,e));S.chase={id:'crystals',on:1,y:fy,t:1,w:0,x:0,m:1};
      S.ens.filter(e=>e.k==='prism').forEach((e,i)=>{const b=CR.beamSeg(S,Rm,e),b0=base[i];if(!b)return;const below=Math.max(0,b.rect.y+b.rect.h-(fy-Rm.at[1]*T));
        const ok0=b0&&b.rect.x===b0.rect.x&&b.rect.w===b0.rect.w&&b.rect.y+b.rect.h<=b0.rect.y+b0.rect.h+.01;const allow=2*60*SW.speedAt(CHASES.crystals,fy);if(below>allow&&!ok0)leaks.push(id+' drifter '+Math.floor(e.hx/T)+','+Math.floor(e.hy/T)+' front '+fy)})}}
  ok(!leaks.length,`deleted walls never let a beam reach further below the front than the 2-s lead (2 s of the front's travel) where it would not reach with no chase (every drifter on the way, the front stepped through its room)${leaks.length?': '+leaks.slice(0,3).join('; '):''}`);
}

/* ---------------- fairness (CL6): Undo at many frames of the solution run, and the room is still solvable from there ---------------- */
console.log('fairness (CL6)');
if(want('fair')&&!QUICK){
  /* The bar: replay the bot to frame f, press Undo (a tap, or held about a second), let it set him down, and from there the run's
     own inputs still finish the room, or he can still go on or leave the room (it resets when he comes back). Only stuck alive fails */
  const fair=(id,next,every)=>{const {rec}=REC[id],stuck=[],n={own:0,leave:0},t0=Date.now();let points=0;
    for(let f=30;f<rec.length-20;f+=every){const S=entry(id,{...ALL,undo:1});run(S,3,I());const B=Bot(S),at=[];for(let i=0;i<f&&B.ok;i++){at.push(S.undo.n);B.play([dec(rec[i])])}
      if(S.room!==id)continue;points++;if(!B.ok){stuck.push(f+' (the replay died)');continue}
      RK.undoOnce(S,i=>E.step(S,i,[]),points%2?2:50);const back=Math.max(0,at.findLastIndex(k=>k<=S.undo.buf.at(-1).n)),C=snapshot(S);for(let i=back;i<rec.length&&C.room===id&&!C.p.dead;i++)E.step(C,dec(rec[i]),[]);
      if(C.room===next&&!C.p.dead){n.own++;continue}
      const r=RK.hidden(()=>explore(RK.noUndo(S),S=>S.room!==id,{iters:40000}));if(r.found)n.leave++;else stuck.push(`${f} (at ${(S.p.x/T).toFixed(1)},${(ft(S)/T).toFixed(1)})`)}
    ok(points>=8&&!stuck.length,`${ROOMS[id].name}: Undo at ${points} frames of its solution run (every ${every}): the run's own inputs still finish it (${n.own}) or he gets out of the room alive (${n.leave}); stuck alive at ${stuck.length?stuck.join(', '):'none'} [${((Date.now()-t0)/1000).toFixed(0)} s]`)};
  if(REC.k7)fair('k7','k8',45);else note('(run with SECTIONS including k7 for the K7 samples)');
  if(REC.k8)fair('k8','k9',120);else note('(run with SECTIONS including k8 for the K8 samples)');
  { const g=ROOMS.k10.gates[0],S=playState('k10',(g.tx+2)*T,9*T-PH,{...ALL,undo:1});S.latch.k10=1;S.gate=1;run(S,30,I());let shut=0;for(let k=0;k<60;k++){E.step(S,I({z:1,zp:k===0}),[]);if(E.solid(S,ROOMS.k10,g.tx,g.ty))shut++}
    ok(!shut,'a latched gate never shuts during a rewind (no rewind can lock the gate)')}
}

/* ---------------- time ---------------- */
console.log('time');
for(const [id,f] of Object.entries(TIMES))note(`${id} ${ROOMS[id].name.padEnd(13)} bot ${sec(f)} s`);
console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails?1:0);
