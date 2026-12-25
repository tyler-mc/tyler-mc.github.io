// Crystals mechanics (A2, 2026-11-07): shard steps Q, moving platforms W, prism drifters Y and their beams, receivers R,
// crystal locks D, plates P and gates G by id (game/crystals.js) and what Undo's shadow does with them, in synthetic rooms;
// at the end the pickup in K2. The rewind is the real one (game/undo.js, the key held through E.step). Plain node, no deps:
// node tools/test_crystals.mjs
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
const G=new URL('../game/',import.meta.url).href;
const {T,newState,snapshot}=await import(G+'state.js');
const E=await import(G+'engine.js');
const {ROOMS,ORDER,AMB,parse}=await import(G+'rooms/index.js');
const P=await import(G+'player.js');
const CR=await import(G+'crystals.js');
const EC=await import(G+'echo.js');
const {spawnEnemies}=await import(G+'enemies.js');
const {ov}=E;
const FMT=await import(G+'dev/roomfmt.js');
let fails=0,passes=0;
const ok=(c,msg)=>{if(c){passes++;console.log('  ok  ',msg)}else{fails++;console.log('  FAIL',msg)}};
const note=msg=>console.log('  ..  ',msg);
const I=(o={})=>({l:0,r:0,u:0,d:0,j:0,jp:0,b:0,bp:0,z:0,zp:0,drag:null,any:0,...o});
const PH=P.PH,PW=P.PW,FLOOR=12*T,STAND=FLOOR-PH;
function playState(room,x,y,items={}){const S=newState();Object.assign(S,{lit:1,litT:60,match:1,mode:'play'});Object.assign(S.items,items);E.enterRoom(S,room,{x,y});return S}
const run=(S,n,f)=>{const evs=[];for(let i=0;i<n;i++)evs.push(...E.step(S,typeof f==='function'?f(i,S):f,[]));return evs};
const W=48;
/* rows: 0 rock, 1..11 air (walled), 12.. floor */
function grid(h=16,w=W){const g=[[...'#'.repeat(w)],...Array.from({length:11},()=>[...('#'+'.'.repeat(w-2)+'#')]),...Array.from({length:h-12},()=>[...'#'.repeat(w)])];
  return {g,set(x,y,c){g[y][x]=c;return this},rows(){return g.map(r=>r.join(''))}}}
const room=(id,at,gr,ents=[])=>{const src={id,name:id,biome:'crystals',at,grid:gr.rows(),ents};ROOMS[id]=parse(src);if(!ORDER.includes(id))ORDER.push(id);return ROOMS[id]};
const prism=S=>S.ens.findIndex(e=>e.k==='prism');

/* kq: a shard floor at cols 10..12 (row 12) over a pit; one with delay 60 at col 20 */
{const q=grid(18);for(let x=10;x<13;x++){q.set(x,12,'Q');for(let y=13;y<17;y++)q.set(x,y,'.')}q.set(20,12,'Q').set(3,11,'T');room('kq',[9000,9000],q,[{at:[20,12],delay:60}])}
/* kw: a platform at 10,9 moving 6 tiles right; one at 30,10 moving 3 up */
{const q=grid();q.set(10,9,'W').set(30,10,'W').set(3,11,'T');room('kw',[9100,9000],q,[{at:[10,9],dx:6,dy:0,sp:100,pause:10,w:3},{at:[30,10],dx:0,dy:-3,sp:50,pause:20,w:2}])}
/* ky: a drifter at 10,8 aiming right at a receiver at 30,8 (id a); a lock D (id a) column at 40 rows 9..11 */
{const q=grid();q.set(10,8,'Y').set(30,8,'R').set(3,11,'T');for(let y=9;y<12;y++)q.set(40,y,'D');
  room('ky',[9200,9000],q,[{at:[10,8],aim:'r',amp:0},{at:[30,8],id:'a'},...[9,10,11].map(y=>({at:[40,y],id:'a'}))])}
/* kr: a drifter low at 20,10 aiming up (for the ram), two receivers id v for one lock (the vault rule) */
{const q=grid();q.set(20,10,'Y').set(3,11,'T').set(30,4,'R').set(34,4,'R').set(44,11,'D').set(8,8,'Y');
  room('kr',[9300,9000],q,[{at:[20,10],aim:'u',amp:0},{at:[30,4],id:'v'},{at:[34,4],id:'v'},{at:[44,11],id:'v'},{at:[8,8],aim:'l',amp:24,sp:100}])}
