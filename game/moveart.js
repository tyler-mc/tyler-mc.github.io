/* Movement art for the Wake Up player: run, skid, stop, jump, fall, land, idle fidgets, cower, hit. Data and small builders only, no DOM; game/gait.js picks the frame.
   It registers with the shared atlas at import (ANIMS.move, SWAY, a few FACES), so the desktop buddy (os.js, mascot/atlas.classic.js) never loads or draws any of it.
   Lint: node tools/lint_anim_move.mjs.

   A frame is an atlas pose frame (mascot/atlas.js): the BODY level's own silhouette, bent (lean px at the head, 0 at the base) and lifted, with the outline and the
   three tones redrawn by the rules read off BODY.rest; plus `feet`, which here holds the hands too: [x,y,rows,back]. Everything faces right. The NEAR leg and arm
   (the viewer's side) pass in front of the body, the FAR ones behind it and a tone darker, so two shoes and two hands always read as a pair with depth.
   Coordinates are the 40x64 cell: centre 20, soles on row 59. Shoes are placed by their centre x and sole row, hands by their centre. */
import {ANIMS,SWAY} from '../mascot/atlas.js';
import {BODY} from '../mascot/body.js';
import {FEET} from '../mascot/feet.js';
import {FACES} from '../mascot/faces.js';

export const TURN=2;   /* px the face slides toward the way he faces in these frames (look.turn) */

/* ---------- body ---------- */
/* o: lean (px the head moves forward), dy (px the whole body moves, + is down), pow (how high up the bend starts), wide (px added to each side) */
export function bend(level,{lean=0,dy=0,pow=1.25}={}){
  const B=BODY[level],rows=B.v[0],h=rows.length,L=[],R=[];
  rows.forEach((r,y)=>{const s=Math.round(lean*((h-1-y)/(h-1))**pow);L.push(B.x0+r.search(/[^.]/)+s);R.push(B.x0+r.length-1-[...r].reverse().findIndex(c=>c!=='.')+s)});
  /* the bend may push one row out into a point: the widest part of each side is at least 5 rows long */
  const cl=[...L].sort((a,b)=>a-b)[4],cr=[...R].sort((a,b)=>b-a)[4];for(let y=0;y<h;y++){L[y]=Math.max(L[y],cl);R[y]=Math.min(R[y],cr)}
  /* and each side widens down to there, stays, then narrows: a leaning tip never hangs over its own neck */
  for(const [A,m,g] of [[L,cl,Math.min],[R,cr,Math.max]]){const p=A.indexOf(m),q=A.lastIndexOf(m);for(let y=1;y<p;y++)A[y]=g(A[y],A[y-1]);for(let y=h-2;y>q;y--)A[y]=g(A[y],A[y+1]);A.fill(m,p,q+1)}
  const x0=Math.min(...L),w=Math.max(...R)-x0+1,sil=(x,y)=>y>=0&&y<h&&x>=L[y]&&x<=R[y],ink=(x,y)=>sil(x,y)&&!(sil(x-1,y)&&sil(x+1,y)&&sil(x,y-1)&&sil(x,y+1));
  const mid=L.indexOf(Math.min(...L)),v=[];
  for(let y=0;y<h;y++){let row='';
    let a=L[y];while(ink(a,y)&&a<R[y])a++;   /* first and last fill px of the row */
    let b=R[y];while(ink(b,y)&&b>L[y])b--;
    const e=h-1-y;
    for(let x=x0;x<x0+w;x++){
      if(!sil(x,y)){row+='.';continue}
      if(ink(x,y)){row+='k';continue}
      const lo=e<=2||(e===3&&(x-a<3||b-x<3))||(e===4&&(x-a<2||b-x<2))||(e<=6&&(x===a||b-x<1));
      const hi=y>2&&y<=Math.max(5,mid)&&x>=a+(y>3?1:0)&&x<a+(y>3?1:0)+(y<6?2:1);
      row+=lo||x===b&&b-a>3?'R':hi?'p':'r'}
    v.push(row)}
  /* a lone highlight or shade pixel is noise */
  const C=(x,y)=>v[y]?v[y][x]:'.';for(let y=0;y<h;y++)v[y]=[...v[y]].map((c,x)=>{if(c!=='p'&&c!=='R')return c;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++)if((i||j)&&C(x+i,y+j)===c)return c;return 'r'}).join('');
  /* the face goes with the lean, but its eyes (3/4 turned TURN px) stay inside the outline */
  const top=Math.round(lean),ey=B.cy-6-B.y0,edge=Math.min(...R.slice(ey+1,ey+7)),fcx=Math.min(20+Math.round(lean*((h-1-(B.cy-3-B.y0))/(h-1))**pow),edge-8-TURN);
  return {x0,y0:B.y0+dy,v:[v],cy:B.cy+dy,fcx,tip:[B.tip[0]+top,B.tip[1]+dy],ctr:[B.ctr[0]+Math.round(lean/2),B.ctr[1]+dy],arms:[false,false]};
}

