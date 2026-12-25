// Undo (2026-12-24, the shadow rule): the history, the rewind and where it lets him down, a death undone, the shadow it leaves,
// what is anchored, the pickup demo, the sweep clamp and the per-frame copy cost. Synthetic rooms only, so it does not depend
// on the Crystals room files. The rule: game/undo.js, game/echo.js. Plain node, no deps: node tools/test_undo.mjs
const G=new URL('../game/',import.meta.url).href;
const st=await import(G+'state.js');
const {T,VER,newState,snapshot,restore,persist,save,load,resume,items}=st;
const E=await import(G+'engine.js');
const U=await import(G+'undo.js');
const {ROOMS,ORDER,CHASES,parse}=await import(G+'rooms/index.js');
const P=await import(G+'player.js');
const EC=await import(G+'echo.js');
await U.undoReady;
let fails=0,passes=0;
const ok=(c,msg)=>{if(c){passes++;console.log('  ok  ',msg)}else{fails++;console.log('  FAIL',msg)}};
const I=(o={})=>({l:0,r:0,u:0,d:0,j:0,jp:0,b:0,bp:0,z:0,zp:0,drag:null,any:0,...o});
const run=(S,n,f)=>{const evs=[];for(let i=0;i<n;i++)evs.push(...E.step(S,typeof f==='function'?f(i,S):f,[]));return evs};
const mem=()=>({d:{},getItem(k){return this.d[k]??null},setItem(k,v){this.d[k]=String(v)},removeItem(k){delete this.d[k]}});
const {PW,PH}=P,{UNDO,KEEP,frameOf}=U;
const J=JSON.stringify;

/* ---------- synthetic rooms ---------- */
let AT=0;
function box(W,H){const g=Array.from({length:H},(_,y)=>[...(y===0||y>=H-2?'#'.repeat(W):'#'+'.'.repeat(W-2)+'#')]);
  return {g,set(x,y,c){g[y][x]=c;return this},fill(x0,y0,x1,y1,c){for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)g[y][x]=c;return this},rows(){return g.map(r=>r.join(''))}}}
const room=(id,b,ents=[],at)=>{ROOMS[id]=parse({id,name:id,biome:'crystals',at:at||[40000+(AT++)*200,40000],grid:b.rows(),ents});return ROOMS[id]};
function playState(id,x,y,it={}){const S=newState();Object.assign(S,{lit:1,litT:60,match:1,mode:'play'});Object.assign(S.items,it);
  E.enterRoom(S,id,{x,y});if(it.root)S.p.root=1;if(it.board)S.p.dc=1;return S}
const FL=H=>(H-2)*T;

/* a long room: floor row 16, a crawler (M), a plate at 20 with its gate at 34, spikes far right, a torch at 2, a wall to cling at 1 */
const b0=box(60,18);b0.set(2,15,'T').set(26,15,'M').set(20,15,'P').fill(34,10,34,15,'G').fill(50,15,52,15,'^');room('u1',b0);
const MOVE=i=>I({r:i%90<60,l:i%90>=75,j:i%37<8,jp:i%37===0});

console.log('1. state, save v6');
{ ok(VER===6,'the save is v6');
  const S=newState();
  ok(S.items.undo===0&&J(S.cr)==='{}'&&J(S.echo)==='{"on":0,"log":[],"i":0}','newState: items.undo 0, S.cr {}, S.echo {on:0,log:[],i:0}');
  ok(S.undo&&S.undo.m===1&&S.undo.on===0&&S.undo.buf.length===0,'newState: S.undo not rewinding, no history');
  S.lit=1;S.items.undo=1;S.items.board=1;const m=mem();save(S,m);const d=load(m);
  ok(d.v===6&&d.items.undo===1,'a v6 save carries items.undo');
  ok(!('undo' in d)&&!('cr' in d)&&!('echo' in d),'the history, S.cr and the shadow are never saved');
  ok(resume(newState(),d).items.undo===1,'...and it loads back');
  for(const v of [1,2,3,4,5]){m.setItem('tos_game',J({v,lit:1,items:v>=4?{root:1,board:1}:{root:1},pieces:[1,0,0,0],torches:{},cp:{room:'r1',tx:36,ty:14}}));const q=load(m);
    ok(q&&resume(newState(),q).items.root===1&&!resume(newState(),q).items.undo,`a v${v} save still loads (no undo)`)}
  m.setItem('tos_game',J({v:7,lit:1,items:{}}));ok(load(m)===null,'a save from a later version is refused (as before)');
  ok(items({board:0,forged:1,undo:1}).forged===0&&items({undo:1}).undo===1&&J(items({root:1}))===J({root:1}),'items(): forged still needs the board; undo passes through untouched');
  /* K2 and K4 were rebuilt with gates an older save never opened: whoever has been past them has them open */
  const old=(seen,undo=1)=>resume(newState(),{v:6,lit:1,items:{undo},pieces:[1,1,1,0],torches:{},cp:null,latch:{r3:1},seen}).latch;
  ok(J(old({k1:1,k2:1}))==='{"r3":1}'&&old({k3:1}).k2===1&&old({k3:1})['k2:G:b']===1&&old({k4:1}).k2===1&&old({k4:1})['k2:G:b']===1&&!old({k4:1})['k4:D:x']&&old({k4:1,k5:1})['k4:D:x']===1&&old({k3:1},0)['k2:G:b']===1,'an old save from past K2 (or K4) finds its new gates (or lock) open, with or without Undo, so the way back down is never shut; any other save is untouched');
}

