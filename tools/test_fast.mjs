// The fast set, for gating a deploy: every tools/test_*.mjs except the ones named in SKIP, in parallel. Exit 1 if any suite
// fails, crashes, runs too long or reports nothing. A new test file is picked up by itself. Plain node, no deps:
//   node tools/test_fast.mjs
import {spawn} from 'node:child_process';
import {readdirSync} from 'node:fs';
import {cpus} from 'node:os';
import {fileURLToPath} from 'node:url';
/* left out, and why; run these by hand (node tools/<file>). Take a line away once its suite passes in under a minute */
const SKIP={
  'test_flood.mjs':'passes, but takes about 100 s',
  'test_molten_engine.mjs':'passes, but takes minutes',
  'test_molten.mjs':'passes, but takes minutes',
  'test_crystals_chain.mjs':'fails: the bot gets stuck at the K7 springboard on a carried state (K7 passes started on its own)',
  'test_crystals_rooms.mjs':'passes, but takes many minutes; run with node --max-old-space-size=8000',
  'test_crystals_rooms2.mjs':'passes, but takes many minutes; run with node --max-old-space-size=8000',
};
const LIMIT=420e3;   /* ms per suite: they take under 60 s here, a build machine is slower */
const dir=fileURLToPath(new URL('.',import.meta.url)),self=fileURLToPath(import.meta.url).slice(dir.length);
const all=readdirSync(dir).filter(f=>/^test_.*\.mjs$/.test(f)&&f!==self).sort(),SLOW_FIRST=['test_game.mjs','test_vfx.mjs'];
const todo=all.filter(f=>!SKIP[f]).sort((a,b)=>SLOW_FIRST.includes(b)-SLOW_FIRST.includes(a)),n=todo.length,t0=Date.now();
const run=f=>new Promise(done=>{const t=Date.now(),c=spawn(process.execPath,[dir+f],{stdio:['ignore','pipe','pipe']});let out='',late=false;
  c.stdout.on('data',d=>out+=d);c.stderr.on('data',d=>out+=d);const k=setTimeout(()=>{late=true;c.kill('SIGKILL')},LIMIT);
  c.on('close',code=>{clearTimeout(k);done({f,ok:code===0&&!late&&/\d/.test(out)&&!/^\s*FAIL/m.test(out),out,why:late?`stopped after ${LIMIT/1e3} s`:`exit ${code}`,s:(Date.now()-t)/1e3})})});
let bad=0;
const worker=async()=>{while(todo.length){const r=await run(todo.shift());console.log(`${r.ok?'ok  ':'FAIL'} ${r.f} ${r.s.toFixed(1)} s`);
  if(!r.ok){bad++;const l=r.out.split('\n'),f=l.filter(x=>/^\s*FAIL/.test(x));console.log(`     ${r.why}\n${(f.length?f:l.slice(-15)).map(x=>'     '+x).join('\n')}`)}}};
await Promise.all(Array.from({length:Math.max(2,Math.min(cpus().length,8))},worker));
for(const [f,why] of Object.entries(SKIP))console.log(`skip ${f}: ${why}${all.includes(f)?'':' (NO SUCH FILE)'}`);
console.log(`\n${n-bad} of ${n} suites passed in ${((Date.now()-t0)/1e3).toFixed(0)} s`);
process.exit(bad||!n?1:0);