/* ---------- shoes and hands ---------- */
const mir=rows=>rows.map(r=>[...r].reverse().join(''));
const SHOE={flat:FEET.walkA.feet[0][2],heel:FEET.walkA.feet[1][2],swing:FEET.walkB.feet[1][2],toe:FEET.toeUp.feet[1][2],kick:FEET.kick.feet[0][2],hang:FEET.dangle.feet[1][2],tuck:FEET.tuck.feet[1][2],splay:FEET.splay.feet[1][2]};
const dim=rows=>rows.map(r=>r.replace(/[uU]/g,c=>c==='u'?'U':'v'));   /* the far shoe: one tone down */
/* near / far shoe, l: toe to the left */
const shoe=(k,cx,sole,far,l)=>{let r=SHOE[k];if(l)r=mir(r);if(far)r=dim(r);return [Math.round(cx-r[0].length/2),sole-r.length+1,r,!!far]};
const N=(k,cx,sole,l)=>shoe(k,cx,sole,0,l),F=(k,cx,sole,l)=>shoe(k,cx,sole,1,l);
const under=f=>[f[0],f[1],f[2],true];   /* a near shoe that stands under the body, not over it */
const HAND=["..kkkk..",".kpprrk.","kpprrrrk","kprrrrrk","krrrrrRk","krrrrRRk",".krRRRk.","..kkkk.."];
const HANDF=["..kkkk..",".krrrrk.","krrrrrRk","krrrrRRk","krrrRRRk","kRRRRRRk",".kRRRRk.","..kkkk.."];
const H=(cx,cy)=>[cx-4,cy-4,HAND,false],G=(cx,cy)=>[cx-4,cy-4,HANDF,true];
const B=(cx,cy)=>[cx-4,cy-4,HAND,'grow'];   /* a hand held out from the side: it grows out of the body with no line between them, like the resting hands (mascot/arms.js) */
/* a side or far hand slides in toward the body until it holds on to it: he has no arms, so a hand with a gap reads as a ball beside him */
const put=(b,...parts)=>{const at=(x,y)=>(b.v[0][y-b.y0]||'')[x-b.x0]||'.';
  return {...b,feet:parts.map(([x,y,rows,how])=>{
    if(rows!==HAND&&rows!==HANDF||how===false)return [x,y,rows,how];
    const hold=()=>{let n=0;rows.forEach((r,j)=>{for(let i=0;i<8;i++)if(r[i]!=='.'&&at(x+i,y+j)!=='.')n++});return n};
    for(let i=0,d=x+4<b.ctr[0]?1:-1;i<14&&hold()<8;i++)x+=d;
    return how==='grow'?[x,y,rows.map((r,j)=>[...r].map((c,i)=>{const o=at(x+i,y+j);return o==='.'||(o==='k'&&c!=='k')?c:'.'}).join('')),false]:[x,y,rows,true]})}};

/* ---------- frames ---------- */
/* RUN: 8 looks a stride, 6 px of ground each (FEEL.STRIDE): contact, down, passing, up for each leg. The planted shoe moves back exactly 6 px a look, so it never
   slides. leg(k) is one leg's whole cycle; the far leg runs it four looks later, and each arm swings against its own leg. */
