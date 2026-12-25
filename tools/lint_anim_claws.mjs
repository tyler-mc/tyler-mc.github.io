/* Lint for mascot/anim_claws.js (the Wake Up vine claws). Run: node tools/lint_anim_claws.mjs (tools/test_mascot.mjs also calls lint()). On top of lintPoseFrames
   (any light side, hollows in the outline allowed; shoes may stand on end, up to 12 rows, and carry a 4th item: false = in front of the body): the 9 frames by name; on the wall (0..5) hooks reach past the wall's face at column 29 and
   neither body nor shoes go into it; off it (6..8) nothing but the hooks and soles is behind column 10; the two drill frames and the holds differ; the
   blown leaf fits on the frames that use it; compose() gives a clean grid plain and flipped. */
import {lintPoseFrames} from './lint_mascot_body.mjs';
import {lintGrid,lintLeaf} from './lint_anim_dash.mjs';
import {ANIM_CLAWS} from '../mascot/anim_claws.js';
export const NAMES=['grab','holdA','holdB','holdC','drillA','drillB','kick','leapA','leapB'];
const WALL=29,BACK=10;
export function lint(){
  const F=ANIM_CLAWS.frames,errs=lintPoseFrames('claws',F.map(({feet,...f})=>f),{minFrames:NAMES.length,turnsMax:8,anyLight:true}).filter(m=>!/ has a gap/.test(m));
  const key=F.map(f=>JSON.stringify([f.v[0],f.feet,f.over]));
  for(const [a,b] of [[1,2],[2,3],[4,5],[7,8]])if(key[a]===key[b])errs.push(`claws: ${NAMES[a]} and ${NAMES[b]} are the same picture`);
  F.forEach((f,i)=>{const E=m=>errs.push(`claws[${i}] ${f.name}: ${m}`);
    if(f.name!==NAMES[i])E(`must be named '${NAMES[i]}'`);
    f.feet.forEach((q,k)=>{const [x,y,r]=q,w=r[0].length;if(q.length>3&&typeof q[3]!=='boolean')E(`foot ${k}: the 4th item is true or false`);
      if(r.length>12||w<3||w>14||!r.every(a=>a.length===w&&/^[.kuUvV]+$/.test(a)))E(`foot ${k} must be up to 12 equal rows of .kuUvV, 3 to 14 wide`);if(x<0||y<0||x+w>40||y+r.length>64)E(`foot ${k} leaves the cell`)});
    let lo=99,hi=-1;f.over.rows.forEach(r=>[...r].forEach((c,x)=>{if(c!=='.'){lo=Math.min(lo,f.over.x0+x);hi=Math.max(hi,f.over.x0+x)}}));
    const bx=f.x0+f.v[0][0].length-1;
    if(i<6){if(hi<WALL)E(`its hooks stop at column ${hi}, short of the wall (${WALL})`);if(hi>WALL+(f.name.startsWith('drill')?6:4))E(`its hooks are ${hi-WALL} px into the wall`);if(bx>=WALL)E(`the body reaches column ${bx}, into the wall`);
      for(const q of f.feet)if(q[0]+q[2][0].length-1>WALL)E('a shoe is in the wall')}
    else{if(f.x0<BACK)E(`the body starts at column ${f.x0}, in the wall behind`);lintLeaf(E,f)}
    for(const flip of [0,1])lintGrid(E,{pose:'claws:'+i,flip,dir:[flip?-1:1,-1],stage:1,face:i===4||i===5?'strain':''})});
  return errs}
if(import.meta.url===`file://${process.argv[1]}`){const e=lint();if(e.length){console.log(e.length+' problems:\n  '+e.join('\n  '));process.exit(1)}console.log('claws: '+NAMES.length+' frames, lint green')}
