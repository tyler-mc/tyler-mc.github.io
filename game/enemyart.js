/* Every creature, drawn in code: Mossback, Spore puff, hermit crab, clownfish and its piranha, ember sprite, slag beetle, prism drifter and the
   geyser vents (the eel is game/floodart.js's). game/spritekit.js paints each frame once and keeps it. Drawn after the light pass, so they always read.
   What the shapes promise:
     - the body that hurts is the body drawn: horns, legs, threads and tips reach a few px past the hit box, never more;
     - a creature that can be stood on (root-wrapped, the crab's shell, the beetle's) is drawn as a block filling its box, its flat top exactly on the
       collision's top, nothing over it;
     - red is only the part that hurts (thorns, live eyes, the piranha's mouth, the drifter's lens). Bound, stunned or fed, a creature shuts or softens
       its eyes and the red goes;
     - before it can hurt, it shows it: he comes near and it bristles; a wrap frays for a second before it snaps; a vent cracks; a lens gathers.
   Everything is read from S and the creature, and nothing is written there: the few steps since a turn or a blow are the kit's own (since()).
   Reduced motion: walking and swimming cycles that follow a creature's real movement stay; breathing, shaking, sparks and particles go. */
import {T} from './state.js';
import {INK,hash,bay,clamp,painter,frame,put,since,was} from './spritekit.js';
import {WRAP,SLACK,GRACE} from './enemies.js';
import {CRAB,FISH} from './fish.js';
import {EMBER,BEETLE} from './cinders.js';
import {ventBox} from './geysers.js';

const TAU=Math.PI*2,RED='#FF3333',RED2='#B3121B',WHITE='#ffffff',GLINT='#FFC4B8';
const wave=(t,n,len)=>((t/len|0)%n+n)%n;
/* how close he is: 0 beyond r px (middle to middle), up to 1. Never for a creature that is fed, or in the editor */
const near=(S,e,r)=>{const p=S.p;if(S.edit||p.dead||p.hide||S.mode!=='play'||e.lf)return 0;const d=Math.hypot(p.x+9-e.x-e.w/2,p.y+12-e.y-e.h/2);return d<r?1-d/r:0};
/* what it is up to with a desktop plant (game/feed.js): '', 'see' (the "!"), 'go', 'chew' (just swallowed), 'fed' */
const mood=e=>e.lf?(e.lf.t<30?'chew':'fed'):e.fd&&e.fd.st==='alert'?'see':e.fd&&e.fd.st==='go'?'go':'';
const dot=(ctx,x,y,c,w=1,h=1)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};

/* ---------- roots round a creature ---------- */
/* the same living roots he throws (game/rootart.js), at their brightest: lime means safe. Woven tight across its back they make a ledge, flat and lit,
   as wide as what holds him; two more cross over the creature, which keeps its own colours and pokes out wherever the box lets it. The last second is a
   different picture: the roots die to straw, crack and slip, its eyes fly open, it shakes */
const RT=['#33601c','#6fb52c','#b6ef4e','#f2ffb0'],RS=['#4a3a20','#8a7434','#bfa552','#e3d08c'],ROUT='#1c150e';
/* L: 0 tight .. 4 about to snap. r: how far the crossing roots have whipped round (0..1) */
function bind(P,w,h,r,L){
  P.face(0,1);const R=L?RS:RT,a=w/2,b=h/2,sag=L>1?(L-1)*.7:0,y0=-b+2.2,tall=h>9;
  const band=(pts,n,k=1.1)=>{if(L>3&&n===1)return;P.part(()=>P.limb(pts.map(([u,v])=>[u,y0+(v-y0)*r]),k,k*.9,R,{f:(q,d)=>L>1&&Math.abs(q-.55-n*.15)<(L-1)*.07?ROUT:undefined}),ROUT)};
  if(tall&&w>=12){band([[-a+2.6,y0],[-a+2,-.6+sag],[-a+.6,b-1.6]],0,.9);band([[a-2.6,y0],[a-2,-.6+sag],[a-.6,b-1.6]],1,.9)}
  else if(w>=12){band([[-3.6,y0],[-1.6,b-.6+sag*.5]],0,.75);band([[1.2,y0],[3.4,b-.6+sag*.5]],1,.75)}
  else{band([[-a+.6,-1+sag],[0,.2+sag],[a-.6,-1+sag]],0,.75);band([[-a+.6,3+sag],[0,4.2+sag*.5],[a-.6,3+sag]],1,.75)}
  /* its grip on the ground either side */
  if(r>=1&&L<3)for(const q of [-1,1])P.part(()=>P.limb([[q*(a-1),b-3.2],[q*(a+1),b-1.8],[q*(a+3),b-.6]],.9,.5,R),ROUT);
  /* the ledge: exactly w wide, its top row the collision's. Straw, it cracks, but stays whole as long as it holds him */
  for(let i=0;i<w;i++){const u=-a+i,k=(i*5+(i>>2))%7,cr=L>1&&(i*3+L)%Math.max(3,8-L)===0;
    P.px(u,-b,cr?R[1]:k===3?R[2]:R[3]);P.px(u,-b+1,cr?ROUT:(i+(i>>2))%4===3?R[1]:R[2]);if(tall)P.px(u,-b+2,(i+1)%4===0?R[0]:R[1]);P.px(u,-b+(tall?3:2),ROUT)}
  P.px(-a-1,-b+1,ROUT,1,2);P.px(a,-b+1,ROUT,1,2);
  if(L>1)for(const [u,n] of [[-a+1,L],[a-2,L+1],[1,L-1]])for(let i=0;i<n;i++)P.px(Math.round(u),b-1+i,i===n-1?R[2]:R[0]);   /* loose ends hanging */
}
/* a wrapped creature: body(P) painted round its box in its own colours, the roots, then its eyes over them; nothing above the collision's top.
   fl: the way its head points (-1 left) */
function bound(ctx,e,name,X,Y,t,reduce,mode,w,h,body,eyes,fl=1){
  const left=e.wrap,age=WRAP-left,L=left<SLACK?1+Math.min(3,((SLACK-left)/15)|0):0,r=reduce?1:age<3?.4:age<6?.75:1;
  const strain=!L&&!reduce&&age>20&&age%76<8,look=L?'wide':strain?'strain':'shut';
  const f=frame(`${name}|w${w}|${fl}|${r}|${L}|${look}`,()=>{const P=painter(w+20,h+16,w/2+10,h/2+8,0,fl);body(P,L);P.face(0,1);const Y0=P.cy-h/2,cut=()=>P.each((c,x,y)=>y<Y0?null:c);cut();bind(P,w,h,r,L);P.face(0,fl);eyes(P,look);cut();return P},mode);
  const jx=reduce?0:L>=2?((t>>1)&1?1:-1)*(L>3||(t>>3)&1?1:0):strain?((t>>1)&1):0;
  put(ctx,f,X+jx,Y);if(mode)return;
  if(!L)stars(ctx,X,Y-(h>>1)-4,t,reduce);
  else if(!reduce&&L>2&&(t&3)===0)dot(ctx,X+((hash(t,3)*w)|0)-(w>>1),Y+(h>>1)-1,'#bfa552',2,1);
}
/* knocked silly: two small stars on a flat ring over its head, dimmer as they pass behind */
function stars(ctx,x,y,t,reduce,rx=5){
  for(let n=0;n<2;n++){const a=(reduce?.6:t*.11)+n*Math.PI,sx=Math.round(x+Math.cos(a)*rx),sy=Math.round(y+Math.sin(a)*1.6),fr=Math.sin(a)>-.2;
    dot(ctx,sx,sy,fr?WHITE:'#8d9aa6');if(fr){dot(ctx,sx-1,sy,'#b9dcea');dot(ctx,sx+1,sy,'#b9dcea');dot(ctx,sx,sy-1,'#b9dcea');dot(ctx,sx,sy+1,'#b9dcea')}}
}
/* free: the bands burst off it, whole pieces turning over as they fall, and two leaves that fall slower. a: steps since */
function burst(ctx,X,Y,a,h){
  if(a>26)return;
  for(let n=0;n<7;n++){const s=n&1?1:-1,vx=s*(.55+hash(n,2)*.8),leaf=n>4,x=Math.round(X+s*4+vx*a),y=Math.round(Y-1+(hash(n,5)-.5)*h-(leaf?.5:1.1+hash(n,9)*.8)*a+(leaf?.03:.085)*a*a);
    if(a>18&&(a+n)&1)continue;const up=((a>>2)+n)&1;
    if(leaf){dot(ctx,x,y,'#9FD45A',2,1);dot(ctx,x+(up?0:1),y+1,'#4a6a24')}
    else{dot(ctx,x-1,y,'#22160D',up?2:4,up?4:2);dot(ctx,x,y,n&2?'#a39c4c':'#7c7a38',up?1:3,up?3:1)}}
}

/* ---------- Mossback ---------- */
/* a walking cushion of moss on root legs, shaggy down to its knees, with thorns grown through it. Its green is cooler and deeper than the grass, pale along its
   back and dark underneath, so it stands off the floor it crawls: a pale snout under a heavy brow. Drawn walking a floor, turned to its surface; it crawls 12 px
   to a full cycle, so a foot on the ground stays where it is. He comes near: the thorns stand up and the eye opens */