console.log('2. the history: only while owned, one entry per live frame he moves in');
const hold=(S,n)=>{const ev=[];for(let k=0;k<n;k++)ev.push(...E.step(S,I({z:1,zp:k===0}),[]));return ev};
/* let go, and on to the end of the rewind */
const down=(S,ev=[])=>{for(let k=0;k<400;k++){ev.push(...E.step(S,I(),[]));if(!S.undo.on)break}return ev};
{ const N=playState('u1',6*T,FL(18)-PH,{root:1});run(N,240,MOVE);ok(N.undo.buf.length===0,'not owned: nothing is recorded');
  const ev=run(N,30,I({z:1,zp:1}));ok(!ev.includes('undo_start')&&N.undo.on===0,'not owned: the key does nothing');
  const S=playState('u1',6*T,FL(18)-PH,{root:1,undo:1});run(S,10,MOVE);ok(S.undo.buf.length===10,'owned: one entry per live frame');
  const l=S.undo.buf[9];ok(l.s===frameOf(S)&&l.x===S.p.x&&l.y===S.p.y&&l.r==='u1','the newest entry is the current frame');
  ok(J(Object.keys(JSON.parse(l.s)))===J(KEEP),`an entry's state holds exactly ${KEEP.join(', ')}`);
  const n0=S.undo.buf.length;S.hit=3;run(S,3,MOVE);ok(S.undo.buf.length===n0,'hit-stop frames record nothing');
  const D=playState('u1',6*T,FL(18)-PH,{undo:1});D.mode='dark';run(D,20,I());ok(D.undo.buf.length===0,'in the dark nothing is recorded');
  room('uq',box(60,18).set(2,15,'T'));
  const Q=playState('uq',20*T,FL(18)-PH,{undo:1});run(Q,60,I({r:1}));run(Q,20,I());const a=Q.undo.buf.length;run(Q,3600,I());
  ok(Q.undo.buf.length===a,'standing still (a minute of thinking) uses up no history');
  const M=playState('uq',20*T,FL(18)-PH,{undo:1,root:1});run(M,20000,i=>I({r:i%600<300,l:i%600>=300,j:i%37<8,jp:i%37===0}));const b=M.undo.buf;
  ok(b.length<=UNDO.cap&&b[0].n===1&&b.some(e=>e.g&&e.n<40),`five and a half minutes of running: ${b.length} entries (at most ${UNDO.cap}), the oldest thinned, his first footing kept`);
  let n=0;hold(M,1);while(M.undo.on&&n<900){E.step(M,I({z:1}),[]);n++}
  ok(M.p.ground&&M.undo.buf.at(-1).n<40&&n<420,`...and one hold still takes him all the way back to it, in ${(n/60).toFixed(1)} s`);
}