/* kp: two plates of one lock (id x: D over cols 20..21), and a gate (id g) with its own plate; one plate and gate with no id */
{const q=grid();q.set(4,11,'P').set(12,11,'P').set(20,5,'D').set(21,5,'D').set(16,11,'P').set(30,11,'P').set(3,10,'T');for(const x of [24,36])for(let y=1;y<12;y++)q.set(x,y,'G');
  room('kp',[9500,9000],q,[{at:[4,11],id:'x'},{at:[12,11],id:'x'},{at:[20,5],id:'x'},{at:[21,5],id:'x'},{at:[16,11],id:'g'},...Array.from({length:11},(_,i)=>({at:[24,i+1],id:'g'}))])}
/* kh: a hatch that holds until a chase */
{const q=grid(18);for(let x=10;x<13;x++){q.set(x,12,'Q');for(let y=13;y<17;y++)q.set(x,y,'.')}q.set(3,11,'T');room('kh',[9400,9000],q,[10,11,12].map(x=>({at:[x,12],delay:45,hold:1})))}
/* kx: a drifter aimed right at a cracked wall X (col 20) that hides a receiver (col 25): the K8 claws lock */
{const q=grid();q.set(10,8,'Y').set(20,8,'X').set(25,8,'R').set(30,11,'D').set(3,11,'T');room('kx',[9700,9000],q,[{at:[10,8],aim:'r',amp:0},{at:[25,8],id:'c'},{at:[30,11],id:'c'}])}

console.log('parse, validators, editor');
{ const R=ROOMS.ky;
  ok(R.g[8][10]==='Y'&&R.g[8][30]==='R'&&R.g[9][40]==='D','the glyphs stay in R.g (the renderer reads them)');
  ok(R.crys.length===1&&R.crys[0].k==='Y'&&R.crys[0].aim==='r'&&R.rx.length===1&&R.rx[0].id==='a'&&R.locks.length===3&&R.lockAt['40,10']==='a','Y parses into R.crys with its ents; R and D carry their ids');
  ok(ROOMS.kq.qd['20,12']===60&&ROOMS.kq.qd['10,12']===undefined&&ROOMS.kq.cry===1,'Q ent delay is kept per tile');
  ok(ROOMS.kp.plates.map(p=>p.id).join()==='x,x,g,'&&ROOMS.kp.gates.filter(g=>g.id==='g').length===11&&ROOMS.kp.gateAt['24,3']==='g'&&ROOMS.r3.plates.every(p=>p.id==='')&&!ROOMS.r3.gateAt,'P and G carry an ent id (none: the one group every other room uses)');
  ok(ORDER.filter(id=>ROOMS[id].biome!=='crystals').every(id=>!ROOMS[id].cry&&!ROOMS[id].crys.length),'every existing room parses with no crystal things');
  ok(['roots','flood','molten'].every(b=>AMB[b]<AMB.crystals)&&AMB.crystals<AMB.hub,`Crystals is the brightest spoke, under the hub (AMB ${AMB.crystals})`);
  const er=parse({id:'xe',name:'xe',biome:'crystals',at:[0,0],grid:['###','#T#','###'],ents:[{at:[0,0],erase:60}]});
  ok(er.erase===.6&&ROOMS.kq.erase===0&&FMT.problems([{id:'xe',name:'xe',biome:'crystals',at:[0,0],grid:['###','#T#','###'],ents:[{at:[0,0],erase:60}]}]).every(m=>!/does nothing/.test(m.msg)),'ent erase:60 (percent, any tile) gives R.erase .6 (K9 corners), with no false warning');
  const M=parse({id:'mix',name:'mix',biome:'crystals',at:[0,0],grid:['######','#MVWY#','######'],ents:[]}),en=spawnEnemies(M);
  ok(en[0].k==='moss'&&en[1].k==='vent'&&en[2].k==='plat'&&en[3].k==='prism'&&en[2].cr&&en[3].cr&&en[2].soft&&!en[3].soft,'platforms and drifters spawn after the vents (older indices hold); a platform is soft, a drifter is not');
  const r={id:'xc',name:'Crystals test',biome:'crystals',at:[0,0],grid:['########','#.WY.R.#','#QQQQDT#','########'],ents:[{at:[2,1],dx:3,dy:-1,sp:50,w:2,pause:30},{at:[3,1],aim:'r',amp:12,sp:100,beam:120},{at:[5,1],id:'a'},{at:[5,2],id:'a'},{at:[1,2],delay:30},{at:[2,2],delay:45,hold:1}]};
  ok(FMT.check(r)==='','the editor format check accepts Q W Y R D and their ent fields');
  let py='';try{py=execFileSync('python3',['-I','-c',`import sys,json;sys.path.insert(0,${JSON.stringify(new URL('.',import.meta.url).pathname)});import dev_server as d;print(json.dumps(d.clean(json.loads(sys.stdin.read()),'x')['grid']))`],{input:JSON.stringify(r),encoding:'utf8'}).trim()}catch(e){py='ERR '+String(e.stderr||e.message).slice(0,200)}
  ok(py===JSON.stringify(r.grid).replace(/","/g,'", "'),`the dev server's validator accepts the glyphs (${py.slice(0,80)})`);
  const msgs=FMT.problems([r]).map(m=>m.msg).join(' | ');
  ok(!/does nothing/.test(msgs)&&!/never opens/.test(msgs),`no false warnings on crystal ents (${msgs.slice(0,160)})`);
  const bad=FMT.problems([{id:'xd',name:'xd',biome:'crystals',at:[0,0],grid:['######','#DW.T#','######'],ents:[{at:[1,1],id:'b'}]}]).map(m=>m.msg).join(' | ');
  ok(/Crystal lock 'b' has no receiver \(R\) or plate/.test(bad)&&/never moves/.test(bad),'problems() flags a lock with no receiver and a platform with no travel');
}