const MO=['#0e302a','#1b5a3c','#2f854a','#52ad55','#92d56f'],BK=['#3a2418','#6b4a2e','#a67c4e','#d9b47c','#f7e2b0'],RIM='#d3f7b0';
/* moss hangs in locks: each a few px, light where it leaves the back, dark at its tip. sw: they swing as it walks */
function shag(P,u0,u1,v,sw,len=3){for(let i=0,u=u0;u<=u1;u++,i++){const l=len-1+[0,2,1,-1,1,2,0,1,-1][i%9],c=[2,3,2,1,3,2,1,2,3][i%9];for(let j=0;j<l;j++)P.px(u+(j>1?sw:0),v+j-(Math.abs(u-(u0+u1)/2)>(u1-u0)*.42?1:0),MO[Math.max(0,c-(j>=l-1?1:0))])}}
const clump=(X,Y,k)=>{const r=Y>>1,q=(X+(r&1)*2+(r%3))%4;return q===0?Math.max(0,k-1):q===2&&(Y&1)===0?Math.min(4,k+1):k};
const EYE={w:WHITE,e:RED,k:INK,l:'#4d3421',L:'#a37b4b'};
const SIDE={shut:['...','kkk'],strain:['k..','.kk'],wide:['www','wkw','www'],low:['kkk','wwe','.we'],up:['kk.','wwk','wee'],see:['www','wwe','wwe'],glad:['.k.','k.k'],blink:['...','kkk']};
function moss(P,{f=0,br=0,eye='low',tuck=0,jaw=0,tall=0}){
  const q=f/8,dip=(f&3)===2?.6:0,hop=tall*1.2,B=dip-hop;
  const leg=(hip,ph,R,far)=>{const k=(q+ph)%1,foot=k<.5?hip+3-k*12:hip-3+(k-.5)*12,up=k<.5?0:Math.sin((k-.5)*TAU)*2;P.part(()=>{P.limb([[hip,1.2+B],[(hip+foot)/2+.8,1.8+B-up*.4],[foot,3.4-up]],far?.8:1,.8,R)})};
  if(tuck<2){leg(4,.5,BK.slice(0,2),1);leg(-3,0,BK.slice(0,2),1)}
  P.part(()=>P.limb([[-6,1+B],[-8,.6+B],[-8.6,-1+B]],.9,.5,BK));
  /* the snout, drawn in when it tucks */
  const hx=6-tuck*1.7,hv=-.3+B+(eye==='see'?-.8:0);
  P.part(()=>{P.ell(hx,hv,3.1,2.9,BK,{up:.18});P.ell(hx+2.1,hv+1.2,1.6,1.4,BK,{up:.2});if(jaw)P.ell(hx+1.2,hv+3.1,1.7,.8,BK.slice(0,3))});
  if(jaw)P.px(hx+.5,hv+1.6,'#5a1a18',2,1);
  /* thorns: four broad spikes, a lit side and a dark one, white at the point. Always up; he comes near and they grow */
  const H=br*1.6;for(const [u,v,l,n] of [[-6.6,-2.6,3.2,-1.7],[-3.6,-4.6,3.6,-.8],[0,-5,3.8,-.1],[3.4,-3.8,3.3,.7]]){const h=l+1+H,b=v+1.4+B,y=v-h+.4+B,m=u+n;
    P.part(()=>P.poly([[u-1.8,b],[m-.35,y],[m+.45,y],[u+1.8,b]],(U,V)=>V<y+1.1?'#fff1e0':U<u+n*(b-V)/(b-y)+.1?RED:'#a8141c'))}
  /* the moss: one deep cushion, a pale edge along the top, locks down over its legs and off its rump */
  P.part(()=>{P.ell(-1.2,0+B,7.2,5.4,MO,{dith:.2,up:-.08,f:(a,b,tn,X,Y,k)=>b>.5?null:a*a+b*b>.72&&a<.6&&b<-.1?RIM:MO[clump(X,Y,k)]});shag(P,-8,4,1+B,(f&4)?1:0);
    for(const [u,v] of [[-8,-1],[-9,0],[-7,-3],[5,-2]])P.px(u,v+B,MO[3])});
  for(const [u,v,c] of [[-6,-4,3],[-5,-5,4],[-2,-6,3],[-1,-6,4],[1,-6,3],[2,-5,4],[4,-4,3]])P.px(u,v+B,MO[c]);   /* tufts up between them */
  if(tuck<2)P.rows(SIDE[eye]||SIDE.low,Math.round(hx-1),Math.round(hv-1.6),EYE);
  if(tuck<2){leg(2.4,0,BK.slice(1,4));leg(-4.6,.5,BK.slice(1,4))}
}
/* bound: the cushion squashed flat under the roots, locks of it spilling out behind, its head out of the front, resting on its chin */
const mossBall=wall=>P=>{const a=wall?4:6,b=wall?6:4;
  P.part(()=>{P.ell(0,.4,a+.6,b-.4,MO,{n:3.4,up:.1,dith:.2,f:(u,v,tn,X,Y,k)=>MO[clump(X,Y,k)]});shag(P,-a-1,a-1,b-3,0,3);for(const [u,v,k] of [[-a-1,-1,4],[-a-1,0,3],[-a-2,0,4],[-a-2,1,3],[-a-3,1,3],[-a-3,2,2],[-a-2,2,2],[-a-1,1,3],[-a-1,2,2]])P.px(u,v,MO[k])})};
const mossEyes=wall=>(P,look)=>{const a=wall?4:6,b=wall?6:4,u=a,v=b-4;P.part(()=>{P.ell(a+.8,b-2.6,3,2.6,BK,{up:.2});P.ell(a+2.8,b-1.9,1.5,1.3,BK,{up:.2})});for(const [q,r,k] of [[-2,-1,3],[-1,-2,4],[0,-2,3],[1,-2,4],[2,-1,3],[-1,-1,3],[0,-1,2],[1,-1,3],[-2,0,2]])P.px(a+q+1,b-3+r,MO[k]);   /* a mop of moss on its brow */
  P.rows(look==='wide'?['www','wkw','www']:look==='strain'?['k..','.kk','k..']:['...','kkk'],u,v,EYE)};
function drawMoss(ctx,S,e,X,Y,t,reduce,mode){
  const cor=e.len>T,q=cor?clamp((e.p-6)/4,0,Math.PI/2):0,G=cor?[e.ogx,e.ogy]:[e.gx,e.gy],M=cor?[e.omx,e.omy]:[e.mx,e.my],a0=Math.atan2(-G[0],G[1]),fl=M[0]*Math.cos(a0)+M[1]*Math.sin(a0)>=0?1:-1;
  if(e.wrap){const wall=e.w<e.h;return bound(ctx,e,'moss',X,Y,t,reduce,mode,e.w,e.h,mossBall(wall),mossEyes(wall),wall?(e.gx>0?-1:1):e.mx<0?-1:1)}
  /* round an outside corner it leans through it; in an inside corner it takes a few steps to climb from one face to the next */
  let a=a0+fl*Math.round(q/(Math.PI/2)*4)*Math.PI/8;const g=since(e,'g',G[0]*3+G[1],t),g0=was(e,'g'),rounded=since(e,'cor',cor?1:0,t)<12;   /* rounded: it has just leaned all the way through an outside corner */
  if(!cor&&!rounded&&!reduce&&g<10&&g0!==undefined){const pg=[Math.round(g0/3),g0-3*Math.round(g0/3)],pa=Math.atan2(-pg[0],pg[1]);let d=a0-pa;d=Math.atan2(Math.sin(d),Math.cos(d));if(Math.abs(d)<2)a=a0-d*(g<4?.5:.25)}
  const turn=since(e,'fl'+(G[0]*3+G[1]),fl,t),free=e.grace?GRACE-e.grace:99,md=mood(e),nr=near(S,e,62);
  const L={f:e.len?((e.p/e.len*(cor?16:8))|0)&7:0,eye:(t+(e.cx*31|0))%190<6&&!reduce?'blink':'low'};
  if(nr>.12){L.br=nr>.42?2:1;L.eye='up'}
  if(turn<9&&!reduce)L.tuck=turn<3||turn>6?1:2;
  if(md==='see'){L.eye='see';L.tall=reduce?0:(e.fd.t>>2)&1;L.br=0}else if(md==='go'){L.eye='see';L.jaw=1;L.br=0}else if(md==='chew'){L.eye='glad';L.jaw=(e.lf.t>>2)&1;L.br=0}else if(md==='fed'){L.eye='glad';L.br=0}
  let jx=0;if(free<99){L.f=0;L.eye=free<16?'wide':'up';L.br=free<8?0:2;L.tall=free<4?1:0;jx=!reduce&&free>4&&free<22?((free>>1)&1?1:-1):0}
  put(ctx,frame(`moss|${a.toFixed(2)}|${fl}|${L.f}|${L.br|0}|${L.eye}|${L.tuck|0}|${L.jaw|0}|${L.tall|0}`,()=>{const P=painter(36,36,18,18,a,fl);moss(P,L);return P},mode),X+jx,Y);
  if(free<99&&!reduce&&!mode)burst(ctx,X,Y,free,8);
}

/* ---------- Spore puff ---------- */
/* a jelly of a mushroom: it squeezes its cap to climb and floats down on it spread like a parachute, root threads trailing behind the move */
/* a toadstool with a wicked streak: a broad raspberry cap with cream spots, gills under its rim, a pale stem with a sly little face. It flares and
   sinks, squeezes and climbs */
const CAP=['#4f1140','#8e1f62','#cf3b86','#f26fae','#ffb6d6'],CR=['#8d7a68','#c2ad8e','#e6d6b2','#fbf2d8'],GILL=['#5b2848','#c79a9c'],SPOT=['#ffe0d0','#fff8e8'];
const FACE={shut:['........','kkk..kkk'],strain:['k......k','.kk..kk.','k......k'],wide:['kkk..kkk','kwk..kwk','kkk..kkk'],low:['kk....kk','kkk..kkk','kwe..ewk'],up:['kk....kk','kkk..kkk','kwe..ewk'],see:['kkk..kkk','kww..wwk','kwe..ewk'],
  glad:['.k....k.','k.k..k.k'],blink:['........','kk....kk','.kk..kk.']};
const GRIN=[['.k....k.','.kwkkwk.','..kkkk..'],['.k....k.','.kwkkwk.','..kkkk..'],['.kkkkkk.','.kwkkwk.','..kmmk..']];
const PE={w:WHITE,e:RED,k:INK,m:'#c23a68',p:'#f2a0a0'};
/* its stem: pale, stout, big sly eyes, blushed cheeks, a little vampire's grin, a few root threads trailing */
function stem(P,o,th,s,eye,mouth){
  [[-2.6,-1],[0,0],[2.6,1]].forEach(([u,d],i)=>{const l=(i===1?3:2)-th*.7;P.limb([[u,7.4],[u+d*(th>0?1.2:.2)+s*.5,8+l*.4],[u+d*(th>0?1.8:0)+s,7.6+l]],.55,.45,CR[i&1])});
  P.part(()=>P.ell(0,3.4-o*.15,5.6+(o<0?-.2:.1),5.6+(o<0?.3:0),CR,{n:2.5,up:.25,dith:.2}));
  P.rows(FACE[eye]||FACE.low,-4,1,PE);P.px(-5,4,PE.p,2,1);P.px(3,4,PE.p,2,1);P.rows(GRIN[mouth]||GRIN[0],-4,5,PE);
}
function puff(P,{o=0,th=0,eye='low',mouth=0,s=0}){
  const w=9.2+o*.8,h=7.3-o*.9,rim=-2;
  stem(P,o,th,s,eye,mouth);
  P.part(()=>P.ell(0,rim+.5,w-1.8,1.3,GILL,{dith:0,f:(a,b,tn,X)=>GILL[X&1]}));
  P.part(()=>{P.ell(0,rim,w,h,CAP,{n:2.3,up:-.24,dith:.3,f:(a,b)=>b>0?null:b>-.13?CAP[a<.3?4:3]:undefined});
    for(const [u,v,r] of [[-.42,-.5,1.7],[.2,-.72,1.5],[.62,-.36,1.4],[.06,-.3,1],[-.8,-.26,.9]])P.ell(u*w,rim+v*h,r,r*.8,SPOT,{dith:0,f:(a,b,tn,X,Y)=>P.get(X,Y)?undefined:null})});
}
/* bound: the cap pressed flat under the roots, its rim curling out below the ledge, the face shut tight beneath */
const puffBall=P=>{P.part(()=>P.ell(0,3.2,5,3,CR,{n:2.8,up:.25,dith:.2}));P.part(()=>P.ell(0,.6,7,1,GILL,{dith:0,f:(a,b,tn,X)=>GILL[X&1]}));
  P.part(()=>{P.ell(0,.6,8.2,4.4,CAP,{up:.02,dith:.3,f:(a,b)=>b>0?null:b>-.2?CAP[a<.3?4:3]:undefined});for(const u of [-6,5.6,.2])P.ell(u,-1.3,1.2,.8,SPOT,{dith:0})})};