console.log('3. the rewind: the way he came, and down on safe ground');
{ const S=playState('u1',6*T,FL(18)-PH,{root:1,undo:1,claws:1});const hist=[];
  // the script touches every rewound field: walk, jumps, the root (roots), the plate (plate, gate), the crawler (ens),
  // a drilled tile and S.cr written by hand (as crystals.js would)
  for(let i=0;i<260;i++){S.cr.k=i;if(i===150)S.drilled.push([5,5]);if(i===160)S.crack=[5,6,3];E.step(S,MOVE(i),[])}hist.push(...S.undo.buf.map(e=>e.s));
  let exact=true,steps=0;const ev=[];const N=hist.length;
  for(let k=1;k<=50;k++){const e=E.step(S,I({z:1,zp:k===1}),[]);ev.push(...e);if(!S.undo.on)break;steps++;if(frameOf(S)!==hist[N-1-UNDO.pop*k])exact=false}
  ok(ev[0]==='undo_start'&&ev.filter(e=>e==='undo_start').length===1,'the first rewind frame sends undo_start, once');
  ok(exact&&steps===50,`each rewind step puts back exactly the entry ${UNDO.pop} earlier (all of ${KEEP.join(', ')})`);
  ok(S.undo.m<1&&S.undo.m>0,`the ring shows how much of the visit is left (${S.undo.m.toFixed(2)})`);
  const e2=down(S);ok(e2.includes('undo_end')&&S.p.ground&&!S.p.dead&&S.p.inv===UNDO.inv&&S.p.vx===0&&S.undo.m===1,`let go: he comes to rest on the ground, still, safe for ${S.p.inv} frames`);
  hold(S,1);let n=0;while(S.undo.on&&n<900){ev.push(...E.step(S,I({z:1}),[]));n++}
  ok(S.p.ground&&S.undo.lock===1,'held on: he goes back to where he came in, and the hold is spent');
  const e3=run(S,10,I({z:1}));ok(!e3.includes('undo_start')&&S.undo.on===0,'...still held: the world runs live, no re-rewind flicker');
  run(S,2,I());const e4=run(S,30,I({z:1,zp:1}));ok(e4.filter(e=>e==='undo_empty').length===1&&!e4.includes('undo_start')&&S.undo.buf.length>0,'a press with nothing left to undo clicks once and flashes the ring');
}
{ // every rewound field on its own: a hand-made value per frame, so each one is seen to come back
  const S=playState('uq',30*T,FL(18)-PH,{undo:1});run(S,2,I());U.undoClear(S);
  const put=i=>{S.p.x=100+i*10;S.p.vx=1;S.ens=[{k:'M',x:i,y:0,w:12,h:12}];S.roots=[{x:i,y:0,t:i,g:0,hit:[]}];S.vines=[{x:i,y:0,w:10,h:i,t:i}];
    S.drilled=[[i,1]];S.crack=i%4?[1,2,i]:null;S.gate=i/20;S.plate=i%2;S.cr={q:{[i+',3']:i},k:i}};
  const want=[];for(let i=0;i<=10;i++){put(i);U.undoRecord(S);want.push(frameOf(S))}
  const p0=S.p;U.undoStep(S,I({z:1,zp:1}),[]);const a=frameOf(S)===want[8];U.undoStep(S,I({z:1}),[]);const b=frameOf(S)===want[6];
  ok(a&&b&&S.p.x===160&&S.gate===6/20&&S.plate===0&&S.crack[2]===6&&S.cr.k===6&&S.vines[0].t===6&&S.roots[0].t===6&&S.drilled[0][0]===6&&S.ens[0].x===6,
    'each of p, ens, roots, vines, drilled, crack, gate, plate and cr comes back on its own (2 frames per step)');
  ok(S.p===p0,'the player object is restored in place (step() holds S.p)');
}
{ // where it lets him down: a floor, a shard floor over a gap, a ledge
  const b=box(60,18);b.fill(20,16,39,17,'.').fill(20,16,39,16,'Q');room('us',b,Array.from({length:20},(_,i)=>({at:[20+i,16],delay:600})));
  const S=playState('us',12*T,FL(18)-PH,{undo:1});run(S,200,I({r:1}));const onQ=S.p.ground&&S.p.x>24*T;hold(S,1);down(S);
  ok(onQ&&S.p.ground&&S.p.x<20*T,`a tap out on a glass floor takes him back to the rock before it (col ${(S.p.x/T).toFixed(1)}): never down on a shard`);
  const J1=playState('uq',12*T,FL(18)-PH,{undo:1});run(J1,60,I({r:1}));run(J1,18,i=>I({r:1,j:1,jp:i===0}));const air=!J1.p.ground,x0=J1.p.x;hold(J1,1);down(J1);
  ok(air&&J1.p.ground&&J1.p.x<x0-20,'let go in mid-air it runs on to where he last stood');
  const W=playState('uq',12*T,FL(18)-PH,{undo:1});run(W,60,I({r:1}));run(W,30,I());const x1=W.p.x;hold(W,1);down(W);
  ok(x1-W.p.x>=UNDO.step&&x1-W.p.x<UNDO.step+8,`a tap on the flat takes back ${(x1-W.p.x).toFixed(0)} px: always a step you can see`);
}