const LEG=[['toe',31,59],['flat',25,59],['flat',19,59],['heel',13,59],['heel',7,57],['kick',7,54],['swing',17,56],['toe',28,57]];
const ARM=[[7,46],[9,50],[15,52],[27,51],[34,45],[31,49],[21,52],[10,50]];
const TRUNK=[['rest',4,-2],['S1',4,-1],['rest',4,-2],['T1',5,-3]];
const run=arm=>LEG.map((_,k)=>{const [lv,lean,dy]=TRUNK[k&3],n=LEG[k],f=LEG[(k+4)&7],b=bend(lv,{lean,dy}),lift=dy+(k&3?0:1);
  const near=N(...n);if(k<4&&k!==3)near[3]=true;
  return put(b,F(...f),near,...arm(k,lift))});
const RUN=run((k,l)=>{const a=ARM[k],c=ARM[(k+4)&7],back=k===0||k===4;return [G(c[0],c[1]+l),back?B(a[0]+(k?1:0),a[1]+l):H(a[0],a[1]+l)]});
/* FLEE: the same legs under two hands that beat the air, one high while the other is low (both up at once would sit on his head like ears) */
const BEAT=[36,40,46,49,46,41,37,35];
const FLEE=run((k,l)=>[G(37,BEAT[(k+4)&7]+l),B(3,BEAT[k]+l)]);

