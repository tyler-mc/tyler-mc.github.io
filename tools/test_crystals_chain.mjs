// The Crystals tower in one carried run: one state, from the hub floor with the three earlier fragments placed and set
// (placed and pieces [1,1,1,0]) and the four earlier items (root, board, claws, forged), bot-walked hub -> K1 -> ... -> K9
// K10, the fragment, and the delete chase back down to the hub, on the real step. Nothing is re-seeded at a room boundary: every seam is the engine's own transition.
// The stages are tools/crystals_reach.mjs (climbR1, k6Bot, k7Bot, k8trick, k9Seat, k10Bot, crystalsFrag); the ways through
// the rooms come from tools/explore.mjs, so they need no coordinates. Plain node, no deps: node tools/test_crystals_chain.mjs
const G=new URL('../game/',import.meta.url).href;
const {T,PIECES}=await import(G+'state.js');
const {ROOMS}=await import(G+'rooms/index.js');
const RK=await import('./crystals_reach.mjs'),SW=await import(G+'sweep.js');
const FS=await import('node:fs');
const RD=await import('./roomdata.mjs');
const {ft,PH}=RK;
let fails=0,passes=0;
const ok=(c,msg)=>{if(c){passes++;console.log('  ok  ',msg)}else{fails++;console.log('  FAIL',msg)}};
const note=msg=>console.log('  ..  ',msg);
const sec=n=>(n/60).toFixed(1),CK=PIECES.indexOf('crystals');
const ALL={root:1,board:1,claws:1,forged:1};
const t0=Date.now(),wall=()=>((Date.now()-t0)/1000).toFixed(0)+' s';
const pos=S=>`${S.room} ${(S.p.x/T).toFixed(1)},${(ft(S)/T).toFixed(1)}`;

const S=RK.playState('hub',32*T,192-PH,{...ALL});S.pieces=[1,1,1,0];
/* every frame played on S (both bots call REC.tick after each real step): frames per room, seams, deaths */
const per={},seams=[],deaths=[];let total=0,last=S.room;
RK.REC.tick=(St,ev)=>{if(St!==S)return;total++;per[St.room]=(per[St.room]||0)+1;if(ev.includes('die'))deaths.push(`${pos(St)} (${St.flash}) frame ${total}`);
  if(St.room!==last){seams.push(`${last}>${St.room}@${total}`);last=St.room}};

console.log('the climb: hub to K6 (R1\'s bot, climbR1)');
const C1=RK.climbR1(S,{len:()=>total});
ok(C1.ok1,'hub up through the hole in its ceiling into K1, K1 into K2');
ok(C1.ok2&&C1.demo&&C1.demo.holds,`K2: the Undo item, its demo, both gates, into K3 (Undo owned: ${!!S.items.undo})`);
ok(C1.ok3,'K3: the platforms into K4');
ok(C1.ok4,'K4: both plates at once with his shadow, the lock, up into K5');
ok(C1.ok5&&S.room==='k6'&&S.p.ground,`K5: the seat, up into K6 (standing in ${pos(S)})`);

console.log('the join: R2\'s bots from where R1\'s climb left him in K6');
const B=RK.Bot(S);
/* DUMP=path: on a stop, the carried state is written there (a repro: JSON.parse it and go on with the legs) */
const step=(name,fn)=>{if(!B.ok)return false;const before=process.env.DUMP?JSON.stringify(S):null;const r=fn();if(!B.ok||r===false){note(`stopped at ${name}: ${B.log.join('; ')||'its check failed'} (${pos(S)}, frame ${total})`);
  if(before){const fs=require_fs();fs.writeFileSync(process.env.DUMP,before);note(`the state before ${name} written to ${process.env.DUMP}`)}return false}return true};
