// Finds things in the parsed rooms, for the tests: floors, seats, torches, items, vents, doorways. A test that asks here
// instead of typing a tile keeps working after a map edit. Import it; it runs nothing on its own.
const {ROOMS,ORDER}=await import(new URL('../game/rooms/index.js',import.meta.url).href);
export const T=12,PW=18,PH=24;
const rockAt=(R,x,y)=>'#=GX'.includes(R.g[y]?.[x]??'#');
export const rock=(id,x,y)=>rockAt(ROOMS[id],x,y);
/* air he can stand in: no rock, liquid, thorn or creature glyph */
const free=(R,x,y)=>'.STBPI'.includes(R.g[y]?.[x]??'#');
/* every flat stretch of rock floor with `high` rows of free air over it: {x0,x1,row}, row = the floor's own row */
export function floors(id,high=2){const R=ROOMS[id],out=[];
  for(let row=1;row<R.h;row++){let x0=-1;for(let x=0;x<=R.w;x++){let good=x<R.w&&R.g[row][x]==='#';for(let k=1;good&&k<=high;k++)if(!free(R,x,row-k))good=false;
    if(good){if(x0<0)x0=x}else if(x0>=0){out.push({x0,x1:x-1,row});x0=-1}}}
  return out}
/* the first floor at least `wide` tiles long with `high` rows of air, or an error naming the room */
export function openFloor(id,wide,high){const f=floors(id,high).find(f=>f.x1-f.x0+1>=wide);if(!f)throw new Error(`${id} has no floor ${wide} wide with ${high} rows of air over it`);return f}
/* the floor row under a tile (the first rock at or below it) */
export function floorUnder(id,x,y){const R=ROOMS[id];while(y<R.h&&!rockAt(R,x,y))y++;return y}
/* where an item lies: [{id: room, tx, ty}], in registry order */
export const itemAt=name=>ORDER.flatMap(id=>ROOMS[id].items.filter(i=>i.id===name).map(i=>({id,tx:i.tx,ty:i.ty})));
/* where a fragment stands */
export const pieceAt=biome=>ORDER.flatMap(id=>ROOMS[id].pedestals.filter(f=>f.piece===biome).map(f=>({id,tx:f.tx,ty:f.ty})));
export const seatsOf=id=>ROOMS[id].perches;
/* feet on the floor of tile (tx,ty), centred: the x,y of his box */
export const boxOn=(tx,ty)=>({x:tx*T+T/2-PW/2,y:(ty+1)*T-PH});
/* the torch nearest a tile */
export const torchNear=(id,tx,ty)=>ROOMS[id].torches.slice().sort((a,b)=>Math.hypot(a.tx-tx,a.ty-ty)-Math.hypot(b.tx-tx,b.ty-ty))[0];
/* a doorway: the open rows of a room's side ('l' or 'r') that lead into room `to`; the open columns of 't' or 'b' */
export function doorway(id,side,to){const R=ROOMS[id],N=ROOMS[to],out=[];const n=side==='l'||side==='r'?R.h:R.w;
  for(let i=0;i<n;i++){const [x,y]=side==='l'?[0,i]:side==='r'?[R.w-1,i]:side==='t'?[i,0]:[i,R.h-1],[ox,oy]=side==='l'?[-1,i]:side==='r'?[R.w,i]:side==='t'?[i,-1]:[i,R.h];
    const nx=R.at[0]+ox-N.at[0],ny=R.at[1]+oy-N.at[1];if(nx<0||ny<0||nx>=N.w||ny>=N.h)continue;if(!rockAt(R,x,y)&&!rockAt(N,nx,ny))out.push(i)}
  return out}