console.log('4. his shadow (game/echo.js)');
{ const S=playState('uq',12*T,FL(18)-PH,{undo:1,root:1});ok(EC.echoPos(S)===null,'there is none until he undoes something');
  const path=[];for(let i=0;i<120;i++){E.step(S,I({r:1,j:i>50&&i<62,jp:i===51}),[]);path.push([S.p.x,S.p.y])}for(let i=0;i<40;i++){E.step(S,I(),[]);path.push([S.p.x,S.p.y])}const end=[S.p.x,S.p.y];
  hold(S,20);const ev=down(S),a=[S.p.x,S.p.y],e0=EC.echoPos(S);
  ok(ev.includes('echo_wake')&&e0&&Math.hypot(e0.x-a[0],e0.y-a[1])<6,'a rewind ends: his shadow stands where he now stands');
  let i=path.findIndex(q=>q[0]>a[0]+.01),off=0,n=0;const seen=[];while(!S.echo.rest&&n<300){E.step(S,I(),[]);n++;seen.push(EC.echoPos(S))}
  for(const q of seen)off=Math.max(off,Math.min(...path.concat([end,a]).map(w=>Math.hypot(w[0]-q.x,w[1]-q.y))));
  ok(off<.01,'it then does exactly what he undid, frame by frame');
  ok(Math.hypot(EC.echoPos(S).x-end[0],EC.echoPos(S).y-end[1])<.01&&n<150,`and stops where he pressed Undo (${n} frames later: the standing about is left out)`);
  const at=J(EC.echoPos(S));run(S,600,i=>I({l:i<60}));ok(J(EC.echoPos(S))===at,'it stays there for as long as he likes');
  const O=playState('uq',30*T,FL(18)-PH,{undo:1});O.echo={on:1,log:[30*T,FL(18)-PH,1],i:0,x:30*T,y:FL(18)-PH,face:1,vy:0,rest:0};const eo=run(O,120,i=>I({r:i>60,l:i<30}));
  ok(!eo.includes('die')&&!eo.includes('echo_wrap')&&O.p.x>30*T,'it never hurts and never blocks him: he stands in it and walks through it');
  O.p.x=30*T;O.p.y=EC.echoPos(O).y;O.roots.push({x:30*T+9,y:FL(18),t:0,g:0,hit:[]});run(O,20,I());ok(!O.echo.wrap&&Math.abs(O.p.y+PH-FL(18))<.1,'roots do not hold it and it is no step to stand on');
  // tap, tap, tap
  const X=playState('uq',12*T,FL(18)-PH,{undo:1});run(X,120,I({r:1}));run(X,30,I());const xe=X.p.x;for(let k=0;k<3;k++){hold(X,2);down(X);run(X,8,I())}run(X,200,I());
  ok(xe-X.p.x>=3*UNDO.step&&Math.abs(EC.echoPos(X).x-xe)<.01,'three quick taps are one undo: the shadow still ends where the first was pressed');
  run(X,60,I({r:1}));const x2=X.p.x;hold(X,2);down(X);run(X,200,I());ok(Math.abs(EC.echoPos(X).x-x2)<.01,'once he has moved, the next undo is a new one: one shadow, in the new place');
  hold(X,2);ok(EC.echoPos(X)===null,'while the world runs back there is no shadow');
  // pressed in mid-air
  const A=playState('uq',12*T,FL(18)-PH,{undo:1});run(A,60,I({r:1}));run(A,16,i=>I({r:1,j:1,jp:i===0}));const ax=A.p.x;hold(A,1);down(A);run(A,120,I());
  ok(Math.abs(EC.echoPos(A).x-ax)<.01&&Math.abs(EC.echoPos(A).y-(FL(18)-PH))<.01,'pressed in mid-air, the shadow ends there and drops to the floor under it');
  // the plate
  const b=box(60,18).set(2,15,'T').set(20,15,'P').fill(34,10,34,15,'G');room('up',b);const G1=playState('up',14*T,FL(18)-PH,{undo:1,board:1});
  run(G1,200,(i,S)=>I({r:S.p.x<20*T-3}));const heldBy=G1.plate;hold(G1,10);down(G1);const shut=G1.plate;run(G1,120,I());
  ok(heldBy===1&&shut===0&&G1.plate===1&&G1.gate===1,'its weight holds a plate down, and the gate open');
  const eg=run(G1,200,I({r:1}));ok(G1.latch.up===1&&G1.p.x>35*T&&!eg.includes('die'),'he walks through (the gate latches)');
  const C=playState('up',14*T,FL(18)-PH,{undo:1,board:1});run(C,200,(i,S)=>I({r:S.p.x<20*T-3}));run(C,200,i=>I({r:1,b:i===3,bp:i===3}));ok(!C.latch.up,'(control: with no shadow the gate shuts before he gets there, even at a dash)');
}

console.log('5. anchored: never rewound');
{ const S=playState('u1',6*T,FL(18)-PH,{root:1,undo:1});run(S,200,MOVE);
  Object.assign(S,{pieces:[1,0,1,0],placed:[1,0,0,0],torches:{'u1:2,15':1},cp:{room:'u1',tx:2,ty:15},latch:{x:1},seen:{u1:1},say:{text:'hi',t:500,n:0}});
  S.cam.sh=2;CHASES.__tsw={kind:'sweep'};S.chase={id:'__tsw',on:1,y:-1e9,t:5,w:0};
  const A=['items','pieces','placed','torches','latch','cp','seen','chase','say','liq'],before=J(A.map(k=>S[k])),cam=J(S.cam),t0=S.t;
  for(let k=0;k<20;k++)U.undoStep(S,I({z:1,zp:k===0}),[]);
  ok(S.undo.on===1&&J(A.map(k=>S[k]))===before&&J(S.cam)===cam&&S.t===t0,`the rewind step itself touches none of ${A.join(', ')}, the camera, S.t`);
  delete CHASES.__tsw;
  // in the full step: items and latched gates never come back shut
  const L=playState('u1',17*T,FL(18)-PH,{undo:1});run(L,10,I());L.latch.u1=1;L.gate=1;run(L,40,I({r:1}));
  let shut=0;for(let k=0;k<30;k++){E.step(L,I({z:1}),[]);if(L.gate<.5)shut++}
  ok(shut===0,'a latched gate never shuts during a rewind, not even for a frame');
  const It=playState('u1',6*T,FL(18)-PH,{undo:1});run(It,60,MOVE);It.items.claws=1;It.pieces[3]=1;run(It,30,I({z:1}));ok(It.items.claws===1&&It.pieces[3]===1,'items and pieces gained on the way stay after a rewind');
}