function require_fs(){return FS}
const go6=C1.ok5&&step('k6',()=>RK.k6Bot(B));
ok(go6&&S.room==='k7',`K6: its exit lock lit, up into K7 (${pos(S)})`);
let tr7=null;const go7=go6&&step('k7',()=>{const r=RK.k7Bot(B);tr7=r.tr;return r.tr.latched&&r.tr.gone&&r.tr.steps>0&&r.tr.whole});
ok(go7&&S.room==='k8',`K7: into the chamber, the glass step breaks and the trapdoor opens, one press of Undo (${tr7?tr7.steps:'-'} frames) mends the step, up into K8 (${pos(S)})`);
let go8=go7&&step('k8 plate',()=>{const r=RK.k8trick(B);return r.open&&r.steps>0});
ok(go8,`K8: onto the plate, Undo, his shadow holds it and the beam goes through it to the ring: the vault door is open (${pos(S)})`);
go8=go8&&step('k8 out',()=>RK.k8Out(B));
ok(go8&&S.room==='k9',`K8: out through the vault door into K9 (${pos(S)})`);
let sat9=false;const go9=go8&&step('k9 seat',()=>{sat9=RK.k9Seat(B);return B.ok});
ok(go9&&sat9,`K9: the seat (the hush) (${pos(S)})`);
const go10=go9&&step('k10',()=>RK.k10Bot(B).steps>0);
ok(go10&&S.latch.k10,`K10: through the glass lid onto the plate, Undo out of the well, over the mended lid and through the gate his shadow holds (${pos(S)})`);
const FR=RD.pieceAt('crystals')[0],goF=go10&&step('fragment',()=>RK.crystalsFrag(B,CK));
ok(goF&&S.pieces[CK]===1&&S.room===FR.id,`${FR.id}: down K10's hatch into the cell with the Crystals fragment, and lifts it (${pos(S)})`);
/* the delete chase, on the same state, down to the hub floor. Quickest ways down (explore, fast); the front must be seen on the way */
const NEXTR={k9:'k8',k8:'k7',k7:'k6',k6:'k5',k5:'k4',k4:'k3',k3:'k2',k2:'k1',k1:'hub'};let goC=goF&&!!(S.chase&&S.chase.on),low=1e9,lead=1e9,seen=0,run=0;const c0=total;
const tick0=RK.REC.tick;RK.REC.tick=(St,ev)=>{tick0(St,ev);if(St!==S||!S.chase||!S.chase.on)return;run++;const y=ROOMS[S.room].at[1]*T,f=S.chase.y-y;low=Math.min(low,S.p.y+PH-f);if(S.chase.t>0)lead=Math.min(lead,SW.leadOf(S));if(f>S.cam.y&&S.chase.t>0)seen++};
while(goC&&S.room!=='hub'){const id=S.room,nx=NEXTR[id];goC=step('chase '+id,()=>{B.find('down to '+nx,S=>S.room===nx,{stay:[id,nx],iters:9000,fast:1});return B.ok&&S.room===nx})}
goC=goC&&step('chase end',()=>{B.find('the hub floor',S=>S.room==='hub'&&!(S.chase&&S.chase.on),{stay:['hub'],iters:9000,fast:1});return B.ok});
ok(goC&&S.room==='hub'&&S.pieces[CK]===1,`the delete chase on the same state: from the cell down to the hub floor in ${sec(total-c0)} s, alive, the fragment his (${pos(S)})`);
ok(goC&&seen>run*.2&&lead>=60,`the front was on screen for ${(100*seen/Math.max(1,run)).toFixed(0)}% of it (a fifth or more), and wherever he was he could have stood still for ${(lead/60).toFixed(1)} s (1 or more; ${low.toFixed(0)} px at the nearest)`);
RK.REC.tick=null;

console.log('the run');
ok(!deaths.length,`no death on the way${deaths.length?': '+deaths.join('; '):''}`);
const ROUTE=['hub','k1','k2','k3','k4','k5','k6','k7','k8','k9','k10'];
/* the rooms in the order he first entered them (a jump back across a seam, as at the plug or K3/K4, is the engine's own too) */
const first=[ROUTE[0]];for(const sm of seams){const id=sm.split('>')[1].split('@')[0];if(!first.includes(id))first.push(id)}
ok(first.filter(id=>ROUTE.includes(id)).join(',')===ROUTE.join(','),`one carried state, every seam the engine's own (no re-seeding), rooms first entered in tower order: ${seams.join(' ')}`);
note(`bot time per room: ${ROUTE.filter(id=>per[id]).map(id=>`${id} ${sec(per[id])} s`).join(', ')}; total ${sec(total)} s [${wall()} wall]`);
console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails?1:0);