console.log('shard steps (Q)');
{ const S=playState('kq',10*T+3,STAND),evs=[];let fell=-1,gone=-1;
  for(let f=1;f<=60&&fell<0;f++){evs.push(...E.step(S,I(),[]));if(gone<0&&!E.solid(S,ROOMS.kq,11,12))gone=f;if(S.p.y>STAND+2)fell=f}
  ok(evs.includes('shard_crack')&&evs.includes('shard_fall'),'standing on it cracks it, then it falls (shard_crack, shard_fall)');
  ok(gone===24||gone===25,`it stops being solid 24 frames after he stands on it (frame ${gone})`);
  ok(fell>=gone&&fell<=gone+5,`and he drops with it (frame ${fell})`);
  ok(E.solid(S,ROOMS.kq,20,12)&&S.cr.q['20,12']===undefined,'a shard he never stood on is untouched (only started shards are kept in S.cr.q)');
  ok(CR.shardState(S,ROOMS.kq,11,12).st>=2&&CR.shardState(S,ROOMS.kq,20,12).st===0,'shardState: falling/gone vs intact');
  E.enterRoom(S,'kq',{x:10*T+3,y:STAND});ok(E.solid(S,ROOMS.kq,11,12)&&JSON.stringify(S.cr)==='{}','re-entering the room brings it back');
  const S2=playState('kq',20*T+3,STAND);let g2=-1;for(let f=1;f<=80;f++){E.step(S2,I(),[]);if(g2<0&&!E.solid(S2,ROOMS.kq,20,12))g2=f}
  ok(g2===60||g2===61,`ent delay 60 holds it 60 frames (frame ${g2})`);
  ok(E.solid(S,ROOMS.kq,9,12)&&E.solid({...S,cr:{q:{'0,12':999}}},ROOMS.ky,-1,12),'a tile seen past the room edge stays solid');
}
console.log('shard steps and the rewind');
{ const S=playState('kq',6*T,STAND,{undo:1});run(S,72,(i,S)=>I({r:S.p.x<11*T-3}));
  ok(!E.solid(S,ROOMS.kq,11,12)&&S.p.y>STAND,'he walks out on it, stands, it falls and he falls');
  const evs=run(S,2,i=>I({z:1,zp:i===0}));for(let i=0;i<200&&S.undo.on;i++)evs.push(...E.step(S,I(),[]));
  ok(evs.includes('undo_end')&&E.solid(S,ROOMS.kq,11,12)&&S.p.y===STAND&&S.p.x<10*T,'Undo restores the shards (S.cr is in the history) and puts him on the rock beside them, never on one');
  const e2=run(S,200,I());ok(S.echo.rest&&E.solid(S,ROOMS.kq,11,12)&&!e2.includes('shard_crack'),'his shadow crossing them does not crack them');
}

console.log('moving platforms (W)');
{ const S=playState('kw',10*T+8,9*T-PH),R=ROOMS.kw,pl=()=>S.ens.filter(e=>e.k==='plat');
  run(S,2,I());ok(S.p.ground&&Math.abs(S.p.y+PH-9*T)<.01,'he stands on the platform (cryBoxes in the engine\'s solids)');
  const x0=S.p.x,px0=pl()[0].x;run(S,40,I());const d=pl()[0].x-px0;
  ok(d>20&&Math.abs((S.p.x-x0)-d)<.01&&S.p.ground,`it carries him: platform moved ${d.toFixed(1)} px, he moved ${(S.p.x-x0).toFixed(1)}`);
  /* the cycle: 10 pause, 72 px at 1 px/frame, 10 pause, back */
  const e=spawnEnemies(R).find(e=>e.k==='plat'),xs=[];const S0={p:{dead:1},ens:[e]};for(let f=0;f<200;f++){CR.stepCrystal(S0,R,e,[]);xs.push(e.x)}
  ok(Math.max(...xs)===16*T&&xs.filter(x=>x===16*T).length>=10&&xs[199]<16*T,'it runs to tile+dx, pauses there, and comes back');
  const U=playState('kw',30*T+2,10*T-PH),u=()=>U.ens.find(e=>e.k==='plat'&&e.hx===30*T);run(U,2,I());const y0=U.p.y;run(U,80,I());
  ok(U.p.ground&&U.p.y<y0-20&&Math.abs(U.p.y+PH-u().y)<.01,`a rising platform lifts him (${(y0-U.p.y).toFixed(1)} px up)`);
  ok(CR.platRects(S).length===2&&CR.platRects(S)[0].h===CR.CRY.ph,'platRects for the renderer');
}