console.log('6. a death can be undone; walking into another room starts a new history');
{ const a=box(30,18),b=box(30,18);a.fill(29,10,29,15,'.');b.fill(0,10,0,15,'.').fill(12,15,14,15,'^');a.set(3,15,'T');b.set(26,15,'T');
  room('ua',a,[],[50000,40000]);room('ub',b,[],[50030,40000]);ORDER.push('ua','ub');
  const S=playState('ua',24*T,FL(18)-PH,{undo:1});let moved=-1;for(let i=0;i<200;i++){E.step(S,I({r:1}),[]);if(S.room==='ub'){moved=i;break}}
  ok(moved>0&&S.undo.buf.length===1&&S.undo.buf[0].r==='ub','walking through a doorway: a new history, from the new room\'s first frame');
  run(S,30,I({r:1}));hold(S,1);let n=0,out=0;while(S.undo.on&&n<300){E.step(S,I({z:1}),[]);if(S.room!=='ub')out=1;n++}ok(!out,'a full hold there never leads back into the old room');
  // dies on the spikes in ub while his torch is in ua
  S.cp={room:'ua',tx:3,ty:15};const kill=S=>{const ev=[];for(let i=0;i<300&&!ev.includes('die');i++)ev.push(...E.step(S,I({r:1}),[]));return ev.includes('die')};
  const C0=snapshot(S);ok(kill(S)&&S.undo.buf.length>0,'(he runs onto the spikes)');const dx=S.p.x;
  run(S,5,I());const e1=hold(S,1);down(S,e1);ok(e1.includes('undo_start')&&!S.p.dead&&S.p.ground&&S.p.x<dx-10&&S.room==='ub'&&!e1.includes('rez'),'Undo while he glitches out: alive again on the last safe ground');
  run(S,200,I());ok(Math.abs(EC.echoPos(S).x-dx)<3&&S.echo.rest===1&&!S.p.dead,'...and his shadow walks to where he died, and stays there unharmed');
  const Rz=newState();restore(Rz,C0);kill(Rz);const e2=run(Rz,40,I());ok(e2.includes('rez')&&Rz.room==='ua','(or he waits, and stands up at his torch, in the other room)');
  const C1=snapshot(Rz);hold(Rz,1);down(Rz);
  ok(Rz.room==='ub'&&Rz.p.ground&&!Rz.p.dead&&Rz.p.x<dx-10,'Undo from the torch: back over the death too, in the room he died in');
  run(Rz,200,I());ok(Math.abs(EC.echoPos(Rz).x-dx)<3,'...and his shadow ends where he died');
  restore(Rz,C1);run(Rz,60,I({r:1}));let k3=0;while(Rz.room==='ua'&&k3<300){E.step(Rz,I({z:1}),[]);k3++}down(Rz);run(Rz,200,I());ok(Rz.room==='ub'&&Math.abs(EC.echoPos(Rz).x-dx)<3,'having walked off from the torch, a longer hold gets there too (what he did after the death is not part of the shadow)');
  ORDER.splice(ORDER.indexOf('ua'),2);
  const W=playState('u1',6*T,FL(18)-PH,{undo:1});run(W,50,MOVE);hold(W,3);down(W);E.enterRoom(W,'u1',{x:6*T,y:FL(18)-PH});ok(W.undo.buf.length===0&&J(W.cr)==='{}'&&!W.echo.on&&W.echo.log.length===0,'enterRoom (a doorway, a warp, a loaded save) clears the history, S.cr and the shadow');
  const R1=playState('u1',6*T,FL(18)-PH,{undo:1,root:1});run(R1,120,MOVE);run(R1,7,I({z:1,zp:1}));
  const R2=newState();restore(R2,snapshot(R1));const sc=i=>i<20?I({z:1}):MOVE(i);run(R1,200,sc);run(R2,200,sc);
  ok(J(R1)===J(R2),'a JSON snapshot taken mid-rewind replays the same 200 frames (plain data in S.undo and S.echo)');
}