const puffEyes=(P,look)=>{P.rows(look==='wide'?['kkk..kkk','kwk..wkk','kkk..kkk']:look==='strain'?['kk....kk','..k..k..']:['kkk..kkk'],-4,look==='shut'?3:2,PE);P.rows(look==='wide'?['.kkkk.','.kmmk.']:['..kk..','.k..k.'],-3,5,PE)};
function drawPuff(ctx,S,e,X,Y,t,reduce,mode){
  if(e.wrap)return bound(ctx,e,'puff',X,Y,t,reduce,mode,12,12,puffBall,puffEyes);
  const u=(e.ph/TAU%1+1)%1,f=(u*8)|0,free=e.grace?GRACE-e.grace:99,md=mood(e),nr=near(S,e,58);
  /* sin(ph): lowest at 1/4 (it squeezes and climbs), highest at 3/4 (it opens and sinks) */
  const O=[.9,.5,-.6,-1,-.7,-.2,.4,1],TH=[1,.8,.1,-1,-1,-.5,.2,.7],L=reduce?{o:0,th:0}:{o:O[f],th:TH[f],s:e.fd?Math.round(clamp(-e.dx*2,-2,2)):0};
  L.eye=(t+(e.hx|0))%170<6&&!reduce?'blink':'low';
  if(f===2&&!reduce)L.mouth=2;if(nr>.1){L.eye='up';L.mouth=nr>.35?2:1}
  if(md==='see'){L.eye='see';L.mouth=1;if(!reduce)L.o=(e.fd.t>>2)&1?1:-.6}else if(md==='go'){L.eye='see';L.mouth=2}else if(md==='chew'){L.eye='glad';L.mouth=((e.lf.t>>2)&1)+1}else if(md==='fed'){L.eye='glad';L.mouth=1}
  let jx=0;if(free<99){L.eye=free<16?'wide':'up';L.mouth=free<16?2:1;if(!reduce){L.o=free<5?1:(free>>2)&1?.4:-.4;L.th=1;jx=free>4&&free<22?((free>>1)&1?1:-1):0}}
  put(ctx,frame(`puff|${L.o}|${L.th}|${L.eye}|${L.mouth|0}|${L.s|0}`,()=>{const P=painter(36,36,18,16);puff(P,L);return P},mode),X+jx,Y);
  if(mode||reduce)return;
  if(free<99)burst(ctx,X,Y,free,12);
  else if(!e.fd){const a=((u-.25+1)%1)/.55;   /* the squeeze blows a ring of spores down and out, thinning as they sink */
    if(a<1)for(let n=0;n<7;n++){const s=(n-3)/3,x=Math.round(X+s*(3+a*9)+Math.sin(a*5+n)*1.2),y=Math.round(Y+8+a*(9-Math.abs(s)*4)+(n&1));if(bay(x,y)<a*1.1)continue;dot(ctx,x,y,n%3?'#e3bdf2':'#f7ecd8');if(a<.35&&n%2===0)dot(ctx,x+1,y,'#b07fd0')}}
}

/* ---------- hermit crab ---------- */
/* soft teal body, one big claw it is proud of, a spired shell it carries on its back. Harmless but rude: he comes near and the claw goes up and opens.
   Rammed, everything goes in and the shell drops on its mouth: a block, flat on top, with the claw for a door */
const CB=['#154a50','#23736f','#3aa6a0','#5cc3c4','#a9e9ee'],SH=['#4e3b45','#86685f','#bb9c78','#e2c99c','#fbeecb'],WH='#7b4a63';
/* the shell on its back: one round whorl, its spiral to him, a short point up behind it */
const whorl=(a,b)=>{const r=Math.hypot(a,b),th=Math.atan2(b,a)/TAU,q=((r*2.15-th+.1)%1+1)%1;return r<.97&&r>.1&&q<.3};
function shellUp(P,u,v){P.part(()=>P.limb([[u-2.6,v-3],[u-5.4,v-6.4]],2.4,.7,SH));
  P.part(()=>P.ell(u,v,5.9,5.7,SH,{dith:.3,f:(a,b,tn,X,Y,k)=>whorl(a,b)?(k>2?'#b57f98':WH):undefined}))}
const claw=(P,u,v,s,open,ang)=>{const c=Math.cos(ang),n=Math.sin(ang),at=(x,y)=>[u+(x*c-y*n)*s,v+(x*n+y*c)*s];
  P.part(()=>{P.ell(u,v,2.7*s,2.5*s,CB,{ang,up:.1,dith:.2});P.limb([at(.9,-1.5),at(3.1,-2.5-open*.9),at(5.2,-1.2-open*1.1)],1.35*s,.6*s,CB);P.limb([at(1.2,1.3),at(3,1.6+open*.4),at(4.6,.9+open*.5)],1*s,.55*s,CB.slice(0,4))})};
function crab(P,{f=0,claws=0,open=0,look='',out=1,lift=0,reach=0}){
  const q=f/8,up=out>1,B=(up&&(f&3)===1?.8:0)-lift,wk=(hip,ph,far)=>{const k=(q+ph)%1,ft=hip+(hip<1?-1.4:1.4)+(k<.5?2-k*8:-2+(k-.5)*8),y=k<.5?0:Math.sin((k-.5)*TAU)*2;P.part(()=>P.limb([[hip,1.6+B],[(hip+ft)/2+(hip<1?-1.3:1.3),1.4+B-y*.5],[ft,4.4-y]],.95,.6,far?CB.slice(0,3):CB.slice(1,4)))};
  const d=up?0:1.6;   /* d: drawn in, and down */
  if(up){wk(-3,.25,1);wk(4.2,.75,1)}
  shellUp(P,-4,-2.4+(up?B:1.5));
  if(up){wk(-4.6,.5,0);wk(-.6,0,0)}
  /* two round eyes on stalks, clear of the shell and of each other */
  const E=(u,v,far)=>{const U=Math.round(u),V=Math.round(v),shut=look==='blink'||look==='glad';P.part(()=>P.limb([[u+1.6,1+B],[u+1.8,V+4]],.8,.75,far?CB.slice(1,3):CB.slice(2,4)));
    P.part(()=>P.rows(shut?['.cC.','ccCC','cccc','.cc.']:look==='up'?['.cC.','wwkw','wwkw','.ww.']:look==='back'?['.cC.','ccCC','wkww','.ww.']:['.cC.','ccCC','wwkw','.ww.'],U,V,{c:CB[2],C:CB[3],w:WHITE,k:INK}));P.px(U+1,V+4,CB[far?1:2],1,3);P.px(U+2,V+4,CB[far?2:3],1,3);   /* a heavy lid over a white eye */
    if(look==='glad'){P.px(U+1,V+1,INK,2,1);P.px(U,V+2,INK);P.px(U+3,V+2,INK)}else if(shut)P.px(U,V+2,INK,4,1)};
  const ev=-8+B+d*3;E(5.8-d,ev+1.4,1);E(1-d,ev);
  if(up)wk(3.4,.5,0);P.part(()=>P.ell(3.4-d,1.3+B,4.8,3,CB,{up:-.08,dith:.2}));
  P.px(5-d,1+B,look==='glad'?INK:CB[1],3,1);if(look==='glad')P.px(4-d,B,INK);
  P.part(()=>P.limb([[5-d,3+B],[8.6-d,3.2+B-claws]],1,.9,CB));claw(P,11+reach-d*1.6+(claws>1?.8:0),1.8+B-claws*2,1,.35+open,-.2-claws*.3);
}
/* in its shell: 14 by 10, its spiral to him, the mouth to the floor. peek: 0 the claw for a door, 1 eyes in the dark, 2 legs too */
const BLOCK=['..kkkkkkkkkk..','.kllllllllllk.','kllWWWWWWWlllk','klWllllllWWllk','klWlWWWWllWWlk','klWlWllWWllWlk','klWWlllWWkkkkk','kllWWWWlkooook','kllllllkkooook','.kkkkkkkkkkkk.'],BP={k:INK,l:'#000001',W:'#000002',o:'#2a161f'};
function shellBlock(P,peek){P.rows(BLOCK,-7,-5,BP);const cx=P.cx,cy=P.cy;
  P.each((c,X,Y)=>{if(c!==BP.l&&c!==BP.W)return c;const x=X+.5-cx,y=Y+.5-cy,k=clamp(Math.floor(2.9-x*.17-y*.42+(bay(X,Y)-.5)*.5),1,4);return c===BP.l?SH[k]:k>2?'#b57f98':k>1?'#94607c':WH});
  if(!peek){P.px(2,2,CB[3],4,1);P.px(2,3,CB[2],4,1);P.px(3,2,CB[4],2,1);P.px(2,3,CB[0],2,1)}
  else{P.px(2,2,WHITE);P.px(4,2,WHITE);if(peek>1){P.px(2,2,WHITE,2,1);P.px(4,2,WHITE,2,1);P.px(3,2,INK);P.px(5,2,INK);P.px(1,4,CB[2]);P.px(3,4,CB[3]);P.px(5,4,CB[2]);P.px(7,3,CB[3],1,2)}}
}
function drawCrab(ctx,S,e,X,Y,t,reduce,mode){
  const fl=e.dir<0?-1:1,mk=(key,f)=>frame(`crab|${fl}|${key}`,()=>{const P=painter(44,32,22,18,0,fl);f(P);return P},mode);
  if(e.wrap>0){   /* the ram knocks dust out from under it; the last second it rocks, looks out, then feels for the floor */
    const left=e.wrap,wob=left<CRAB.wob,pk=wob?(left<22?2:(left>>3)%4===3?0:1):0,hit=since(e,'sh',1,t),j=wob&&!reduce?(left<22?((t>>1)&1?1:-1):(left>>2)%5===0?1:0):0;
    put(ctx,mk('block'+pk,P=>shellBlock(P,pk)),X+j,Y);
    if(hit<14&&!reduce)for(let n=0;n<6;n++){const s=n&1?1:-1,x=X+s*(7+hit*(.4+hash(n,3)*.5)),y=Y+4-Math.round(hit*(.2+hash(n,7)*.4)-hit*hit*.02);if(bay(Math.round(x),y)>hit/14)dot(ctx,Math.round(x),y,n&2?'#86c0c4':'#557089',n<2?2:1,1)}
    return}
  since(e,'sh',0,t);
  const g=e.grace>0?24-e.grace:99,turn=since(e,'fl',fl,t),md=mood(e),nr=near(S,e,54),ahead=(S.p.x+9-e.x-e.w/2)*fl>-4;
  const L={f:e.grace?0:((Math.floor(e.x*fl)%8)+8)&7,out:2,look:(t+(e.w*7))%150<5&&!reduce?'blink':''};
  if(g<99&&!md){if(g<8)L.out=1;L.f=0;L.look=g<14?'up':'back';if(g>=8&&g<14){L.claws=1;L.open=1}}
  else if(turn<8&&!reduce)L.out=1;
  if(e.cd>0&&!reduce){const c=40-e.cd;if(c<5){L.reach=2;L.claws=1}else if(c<9){L.claws=1;L.open=1}else if(c<26){L.claws=2;L.open=(c>>2)&1;L.look='up'}}   /* the nip: out and shut, then it clacks it at him */
  else if(nr>.1&&ahead&&!md&&g===99){L.claws=nr>.4?2:1;L.open=nr>.4?1.4:.7}
  if(md==='see'){L.look='up';L.lift=reduce?0:(e.fd.t>>2)&1;L.claws=1}else if(md==='go'){L.open=(t>>3)&1&&!reduce?1:0;L.claws=1}else if(md==='chew'){L.claws=1;L.open=(e.lf.t>>2)&1;L.look='glad'}else if(md==='fed')L.look='glad';
  put(ctx,mk(`${L.f}|${L.out}|${L.claws|0}|${L.open||0}|${L.look}|${L.reach|0}|${L.lift|0}`,P=>crab(P,L)),X,Y);
  if(e.cd>34&&!mode){const x=X+fl*14,y=Y-1;dot(ctx,x,y-2,WHITE,1,2);dot(ctx,x+fl*2,y,WHITE,2,1);dot(ctx,x,y+2,WHITE,1,2)}
}

