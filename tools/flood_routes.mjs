// The bot's ways through the Flood, shared by test_flood.mjs and test_flood_chase.mjs. Each test has its own Bot (same walk,
// plan, go and, for the seats, perch), so this takes it: const {ROUTE,wayHome,overPool3,LANE7,GATE7}=floodRoutes(Bot)
import {ROOMS} from '../game/rooms/index.js';
import {T,PH,floors} from './roomdata.mjs';
export function floodRoutes(Bot){
const ft=S=>S.p.y+PH;
/* Undertow's lane west of its gate, and the gate's column */
const GATE7=Math.min(...ROOMS.b7.gates.map(g=>g.tx)),LANE7=floors('b7').find(f=>f.x0<=ROOMS.b7.plates[0].tx&&f.x1>=ROOMS.b7.plates[0].tx&&f.row===ROOMS.b7.plates[0].ty+1);
/* each room's route with the root and no board, from wherever he enters to the next room; perch: sit on the seat first */
const ROUTE={
  b1:(S,rec,perch)=>(!perch||Bot.go(S,rec,'r',S=>S.p.ground&&S.p.x>=33*T&&ft(S)<=13*T+.1,{any:false})&&Bot.perch(S,rec,36))&&Bot.go(S,rec,'r',S=>S.room==='b2'),
  b2:(S,rec)=>Bot.go(S,rec,'r',S=>S.room==='b3'),
  /* b3: the current carries him east to the island; the tunnel takes him back west over the pool to the ledge; up onto the roof, east, down the stair */
  b3:(S,rec)=>Bot.go(S,rec,'r',S=>S.room==='b3'&&S.p.ground&&S.p.x>=28*T&&ft(S)<=12*T+.1,{any:false})&&Bot.walk(S,rec,'',S=>S.p.ground&&!S.p.buf,60)&&Bot.walk(S,rec,'r',S=>S.p.x>=29.4*T,120)&&
    Bot.plan(S,rec,'l',S=>S.p.ground&&ft(S)<=9*T+.1&&S.p.x<28*T,{jumps:[4,6,8,10,12],max:200})&&Bot.go(S,rec,'l',S=>S.p.ground&&ft(S)<=9*T+.1&&S.p.x<=11.5*T,{ks:[-1],any:false,max:600})&&
    Bot.go(S,rec,'r',S=>S.p.ground&&ft(S)<=6*T+.1,{any:false,max:200})&&Bot.go(S,rec,'r',S=>S.room==='b4',{max:600}),
  b4:(S,rec)=>Bot.go(S,rec,'r',S=>S.room==='b5'),
  /* b5: the seat is at the tunnel mouth (13,7), past the block; from it he goes back up onto the block, then the slab */
  b5:(S,rec,perch)=>(!perch||Bot.go(S,rec,'r',S=>S.p.ground&&S.p.x>=11.5*T&&Math.abs(ft(S)-8*T)<.5,{any:false})&&Bot.walk(S,rec,'',S=>S.p.ground&&!S.p.buf,120)&&Bot.perch(S,rec,13)&&
    Bot.go(S,rec,'l',S=>S.p.ground&&ft(S)<=6*T+.1,{any:false,max:300}))&&Bot.go(S,rec,'r',S=>S.room==='b6'),
  b6:(S,rec)=>Bot.go(S,rec,'r',S=>S.p.x>16*T)&&Bot.go(S,rec,'r',S=>ft(S)>=11*T-.1,{ks:[-1],any:false})&&Bot.go(S,rec,'l',S=>S.p.x<=8*T+1,{ks:[-1],max:600})&&
    Bot.go(S,rec,'l',S=>S.p.ground&&ft(S)<=13*T+.1,{ks:[0],rs:[2,4,6,8,10],max:120,any:false})&&Bot.go(S,rec,'l',S=>S.room==='b7',{ks:[-1],max:300}),
  /* b7: the crab's gate bars the lane east, so he goes west along it into room1, which holds the first board, and comes back: a
     ram puts the crab in its shell, he pushes that onto the plate, hops over it and is through the gate while it lies there */
  b7:(S,rec)=>{const crab=S=>S.ens.find(e=>e.k==='crab'),pl=ROOMS.b7.plates[0],lane=(pl.ty+1)*T;
    return (S.items.board||Bot.go(S,rec,'',S=>S.p.ground,{ks:[-1],any:false})&&Bot.go(S,rec,'l',S=>S.room==='room1')&&Bot.go(S,rec,'l',S=>S.items.board===1)&&Bot.go(S,rec,'r',S=>S.room==='b7'))&&
      Bot.go(S,rec,'r',S=>S.room==='b7'&&S.p.ground&&ft(S)<=lane+.1&&S.p.x>=14*T,{any:false})&&
      Bot.plan(S,rec,'r',S=>crab(S).wrap>0&&crab(S).tz!==2,{waits:Array.from({length:40},(_,i)=>i*6),dashes:[1,6,12,20,30,40,50],holds:[999,6,12],any:true,max:160})&&
      Bot.walk(S,rec,'r',S=>S.gate>=.5,300)&&Bot.plan(S,rec,'r',S=>S.p.ground&&S.p.on<0&&S.p.x>crab(S).x+14,{jumps:[1],max:120})&&Bot.go(S,rec,'r',S=>S.room==='f1')},
};
/* Swim Steps, going home: with the root he jumps from the far bank over the clownfish's pool onto the wall's top */
const POOL3=(()=>{const g=ROOMS.b2.g,y=g.findIndex(r=>r.includes('~')),x=g[y].indexOf('~')-1;let t=y;while(g[t-1][x]==='#')t--;return {x,row:t}})();
const overPool3=(S,rec)=>Bot.plan(S,rec,'l',S=>S.p.ground&&ft(S)<=POOL3.row*T+.1&&S.p.x<(POOL3.x+1)*T,{jumps:Array.from({length:40},(_,i)=>i+1),roots:[8,12,16,20,24,28],max:200});
/* from Shallows (through Undertow's gate, latched open: the only way he can have come) back to the hub with the root, no board needed */
const wayHome=(S,rec)=>{return Bot.go(S,rec,'l',S=>S.room==='b7')&&Bot.go(S,rec,'l',S=>S.p.ground&&ft(S)<=LANE7.row*T+.1&&S.p.x<=LANE7.x1*T,{any:false})&&
    Bot.go(S,rec,'l',S=>S.p.x<=19*T-3,{ks:[-1],max:400})&&Bot.go(S,rec,'r',S=>S.room==='b6'&&S.p.ground,{ks:[0],rs:Array.from({length:30},(_,i)=>i+1),hs:[1,4,8,12,16,9999],max:150,any:false})&&
    Bot.go(S,rec,'r',S=>S.p.ground&&ft(S)<=13*T+.1,{any:false,max:200})&&Bot.go(S,rec,'r',S=>S.p.ground&&S.p.x>=19*T&&ft(S)<=14*T+.1,{any:false})&&Bot.go(S,rec,'r',S=>S.p.ground&&ft(S)<=11*T+.1,{any:false,max:200})&&
    Bot.go(S,rec,'l',S=>S.p.ground&&ft(S)<=7*T+.1,{any:false,max:200})&&Bot.go(S,rec,'l',S=>S.p.ground&&ft(S)<=4*T+.1,{any:false,max:200})&&['b5','b4','b3','b2','b1','hub'].every(n=>(n!=='b1'||overPool3(S,rec))&&Bot.go(S,rec,'l',S=>S.room===n,{max:1800}));};
return {ROUTE,wayHome,overPool3,LANE7,GATE7};
}