console.log('7. safe for a moment after a rewind, and only then');
{ const K=playState('u1',6*T,FL(18)-PH,{undo:1});run(K,100,MOVE);hold(K,5);down(K);
  K.p.x=50*T;K.p.y=FL(18)-PH;K.p.vy=0;let died=-1;for(let i=0;i<90;i++)if(E.step(K,I(),[]).includes('die')){died=i;break}
  ok(died===UNDO.inv-1,`put on spikes as it ends, he dies ${died+1} frames later (safe for ${UNDO.inv})`);
  const T2=playState('u1',6*T,FL(18)-PH,{undo:1});run(T2,100,MOVE);let rew=0,was=T2.p.x;for(let i=0;i<1200;i++){const x=T2.p.x,ev=E.step(T2,I({z:i%40<2?1:0,zp:i%40===0?1:0}),[]);if(ev.includes('undo_start'))rew++}
  ok(rew<=8,`tapping Undo on the spot is not endless safety: each tap takes him a step back, and after ${rew} there is nothing left`);
}

console.log('8. determinism');
{ const sc=i=>{const m=MOVE(i);if(i%200>=120&&i%200<150)return I({z:1,zp:i%200===120});return m};
  const A=playState('u1',6*T,FL(18)-PH,{root:1,undo:1,board:1}),B=playState('u1',6*T,FL(18)-PH,{root:1,undo:1,board:1});
  const ea=run(A,1200,sc),eb=run(B,1200,sc);
  ok(J(A)===J(B)&&J(ea)===J(eb),`two runs with rewinds (6 holds in 1200 frames) give the same world and the same events (${ea.filter(e=>e==='undo_start').length} rewinds)`);
  const fs=await import('node:fs');const src=fs.readFileSync(new URL('undo.js',G),'utf8');
  ok(!/Math\.random|Date\.now|performance\.now/.test(src),'undo.js uses no Math.random and no clock');
}

console.log('8b. no safe ground but where he stands');
{ const w=box(20,14);w.fill(1,0,18,0,'.');room('uwell',w);   /* open above: he comes in there */
  const S=playState('uwell',8*T,0,{undo:1,root:1});   /* coming in from above */const y0=S.p.y;run(S,60,I());const yf=S.p.y;const ev=run(S,120,(i)=>I({z:1,zp:i===0}));
  ok(yf>y0+4*T&&ev.includes('undo_end'),'having only ever stood where he is now, Undo still takes him back through the way he came in');
}

console.log('9. the sweep clamp');
{ CHASES.__sw={kind:'sweep',rate:0};   /* a standing front, so the margin is exact */
  const b=box(40,24);b.fill(10,19,39,21,'#').fill(16,16,39,18,'#').fill(22,13,39,15,'#').set(3,21,'T');room('usw',b);
  const sc=i=>I({r:1,j:i%20<10,jp:i%20===0}),top=ROOMS.usw.at[1]*T;
  /* the delete front stands over the lower steps: he may go back up no further than 60 px under it */
  const try1=front=>{const S=playState('usw',24*T,FL(24)-11*T-PH,{undo:1,root:1});run(S,10,I());for(let i=0;i<260&&S.p.x>4*T;i++)E.step(S,I({l:1}),[]);run(S,20,I());const y1=S.p.y;
    S.chase={id:'__sw',on:1,y:top+front,t:0,w:0};let hi=1e9,n=0;const ev=[];for(let k=0;k<300;k++){const r=U.undoStep(S,I({z:1,zp:k===0}),ev);hi=Math.min(hi,S.p.y);if(!r)break;n++}return {S,ev,hi,n,y1}};
  const f=16*T-PH-UNDO.above-1,A=try1(f);   /* the second step (row 16) is in reach, the top one (row 13) is not */
  ok(A.ev.includes('undo_end')&&top+A.hi>=top+f+UNDO.above&&A.S.p.ground&&A.S.p.y===16*T-PH,`he goes back up only as far as the last step that is ${UNDO.above} px clear of the front (clamp: ${U.clampSource()})`);
  const B=try1(A.y1-UNDO.above-1);ok(B.ev.includes('undo_empty')||B.S.p.y===B.y1,'with no step clear of it higher up, Undo does not take him up into it');
  const F=try1(-1e6);ok(F.S.p.y===13*T-PH,'(control: with the front far off he goes all the way back up)');
  CHASES.__sw.rate=1.6;const M=try1(f);CHASES.__sw.rate=0;
  ok(!M.ev.includes('undo_end')||M.S.p.y>16*T-PH,'a front that is moving is judged where it will be on arrival: the step with 1 px to spare is refused');
  ok(U.clampFallback({chase:{id:'__sw',on:1,y:0},room:'usw',p:{y:-1e6}})===true&&U.clampFallback({chase:{id:'__sw',on:0,y:0},room:'usw',p:{y:-1e6}})===false&&U.clampFallback({chase:null,room:'usw',p:{y:-1e6}})===false,'only a running sweep clamps');
  delete CHASES.__sw;
}