/* ---------- clownfish, and what it turns into ---------- */
/* each knock puffs it up, darkens it and shortens its temper; the third splits the round fish open into a lantern piranha: the bands are still there, faded */
const CF=[['#7a2c12','#bf5417','#f0812a','#ffae52','#ffd89a'],['#5a2114','#94401a','#c9611f','#e58a3c','#f4b878'],['#33141a','#5f2420','#8c3a26','#b25a35','#d08a58']],CW=[['#b9a89c','#f3e6d8','#ffffff'],['#9a8478','#d3bfae','#efe0d0'],['#6d5a56','#9c857a','#bfa898']];
const PI=['#0c1020','#171f36','#26324f','#3d4f76','#6a83ad'],BAND=['#3a3440','#6b5a5e','#93807a'],IV=['#a59f8c','#f4efdf'];
function fan(P,u,v,l,sp,sw,R,ray){P.part(()=>P.poly([[u+1,v-1.2],[u-l*.6,v-sp*.8+sw],[u-l,v-sp+sw*1.4],[u-l*.72,v+sw],[u-l,v+sp+sw*1.4],[u-l*.6,v+sp*.8+sw],[u+1,v+1.2]],(U,V)=>(Math.floor(Math.abs(V-v-sw)*1.1)&1&&U<u-l*.35)?ray:R))}
function clown(P,{n=0,f=0,hurt=0,look='',mouth=0,thin=0,fins=0}){
  const C=CF[n],Wt=CW[n],ru=(6.6+n*.3-(hurt?1:0))*(thin?.72:1),rv=4.3+n*1.15+(hurt?.9:0),w=f/6*TAU,sw=Math.sin(w)*1.7;
  P.bend=u=>u<0?Math.sin(w-.7)*u*u*-.012:0;
  fan(P,-ru+.4,0,4.6-(thin?2:0),3.1,sw,C[2],C[1]);
  /* back fin: two humps, laid flat when it is hurt; spines out once it is at its puffiest */
  P.part(()=>{const r=hurt||n===2?1:0;P.poly([[2.8,-rv+1.2],[1.6,-rv-2+r],[-.4,-rv-1.1+r*.4],[-2,-rv-1.7+r+sw*.15],[-4.2,-rv+2]],(U)=>Math.floor(U)&1?C[1]:C[2]);P.poly([[-.6,rv-1.2],[-2.4,rv+1.6-r],[-3.8,rv-1.6]],C[1])});
  if(n===2)for(let k=0;k<9;k++){const a=k/9*TAU+.35;if(Math.abs(Math.cos(a))>.93)continue;P.limb([[Math.cos(a)*ru*.85,Math.sin(a)*rv*.85],[Math.cos(a)*(ru+1.7),Math.sin(a)*(rv+2.1)]],.6,.4,'#e0b088')}
  P.part(()=>P.ell(0,0,ru,rv,C,{n:2.15,up:.06,dith:.25,f:(a,b,tn,X,Y,k)=>{const c=a*6.6+b*b*1.4,i=k>2?2:k>1?1:0;   /* two white bands, a dark line behind each */
    if(Math.abs(c-.7)<1||Math.abs(c+3.9)<.7)return Wt[i];if(Math.abs(c+.8)<.5||Math.abs(c+5)<.45)return C[0];return b>.5&&k>0?C[Math.max(1,k-1)]:undefined}}));
  /* the fin at its side, rowing */
  P.part(()=>P.limb([[-.2,1.4],[-1.8,2.4+(fins?-2.6:Math.sin(w+1)*1.2)]],1,.8,[C[1],C[3]]),C[0]);
  const eu=Math.round(ru*.5),ev=-Math.round(rv*.42)-1;
  if(hurt)P.rows(['k.k','.k.','k.k'],eu,ev,EYE);
  else if(look==='glad')P.rows(['.k.','k.k'],eu,ev+1,EYE);else if(look==='shut')P.px(eu,ev+1,INK,3,1);
  else{P.px(eu-1,ev,C[0],1,2);P.px(eu,ev,WHITE,2,3);P.px(eu+1,ev+(look==='up'?0:1),INK,1,2);if(n)P.px(eu-1,ev-1,C[0],3,1);if(n>1){P.px(eu,ev,C[0],2,1);P.px(eu+1,ev+1,RED2,1,1)}}
  const mu=Math.round(ru)-1;if(hurt||mouth)P.px(mu-1,1,'#4a1016',2,2);else if(n)P.px(mu-2,2,C[0],3,1);else P.px(mu-1,2,C[0],2,1);
}
/* seen from the front, for the two steps in the middle of a turn */
function clownFront(P,n,f){const C=CF[n],Wt=CW[n],rv=4.3+n*1.15,sw=(f&1)?1:-1;for(const s of [-1,1])P.part(()=>P.limb([[s*3,1],[s*(5.6+n*.6),1.4+sw]],1.3,.9,[C[1],C[3]]));P.part(()=>P.limb([[0,-rv+1],[0,-rv-1.4]],1.1,.7,C.slice(1,4)));
  P.part(()=>P.ell(0,0,3.6+n*.8,rv,C,{f:(a,b,tn,X,Y,k)=>Math.abs(b+.62)<.17?Wt[1]:undefined}));for(const u of [-3,1]){P.px(u,-1,WHITE,2,2);P.px(u<0?-2:1,0,INK)}P.px(-1,2,C[0],2,1)}