console.log('prism drifter (Y), beams, receivers, locks (R, D)');
{ const R=ROOMS.ky,S=playState('ky',3*T,STAND),i=prism(S);
  const b=CR.beamSeg(S,R,S.ens[i]);
  ok(b&&b.y0===b.y1&&b.y0===8*T+6&&b.x1===30*T&&b.rx&&b.rx[0]===30,'its beam runs along its row to the first solid tile, the receiver');
  ok(E.solid(S,R,40,10),'the lock is shut');
  let lat=-1;const evs=[];for(let f=1;f<=40;f++){const e=E.step(S,I(),[]);evs.push(...e);if(lat<0&&e.includes('receiver_lock'))lat=f}
  ok(lat===30,`the receiver latches after 30 frames lit (frame ${lat})`);
  ok(S.latch['ky:R:30,8']===1&&S.latch['ky:D:a']===1&&evs.includes('latch')&&evs.includes('lock_open')&&!E.solid(S,R,40,10)&&CR.rxFill(S,R,30,8)===1,'its lock opens for good (S.latch keys, the latch event saves it)');
  /* the beam hurts him */
  const H=playState('ky',20*T,8*T-6);run(H,1,I());ok(H.p.dead>0&&H.flash===prism(H),'standing in the beam glitches him out (flash: the drifter)');
  /* a vine blocks it */
  const V=playState('ky',3*T,STAND);V.vines=[{x:200,by:130,max:48,t:90,len:48,y:82,w:10,h:51,s:1,fx:200}];
  run(V,40,I());const bv=CR.beamSeg(V,R,V.ens[prism(V)]);
  ok(bv&&bv.x1===200&&!bv.rx&&!V.latch['ky:R:30,8']&&!V.cr.rx['30,8'],'a live vine across the beam stops it at the vine; the receiver stays dark');
  V.vines[0].dead=1;ok(CR.beamSeg(V,R,V.ens[prism(V)]).x1===30*T,'a dead vine does not');
  /* a root wrap cuts the beam and sinks it */
  const W2=playState('ky',3*T,STAND),k=prism(W2),y0=W2.ens[k].y;W2.ens[k].wrap=240;run(W2,30,I());
  ok(!CR.beamSeg(W2,R,W2.ens[k])&&W2.ens[k].y>y0+10&&!W2.cr.rx['30,8'],'wrapped, it sinks and its beam is cut');
  run(W2,330,I());ok(W2.ens[k].wrap===0&&W2.ens[k].ret===0&&Math.abs(W2.ens[k].y-y0)<1e-9&&CR.beamSeg(W2,R,W2.ens[k]),'it unwraps, floats back to its line and the beam returns');
  /* pulse */
  const pz={...S.ens[i],per:60,t:0};ok(CR.beamOn({...pz,t:10})&&!CR.beamOn({...pz,t:40}),'ent beam: an on/off period on its own clock');
}
{ const R=ROOMS.kr,S=playState('kr',15*T,STAND,{board:1}),k=S.ens.findIndex(e=>e.k==='prism'&&e.aim==='u');S.p.dc=1;S.p.face=1;
  const b0=CR.beamSeg(S,R,S.ens[k]);ok(b0&&b0.x0===20*T+6&&b0.y1===T,'an up-aimed beam runs up its column to the ceiling');
  const hx=S.ens[k].hx,evs=run(S,70,f=>I({r:f<50?1:0,b:f===0,bp:f===0}));
  ok(evs.includes('dash')&&evs.includes('prism_shatter'),'a dash into it rams it (prism_shatter)');
  ok(S.ens[k].lens===0&&S.ens[k].hx===hx+6&&!CR.beamSeg(S,R,S.ens[k]),'the ram shoves it half a tile and shatters its lens: no beam');
  ok(!S.p.dead&&!evs.includes('die'),'and he does not die ramming it (grace)');
  E.enterRoom(S,'kr',{x:15*T,y:STAND});ok(S.ens[k].lens===1&&S.ens[k].hx===hx,'re-entering the room restores the lens');
  /* the vault rule: a lock opens only when every receiver of its id has latched */
  const V=playState('kr',3*T,STAND);V.latch['kr:R:30,4']=1;run(V,2,I());ok(E.solid(V,R,44,11),'one of two receivers latched: the lock stays shut');
  V.cr.rx={'34,4':29};const sw=V.ens.findIndex(e=>e.k==='prism'&&e.aim==='l');
  /* move the swinging drifter onto row 4, east of the first receiver, aimed at the second */
  V.ens[sw].hy=4*T-6+3;V.ens[sw].hx=32*T;V.ens[sw].aim='r';V.ens[sw].amp=0;V.ens[sw].ph=0;run(V,3,I());
  ok(V.latch['kr:R:34,4']&&V.latch['kr:D:v']&&!E.solid(V,R,44,11),'the last receiver of its id latches and the lock opens');
  /* drift: a drifter aimed right bobs up and down on its own phase */
  const D=playState('kr',30*T,STAND),e=D.ens[sw],ys=[];for(let f=0;f<240;f++){E.step(D,I(),[]);ys.push(e.y)}
  ok(Math.max(...ys)-Math.min(...ys)>40&&ys.every((y,j)=>Math.abs(y-(8*T+Math.sin(e.sp*(j+1))*24))<1e-6),'an aim-l drifter drifts up and down (amp 24)');
}