console.log('10. the pickup demo');
{ // the item just past a plate that works a gate: he walks up from the right, under a ceiling
  // three rows high, so there is no jumping past it (as in K2)
  const b=box(40,18).set(30,15,'T').set(14,15,'P').set(13,14,'I').fill(10,10,10,15,'G');b.fill(10,1,10,9,'#').fill(11,1,19,12,'#');room('ud',b,[{at:[13,14],item:'undo'}]);
  const demo=(x,f)=>{const S=playState('ud',x*T,FL(18)-PH,{root:1,board:1});const o={S,pick:-1,ev:[],held:0};
    for(let i=0;i<900;i++){const e=E.step(S,I(o.pick<0?f(i):{l:1,j:i%11<5,jp:i%11===0,z:i%3===0}),[]);o.ev.push(...e);if(e.includes('item')){o.pick=i;o.x=S.p.x}if(o.pick>=0&&!S.undo.demo){o.t=i-o.pick;break}}return o};
  const d=demo(26,()=>({l:1})),S=d.S;
  ok(d.pick>=0&&S.items.undo===1&&d.ev.includes('item'),'walking into the item: picked up (item event; the OS hears it through onEvent item {name:undo})');
  ok(d.ev.includes('undo_start')&&d.ev.includes('undo_end')&&S.p.x>d.x+U.UDEMO.back-3,'the demo holds the key for him (his own keys do nothing): he runs back the way he came');
  ok(S.echo.on&&S.echo.rest&&S.plate===1&&S.gate===1,`his shadow walks up to the plate and holds the gate open, and only then is he in control again (${(d.t/60).toFixed(1)} s)`);
  run(S,120,I({l:1}));ok(S.latch.ud===1&&S.p.x<10*T,'he walks through');
  let all=0,n=0;for(const x of [20,22,24,26,28])for(const f of [()=>({l:1}),i=>({l:1,j:i%30<15,jp:i%30===0}),i=>({l:1,j:i>9,jp:i===10,b:i===20,bp:i===20}),i=>({l:1,b:i%50===12,bp:i%50===12})]){const q=demo(x,f);n++;if(q.S.echo.rest&&q.S.gate===1&&!q.S.undo.demo&&q.S.p.x>14*T+8)all++;else console.log('      from',x,f+'',(q.S.p.x/T).toFixed(1),q.S.echo.rest,q.S.gate,q.t)}
  ok(all===n,`however he comes at it (walking, hopping, dashing, from near and far) it ends the same way (${all} of ${n})`);
  room('ud0',box(40,18).set(3,15,'T'));const N=playState('ud0',20*T,FL(18)-PH,{});N.items.undo=1;N.undo.demo=1;const e2=run(N,900,I({r:1}));
  ok(N.undo.demo===0&&!e2.includes('undo_start'),'nothing to undo yet: the demo ends quietly and gives him back');
}