/* g: 0 (its own size) .. 1 (grown); open: how far the jaw hangs 0..1; rip: teeth pushed out so far; long: stretched into the lunge */
function piranha(P,{g=1,open=.4,f=0,rip=1,long=0,lure=0}){
  const ru=6.6+g*2.9+long*1.4,rv=4.6+g*2.6-long*.9,w=f/6*TAU,sw=Math.sin(w)*2.2,hu=-ru*.12,hv=rv*.1,up=.2+open*.42,dn=.24+open*.62;
  P.bend=u=>u<0?Math.sin(w-.7)*u*u*-.012:0;
  fan(P,-ru+.6,0,5+g,3.4+g*1.6,sw,PI[2],PI[1]);
  P.part(()=>{const s=[[ru*.35,-rv*.8]];for(let k=0;k<5;k++){const u=ru*.25-k*ru*.26;s.push([u-.2,-rv-2.4+k*.35+(k===0?.6:0)],[u-1.3,-rv+.2+k*.25])}s.push([-ru*.85,-rv*.3]);P.poly(s,(U,V)=>V<-rv-.8?PI[4]:PI[2]);P.poly([[-1,rv-1],[-3.4,rv+2],[-5,rv-1.6]],PI[2])});   /* a torn back fin */
  const wedge=(u,v)=>{const x=u-hu,y=v-hv;return x>0&&y>-x*up&&y<x*dn};
  P.part(()=>{
    P.ell(0,0,ru,rv,PI,{f:(a,b)=>{const u=a*ru,v=b*rv;return wedge(u,v)&&u-hu<ru*.62?(u-hu<ru*.24?'#2c050a':v>hv+(u-hu)*dn-1.6?'#c8323a':'#7a0f18'):null}});   /* down its throat */
    P.ell(0,0,ru,rv,PI,{up:-.12,f:(a,b,tn,X,Y,k)=>{const u=a*ru,v=b*rv;if(wedge(u,v))return P.get(X,Y)||null;const c=a*6.6+b*b*1.1;
      if(Math.abs(c+3.4)<.55&&k>0)return BAND[clamp(k-1,0,2)];const x=u-hu,l=Math.abs(v-hv-x*dn);if(x>0&&(l<1||Math.abs(v-hv+x*up)<1))return PI[3];return undefined}});
    /* the lower jaw juts past the upper */
    const ja=Math.atan(dn),J=ru*1.02;P.limb([[hu+J*.5*Math.cos(ja),hv+J*.5*Math.sin(ja)+1.1],[hu+J*Math.cos(ja)+.6,hv+J*Math.sin(ja)+.3]],1.7,1.2,PI.slice(0,4))});
  /* teeth: long and uneven, the front ones the longest */
  const T0=Math.round(ru*.95),n=T0-2;for(let k=2;k<T0;k+=2){const a=k/n,l=Math.max(1,Math.round((1.4+a*2.2-(k%4?0:.9))*rip)),yu=hv-k*up,yl=hv+k*dn;for(let i=0;i<l;i++){P.px(Math.round(hu+k),Math.round(yu)+i,i===l-1&&l>1?IV[0]:IV[1]);if(open>.12)P.px(Math.round(hu+k)+1,Math.round(yl)-1-i,i===l-1&&l>1?IV[0]:IV[1])}}
  /* eye: small, pale, no lid */
  const eu=Math.round(ru*.16),ev=-Math.round(rv*.62);P.part(()=>P.px(eu,ev,'#f2f4d8',3,3),PI[0]);P.px(eu+2,ev+1,INK);P.px(eu-1,ev-1,PI[4],2,1);P.px(eu+1,ev,PI[1],3,1);
  if(g>.3){const l=g*7,lx=ru*.55+l*.35+lure,lv=-rv-2-l*.35;P.limb([[ru*.1,-rv+.6],[ru*.2+1,-rv-3-l*.3],[lx-.5,lv-1.6],[lx+.4,lv]],.6,.5,PI[4]);P.part(()=>P.px(Math.round(lx),Math.round(lv),'#bff4ff',2,2),PI[1]);P.px(Math.round(lx),Math.round(lv),WHITE)}
}
function bubbles(ctx,x,y,a,n,sp){for(let k=0;k<n;k++){const s=(k/(n-1)-.5)*2,X=Math.round(x+s*(2+a*sp)+Math.sin(a*.4+k)),Y=Math.round(y-a*(.25+hash(k,3)*.35)-Math.abs(s)*-1);if(bay(X,Y)<(a-10)/16)continue;if(k&1)dot(ctx,X,Y,'#bfe6ff');else{dot(ctx,X,Y-1,'#8fd2ff');dot(ctx,X-1,Y,'#8fd2ff');dot(ctx,X+1,Y,'#5a9cc8');dot(ctx,X,Y+1,'#5a9cc8')}}}
function drawFish(ctx,S,e,X,Y,t,reduce,mode){
  const fl=e.dir<0?-1:1,swim=reduce||e.fz>0?0:wave(t+((e.hy*3)|0),6,e.m?3:e.n?4:6),mk=(key,f)=>frame(`fish|${fl}|${key}`,()=>{const P=painter(48,44,24,24,0,fl);f(P);return P},mode);
  if(e.m===0){
    const n=Math.min(2,e.n),md=mood(e),turn=since(e,'fl',fl,t),ms=since(e,'m',0,t),calm=e.n===0&&e.cd>38&&e.cd<=FISH.rest&&ms<1e9&&was(e,'m')===3;
    if(calm&&!reduce){   /* the lunge spent, it lets the air out and is a clownfish again */
      const a=FISH.rest-e.cd;if(a<6)put(ctx,mk(`deflate|${a>>1}`,P=>piranha(P,{g:.7-(a>>1)*.3,open:.2,rip:1-(a>>1)*.4})),X,Y);
      else put(ctx,mk(`c|0|${(a>>1)&3}|s`,P=>clown(P,{n:a<12?1:0,f:(a>>1)&3,look:'shut',mouth:1})),X+((a>>1)&1?1:0),Y);
      if(!mode)bubbles(ctx,X+fl*6,Y-3,a,7,.4);return}
    const L={n,f:swim,look:(t+(e.hy|0))%160<5&&!reduce?'shut':''},k=e.n&&e.cd>0?45-e.cd:99;
    if(k<13){L.hurt=1;L.fins=1}
    if(e.fz>0){L.look='shut';L.f=0}else if(md==='see'){L.look='up';L.mouth=1}else if(md==='go')L.mouth=(t>>3)&1;else if(md==='chew'){L.look='glad';L.mouth=(e.lf.t>>2)&1}else if(md==='fed')L.look='glad';
    if(turn<8&&!reduce&&k>12){if(turn>1&&turn<6){put(ctx,mk(`front|${n}|${turn>>1&1}`,P=>clownFront(P,n,turn>>1)),X,Y);return}L.thin=1}
    const jx=!reduce&&k<10?((k>>1)&1?1:-1):n===2&&!reduce&&t%50<6?((t>>1)&1):0;
    put(ctx,mk(`c|${n}|${L.f}|${L.look}|${L.hurt|0}|${L.mouth|0}|${L.thin|0}`,P=>clown(P,L)),X+jx,Y+(e.fz>0&&!reduce?Math.round(Math.sin(t*.06)):0));if(e.fz>0&&!mode)stars(ctx,X,Y-8,t,reduce);
    if(!mode&&!reduce){if(k<24&&k>2)bubbles(ctx,X+fl*7,Y-5,k,5,.35);else if(!e.fz&&(t+(e.hy*5|0))%130<30){const a=(t+(e.hy*5|0))%130;dot(ctx,X+fl*(9+(a>>4)),Y-2-(a>>1),'#8fd2ff',a>18?2:1,a>18?2:1)}}
    return;
  }
  since(e,'m',e.m,t);
  const nr=clamp(1-Math.hypot(S.p.x+9-e.x-6,S.p.y+12-e.y-5)/70,0,1),lure=reduce?0:Math.round(Math.sin(t*.14)*1.2);
  if(e.m===1){   /* the turn, FISH.tell steps: it goes dark and stiff, shakes, splits along the jaw, and the teeth come through while it swells */
    const g=1-e.t/FISH.tell,k=Math.min(7,(g*8)|0),jx=reduce?0:(t>>1)&1?1:-1;
    if(k<2)put(ctx,mk(`t${k}`,P=>{clown(P,{n:2,look:'up'});P.each(c=>c===INK?c:k?PI[clamp(CF[2].indexOf(c),0,4)]===undefined?BAND[1]:CF[2].includes(c)?PI[CF[2].indexOf(c)]:c===WHITE?'#f2f4d8':BAND[1]:c)}),X+jx,Y);
    else put(ctx,mk(`t${k}`,P=>piranha(P,{g:(k-1)/6,open:[0,0,.05,.12,.25,.45,.75,1][k],rip:Math.min(1,(k-1)/4)})),X+(k<6?jx:0),Y);
    if(!mode&&!reduce&&g>.2)bubbles(ctx,X,Y-6,(e.t*2)%26,5,.6);return}
  if(e.m===2){const far=nr>.45?2:nr>.2?1:0,o=reduce?.6:[.32,.55,.85][far]+((t>>2)&1?.1:0);   /* the chase: it chews the water, wider the nearer he is */
    put(ctx,mk(`h${swim}|${o.toFixed(2)}|${lure}`,P=>piranha(P,{open:o,f:swim,lure})),X,Y);
    if(!mode&&!reduce)for(let n=0;n<3;n++){const a=(t+n*7)%20,x=Math.round(X-fl*(13+a*.6)),y=Math.round(Y-1+Math.sin(n*2.1+a*.3)*3-a*.2);if(a<16)dot(ctx,x,y,n?'#8fd2ff':'#5a9cc8',a<7?2:1,a<7?2:1)}return}
  const c=FISH.lunge-e.t,shut=c>8;   /* the lunge: jaw at its widest going in, slammed at the end of it */
  put(ctx,mk(`l${shut?1:0}|${swim&1}`,P=>piranha(P,{open:shut?0:1.15,long:shut?.3:1,f:swim&1?1:4})),X,Y);
  if(!mode&&!reduce){for(let n=0;n<4;n++)dot(ctx,X-fl*(12+n*3+((c*3+n*5)%7)),Y-4+n*3,'#8fd2ff',3,1);if(shut&&c<13)for(const [a,b] of [[0,-5],[3,-2],[3,3],[0,6]])dot(ctx,X+fl*(11+a),Y+b,WHITE,b===-2||b===3?2:1,b===-2||b===3?1:2)}
}

/* ---------- ember sprite ---------- */
/* a flame with a temper: a coal for a face, two licks for arms, its tip dragging behind the way it drifts. He comes near and it flares. Smothered it is only
   the coal, asleep and smoking; then cracks, a shiver, and a lick of flame before it is lit */