console.log('Undo against crystal things (rewound vs anchored)');
{ /* a ram's shattered lens comes back with a rewind */
  const S=playState('kr',15*T,STAND,{board:1,undo:1}),k=S.ens.findIndex(e=>e.k==='prism'&&e.aim==='u');S.p.dc=1;S.p.face=1;run(S,5,I());
  run(S,20,f=>I({r:1,b:f===0,bp:f===0}));const shat=S.ens[k].lens===0;run(S,12,f=>I({z:1,zp:f===0}));
  ok(shat&&S.ens[k].lens===1&&CR.beamSeg(S,ROOMS.kr,S.ens[k]),'Undo re-forms a shattered lens (S.ens is rewound)');
}
{ /* a latched receiver and its open lock are anchored; a ring part-filled is rewound */
  const S=playState('ky',3*T,STAND,{undo:1});run(S,40,I());run(S,30,f=>I({z:1,zp:f===0}));
  ok(S.latch['ky:R:30,8']&&S.latch['ky:D:a']&&!E.solid(S,ROOMS.ky,40,10),'a rewind never shuts a latched receiver or its lock (S.latch is anchored)');
  const U=playState('ky',3*T,STAND,{undo:1});run(U,20,I({r:1}));const n=U.cr.rx['30,8'];run(U,6,f=>I({z:1,zp:f===0}));
  ok(n===20&&U.cr.rx['30,8']===n-12&&!U.latch['ky:R:30,8'],`a filling ring rewinds with S.cr (${n} -> ${U.cr.rx['30,8']})`);
}
{ /* a rewound platform runs backward */
  const S=playState('kw',3*T,STAND,{undo:1}),pl=()=>S.ens.find(e=>e.k==='plat'&&e.hx===10*T),xs=[];
  for(let f=0;f<60;f++){E.step(S,I({r:1}),[]);xs.push(pl().x)}const back=[];
  for(let f=0;f<10;f++){E.step(S,I({z:1,zp:f===0}),[]);back.push(pl().x)}
  ok(back.every((x,j)=>x===xs[59-2*(j+1)]),`a rewound platform runs back along its path, two frames a step (${xs[59]} -> ${back[9]})`);
}
{ /* K8 claws lock: the beam stops at cracked rock; drilled, it reaches the hidden receiver */
  const S=playState('kx',3*T,STAND),R=ROOMS.kx,e=S.ens[prism(S)];
  const b0=CR.beamSeg(S,R,e);ok(b0.x1===20*T&&!b0.rx,'the beam stops at the cracked wall');
  S.drilled.push([20,8]);const b1=CR.beamSeg(S,R,e);ok(b1.x1===25*T&&b1.rx&&b1.rx[0]===25,'drilled, the beam reaches the receiver behind it');
  run(S,31,I());ok(S.latch['kx:D:c']&&!E.solid(S,R,30,11),'and its lock opens');
}

