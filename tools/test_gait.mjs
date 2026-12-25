#!/usr/bin/env node
/* Tests for game/gait.js: which movement frame shows, driven by the real engine step. No browser. Run: node tools/test_gait.mjs */
import assert from 'node:assert/strict';
import {ROOMS} from '../game/rooms/index.js';
import * as E from '../game/engine.js';
import {newState} from '../game/state.js';
import {createRenderer} from '../game/render.js';
import {MOVE_NAMES} from '../game/moveart.js';
let pass=0,fail=0;const test=(n,f)=>{try{f();pass++;console.log('ok   '+n)}catch(e){fail++;console.log('FAIL '+n+'\n     '+(e&&e.message||e))}};
const I=(o={})=>({l:0,r:0,u:0,d:0,j:0,jp:0,b:0,bp:0,drag:null,any:0,...o});
const name=l=>l.pose?/^move:/.test(l.pose)?MOVE_NAMES[+l.pose.slice(5)]:l.pose:'';
/* the hub floor, no enemies, standing still */
const rig=(reduce=false)=>{const S=newState(),f=ROOMS.hub.start;Object.assign(S,{lit:1,litT:60,mode:'play',room:'hub'});S.ens=[];S.p.x=f.tx*12-3;S.p.y=(f.ty+1)*12-24;S.p.ground=1;
  const rend=createRenderer({getContext:()=>({})},{reduce}),go=(k,inp=I())=>{const L=[];for(let i=0;i<k;i++){const fz=S.hit>0,ev=E.step(S,inp,[]),b=JSON.stringify(S);rend.step(S,ev,fz);const l=rend.look(S);assert.equal(JSON.stringify(S),b,'the renderer wrote to S');L.push({...l,n:name(l),y:S.p.y,vy:S.p.vy,ev})}return L};
  go(30);return {S,go}};

test('run: a push-off first, then all eight looks in order; the brake when he lets go',()=>{
  const {go}=rig(),A=go(70,I({r:1})),B=go(30);
  assert.match(A[0].n,/^go/,'the push-off shows on the very step he starts');
  const seq=A.slice(10).map(l=>l.n).filter((n,i,a)=>n!==a[i-1]);assert.equal(new Set(seq).size,8);
  seq.forEach((n,i)=>{if(i)assert.equal(+n.slice(3),(+seq[i-1].slice(3)+1)%8)});
  assert.ok(B.slice(0,4).some(l=>l.n==='stop0'));assert.equal(B[29].n,'');
});
test('turning at speed: the skid pose holds at least 6 steps, faces the new way, then he pushes off',()=>{
  const {go}=rig();go(30,I({r:1}));const L=go(30,I({l:1})),s=L.filter(l=>/^skid/.test(l.n));
  assert.ok(s.length>=6,s.length+' steps');assert.ok(s.every(l=>l.flip===1));assert.ok(L.some(l=>/^go/.test(l.n)));
});
test('a jump leaves on the press step, and rise, top, fall and landing are different drawings in that order',()=>{
  const {S,go}=rig(),y=S.p.y,L=[...go(1,I({j:1,jp:1})),...go(60,I({j:1}))];
  assert.ok(L[0].y<y-3,'no input delay');assert.equal(L[0].n,'spring');
  const seq=L.map(l=>l.n).filter((n,i,a)=>n!==a[i-1]),at=n=>seq.indexOf(n);
  for(const [a,b] of [['spring','leap'],['leap','rise0'],['rise0','apex0'],['apex0','fall0'],['fall0','splat'],['splat','crouch'],['crouch','rebound']])assert.ok(at(a)>=0&&at(b)>at(a),`${a} before ${b}: ${seq}`);
});
test('idle is never still: he breathes within a second and does four different small things in ten',()=>{
  const {go}=rig(),L=go(600);assert.ok(new Set(L.slice(0,60).map(l=>l.lv)).size>=3);
  for(const n of ['back0','tap1','reach'])assert.ok(L.some(l=>l.n===n),n);assert.ok(L.some(l=>l.face==='huh'&&/^u/.test(l.lf)),'blows his leaf up');
});
test('a chase frightens him: running, standing and in the air, looking at the danger some of the time',()=>{
  const {S,go}=rig(),f=ROOMS.r5.pedestals[0];S.room='r5';S.p.x=f.tx*12-20;S.p.y=(f.ty+1)*12-24;S.pieces[0]=0;for(let i=0;i<60&&!S.chase;i++)go(1,I({r:1}));assert.ok(S.chase);
  const A=go(100,I({r:1})),B=go(40,I()).slice(-1)[0];
  assert.ok(A.filter(l=>/^flee/.test(l.n)).length>50&&!A.some(l=>/^run\d/.test(l.n)),A.map(l=>l.n).join());assert.ok(A.every(l=>/^(fret|flee)[LR]$/.test(l.face)));assert.equal(new Set(A.map(l=>l.dir&&l.face.slice(-1))).size,2);assert.equal(B.n,'cower');
});
test('reduced motion: no skid, no fidgets, no leaf spring, one still per state',()=>{
  const {go}=rig(true),L=[...go(30,I({r:1})),...go(30,I({l:1})),...go(300)];assert.ok(L.every(l=>!l.n&&!l.lf&&/^(rest|breath)$/.test(l.lv)),[...new Set(L.map(l=>l.n+l.lf+l.lv))].join());
});
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