const FL=['#7a2a10','#c4501a','#ee8530','#ffbb57','#fff0c2'],CO=['#171110','#2c2320','#463a35','#6d5e55','#988678'],FOUT='#43150a';
function flame(P,{f=0,lean=0,big=0,look='',mouth=0}){
  const q=f/6*TAU,tip=-8.6-big*1.6+Math.sin(q*2)*.8,sx=-lean*1.7;
  const bx=v=>{const k=clamp((2-v)/11,0,1);return sx*k*k*1.8+Math.sin(q+v*.55)*k*1.3},hw=v=>{if(v<tip||v>4.9)return 0;const k=(v-tip)/(2-tip);return v>1?4.7*Math.sqrt(Math.max(0,1-((v-1)/4)**2)):4.7*Math.pow(clamp(k,0,1),1.25)+.35};
  P.part(()=>{
    for(const s of [-1,1]){const w=Math.sin(q+s)*1.1;P.limb([[s*3,2.2],[s*(5.2+big*.5),.6+w*.4],[s*(5.8+big*.6)+sx*.3,-2-big+w]],1.2,.45,[FL[1],FL[2]])}   /* licks at its sides */
    P.area(-9,-13,9,6,(u,v)=>{const w=hw(v),d=Math.abs(u-bx(v));if(d>w)return null;const e=w-d;return e<1?FL[1]:e<2.1||v<-4.6?FL[2]:v>3.4?FL[2]:FL[3]});
    P.area(-9,-13,9,6,(u,v)=>{const w=hw(v)-2.4,d=Math.abs(u-bx(v)*.8);return v>-3.6+Math.sin(q*2+1)*.6&&d<=w&&v<3.6?FL[4]:P.get(0,0)&&null});
  },FOUT);
  const E={k:'#3a120a',w:WHITE};
  if(look==='up'){P.rows(['k....k','kk..kk','.k..k.'],-3,-1,E)}else if(look==='see')P.rows(['kk..kk','kw..kw','kk..kk'],-3,-1,E);else if(look==='glad')P.rows(['.k..k.','k.kk.k'],-3,0,E);else if(look==='blink')P.rows(['kk..kk'],-3,1,E);else P.rows(['.k..k.','.k..k.'],-3,0,E);
  if(mouth)P.px(-1,2,'#7a2a10',2,mouth);
}
/* st: 0 cold .. 3 about to light; look: '' asleep, 'wide' */
function coal(P,st,look){
  P.part(()=>P.ell(0,1,4,3.7,CO,{n:2.4,dith:.5,f:(a,b,tn,X,Y,k)=>{const h=hash(X>>1,(Y+3)>>1);if(st&&h<st*.13+.06)return st>2?FL[3]:st>1?FL[2]:FL[1];return h>.88&&k<4?CO[k+1]:undefined}}),st>2?FOUT:INK);
  P.px(-3,-3,CO[3],2,1);P.px(1,-3,CO[2],2,1);
  if(look==='wide'){P.px(-3,0,FL[4],2,2);P.px(1,0,FL[4],2,2);P.px(-2,1,INK);P.px(2,1,INK)}else{P.px(-3,1,'#0b0807',2,1);P.px(1,1,'#0b0807',2,1);P.px(-3,2,CO[3],2,1);P.px(1,2,CO[3],2,1)}
}
/* a ball of smoke, thinning with age */
function smoke(ctx,x,y,r,a,c1='#a9a39b',c2='#6f6a64'){for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){if(i*i+j*j>r*r+.6)continue;const X=x+i,Y=y+j;if(bay(X,Y)<a)continue;dot(ctx,X,Y,i+j*1.4<-r*.2?c1:c2)}}
function drawEmber(ctx,S,e,X,Y,t,reduce,mode){
  const mk=(key,f)=>frame(`ember|${key}`,()=>{const P=painter(36,36,18,20);f(P);return P},mode),lit=e.st===0,a=since(e,'st',e.st,t),md=mood(e),nr=near(S,e,56);
  if(!lit){
    const st=e.t>=EMBER.warn?0:e.t>38?1:e.t>18?2:3,sh=reduce||!st?0:st>2?((t>>1)&1?1:-1):(t>>2)%6===0?1:0;
    if(st>2)put(ctx,mk(`lick${reduce?0:(t>>2)&1}`,P=>P.part(()=>{const k=reduce?0:(t>>2)&1;P.limb([[0,-1],[k?1:-1,-4.5],[k?-.6:.8,-7]],1.6,.4,[FL[1],FL[2],FL[3]])},FOUT)),X+sh,Y);
    put(ctx,mk(`coal${st}`,P=>coal(P,st,st>1?'wide':'')),X+sh,Y);
    if(mode)return;
    if(a<16&&!reduce)for(let n=0;n<5;n++){const s=(n-2)/2;smoke(ctx,Math.round(X+s*(2+a*.5)),Math.round(Y-1-a*(.5-Math.abs(s)*.2)),a<8?3:2,.1+a/17)}   /* put out: a gasp of smoke */
    const N=reduce?1:3;for(let k=0;k<N;k++){const q=reduce?.35:((t+k*18)%54)/54;if(st>2&&k)continue;smoke(ctx,Math.round(X+Math.sin(q*5+k*2)*(1+q*2.2)),Math.round(Y-5-q*15),q<.3?1:2,.12+q*.95)}
    if(st>1&&!reduce)for(let n=0;n<3;n++){const q=((t+n*7)%20)/20;dot(ctx,Math.round(X+(n-1)*3+Math.sin(q*6+n)),Math.round(Y-3-q*10),n?FL[2]:FL[3])}
    return}
  const L={f:reduce?0:wave(t,6,4),lean:reduce?0:clamp(Math.round(e.dx*5),-2,2),look:(t+(e.hx|0))%180<5&&!reduce?'blink':''};
  if(nr>.12){L.big=nr>.4?2:1;L.look='up';L.mouth=nr>.4?2:1}
  if(a<12&&!reduce){L.big=a<6?3:1;L.look='see'}
  if(md==='see'){L.look='see';L.big=reduce?0:(e.fd.t>>2)&1;L.mouth=1}else if(md==='go'){L.look='see';L.mouth=1}else if(md==='chew'){L.look='glad';L.mouth=((e.lf.t>>2)&1)+1}else if(md==='fed'){L.look='glad';L.mouth=1}
  put(ctx,mk(`${L.f}|${L.lean}|${L.big|0}|${L.look}|${L.mouth|0}`,P=>flame(P,L)),X,Y);
  if(mode||reduce)return;
  for(let n=0;n<3;n++){const q=((t+n*13)%36)/36,x=Math.round(X-L.lean*q*4+Math.sin(q*7+n*2)*2.4),y=Math.round(Y-8-q*13);if(bay(x,y)<q*.9)continue;dot(ctx,x,y,q<.35?FL[3]:q<.7?FL[2]:FL[1])}
  if(a<14)for(let n=0;n<8;n++){const an=n/8*TAU,r=5+a*1.1;dot(ctx,Math.round(X+Math.cos(an)*r),Math.round(Y+Math.sin(an)*r*.8),a<7?FL[3]:FL[2])}   /* lit again: a ring of sparks */
}

/* ---------- slag beetle ---------- */
/* one dome of cooled iron, blue-grey against the warm rock, split by a seam that still glows; a dark head with one white eye and a stag's pale jaws; six
   legs that grip. Knocked loose, the back swings out flat, a ledge with a pale lip, and the soft thing under it hangs there kicking */
const SL=['#181b24','#38435a','#5a6c88','#8ba1b8','#cfdfe8'],HOT=['#7a2a12','#c4521c','#ff9a3a'],UN=['#6e4a3a','#a87f62','#d9b48c','#f2dcb8'],LG=['#4b5d78','#8199b4','#c9dbe6'],HD=['#1c2337','#2c3856','#3f5078','#5d739c'],BH=['#7f93a8','#c3d3de','#f4fbff'];
function beetleShape(P,{f=0,jaw=0,hot=0,tuck=0,look=''}){
  const q=f/6,hx=4.3-tuck*1.6;
  const leg=(hip,ph,far)=>{const k=(q+ph)%1,sp=hip>1?1.6:hip<-3?-1.8:0,ft=hip+sp+(k<.5?1.6-k*6.4:-1.6+(k-.5)*6.4),up=k<.5?0:Math.sin((k-.5)*TAU)*1.5;P.part(()=>P.limb([[hip,2],[hip+sp*.8,2.2-up*.4],[ft,3.7-up]],.85,.7,far?LG.slice(0,1).concat(LG[0]):LG))};
  leg(4,.5,1);leg(.6,0,1);leg(-3.6,.5,1);
  /* the back: one high dome, heat only down its seam */
  P.part(()=>P.ell(-2.4,.2,6,5.6,SL,{up:.1,dith:.2,f:(x,y,tn,X,Y,k)=>{if(y>.34)return null;if(k===4&&x*x+y*y<.55)k=3;const c=x-.2+y*y*.25;return Math.abs(c)<.085?HOT[clamp(hot+(y>-.4?1:0),0,2)]:SL[k]}}));
  leg(2.2,0);leg(-1.6,.5);leg(-5,0);
  /* the head, dark and in front, one white eye, and a stag's two pale jaws: they part as he comes near */
  const g=jaw*1.1;for(const [v,c,w] of [[.9,1,BH.slice(0,2)],[-.3,-1,BH]])P.part(()=>P.limb([[hx+1.6,v+c*.6],[hx+3.6,v+c*(2+g)],[hx+5.4,v+c*(1.5+g)],[hx+6,v+c*(.3+g)]],1,.6,w));
  P.part(()=>P.ell(hx,.5,2.9,2.9,HD,{up:-.1,dith:.15}));
  const eu=Math.round(hx),dim=look==='shut'||look==='glad';if(dim){P.px(eu,0,'#c9dbe6',2,1);if(look==='glad'){P.px(eu-1,1,'#c9dbe6');P.px(eu+2,1,'#c9dbe6')}}else{P.px(eu,-1,WHITE,2,3);P.px(eu+1,0,INK,1,2)}
}
/* the ledge: w by h, flat, its lip on the collision's top. wall: 1 the rock is on the right, -1 on the left, 0 it lies on a floor or a ceiling. hot 0..3 */
function ledgeShape(P,w,h,hot){
  const a=w/2,b=h/2;P.area(-a,-b,a,b,(u,v,X,Y)=>{const i=Math.floor(u+a),j=Math.floor(v+b);if(i>=w||j>=h)return null;if((i===0||i===w-1)&&(j===0||j===h-1&&h<8))return j===0?SL[1]:null;
    if(i===0||i===w-1||j===h-1)return SL[0];if(j===0)return hash(i,3)<.25?SL[3]:SL[4];if(j===1)return SL[3];
    if(i===(w>>1)||i===(w>>1)-1)return HOT[clamp(hot-(j>3?1:0),0,2)];return SL[2]});
}
/* the soft body: hanging under the ledge (or tucked beside it), three little legs, its eyes swimming */
function soft(P,k,look){for(const [u,d] of [[-2.4,0],[0,1],[2.4,0]]){const s=(k+d)&1?.9:-.9;P.limb([[u,1.5],[u+s*.5,3],[u+s,4.4]],.6,.5,UN[0])}
  P.part(()=>P.ell(0,.4,3.6,2.2,UN,{f:(a,b,tn,X,Y,q)=>Math.abs((a*3.6+9)%2.4-1.2)<.35&&q>0?UN[q-1]:undefined}));
  if(look)P.rows(['ww.ww','wk.wk'],-2,0,EYE);else P.rows(['k.k','.k.'].map(r=>r+r),-3,0,EYE)}