console.log('11. engine wiring');
{ ok(E.keyOf('KeyL')==='z'&&E.keyOf('KeyZ')==='z'&&E.keyOf('KeyM')===undefined,'L and Z are Undo; M stays free (map)');
  const S=playState('u1',6*T,FL(18)-PH,{});ok(!('rewind' in E.fxLevels(S)),'fxLevels: no rewind key before he owns Undo');
  S.items.undo=1;run(S,40,MOVE);ok(E.fxLevels(S).rewind===0,'owned: rewind 0');E.step(S,I({z:1,zp:1}),[]);ok(S.undo.on===1&&E.fxLevels(S).rewind===1,'while the world runs back: rewind 1');
  const fs=await import('node:fs'),src=fs.readFileSync(new URL('engine.js',G),'utf8');
  ok(/data-k="z" aria-label="Undo" hidden/.test(src)&&/undoB\.hidden=h/.test(src)&&/z:px\(/.test(src),'the band has an Undo button with its own pictogram, hidden until he owns it');
  ok(/grant\(k,v\)\{[^\n]*k==='undo'/.test(src)&&/data-i="undo"/.test(fs.readFileSync(new URL('dev/panel.js',G),'utf8')),'the dev panel grants undo');
  ok(/onEvent\('item'|emit\('item',\{name:k\}\)/.test(src),'the OS hears the pickup through the existing item event');
  // sitting on a perch: the key stands him up (no hush or perch camera kept through a rewind)
  room('upr',box(30,18).set(12,15,'B').set(3,15,'T'));const Pr=playState('upr',8*T,FL(18)-PH,{undo:1});run(Pr,40,I({r:1}));Pr.p.x=12*T+T/2-PW/2;Pr.p.vx=0;
  run(Pr,120,I());const sat=Pr.sit>0;const es=run(Pr,1,I({z:1,zp:1}));
  ok(sat&&Pr.undo.on===1&&Pr.sit===0&&Pr.still===0&&es.includes('stand'),`sitting on a perch, Undo stands him up (sat ${sat}, then stand)`);
  // the demo blocks: no rewind during the seed's or the board's pickup demo
  const B2=playState('u1',6*T,FL(18)-PH,{undo:1,board:1});run(B2,40,MOVE);B2.p.bd=1;const eb=run(B2,1,I({z:1,zp:1}));ok(!eb.includes('undo_start'),'no rewind while the board\'s pickup demo runs');
}

{ // the footing a rewind stands him on is still one if he waits there in his safe moment and then goes on
  const S=playState('u1',6*T,FL(18)-PH,{undo:1}),back=()=>{for(let k=0;k<400;k++){E.step(S,I({z:1,zp:k===0}),[]);if(!S.undo.on&&S.undo.lock)break}E.step(S,I(),[]);return S.p.x};
  run(S,30,I());const x0=S.p.x;run(S,60,I({r:1}));run(S,20,I());const a=back();run(S,10,I());run(S,60,I({r:1}));run(S,60,I());const far=S.p.x,b=back();
  ok(far-x0>40&&Math.abs(a-x0)<2&&Math.abs(b-x0)<2,`held to the end, Undo takes him to where he came in, and again after he stood there ten frames and walked off (${a.toFixed(0)}, ${b.toFixed(0)} of ${x0.toFixed(0)})`)}

console.log('12. the per-frame copy cost (phone budget)');
{ // a busy Crystals-like frame: 8 enemies, 2 vines, roots, a dozen drilled tiles, S.cr with 40 shard steps, 6 platform
  // phases, 4 receiver rings and 6 lens states (more than any planned room)
  const S=playState('u1',6*T,FL(18)-PH,{root:1,undo:1,claws:1});run(S,60,MOVE);
  for(let i=0;i<7;i++)S.ens.push({...S.ens[0],x:100+i*30});
  S.vines=[{x:12,y:100,w:10,h:51,t:100,s:-1,fx:12,by:150,max:48,len:48},{x:600,y:60,w:10,h:51,t:30,s:1,fx:600,by:110,max:48,len:20}];
  S.roots=[{x:80,y:180,t:12,g:3,hit:[0]}];S.drilled=Array.from({length:12},(_,i)=>[30+i,8]);
  S.cr={q:Object.fromEntries(Array.from({length:40},(_,i)=>[`${i},14`,i*3])),plat:Array.from({length:6},(_,i)=>({t:i*17,d:1})),rx:{'5,5':12,'9,5':0,'20,3':29,'30,7':4},lens:[1,1,0,1,1,1]};
  S.echo={on:1,log:Array.from({length:3*900},(_,i)=>i%7),i:0,x:0,y:0,face:1,vy:0,rest:0};   /* a long shadow: anchored, never copied */
  const fr=frameOf(S),bytes=Buffer.byteLength(fr);
  const N=20000;for(let i=0;i<2000;i++)U.undoRecord(S);   /* warm up */
  let t0=process.hrtime.bigint();for(let i=0;i<N;i++)U.undoRecord(S);const rec=Number(process.hrtime.bigint()-t0)/1e6/N;
  t0=process.hrtime.bigint();for(let i=0;i<N;i++)JSON.parse(fr);const par=Number(process.hrtime.bigint()-t0)/1e6/N;
  t0=process.hrtime.bigint();for(let i=0;i<2000;i++)snapshot(S);const snap=Number(process.hrtime.bigint()-t0)/1e6/2000;
  const P0=playState('u1',6*T,FL(18)-PH,{root:1,undo:1});run(P0,200,MOVE);const plain=Buffer.byteLength(frameOf(P0));
  const st0=playState('u1',6*T,FL(18)-PH,{root:1}),st1=playState('u1',6*T,FL(18)-PH,{root:1,undo:1});
  t0=process.hrtime.bigint();run(st0,3000,MOVE);const live0=Number(process.hrtime.bigint()-t0)/1e6/3000;
  t0=process.hrtime.bigint();run(st1,3000,MOVE);const live1=Number(process.hrtime.bigint()-t0)/1e6/3000;
  console.log(`      a busy frame: ${bytes} bytes (a plain room's frame: ${plain} bytes); a full history of ${UNDO.cap}: ${((bytes*(UNDO.cap))/1024).toFixed(0)} KB (plain ${((plain*(UNDO.cap))/1024).toFixed(0)} KB)`);
  console.log(`      record (one stringify): ${(rec*1000).toFixed(1)} us/frame; a rewind step (one parse): ${(par*1000).toFixed(1)} us; a full snapshot(S) for comparison: ${(snap*1000).toFixed(1)} us`);
  console.log(`      the whole step in u1: ${(live0*1000).toFixed(1)} us without Undo, ${(live1*1000).toFixed(1)} us with it (node, this machine; a phone is ~5-10x slower)`);
  ok(rec<0.2&&bytes<12000,`the copy is cheap: ${rec.toFixed(4)} ms and ${bytes} bytes per frame for a busy room (budget 16.7 ms a frame)`);
}

console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails?1:0);
