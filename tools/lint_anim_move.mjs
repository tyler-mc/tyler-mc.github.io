/* Lint for game/moveart.js, the game's movement frames (bodies bent from BODY levels, shoes and hands placed by number). Run by tools/test_mascot.mjs, or: node tools/lint_anim_move.mjs
   Bodies pass the shared pose rules (closed 1 px outline, highlight and shade, room for the face, plain and flipped). Every shoe and hand stays in the cell, every hand holds on to the
   body, the run never slides, and every frame, leaf and face composes to known colours, plain and flipped. */
import {ANIM_MOVE,MOVE_NAMES,LEAVES,MOVE_FACES,TURN,poseOf} from '../game/moveart.js';
import {compose,MB,W} from '../mascot/atlas.js';
import {lintPoseFrames} from './lint_mascot_body.mjs';
export function lint(){
  const F=ANIM_MOVE.frames,e=lintPoseFrames('move',F.map(f=>({...f,feet:undefined})),{turnsMax:4,baked:true});
  F.forEach((f,n)=>{const tag=MOVE_NAMES[n],at=(x,y)=>(f.v[0][y-f.y0]||'')[x-f.x0]||'.';
    if(f.feet.length!==4)e.push(`${tag}: two shoes and two hands, has ${f.feet.length} parts`);
    /* the turned face: both eyes (their four corners are not drawn) and the mouth stay on the body, off its outline */
    const face=[];for(const x0 of [f.fcx+TURN-8,f.fcx+TURN+1])for(let y=0;y<7;y++)for(let x=0;x<6;x++)if(!((y===0||y===6)&&(x===0||x===5)))face.push([x0+x,f.cy-6+y]);
    for(let y=2;y<=5;y++)for(let x=-3;x<=2;x++)face.push([f.fcx+TURN+x,f.cy+y]);
    const off=face.filter(([x,y])=>!'rpR'.includes(at(x,y)));if(off.length)e.push(`${tag}: the face leaves the body at ${off.slice(0,4).join(' ')}`);
    f.feet.forEach(([x,y,rows],i)=>{const hand=rows.some(r=>/[rpR]/.test(r));
      rows.forEach((r,j)=>[...r].forEach((c,k)=>{if(c!=='.'&&(x+k<0||x+k>=W||y+j<0||y+j>63))e.push(`${tag} part ${i}: pixel ${x+k},${y+j} is outside the cell`)}));
      if(hand){let near=0;rows.forEach((r,j)=>[...r].forEach((c,k)=>{if(c!=='.'&&[[0,0],[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>at(x+k+a,y+j+b)!=='.'))near++}));if(near<4)e.push(`${tag} part ${i}: the hand floats free of the body`)}})});
  /* the shoe on the ground moves back 6 px a look (FEEL.STRIDE), for each leg in turn */
  for(const set of ['run','flee'])for(let k=0;k<8;k++){const c=i=>{const f=F[MOVE_NAMES.indexOf(set+(i&7))].feet[k<4?1:0];return f[0]+f[2][0].length/2};
    if((k&3)<3&&Math.abs(c(k)-c(k+1)-6)>.5)e.push(`${set}${k}: the planted shoe moves ${c(k)-c(k+1)} px, not 6`)}
  const seen=new Map(),check=(tag,l)=>{const g=compose({dir:[1,0],stage:1,air:1,...l});for(const r of g)for(const c of r)if(c!=='.'&&!MB[c]){e.push(`${tag}: unknown colour '${c}'`);return ''}return g.map(r=>r.join('')).join('/')};
  for(const n of MOVE_NAMES)for(const flip of [0,1]){const k=check(n,{pose:poseOf(n),turn:TURN,flip});if(!flip){if(seen.has(k))e.push(`${n} is the same drawing as ${seen.get(k)}`);seen.set(k,n)}}
  for(const lf of Object.keys(LEAVES))for(const stage of [0,1])for(const flip of [0,1])check('leaf '+lf,{lf,stage,flip,lv:'T3'});
  for(const [n,v] of Object.entries(LEAVES))v.forEach((L,i)=>{if(L.rows.some(r=>r.length!==L.rows[0].length))e.push(`leaf ${n} ${i}: rows differ in length`)});
  for(const [n,v] of Object.entries(MOVE_FACES)){if(v.eye.length!==7||v.eye.some(r=>r.length!==6))e.push(`face ${n}: the eye is not 6x7`);check('face '+n,{face:n,lv:'rest'})}
  return e;
}
if(import.meta.url===`file://${process.argv[1]}`){const e=lint();console.log(e.length?e.join('\n'):'lint green');process.exit(e.length?1:0)}