function drawBeetle(ctx,S,e,X,Y,t,reduce,mode){
  const st=since(e,'open',e.wrap>0?1:0,t);
  if(e.wrap>0){
    const w=Math.round(e.w),h=Math.round(e.h),wob=e.wrap<BEETLE.wob,late=e.wrap<24,hot=wob?(late?2:1):0,j=wob&&!reduce&&(late||(e.wrap>>2)%4===0)?((t>>1)&1?1:-1):0;
    const k=reduce?0:(t>>(wob?2:4))&1,under=e.gx||e.gy<0,bx=X+(e.gx?e.gx*3:0),by=e.gx||e.gy<0?Y+(h>>1)+3:Y;
    const drop=st<8&&!reduce?Math.round((8-st)*.4):0;
    if(under)put(ctx,frame(`soft|${k}|${wob?1:0}`,()=>{const P=painter(20,20,10,8);soft(P,k,wob);return P},mode),bx+j,by-drop);
    else{const s=e.dir<0?-1:1;put(ctx,frame(`side|${s}|${k}|${wob?1:0}`,()=>{const P=painter(24,20,12,10,0,s);P.limb([[-1,1.6],[2,3.4+k*.4]],.6,.5,UN[0]);P.part(()=>P.ell(0,1.6,2.6,1.9,UN));if(wob){P.px(0,0,WHITE,2,2);P.px(1,1,INK)}else P.px(0,1,INK,2,1);return P},mode),X+s*(w>>1)+s,Y)}
    put(ctx,frame(`ledge|${w}|${h}|${hot}`,()=>{const P=painter(w+8,h+8,(w>>1)+4,(h>>1)+4);ledgeShape(P,w,h,hot);return P},mode),X+j,Y);
    if(mode)return;
    if(!wob)stars(ctx,X,Y-(h>>1)-3,t,reduce);
    if(st<20&&!reduce)for(let n=0;n<7;n++){const s=n&1?1:-1,x=Math.round(X+s*(3+st*(.4+hash(n,1)*.6))),y=Math.round(Y-2-st*(.7+hash(n,4)*.8)+st*st*.075);dot(ctx,x,y,n%3?SL[2]:HOT[2],n%3===1?2:1,n%3===1?2:1)}   /* slag knocked off it */
    return}
  const a=Math.atan2(-e.gx,e.gy),fl=e.ax*e.dir*Math.cos(a)+e.ay*e.dir*Math.sin(a)>=0?1:-1,free=e.grace?BEETLE.grace-e.grace:99,turn=since(e,'fl',fl,t),md=mood(e),nr=near(S,e,60);
  const L={f:e.lo===e.hi||e.grace?0:((Math.floor(Math.abs(e.u-e.lo)*e.dir/1.07)%6)+6)%6,hot:reduce?1:[0,1,1,2,1,1][wave(t,6,14)]};
  if(nr>.12){L.jaw=nr>.4?2:1;L.hot=nr>.4?2:1}
  if(!reduce&&(e.lo===e.hi&&(t%90)<16||e.grace&&free>18))L.jaw=(t>>2)&1;
  if(turn<8&&!reduce)L.tuck=turn<2||turn>5?1:2;
  if(free<20){L.tuck=free<10?2:1;L.hot=2;L.look='shut'}
  if(md==='see'){L.jaw=2}else if(md==='go'){L.jaw=(t>>3)&1&&!reduce?2:1}else if(md==='chew'){L.jaw=(e.lf.t>>2)&1;L.look='glad'}else if(md==='fed'){L.look='glad';L.jaw=0}
  put(ctx,frame(`beetle|${a.toFixed(2)}|${fl}|${L.f}|${L.jaw|0}|${L.hot}|${L.tuck|0}|${L.look||''}`,()=>{const P=painter(32,32,16,16,a,fl);beetleShape(P,L);return P},mode),X+(free>3&&free<14&&!reduce?((t>>1)&1?1:-1):0),Y);
  if(free<12&&!mode&&!reduce)for(let n=0;n<4;n++)smoke(ctx,Math.round(X+(n-1.5)*(3+free*.4)),Math.round(Y-3-free*.5),1,free/12);
}

/* ---------- geyser vent ---------- */
/* a chimney of ash rock. It wakes in order: the seams in it take heat, it swells and shakes, stones jump on its lip, steam whistles out thin and fast;
   then the column stands as wide as it burns, and falls apart into mist that harms nobody */
const AS=['#1d1817','#39312e','#5a4f49','#80736a','#ab9d90'],ST=['#6f6a64','#958f87','#bdb7ad','#e2ddd2','#fbf7ec'];
/* origin: the floor under its middle. heat 0 cold .. 4; swell: px */
function chimney(P,heat,swell,open){
  P.part(()=>{P.poly([[-7,0],[-6,-1.6],[-4.6,-2.4],[-3.8-swell*.5,-5.2],[-2.6-swell*.5,-6.6-swell],[2.8+swell*.5,-6.4-swell],[3.9+swell*.5,-4.6],[4.8,-2],[6.2,-1.4],[7,0]],(u,v,X,Y)=>{const k=clamp(Math.floor(2.7-u*.34+(-v-3)*.12+(bay(X,Y)-.5)*.9),0,4);return hash(X>>1,Y>>1)<.17&&k?AS[k-1]:AS[k]})});
  P.px(-2-(open?1:0),Math.round(-7-swell),INK,open?6:4,1);P.px(-2,Math.round(-6-swell),heat?HOT[Math.min(2,heat-1)]:'#0d0908',4,1);
  P.px(-3,Math.round(-7-swell),AS[4],1,1);
  /* seams, lit from below as it wakes */
  const C=[[[-1,-5],[-2,-4],[-1,-3],[-2,-2],[-3,-1]],[[2,-5],[2,-4],[3,-3],[2,-2]],[[-4,-2],[-5,-1]],[[4,-2],[5,-1]]];C.forEach((s,i)=>s.forEach(([u,v],j)=>{const on=heat>i*.8+j*.35;P.px(u,v,on?HOT[clamp(heat-1-(j>2?1:0),0,2)]:AS[0])}));
}
/* one 24 px tile of the column: core: the jet, bright and narrow; else the billow round it. Both wrap top to bottom, so they scroll without a seam */
function columnTile(P,core){
  const H=24;P.area(-9,0,9,H,(u,v,X,Y)=>{const p=v/H*TAU;
    if(core){const c=Math.sin(p+.4)*1.1+Math.sin(p*3)*.5,w=2.7+Math.sin(p*2+1)*.7,d=Math.abs(u-c);if(d>w)return null;const s=Math.floor(v/3+hash(Math.floor(u+9),5)*7);return hash(Math.floor(u+9),s%8)<.16?'#e9a45c':d>w-1?ST[3]:ST[4]}
    const l=4.7+Math.sin(p*2)*.6+Math.sin(p*5+1)*.45,r=4.7+Math.sin(p*2+2.2)*.6+Math.sin(p*4)*.45;if(u<-l||u>r)return null;const n=Math.sin(p*3+u*.8)+Math.sin(p*2-u*.6);return u<-l+1?ST[2]:u>r-1.2?ST[0]:ST[clamp(Math.floor(1.9+n*.5-u*.16+(bay(X,Y)-.5)*.9),0,3)]});
}
/* its head: billows rolling outward. f 0..3 */
function crown(P,f){const q=f/4;P.part(()=>{for(const [u,v,r,k] of [[-3.9,1.4,2.4,.5],[3.9,1.6,2.4,.2],[-2.4,-1.2,2.8,.8],[2.8,-1.4,3.1,.1],[0,-2.4,2.8,.6]]){const g=Math.sin((q+k)*TAU);P.ell(u*(1+g*.09),v+g*.5,r+g*.35,r+g*.3,ST,{dith:.5,up:.1})}},null);for(const [u,v] of [[-7,-1],[7,-2],[-3,-6],[4,-6]])if(hash(u*3+f,v)<.55)P.px(u,v,ST[2])}
function drawVent(ctx,S,e,ox,oy,t,reduce,mode){
  const X=e.tx*T+6-ox,Y=(e.ty+1)*T-oy,q=e.q,tel=e.st===1,tt=reduce?0:t,a=since(e,'st',e.st===2?2:0,t);
  const heat=tel?1+Math.min(3,(q*4)|0):e.st===2?4:a<40&&was(e,'st')===2?2:0,sw=tel?(q>.75?2:q>.4?1:0):e.st===2?1:0,sh=tel&&!reduce&&q>.45?((t>>1)&1?1:-1)*(q>.85||(t>>2)&1?1:0):0;
  if(e.st===2){const b=ventBox(e);if(b){const y0=b.y-oy,H=Math.max(1,Y-5-y0);
      for(const core of [0,1]){const f=frame('column'+core,()=>{const P=painter(20,24,10,0);columnTile(P,core);return P},mode),off=reduce?0:(core?t*5:t*2)%24;
        if(!f.c){dot(ctx,X-5,y0,ST[2],10,H);continue}
        for(let y=0,s=off;y<H;){const n=Math.min(24-s,H-y);ctx.drawImage(f.c,0,s,f.w,n,X+f.x,y0+y,f.w,n);y+=n;s=0}}
      put(ctx,frame(`crown${wave(tt,4,4)}`,()=>{const P=painter(24,20,12,12);crown(P,wave(tt,4,4));return P},mode),X,Math.min(y0+2,Y-9));   /* it leaves the mouth first: never through the floor */
      if(!mode&&!reduce){
        if(b.h>T)for(let k=0;k<6;k++){const u=((t+k*5)%26)/26,s=k&1?1:-1,x=Math.round(X+s*(4+u*7+k%3)),y=Math.round(y0-1-u*(1-u)*30+u*u*18);dot(ctx,x,y,k%3?ST[3]:HOT[2],1,u>.5?2:1)}   /* drops thrown off its head */
        for(let k=0;k<4;k++){const u=((t+k*4)%14)/14,s=k&1?1:-1;smoke(ctx,Math.round(X+s*(5+u*6)),Math.round(Y-2-u*3),1,.15+u*.8,ST[3],ST[1])}}}}   /* and spread along the floor */
  put(ctx,frame(`chimney|${heat}|${sw}|${e.st===2?1:0}`,()=>{const P=painter(20,16,10,14);chimney(P,heat,sw,e.st===2);return P},mode),X+sh,Y);
  if(mode)return;
  if(tel){
    const n=1+((q*5)|0),P0=Math.round(24-q*13);   /* thin and slow, then thick and fast */
    for(let k=0;k<n;k++){const u=((tt+k*9)%P0)/P0;smoke(ctx,Math.round(X+Math.sin(k*2.1+u*3)*(1+u*2.4*(1-q*.5))),Math.round(Y-8-sw-u*(7+q*24)),q>.5&&u<.6?2:1,.1+u*.8,ST[4],ST[2])}
    if(q>.4&&!reduce)for(let k=0;k<4;k++){const u=((t*1.5+k*5)%16)/16,s=k&1?1:-1;dot(ctx,Math.round(X+s*(3+k+u*3)),Math.round(Y-6-Math.sin(u*Math.PI)*(3+q*4)+u*5),k&2?AS[3]:HOT[1],k===1?2:1,1)}
    const L=Math.round(q*5);for(let i=1;i<=L;i++)for(const s of [-1,1])dot(ctx,X+s*(6+i)-(s<0?1:0),Y-1+((i*7+(s>0?3:0))>>1&1),i===L?HOT[clamp(heat-2,0,2)]:INK)}   /* the floor cracks away from it */
  else if(e.st===3)for(let k=0;k<2;k++){const u=q-k*.18;if(u>0)smoke(ctx,Math.round(X+Math.sin(u*4+k)*1.8),Math.round(Y-9-u*15),1,.25+u*.75,ST[1],ST[0])}
  else if(e.st===0&&a<34&&!reduce)for(let k=0;k<5;k++){const u=a/34,y=Math.round(Y-10-k*9-u*7);if(y>Y-e.hgt-6)smoke(ctx,Math.round(X+Math.sin(k*2+u*3)*(2+u*4)),y,3,.35+u*.65,ST[1],ST[0])}   /* what is left of it */
}