const f={};
RUN.forEach((x,i)=>f['run'+i]=x);FLEE.forEach((x,i)=>f['flee'+i]=x);
/* first push off the back foot, two frames */
f.go0=put(bend('S1',{lean:5}),F('flat',26,59),N('heel',9,59),G(33,47),B(4,48));
f.go1=put(bend('rest',{lean:6,dy:-1}),F('toe',29,58),N('heel',6,59),G(35,43),B(4,47));
/* skid: he already faces the new way (right) while he still slides left. Heels dug in toward the slide, head pulling away from it, hands left behind */
f.skid0=put(bend('S1',{lean:5}),F('toe',15,59,1),under(N('toe',6,59,1)),G(4,42),B(4,50));
f.skid1=put(bend('rest',{lean:7,pow:1.1}),F('toe',14,59,1),under(N('toe',6,59,1)),G(8,41),B(5,50));
/* stop: leaning back off the front heel, then a small settle */
f.stop0=put(bend('rest',{lean:-3}),F('flat',15,59),N('toe',30,59),G(34,42),B(6,42));
f.stop1=put(bend('S1',{lean:-2}),F('flat',13,59),under(N('flat',28,59)),G(35,47),B(5,49));
/* jump. spring: the push, soles still on the ground the box has already left */
f.spring=put(bend('S2',{lean:2,dy:2}),F('flat',27,63),under(N('flat',12,63)),G(34,52),B(5,52));
f.leap=put(bend('T3',{lean:3,dy:0}),F('hang',25,62),under(N('heel',11,62)),G(33,34),B(7,50));
f.rise0=put(bend('T2',{lean:3,dy:-1}),F('heel',9,61),N('toe',29,56),B(35,33),G(6,49));
f.rise1=put(bend('T1',{lean:2,dy:-1}),F('heel',10,60),N('toe',29,57),B(36,37),G(4,47));
f.apex0=put(bend('rest',{lean:1,dy:-2}),F('tuck',11,58,1),under(N('tuck',29,58)),B(37,42),B(3,43));
f.apex1=put(bend('rest',{lean:1,dy:-1}),F('tuck',11,59,1),under(N('swing',30,59)),B(37,40),B(3,42));
f.fall0=put(bend('T1',{lean:0,dy:-1}),F('hang',11,60,1),under(N('swing',30,60)),B(37,38),B(3,42));
f.fall1=put(bend('T2',{lean:-1,dy:-1}),F('hang',11,61,1),under(N('hang',29,60)),B(37,37),B(3,43));
f.fall2=put(bend('T2',{lean:-1,dy:-1}),F('hang',11,60,1),under(N('hang',29,61)),B(37,42),B(3,38));
/* a long fall: he runs on nothing and beats the air */
f.flail0=put(bend('T1',{lean:2,dy:-1}),F('kick',7,60),N('toe',31,59),B(37,36),B(3,47));
f.flail1=put(bend('T1',{lean:0,dy:-1}),F('hang',11,62),N('hang',27,60),B(36,40),B(4,36));
f.flail2=put(bend('T1',{lean:-2,dy:-1}),F('toe',30,58),N('kick',8,61),B(37,47),B(3,36));
f.flail3=put(bend('T1',{lean:0,dy:-1}),F('hang',28,62),N('hang',12,60),B(36,37),B(4,41));
/* landing: flat, hands slapped on the floor; then up past rest and back */
f.splat=put(bend('S3',{}),F('splay',7,59,1),under(N('splay',33,59)),B(36,54),B(4,54));
f.crouch=put(bend('S2',{}),F('splay',8,59,1),under(N('splay',32,59)),B(35,53),B(5,53));
f.runland=put(bend('S2',{lean:4}),F('flat',30,59),under(N('heel',10,59)),G(35,50),B(5,50));
f.rebound=put(bend('T1',{}),F('flat',11,59,1),under(N('flat',29,59)),B(34,45),B(6,45));
/* idle fidgets */
f.tap0=put(bend('rest',{lean:-1}),F('flat',11,59,1),under(N('flat',30,59)),B(33,50),B(7,50));
f.tap1=put(bend('rest',{lean:-1}),F('flat',11,59,1),under(N('toe',30,59)),B(33,50),B(7,50));
f.back0=put(bend('breath',{lean:-2}),F('flat',10,59,1),under(N('flat',29,59)),B(32,51),B(5,49));
f.reach=put(bend('T2',{}),F('flat',12,59,1),under(N('flat',28,59)),B(36,35),B(4,46));
f.reach2=put(bend('T1',{lean:1}),F('flat',12,59,1),under(N('flat',28,59)),B(37,39),B(4,46));
/* fear, standing: small, both hands at the mouth */
f.cower=put(bend('S1',{lean:-2}),F('flat',14,59),under(N('flat',26,59)),H(14,53),H(26,53));
/* hit: thrown open */
f.hit=put(bend('T1',{lean:-4,dy:-2}),F('toe',31,57),N('kick',8,58),B(37,42),B(2,37));
f.pop=put(bend('S3',{}),F('flat',13,59,1),under(N('flat',27,59)),B(34,53),B(6,53));
/* swimming: a slow kick */
f.swim0=put(bend('rest',{lean:3,dy:-1}),F('kick',7,59),N('hang',25,62),B(35,44),G(4,48));
f.swim1=put(bend('T1',{lean:4,dy:-1}),F('hang',22,62),N('kick',8,60),H(30,50),G(5,42));

export const MOVE_NAMES=Object.keys(f);
export const ANIM_MOVE={frames:MOVE_NAMES.map(n=>({name:n,...f[n]}))};
const IDX=Object.fromEntries(MOVE_NAMES.map((n,i)=>[n,'move:'+i]));
export const poseOf=n=>IDX[n];

/* ---------- the leaf ---------- */
/* SWAY[name] = [stage 0, stage 1]: {stem:[[dx,dy],..] from the head tip (the last one is its top), ox,oy,rows}. The leaf is a small flag: it streams back (b1, b2, b3), whips
   forward (f1), is pressed down over the head as he shoots up (d1) and stands up as he drops (u1, u2). Neutral is the atlas's own leaf. */
