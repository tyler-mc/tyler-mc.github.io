// Route finding by exploration, on the real engine step: keep one snapshot per cell of the room (8 px boxes, with what the
// state can still do), and from rarely tried cells play short random inputs. No steering and no typed coordinates, so it
// finds a way through a room however its map is edited; and it is seeded, so a run repeats exactly. A route it finds is
// real (the inputs replay). One it does not find is evidence, never a proof: say how many cells it covered.
// Import it; it runs nothing on its own.
const G=new URL('../game/',import.meta.url).href;
const {T,snapshot,restore,newState}=await import(G+'state.js');
const E=await import(G+'engine.js');
const I=(o={})=>({l:0,r:0,u:0,d:0,j:0,jp:0,b:0,bp:0,z:0,zp:0,drag:null,any:0,...o});
/* explore(S0,goal,o): the first state where goal(S) holds. o: iters (tries), seed, stay (room ids he may be in), extra(S) (more
   for the cell's key: a crab's shell, a shard that has cracked), bad(ev,S) (prune), fast (use all the tries, and keep the
   quickest way to every cell and to the goal: a route a good player could take, not the first one stumbled on). Returns {found, inputs, frames, state, cells, tries} */
export function explore(S0,goal,{iters=60000,seed=7,stay=null,extra=null,bad=null,cell=8,fast=0}={}){
  let s=seed;const rnd=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
  const cells=new Map(),keys=[];
  const key=S=>[S.room,Math.floor(S.p.x/cell),Math.floor(S.p.y/cell),S.p.vy>1?1:0,S.p.ground?1:0,S.p.cl||0,S.p.root?1:0,S.p.dc?1:0,S.gate>=.5?1:0,
    Object.keys(S.latch||{}).length,Object.keys((S.cr&&S.cr.q)||{}).length,extra?extra(S):0].join();
  const add=(S,p,c)=>{const k=key(S),n=(p?p.n:0)+c.length,old=cells.get(k);if(old&&!(fast&&n<old.n))return null;const o={s:snapshot(S),p,c,n,v:0};cells.set(k,o);if(!old)keys.push(k);return o};
  const path=o=>{const parts=[];while(o){parts.push(o.c);o=o.p}return parts.reverse().flat()};let win=null;
  if(goal(S0))return {found:true,inputs:[],frames:0,state:snapshot(S0),cells:0,tries:0};
  add(S0,null,[]);const S=newState();
  for(let n=1;n<=iters;n++){
    let k=null,least=Infinity;for(let i=0;i<6;i++){const q=keys[Math.floor(rnd()*keys.length)],v=cells.get(q).v;if(v<least){least=v;k=q}}
    if(rnd()<.25)k=keys[Math.max(0,keys.length-1-Math.floor(rnd()*30))];   /* or one of the newest */
    let c0=cells.get(k);c0.v++;if(win&&c0.n>=win.frames)continue;restore(S,snapshot(c0.s));let rec=[];
    for(let b=0;b<6;b++){const d=rnd()<.45?-1:rnd()<.82?1:0,j=rnd()<.6?1:0,len=3+Math.floor(rnd()*24),bd=S.items.board&&rnd()<.2,dn=S.items.claws&&rnd()<.05;let stop=false;
      for(let i=0;i<len;i++){const inp=I({l:d<0?1:0,r:d>0?1:0,j,jp:j&&!i?1:0,b:bd?1:0,bp:bd&&!i?1:0,d:dn?1:0}),ev=E.step(S,inp,[]);rec.push(inp);
        if(S.p.dead||ev.includes('die')||(bad&&bad(ev,S))){stop=true;break}
        if(goal(S)){if(win&&c0.n+rec.length>=win.frames){stop=true;break}const inputs=[...path(c0),...rec];win={found:true,inputs,frames:inputs.length,state:snapshot(S),cells:cells.size,tries:n};if(!fast)return win;stop=true;break}
        if(stay&&!stay.includes(S.room)){stop=true;break}}
      if(stop)break;const kk=add(S,c0,rec);if(kk){c0=kk;rec=[]}}}
  if(win)return win;
  return {found:false,inputs:null,frames:0,state:null,cells:cells.size,tries:iters};
}