console.log('plates, gates and locks by id');
{ const R=ROOMS.kp,at=(x,it={})=>{const S=playState('kp',x*T-3,STAND,it);run(S,12,I());return S};
  const A=at(16);ok(A.cr.pd['16,11']&&A.cr.g.g===1&&!E.solid(A,R,24,5)&&E.solid(A,R,36,5)&&A.gate===0,'a plate opens only the gate with its id');
  const B=at(30);ok(B.plate===1&&B.gate===1&&!E.solid(B,R,36,5)&&E.solid(B,R,24,5),'a plate with no id opens only the gate with none (S.plate, S.gate, as in every other biome)');
  const e=run(A,8,I({r:1})).concat(run(A,2,I()));A.p.x=6*T;run(A,12,I());ok(E.solid(A,R,24,5)&&!A.latch['kp:G:g'],'let go, it shuts');
  A.p.x=16*T-3;run(A,12,I());A.p.x=24*T-3;const el=run(A,2,I());run(A,2,I());A.p.x=6*T;run(A,60,I());ok(el.includes('latch')&&A.latch['kp:G:g']===1&&!E.solid(A,R,24,5)&&!A.latch.kp,'walked through, it latches open for good, on its own (the other gate does not)');
  const C=at(4);const one=E.solid(C,R,20,5);C.p.x=12*T-3;run(C,12,I());ok(one&&E.solid(C,R,20,5)&&!C.latch['kp:D:x'],'a lock with two plates: one after the other does nothing');
  C.echo={on:1,log:[4*T-3,STAND,1],i:0,x:4*T-3,y:STAND,face:1,vy:0,rest:0};const ev=run(C,3,I());ok(ev.includes('lock_open')&&C.latch['kp:D:x']===1&&!E.solid(C,R,21,5),'his shadow on the one and himself on the other: it opens');
  C.p.x=30*T;C.echo.on=0;run(C,60,I());ok(!E.solid(C,R,20,5),'...for good');
  /* the whole trick with the real key: stand on one plate, Undo, walk to the other */
  const K=playState('kp',8*T,STAND,{undo:1});run(K,60,(i,S)=>I({l:S.p.x>4*T}));run(K,2,i=>I({z:1,zp:i===0}));run(K,120,I());const lit=CR.plateDown(K,R.plates[0])&&!CR.plateDown(K,R.plates[1]);run(K,120,(i,S)=>I({r:S.p.x<12*T-6}));
  ok(lit&&K.latch['kp:D:x']===1,'played through: walk onto the first, Undo, walk to the second, and it is open');
}
{ const S=playState('kh',11*T,STAND);run(S,300,I());const held=S.p.ground&&!Object.keys(S.cr.q||{}).length;S.chase={id:'crystals',on:1,y:-1e9,t:0,w:0};const ev=run(S,60,I());
  ok(held&&ev.includes('shard_fall')&&!S.p.ground,'a shard with hold 1 bears him for good, until a chase runs: then it cracks and falls');
}