/* ---------- prism drifter ---------- */
/* a dark crystal with one eye, four splinters circling it. Where it looks is where it burns: the splinters gather in front of the eye before the beam and
   hold it straight while it lasts. Rammed, the eye is a crack and the splinters drop to a slow, lopsided ring */
const PZ=['#1c1440','#33246b','#523c9c','#7d66cf','#b9adf5'],ICE=['#6f86c4','#a9c4f0','#e6f0ff'],AIMS={r:[1,0],l:[-1,0],d:[0,1],u:[0,-1]};
function gem(P,{rot=0,eye='',ax=0,ay=0,cut=0,heat=0}){
  const hw=v=>{const a=Math.abs(v);return a<2.6?5:Math.max(.6,5-(a-2.6)*.93)};
  P.part(()=>P.area(-7,-8,7,8,(u,v,X,Y)=>{if(Math.abs(v)>7)return null;const w=hw(v);if(Math.abs(u)>w)return null;const th=Math.asin(clamp(u/w,-1,1))+rot/6*(Math.PI/3)*1,g=Math.floor(th/(Math.PI/3)+6),f=th/(Math.PI/3)+6-g;
    let k=[1,3,2,1,2,3][((g%6)+6)%6];if(v<-2.6)k=Math.min(4,k+1);else if(v>2.6)k=Math.max(0,k-1);if(u<-w+1.2)k=Math.min(4,k+1);if(f<.16&&Math.abs(v)<2.8)return ICE[1];if(Math.abs(Math.abs(v)-2.6)<.5)return u<0?ICE[2]:PZ[4];
    if(cut&&Math.abs(u*.9+v*.5-1+Math.sin(v*2))<.55)return INK;return PZ[k]}));
  P.px(-1,-7,ICE[2],1,2);
  /* the eye, set toward the way it looks */
  const x=Math.round(ax*2),y=Math.round(ay*2.4);
  if(eye==='gone'){P.part(()=>P.px(x-2,y-1,'#0e0a22',4,2),PZ[0]);P.px(x-2,y-1,PZ[3]);P.px(x+1,y,PZ[3]);P.px(x,y-1,PZ[3]);P.px(x-1,y,PZ[3]);return}
  P.part(()=>{P.px(x-2,y-2,'#f4efff',4,4);P.px(x-3,y-1,'#f4efff',6,2)},INK);
  if(eye==='shut'){P.px(x-3,y-2,PZ[2],6,4);P.px(x-3,y,INK,6,1);return}
  if(eye==='glad'){P.px(x-3,y-2,PZ[2],6,4);P.px(x-2,y-1,INK,4,1);P.px(x-3,y,INK);P.px(x+2,y,INK);return}
  const ix=x-1+ax,iy=y-1+ay;if(eye==='see'){P.px(ix,iy,RED,2,2);P.px(ix,iy,INK);return}
  P.px(ix-(heat>1?1:0)*(ax?0:1),iy-(heat>1&&ax?1:0),heat>1?RED:RED2,2+(heat>1&&!ax?1:0),2+(heat>1&&ax?1:0));P.px(ix,iy,heat?WHITE:RED);
}
/* bound: the crystal lying on its side, a point out past the roots either end, splinters caught in them; hurt: cracked through, its eye out */
const prismBall=hurt=>P=>{P.part(()=>P.area(-10,-6,10,6,(u,v,X,Y)=>{const w=9.4-Math.abs(v-.2)*.8;if(Math.abs(u)>w||Math.abs(v)>5.2)return null;const k=(u<-5?3:u<0?2:u<5?1:0)+(v<-1.6?1:v>3?-1:0);
    if(hurt&&Math.abs(u*.7-v*.8+1+Math.sin(u*1.7))<.6)return INK;if(Math.abs(Math.abs(u)-5)<.5&&Math.abs(v)<4)return u<0?ICE[2]:PZ[4];if(Math.abs(u)>w-1.1&&v<0)return ICE[1];return PZ[clamp(hurt?k-1:k,0,4)]}))};
const prismEyes=hurt=>(P,look)=>{if(hurt){P.part(()=>P.px(-2,1,'#0e0a22',4,2),PZ[0]);P.px(-2,1,PZ[4]);P.px(1,2,PZ[4]);P.px(0,1,PZ[4]);P.px(-1,2,PZ[4]);return}
  P.part(()=>{P.px(-2,-1,'#f4efff',4,5);P.px(-3,0,'#f4efff',6,3)},INK);if(look==='wide'){P.px(-1,0,INK,2,2);P.px(-2,3,PZ[2],4,1);return}P.px(-3,0,PZ[3],6,3);P.px(-2,-1,PZ[3],4,5);P.px(-3,look==='strain'?0:2,INK,6,1)};
const splinter=(ctx,x,y,front,up,mode)=>put(ctx,frame(`splinter|${front?1:0}|${up?1:0}`,()=>{const P=painter(10,10,5,5);P.part(()=>{if(up){P.px(0,-2,front?ICE[2]:ICE[0],1,4);P.px(-1,-1,front?ICE[1]:PZ[2],1,2)}else{P.px(-2,0,front?ICE[2]:ICE[0],4,1);P.px(-1,-1,front?ICE[1]:PZ[2],2,1)}});return P},mode),x,y);
function drawPrism(ctx,S,e,X,Y,t,reduce,mode){
  if(e.wrap)return bound(ctx,e,e.lens?'prism':'prismx',X,Y,t,reduce,mode,12,12,prismBall(!e.lens),prismEyes(!e.lens));
  const [ax,ay]=AIMS[e.aim]||AIMS.r,md=mood(e),free=e.grace?30-e.grace:99,hurt=!e.lens,u=e.per?(e.t%e.per)/e.per:0,on=!hurt&&(!e.per||u<.5),ch=hurt||on?0:clamp((u-.72)/.26,0,1);   /* ch: gathering before the beam */
  const hit=since(e,'lens',e.lens,t),k=on?1:ch*ch*(3-2*ch),L={rot:reduce?0:(Math.floor((e.ph||0)*2.6)%6+6)%6,ax,ay,heat:on?2:ch>.5?1:0,cut:hurt?1:0,eye:hurt?'gone':''};
  if(!on&&!ch&&(t%170)<7&&!reduce)L.eye='shut';if(md==='see'||md==='go')L.eye='see';else if(md)L.eye=hurt?'gone':'glad';
  const sp=(reduce?.7:(e.ph||0)*1.7),P4=[];
  for(let n=0;n<4;n++){const an=sp+n*TAU/4,cx=Math.cos(an)*10,cy=Math.sin(an)*3.2+(hurt?3+((n*5)%3):0),z=Math.sin(an);   /* the ring; gathered: two pairs either side of the line it will burn along */
    const gx=ax*(9+(n>>1)*4)+(ay?(n&1?4:-4):0),gy=ay*(10+(n>>1)*4)+(ax?(n&1?4:-4):0),q=md==='fed'||md==='chew'?0:k;
    P4.push([Math.round(X+cx+(gx-cx)*q),Math.round(Y+cy+(gy-cy)*q),z>0||q>.6,q>.6?!!ay:true])}
  for(const p of P4)if(!p[2])splinter(ctx,p[0],p[1],0,p[3],mode);
  const jx=!reduce&&free<16?((t>>1)&1?1:-1):!reduce&&ch>.8?((t>>1)&1):0;
  put(ctx,frame(`gem|${L.rot}|${L.eye}|${ax}${ay}|${L.heat}|${L.cut}`,()=>{const P=painter(24,28,12,14);gem(P,L);return P},mode),X+jx,Y);
  for(const p of P4)if(p[2])splinter(ctx,p[0],p[1],1,p[3],mode);
  if(mode||reduce)return;
  if(ch>.25)for(let n=0;n<4;n++){const q=((t*1.4+n*6)%22)/22,s=n&1?1:-1,d=16*(1-q);dot(ctx,Math.round(X+ax*(7+d)+(ay?s*d*.5:0)),Math.round(Y+ay*(8+d)+(ax?s*d*.5:0)),n&2?GLINT:RED)}   /* light drawn into the eye */
  if(hurt&&hit<24)for(let n=0;n<8;n++){const an=n/8*TAU+.3,v=.7+hash(n,8)*.7,x=Math.round(X+Math.cos(an)*(4+hit*v)),y=Math.round(Y+Math.sin(an)*(3+hit*v*.7)+hit*hit*.04);if(hit>14&&(hit+n)&1)continue;dot(ctx,x,y,n%3?ICE[2]:RED,n&1?1:2,n&1?2:1)}
  else if(free<99&&!hurt)burst(ctx,X,Y,free,12);
}

export function drawCreature(ctx,S,e,ox,oy,t,reduce,flash){
  if(e.k==='vent')return drawVent(ctx,S,e,ox,oy,t,reduce,flash?3:0);
  const X=Math.round(e.x+e.w/2)-ox,Y=Math.round(e.y+e.h/2)-oy,mode=flash?3:0,f=DRAW[e.k];if(f)f(ctx,S,e,X,Y,t,reduce,mode,ox,oy);
}
const DRAW={moss:drawMoss,puff:drawPuff,crab:drawCrab,fish:drawFish,ember:drawEmber,beetle:drawBeetle,prism:drawPrism};
