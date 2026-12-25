/* Lint for mascot/anim_dash.js (the Wake Up air dash). Run: node tools/lint_anim_dash.mjs (tools/test_mascot.mjs also calls lint()). On top of lintPoseFrames
   (any light side, and hollows in the outline are allowed: lying down, his tip trails behind him): the 4 frames by name; the head cap at tip; a board (k o Y B T n) that shows in over wherever no hand is on it, its ends on
   board pixels; every stamped part and the blown leaf inside the 40x64 cell plain and flipped; compose() gives a clean grid. */
import {lintPoseFrames} from './lint_mascot_body.mjs';
import {ANIM_DASH} from '../mascot/anim_dash.js';
import {LEAF_STREAM} from '../mascot/anim_stream.js';
import {compose,MB,W,H} from '../mascot/atlas.js';
export const NAMES=['coil','flyA','flyB','recover'];
export function lintGrid(E,look){const g=compose(look);if(g.length!==H||g.some(r=>r.length!==W)){E(`${JSON.stringify(look)} composes to the wrong size`);return}
  for(const r of g)for(const c of r)if(c!=='.'&&c!==' '&&c!=null&&!(c in MB)){E(`${JSON.stringify(look)} has unknown colour '${c}'`);return}}
export function lintLeaf(E,f){const [tx,ty]=f.leafAt||f.tip;LEAF_STREAM.forEach((s,i)=>s.rows.forEach((r,j)=>[...r].forEach((c,x)=>{if(c==='.')return;const X=tx+s.ox+x,Y=ty+s.oy+j;if(X<0||X>=W||Y<0||Y>=H)E(`blown leaf ${i+1} leaves the cell at ${X},${Y}`)})))}
export function lint(){
  const F=ANIM_DASH.frames,errs=lintPoseFrames('dash',F,{minFrames:NAMES.length,turnsMax:8,anyLight:true}).filter(m=>!/ has a gap/.test(m));
  F.forEach((f,i)=>{const E=m=>errs.push(`dash[${i}] ${f.name}: ${m}`);
    if(f.name!==NAMES[i])E(`must be named '${NAMES[i]}'`);
    const at=(L,x,y)=>{const r=L.rows[y-L.y0];return r&&r[x-L.x0]||'.'},B=f.board;let hid=0,n=0;
    if(!B){E('needs its board');return}
    B.rows.forEach((r,j)=>[...r].forEach((c,x)=>{if(c==='.')return;n++;if(!'koYBTn'.includes(c))E(`board has '${c}'`);if(at(f.over,B.x0+x,B.y0+j)!==c)hid++}));
    if(hid>n*.25)E(`${hid} of ${n} board pixels are hidden in over`);
    for(const k of ['tail','nose'])if(at(B,...f[k])==='.')E(`${k} is not on the board`);
    lintLeaf(E,f);for(const flip of [0,1])for(const ls of [0,1,2,3])lintGrid(E,{pose:'dash:'+i,flip,ls,dir:[flip?-1:1,0],stage:1})});
  return errs}
if(import.meta.url===`file://${process.argv[1]}`){const e=lint();if(e.length){console.log(e.length+' problems:\n  '+e.join('\n  '));process.exit(1)}console.log('dash: '+NAMES.length+' frames, lint green')}