console.log('determinism and the clock rule (no S.t)');
{ const script=f=>I({r:f%200<120?1:0,l:f%200>=150?1:0,j:f%97===5?1:0,jp:f%97===5?1:0});
  const go=(t0,id)=>{const S=playState(id,4*T,STAND);S.t=t0;run(S,400,script);return JSON.stringify({cr:S.cr,ens:S.ens,echo:S.echo,p:S.p})};
  for(const id of ['kq','kw','ky','kr','kp'])ok(go(0,id)===go(0,id)&&go(0,id)===go(123457,id),`${id}: the same input gives the same state, whatever S.t is`);
  const src=readFileSync(new URL('../game/crystals.js',import.meta.url),'utf8')+readFileSync(new URL('../game/echo.js',import.meta.url),'utf8');
  ok(!/Math\.random|Date\.|performance\.now|S\.t\b/.test(src.replace(/\/\*[\s\S]*?\*\//g,'')),'crystals.js and echo.js use no Math.random, no wall clock and no S.t');
  const S=playState('kp',4*T,STAND,{undo:1});run(S,200,f=>I({r:f<150?1:0}));run(S,9,f=>I({z:1,zp:f===0}));run(S,30,I());ok(S.echo.on&&JSON.stringify(snapshot(S).echo)===JSON.stringify(S.echo)&&JSON.stringify(snapshot(S).cr)===JSON.stringify(S.cr),'S.cr and S.echo are plain JSON');
}

console.log('the Undo lesson in K2');
{ /* however he comes at the item (it hangs just past the plate, under a ceiling he cannot jump over), the lesson plays, nothing
     can hurt him, and it leaves his shadow on the plate with the gate open */
  const R=ROOMS.k2,it=R.items[0],pl=R.plates.find(p=>p.id===''),end=S=>{for(let k=0;k<1000&&S.undo.demo;k++)E.step(S,I({l:1,z:k%5===0,j:k%9<3}),[]);return S.echo.on&&S.echo.rest&&S.gate===1&&!S.p.dead&&S.p.x>pl.tx*T+T};
  let n=0,good=0,sh=1e9;const bad=[];
  for(const x of [29,33,37])for(const a of [0,3,6,9,12,16,20,30])for(const b of [-1,0,5,10,18,26]){const S=playState('k2',x*T-3,(x===29?16:17)*T-PH-(x===33?1:0),{root:1,board:1,claws:1,forged:1});S.p.root=1;S.p.dc=1;if(x===33)S.p.vy=-4.6;
    for(let i=0;i<400&&!S.items.undo&&S.room==='k2';i++){const far=S.p.x>30*T;E.step(S,I({l:i>=a||far,j:(far&&i%40<20)||(b>=0&&i%30>=b),jp:(far&&i%40<2&&i%2===0)||(b>=0&&i%30===b),b:b>0&&i%34===b,bp:b>0&&i%34===b}),[])}
    if(!S.items.undo)continue;n++;if(end(S)){good++;sh=Math.min(sh,S.p.x-pl.tx*T)}else bad.push([x,a,b].join())}
  ok(n>=25&&good===n,`${good} of ${n} ways in (walking, jumping, dashing, up out of the hole): the lesson ends with him ${(sh/T).toFixed(1)} tiles or more back and his shadow holding the gate open${bad.length?' (not: '+bad.slice(0,6).join(' ')+')':''}`);
}

/* old saves: every torch the K rooms had before they were rebuilt (December 2026), and the new ones of K7 to K10, loaded the way mount() loads a save */
{ const ST=await import(G+'state.js'),OLD='k1 12 14,k2 37 17,k3 19 16,k4 7 7,k4 23 7,k4 38 17,k5 19 7,k5 11 15,k6 10 7,k6 24 7,k6 13 16,k6 37 17,k7 33 2,k7 13 21,k7 2 28,k8 10 8,k8 31 8,k8 37 16,k9 13 16,k10 25 16,k7 30 12,k7 33 4,k8 23 13,k9 17 7,k10 31 8'.split(',').map(t=>t.split(' '));
  const loadAt=(room,tx,ty,items,seen,latch={})=>{const o=newState();Object.assign(o,{lit:1,cp:{room,tx,ty},placed:[1,1,1,0],latch:{...latch}});Object.assign(o.items,{root:1,board:1,claws:1,forged:1,...items});for(const k of seen)o.seen[k]=1;
    const S=newState();ST.resume(S,JSON.parse(JSON.stringify(ST.persist(o))));S.cp=E.validCp(S.cp);E.enterRoom(S,S.cp.room,E.spot(S,ROOMS[S.cp.room],S.cp.tx,S.cp.ty));S.p.root=1;S.p.dc=1;return S};
  const K=['k1','k2','k3','k4','k5','k6','k7','k8','k9','k10'],bad=[];let n=0;
  for(const [r,x,y] of OLD)for(const undo of [0,1]){if(!undo&&K.indexOf(r)>3)continue;n++;const S=loadAt(r,+x,+y,{undo},K.slice(0,K.indexOf(r)+1)),ev=run(S,120,I());
    const R=ROOMS[S.room],p=S.p;let rock=0;for(const [a,b] of [[0,0],[PW-1,0],[0,PH-1],[PW-1,PH-1]])if(E.solid(S,R,Math.floor((p.x+a)/T),Math.floor((p.y+b)/T)))rock=1;
    const shaft=r==='k3'&&S.room==='k2'&&S.latch['k2']&&S.latch['k2:G:b'];   /* K3's torch hangs in the chase's shaft: he drops into K2's middle hall, both its gates open */
    if((S.room!==r&&!shaft)||p.dead||ev.includes('die')||rock||!p.ground)bad.push(`${r} ${x},${y}`)}
  ok(!bad.length,`old saves: from every torch the K rooms had, with Undo and (K1 to K4) without, he stands safe two seconds later (from K3's, in the shaft, down in K2 between two open gates) (${n} saves)${bad.length?' (not: '+bad.join('; ')+')':''}`);
  /* K7's trapdoor and K8's door stand open to whoever has been past them, and nobody is up there without Undo (K10's well needs it) */
  { const lk=(S,id)=>ROOMS[id].locks.every(l=>!E.solid(S,ROOMS[id],l.tx,l.ty)),up=K.slice(0,9),V=(()=>{const o=newState();Object.assign(o,{lit:1,cp:{room:'k7',tx:33,ty:2},placed:[1,1,1,0]});o.torches['k7:33,2']=1;for(const k of K.slice(0,7))o.seen[k]=1;const S=newState();ST.resume(S,JSON.parse(JSON.stringify(ST.persist(o))));S.cp=E.validCp(S.cp);E.enterRoom(S,'k7',E.spot(S,ROOMS.k7,S.cp.tx,S.cp.ty));return S})(),A=loadAt('k9',13,16,{undo:0},up),B=loadAt('k7',2,28,{undo:1},K.slice(0,7));
    ok(lk(A,'k7')&&lk(A,'k8')&&A.items.undo===1&&!lk(B,'k7')&&!lk(B,'k8'),'an old save from K9 has K7 and K8 open behind it, and Undo; one from K7 still has them to solve');
    E.enterRoom(A,'k7',{x:30*T,y:13*T-PH});ok(lk(A,'k7'),'...and K7 stays open to it when it comes back in');
    ok(lk(V,'k7')&&V.p.y<5*T,'an old save from the torch above K7\'s trapdoor finds it open, so he can go down again')}
  /* the old K2 let him leave the item behind: from K3 or K4 without Undo he walks back down to it */
  const S=loadAt('k4',7,7,{undo:0},['k2','k3','k4']);E.enterRoom(S,'k2',{x:6*T,y:17*T-PH});let f=0;for(;f<900&&!S.items.undo;f++)E.step(S,I({r:1,j:S.p.x>17*T&&S.p.x<21*T?1:0,jp:S.p.x>17*T&&S.p.ground&&S.p.x<21*T?1:0}),[]);
  const got=!!S.items.undo;let d=0;for(;d<1000&&S.undo.demo;d++)E.step(S,I(),[]);run(S,30,I());
  ok(got&&d<600&&!S.p.dead&&S.p.ground&&S.room==='k2',`an old save above K2 without Undo: K2's gates are open to him, he walks back to the item (${(f/60).toFixed(1)} s) and its lesson ends (${(d/60).toFixed(1)} s)`);
}

/* after Undo nothing he pressed before it happens: a dash pressed early (it waits for a landing) is dropped with it */
{ const it={root:1,board:1,claws:1,forged:1,undo:1};let n=0,bad=0;
  for(let gap=10;gap<40;gap+=2)for(let after=0;after<12;after+=2){const S=playState('k4',28*T,17*T-PH,it);S.p.root=1;S.p.dc=1;run(S,20,I());run(S,gap,i=>I({l:1,b:i===0,bp:i===0}));run(S,1,I({l:1,b:1,bp:1}));run(S,after,I({l:1}));
    const ev=run(S,1,I({z:1,zp:1}));for(let k=0;k<200&&S.undo.on;k++)ev.push(...E.step(S,I(),[]));if(!ev.includes('undo_end'))continue;n++;const x=S.p.x;if(run(S,60,I()).includes('dash')||Math.abs(S.p.x-x)>1)bad++}
  ok(n>50&&!bad,`hands off after Undo: he stays put (${n} dashes pressed early, ${bad} fired by themselves)`);
}
/* the shadow stays where it ends, even when the gate it ended in has shut on it */
{ const S=playState('k2',20*T,17*T-PH,{root:1,board:1,claws:1,forged:1,undo:1});S.latch.k2=1;run(S,20,I());const tap=()=>{E.step(S,I({z:1,zp:1}),[]);for(let k=0;k<200&&S.undo.on;k++)E.step(S,I(),[])};
  for(let k=0;k<300&&S.p.x>16*T-3;k++)E.step(S,I({l:1}),[]);run(S,20,I());tap();run(S,120,I());for(let k=0;k<400&&S.p.x>117;k++)E.step(S,I({l:1}),[]);run(S,20,I());const y=S.p.y,inGate=S.p.x<10*T&&!S.latch['k2:G:b'];tap();run(S,200,I());
  ok(inGate&&S.echo.on&&S.echo.rest&&Math.abs(S.echo.y-y)<1,'a shadow that ends in the gateway stays there when the gate shuts on it (it is not lifted out through the rock)');
}
/* the chase: a death sends the front back up and the rock it had deleted stands again; Undo never puts him down inside it */
{ let sd=5,ends=0,bad=0;const rnd=()=>{sd=(Math.imul(sd,1664525)+1013904223)>>>0;return sd/4294967296};
  for(let r=0;r<60;r++){const id=['k2','k4','k3'][r%3],R=ROOMS[id],t=R.torches[r%R.torches.length],S=playState(id,0,0,{root:1,board:1,claws:1,forged:1,undo:1});S.cp={room:id,tx:t.tx,ty:t.ty};Object.assign(S.p,E.spot(S,R,t.tx,t.ty),{root:1,dc:1});S.chase={id:'crystals',on:1,y:R.at[1]*T-60,t:0,w:0,x:0,m:1};
    let d=1,z=0;for(let f=0;f<1200;f++){if(rnd()<.02)d=rnd()<.6?1:-1;if(z>0)z--;else if(rnd()<.01)z=1+(rnd()*60|0);const jp=rnd()<.05,ev=E.step(S,I({l:d<0,r:d>0,j:rnd()<.7,jp,z:z>0}),[]);
      if(ev.includes('undo_end')){ends++;const q=S.p,Q=ROOMS[S.room];for(const [a,b] of [[0,0],[PW-.01,0],[0,PH-.01],[PW-.01,PH-.01],[0,PH/2],[PW-.01,PH/2]])if(E.solid(S,Q,Math.floor((q.x+a)/T),Math.floor((q.y+b)/T))){bad++;break}}}}
  ok(ends>100&&!bad,`the chase: ${ends} rewinds in wild play, ${bad} ended inside rock`);
}

console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails?1:0);