export const LEAVES={
  b1:[{stem:[[2,-1],[2,-2],[1,-3]],ox:-4,oy:-8,rows:["..hhh.",".hTTTh","hTTnnh","hTh.hn",".h...."]},
      {stem:[[2,-1],[2,-2],[1,-3]],ox:-6,oy:-9,rows:["..hhhh..",".hTTTTh.","hTTTTTTh","hTTnnnTh","hTh..hnn",".h......"]}],
  b2:[{stem:[[2,-1],[1,-2],[0,-3]],ox:-6,oy:-5,rows:["..hhhh.","hhTTTTn","hTnnnhh",".hhh..."]},
      {stem:[[2,-1],[1,-2],[0,-3]],ox:-9,oy:-6,rows:["...hhhhh..",".hhTTTTTh.","hTTTTTTTTn",".hhnnnnnh.","...hhhhh.."]}],
  b3:[{stem:[[2,-1],[1,-2],[0,-3]],ox:-6,oy:-5,rows:["...hhh.",".hhTTTn","hTTnnhh","hTnh...",".hh...."]},
      {stem:[[2,-1],[1,-2],[0,-3]],ox:-9,oy:-8,rows:[".hh.......","hTTh......","hTTThhhh..",".hTTTTTTh.","..hnTTTTTn","...hnnnnh.","....hhhh.."]}],
  f1:[{stem:[[2,-1],[3,-2],[4,-2]],ox:4,oy:-4,rows:[".hhhh..","hTTTTh.","nnnnTTh",".hhhhTh",".....h."]},
      {stem:[[2,-1],[3,-2],[4,-2]],ox:3,oy:-5,rows:["..hhhhh...",".hTTTTThh.","nTTTTTTTTh",".hnnnnTTTh","..hhhhhTh.",".......h.."]}],
  d1:[{stem:[[1,-1],[0,-1]],ox:-6,oy:-2,rows:["...hhh.",".hhTTTn","hTTnnhh","hTnh...",".hh...."]},
      {stem:[[1,-1],[0,-1]],ox:-8,oy:-3,rows:["....hhhh..","..hhTTTTh.",".hTTTTTTTn","hTTTnnnnh.","hTTnhhhh..","hTnh......",".hh......."]}],
  u1:[{stem:[[2,-1],[2,-2],[2,-3]],ox:0,oy:-9,rows:[".hh..",".hTh.","hTTh.","hTnh.",".hnh.","..n.."]},
      {stem:[[2,-1],[2,-2],[2,-3]],ox:-1,oy:-12,rows:["..h....",".hTh...",".hTTh..","hTTTTh.","hTTnTh.","hTTnTh.",".hTnTh.","..hnh..","...n..."]}],
  u2:[{stem:[[2,-1],[2,-2],[2,-3]],ox:1,oy:-9,rows:["..hh.","..hTh",".hTTh",".hnTh",".hnh.",".n..."]},
      {stem:[[2,-1],[2,-2],[2,-3]],ox:-1,oy:-12,rows:["....h..","...hTh.","..hTTh.",".hTTTTh",".hTnTTh",".hTnTTh",".hTnTh.","..hnh..","...n..."]}]
};

/* ---------- faces ---------- */
/* fear on the run: wide eyes with a small pupil that looks where the danger is (L, R, U) or ahead; an open wobbly mouth. Not mirrored by flip, so there is one for each side */
const eye=(px,py)=>[".kkkk.","kwwwwk","kwwwwk","kwwwwk","kwwwwk","kwwwwk",".kkkk."].map((r,y)=>y>=py&&y<py+2?r.slice(0,px)+'kk'.slice(0,Math.min(2,5-px))+r.slice(px+Math.min(2,5-px)):r);
const YELP={rows:[".kkkk.","kmmmmk","kmmmmk",".kkkk."],ox:-3,oy:-1};
export const MOVE_FACES={
  fleeL:{eye:eye(1,2),mouth:YELP},fleeR:{eye:eye(3,2),mouth:YELP},fleeU:{eye:eye(2,1),mouth:YELP},
  fretL:{eye:eye(1,3),mouth:{rows:[".kk.kk","k..k.."],ox:-3,oy:0}},fretR:{eye:eye(3,3),mouth:{rows:[".kk.kk","k..k.."],ox:-3,oy:0}},fretU:{eye:eye(2,1),mouth:{rows:[".kk.kk","k..k.."],ox:-3,oy:0}},
};

ANIMS.move=ANIM_MOVE;Object.assign(SWAY,LEAVES);Object.assign(FACES,MOVE_FACES);
