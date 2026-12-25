/* Backdrops of the Hub and the Roots: the far and mid layers behind the play layer and the near one in front of it
   (game/scenery.js has the depth rule and the play layer). Each is painted once per room into a canvas as wide as its camera
   needs, then only drawn: three drawImage calls a frame. Colours are final: the light pass never touches the backdrop, so his light
   falls on the rock and props around him and not on a hall a hundred metres behind. No lit flat tops back here: a pale level
   edge would read as a ledge. */
import {T,VW,VH} from './state.js';
import {hash,bay,ramp,n1,n2,buf,toCanvas,tube,curve,bend} from './scenery.js';

export const FAR=.25,MID=.5,NEAR=1.25;
const span=(size,view,f)=>view+Math.ceil(Math.max(0,size-view)*f)+1;
/* where a room px shows on a layer when the camera is centred on it (the camera stops at the room's ends) */
const on=(v,size,view,f)=>{const c=Math.max(0,Math.min(size-view,v-view/2));return v-c+c*f};

/* flat tones, darkest first. The far ones are the lightest things behind him */
const RF=ramp('#0d1a17','#12241e','#183027','#203e30','#2b503a','#3a6746');   /* Roots far: green mist */
const RM=ramp('#09110e','#0d1914','#13231b','#1c3224','#294530','#38593a');   /* Roots mid */
const HF=ramp('#100f18','#171622','#1f1e2d','#2a283c','#38354e','#4a4664');   /* Hub far: violet dusk */
const HM=ramp('#09080e','#100f17','#181722','#232131','#312e44','#423e59');   /* Hub mid */

/* ---------- Roots ---------- */
/* mist in flat bands, brightest around `cy`, with slanted shafts of light one tone up; edges broken by a narrow dither */
function mist(b,C,cy,shafts,seed,k=1){
  for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
    const e=(y-cy)/(b.h*.62);let v=3.7-e*e*3.6+(n2(x/46,y/30,seed)-.5)*1.9;
    for(const s of shafts){const u=(x-s.x+(y*s.k))/s.w;if(u>0&&u<1){v+=(u>.28&&u<.72?1.05:.55)*Math.max(0,1-Math.max(0,y-b.h*.62)/(b.h*.3))}}
    v=v*k+(bay(x,y)-.5)*.5;b.a[y*b.w+x]=C[v<0?0:v>5?5:v|0]}
}
/* a standing trunk: flared at the foot and where it meets the roof; tones [dark, body, lit] */
function trunk(b,x,w,lean,y0,y1,c,seed,grain){
  const h=y1-y0;for(let y=Math.max(0,y0);y<Math.min(b.h,y1);y++){
    const q=(y-y0)/h,m=x+lean*(q-.5)+Math.sin(y*.03+seed)*w*.14,f=1+1.5*Math.exp(-(1-q)*h/(w*.8))+.7*Math.exp(-q*h/(w*.9)),r=w*.5*f*(1+(n1(y*.11,seed)-.5)*.18);
    const a=Math.round(m-r),z=Math.round(m+r);
    for(let i=a;i<=z;i++){if(i<0||i>=b.w)continue;const u=(i-a)/(z-a||1);let t=u<.16?2:u>.74?0:1;
      if(grain){const g=(i-m)/f+Math.sin(y*.05+seed)*1.3+Math.sin(y*.017)*2+99,k=Math.floor(g/5.5),o=g-k*5.5,on=hash(k,Math.floor(y/17+hash(k,seed)*3)+seed);if(o<1&&t&&on<.5)t=0;else if(t===1&&u<.45&&o>1&&o<2&&on<.32)t=2}
      b.a[y*b.w+i]=c[t]}}
}
/* bushes along the bottom: scalloped heaps, some fronds over them */
function heaps(b,base,amp,c,seed,fr=.5){
  for(let x=0;x<b.w;x++){const s=Math.abs(Math.sin(x*.16+Math.sin(x*.043+seed)*2)),h=base+n1(x*.026,seed)*amp+s*4;
    for(let y=Math.max(0,Math.round(b.h-h));y<b.h;y++)b.a[y*b.w+x]=(y-(b.h-h)<1.5&&s>.5)?c[1]:c[0]}
  for(let x=6;x<b.w;x+=17+hash(x,seed)*22|0)if(hash(x,seed+1)<fr)frond(b,x,b.h-base-n1(x*.026,seed)*amp+3,12+hash(x,seed+2)*16,c,seed+x);
}
function frond(b,x,y,L,c,s){
  for(let n=0;n<5;n++){const a=(n-2)*.5+(hash(s|0,n)-.5)*.3,l=L*(1-Math.abs(n-2)*.14);
    for(let k=0;k<l;k++){const q=k/l,X=Math.round(x+Math.sin(a)*k+Math.sign(a)*q*q*5),Y=Math.round(y-k*Math.cos(a)*.9+q*q*q*7),r=Math.round((1-q)*2.4*Math.min(1,k/3));
      b.set(X,Y,c[1]);if(k%2===0)for(let i=1;i<=r;i++){b.set(X-i,Y+i,c[0]);b.set(X+i,Y+i,c[0])}}}
}
/* leaves hanging in from the top edge */
function canopy(b,depth,c,seed){
  for(let x=0;x<b.w;x++){const s=Math.abs(Math.sin(x*.19+Math.sin(x*.05+seed)*2)),d=depth*(n1(x*.021,seed)*1.5-.35)+s*5;for(let y=0;y<d;y++)b.a[y*b.w+x]=d-y<2&&s>.35?c[1]:c[0]}
}
/* bark on a tube: lit along its upper side, dark under, a few long furrows that follow it */
const TB=(c)=>(lit,along,x,y,side)=>{if(lit<-.5)return c[0];const g=(side+Math.sin(along*.05)*.22+2)*2.6,k=Math.floor(g),on=hash(k,Math.floor(along/13+hash(k,3)));if(g-k<.3&&on<.4)return lit>.45?c[1]:c[0];return lit>.46?c[2]:c[1]};
/* a root: a bend whose width tapers. c [dark, body, lit] */
const root=(b,p,q,r,w0,w1,c)=>tube(b,bend(p,q,r),t=>w0+(w1-w0)*t,TB(c));
const vines=(b,x,y,n,c,seed)=>{for(let i=0;i<n;i++){const X=x+i*5+hash(i,seed)*4,L=18+hash(seed,i)*46;for(let k=0;k<L;k++){const px=Math.round(X+Math.sin(k*.09+i)*2);b.set(px,Math.round(y+k),c[k<L*.5?1:0]);if(k>6&&k%6===i%6){b.set(px+1,Math.round(y+k),c[2]);b.set(px-1,Math.round(y+k+1),c[1])}}}};

/* one landmark a room; b the mid layer, x,y where it stands (layer px), h the layer's height. c [dark, body, lit], m the mist behind */
const LAND={
  /* two great roots wound into a gate */
  arch(b,x,y,c,m,s){for(const [o,w] of [[0,9],[13,6]]){tube(b,curve(t=>{const a=Math.PI*(1-t);return [x+Math.cos(a)*(78+o)+Math.sin(t*19+o)*3,y-Math.pow(Math.sin(a),.8)*(118+o)]},40),t=>w*(1.35-Math.sin(t*Math.PI)*.5),TB(c))}
    for(let i=0;i<6;i++){const a=.5+i*.42;root(b,[x+Math.cos(a)*78,y-Math.sin(a)*112],[x+Math.cos(a)*60,y-Math.sin(a)*70],[x+Math.cos(a)*(64-i%3*9),y-Math.sin(a)*(34+i%2*22)],1.6,.6,c)}vines(b,x-30,y-112,5,c,s)},
  /* a hollow stump with the light coming through it */
  hollow(b,x,y,c,m,s){trunk(b,x,150,-8,y-200,y+4,c,s,1);for(let j=-52;j<=52;j++)for(let i=-44;i<=44;i++){const q=(i*i)/(36*36)+(j*j)/(46*46)+(n1(j*.13+9,s)-.5)*.24+(n1(i*.2,s)-.5)*.12;if(q<.82)b.set(x+i,y-112+j,m[q<.3?5:q<.6?4:3]);else if(q<1.02)b.set(x+i,y-112+j,i-j*.5<0?c[0]:c[2])}vines(b,x-20,y-156,6,c,s)},
  /* toadstools as tall as trees, well back in the mist: their caps must never look like steps */
  caps(b,x,y,c0,m,s){const c=[m[1],m[1],m[2]],hi=m[3];for(const [dx,h,r] of [[-84,96,30],[26,136,56],[112,82,26]]){const X=x+dx;tube(b,bend([X+4,y+4],[X-5,y-h*.5],[X,y-h]),t=>r*.17+(1-t)*3,TB(c));
      for(let j=-r;j<=4;j++)for(let i=-r;i<=r;i++){const top=Math.sqrt(Math.max(0,1-(i/r)*(i/r)))*r*.62,lip=j>0?Math.abs(i)<r-j*1.5&&Math.abs(i)>2:false;if(j<=0&&-j<=top){const l=(-i*.6-j*1.1)/r,sp=[[-.5,-.2,.13],[-.1,-.42,.16],[.34,-.3,.12],[.62,-.12,.08],[-.76,-.08,.07],[.12,-.12,.07]].some(q=>Math.hypot(i/r-q[0],(j/r-q[1])*1.5)<q[2]);b.set(X+i,y-h+j,sp?hi:l>.62?hi:l<.0||j>-3?c[0]:c[2])}else if(lip)b.set(X+i,y-h+j,i%3?c[0]:c[1])}}},
  /* the pillar of the world: one trunk the height of the room, roots climbing it, steep: a gentle slope would look like a way up */
  spiral(b,x,y,c,m,s){trunk(b,x,58,10,-20,y+4,c,s,1);const n=Math.ceil(b.h/84)+1;for(let k=0;k<n;k++){const Y=b.h-k*84;tube(b,curve(t=>[x-19+t*40,Y-t*96-Math.sin(t*9)*2],20),t=>1+Math.sin(t*Math.PI)*4.5,TB([c[0],c[1],m[2]]));vines(b,x+6,Y-26,2,c,s+k)}},
  /* roots laid in rings round the shrine, like a nest or an eye */
  halo(b,x,y,c,m,s){for(let j=-66;j<=66;j++)for(let i=-66;i<=66;i++){const d=Math.hypot(i,j)+(n1(Math.atan2(j,i)*3+9,s)-.5)*8;if(d<34)b.set(x+i,y+j,m[d<22?5:4]);else if(d<48&&(bay(x+i,y+j)<.5||d<41))b.set(x+i,y+j,m[4])}
    for(let r=0;r<3;r++)tube(b,curve(t=>{const a=t*Math.PI*2+r*2;return [x+Math.cos(a)*(50+r*11+Math.sin(a*5+r*2)*3),y+Math.sin(a)*(48+r*11+Math.cos(a*4+r)*3)]},48),()=>r===1?5.5:3.6,TB(c));
    for(let k=0;k<9;k++){const a=k*.7+.2;root(b,[x+Math.cos(a)*70,y+Math.sin(a)*68],[x+Math.cos(a+.25)*100,y+Math.sin(a+.25)*92],[x+Math.cos(a+.1)*150,y+Math.sin(a+.1)*140],4,1.5,c)}},
  /* a seed like him, long ago, grown: a split husk, a stem and two great leaves */
  sprout(b,x,y,c,m,s){tube(b,bend([x-4,y-22],[x-20,y-84],[x+6,y-134],30),t=>5.5-t*2,TB(c));
    for(const d of [-1,1]){const L=d<0?66:80;for(let k=0;k<=L;k++){const q=k/L,w=Math.sin(Math.pow(q,.75)*Math.PI)*17,X=x+6+d*k*.94,Y=y-134-Math.sin(q*2.3)*26+q*q*24;for(let j=-w;j<=w*.75;j++){const v=j/w;b.set(Math.round(X),Math.round(Y+j),Math.abs(j)<.8?c[0]:v<-.45?c[2]:(k+Math.abs(j|0))%9===0?c[0]:v>.4?c[0]:c[1])}}}
    for(let j=-34;j<=10;j++)for(let i=-32;i<=32;i++){const q=Math.hypot(i/30,(j+8)/27);if(q>1||(j<-12&&Math.abs(i-Math.sin(j*.9)*3)<(-12-j)*.8))continue;const l=-i/30*.5-(j+8)/27*.8;b.set(x+i,y+j,q>.93?c[0]:l>.38?c[2]:l<-.2?c[0]:(i+40)%8===0?c[0]:c[1])}},
  /* curtains of hanging roots */
  willow(b,x,y,c,m,s){for(let k=0;k<26;k++){const X=x-130+k*10.5+hash(k,s)*6,L=46+Math.sin(k*.45+s)*30+hash(s,k)*34;tube(b,curve(t=>[X+Math.sin(t*4+k)*3,-4+t*L],10),t=>2.4*(1-t)+.7,TB(c))}},
  /* pointed arches of living wood, one behind each gap in the roof, light in the windows */
  nave(b,x,y,c,m,s){for(const o of [-108,0,108]){const X=x+o,w=38,top=y-150;
      for(let j=top;j<y-8;j++)for(let i=-w;i<=w;i++){const k=j<top+62?Math.sqrt(Math.max(0,1-Math.pow(1-(j-top)/62,2))):1,W=w*k;if(Math.abs(i)<W){const v=5.6-Math.abs(i)/W*1.5-Math.max(0,j-top-52)/52+(bay(X+i,j)-.5)*.5;b.set(X+i,j,m[v<2?2:v>5?5:v|0])}}
      root(b,[X-w-2,y+4],[X-w-6,top+26],[X+2,top-8],5.5,3,c);root(b,[X+w+2,y+4],[X+w+6,top+26],[X-2,top-8],5.5,3,c);
      tube(b,[[X,top],[X,y-10]],()=>1.6,TB(c));root(b,[X,top+70],[X-14,top+40],[X-w*.8,top+36],1.5,1,c);root(b,[X,top+70],[X+14,top+40],[X+w*.8,top+36],1.5,1,c);
      tube(b,curve(t=>[X+Math.cos(t*6.2832)*10,top+32+Math.sin(t*6.2832)*10],20),()=>1.5,TB(c));}},
};
/* per room: the landmark, where it stands (room tiles; default the middle), where the light falls in from */
const ROOTS={r1:{l:'arch',x:23},r2:{l:'hollow',x:12},r3:{l:'caps',x:15},r4:{l:'spiral',x:13},r5:{l:'halo',x:8,y:12},a1:{l:'sprout',x:38,up:14},a2:{l:'caps',x:24},a3:{l:'willow',x:33},a4:{l:'caps',x:20},a5:{l:'nave',x:17.5,gap:176},room:{l:'willow',x:24}};

function rootsFar(R,b,seed){
  const n=Math.max(2,Math.round(b.w/130)),sh=[];for(let i=0;i<n;i++)sh.push({x:(i+.35+hash(i,seed)*.5)*b.w/n+40,w:26+hash(seed,i)*30,k:.34});
  mist(b,RF,b.h*.44,sh,seed);
  const A=[RF[2],RF[2],RF[3]],B=[RF[1],RF[1],RF[2]];
  for(let x=hash(seed,2)*30;x<b.w+20;x+=34+hash(x|0,seed)*40)trunk(b,x,5+hash(seed,x|0)*8,(hash(x|0,3)-.5)*18,-10,b.h-10,A,seed+x,0);
  for(let i=0;i<b.w/110;i++){const x=i*110+hash(i,seed+5)*50,w=60+hash(i,seed+6)*50;root(b,[x,b.h],[x+w*.5,b.h*.1+hash(i,seed)*60],[x+w,b.h],4.5,3,A)}
  heaps(b,26,24,[RF[1],RF[2]],seed+3,.4);
  for(let x=20+hash(seed,4)*50;x<b.w+20;x+=74+hash(x|0,seed+1)*60)trunk(b,x,13+hash(seed+1,x|0)*13,(hash(x|0,8)-.5)*26,-10,b.h,B,seed+x,0);
  canopy(b,26,[RF[1],RF[2]],seed+2);
  heaps(b,12,20,[RF[0],RF[1]],seed+7,.6);
}
function rootsMid(R,b,seed){
  const W=R.w*T,H=R.h*T,cfg=Object.hasOwn(ROOTS,R.id)?ROOTS[R.id]:{l:'willow',x:R.w/2},x=on(cfg.x*T,W,VW,MID),y=cfg.y?on(cfg.y*T,H,VH,MID):b.h-14-(cfg.up||0),C=[RM[1],RM[2],RM[4]];
  LAND[cfg.l](b,Math.round(x),Math.round(y),C,RF,seed);
  /* closer still, away from the landmark: a trunk or two running out of the frame, roots off them */
  const D=[RM[0],RM[1],RM[3]];
  for(let i=0,k=0;i<b.w/150+1;i++){const X=i*150+hash(i,seed+3)*60-20;if(Math.abs(X-x)<(cfg.gap||92))continue;const w=24+hash(seed,i+3)*20;
    root(b,[X+w*.2,b.h-104],[X+w*.55,b.h-26],[X+w*2+20,b.h-14],8,3,D);root(b,[X-w*.1,b.h-86],[X-w*.5,b.h-22],[X-w*1.6-14,b.h-10],7,3,D);
    trunk(b,X,w,(hash(i,seed)-.5)*30,-10,b.h+6,D,seed+i,1);if(k++%2===0)vines(b,X+w*.6,20,3,D,seed+i)}
  heaps(b,10,14,[RM[0],RM[2]],seed+11,.7);
}
/* near: ferns and blades, flat and nearly black. h the most they may rise */
function rootsNear(b,seed,h){
  const c=ramp('#060d09','#142a1c');   /* the blades keep one dim lit edge, or they drown in the dark earth */
  for(let x=0;x<b.w;x++){const s=Math.abs(Math.sin(x*.23+Math.sin(x*.05+seed)*2)),d=Math.min(h*.55,(n1(x*.03,seed)-.2)*9+s*2);for(let y=0;y<d;y++)b.set(x,b.h-1-y,c[0])}
  for(let x=4;x<b.w;x+=9+hash(x,seed)*26|0){const g=n1(x*.03,seed);if(g<.3)continue;const L=Math.min(h+1,h*.6+hash(seed,x)*h*.6);
    for(let n=0;n<4;n++){const a=(n-1.5)*.5;for(let k=0;k<L;k++){const q=k/L,X=Math.round(x+Math.sin(a)*k*1.1+Math.sign(a)*q*q*4),Y=Math.round(b.h-1-k*Math.cos(a)*.95+q*q*3);if(b.h-Y<=h){b.set(X,Y,c[1]);if(q<.7)b.set(X+1,Y,c[0]);if(q<.4)b.set(X+2,Y,c[0])}}}}
}

/* ---------- Hub ---------- */
/* the great hall, far off: bays of tall arches with dusk behind them, a smaller arcade inside each, high windows, slanted light */
function hubFar(R,b,seed){
  const mid=(b.w-1)/2,P=62,FL=172;
  for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
    const g=x-mid+P*50+P/2,i=Math.floor(g/P),u=g-i*P-P/2,a=Math.abs(u),dith=(bay(x,y)-.5)*.5,far=Math.abs(x-mid)/mid;let t;
    if(y>=FL){const q=(y-FL)/(b.h-FL);t=1.9-q*1.6+(Math.abs(((x-mid)/(1+q*2.4)/9)%1)<.12?-.5:0)+dith}   /* the hall's floor, going away */
    else{
      const oy=88,r=20,inA=y>oy?a<r:Math.hypot(u,(y-oy)*.8)<r;
      if(inA){   /* through the arch: dusk, and another arcade standing in it */
        t=4.35-Math.abs(y-118)/60-far*.5+dith*1.2;const v=((u+100)%14)-7,ar=y>136?Math.abs(v)<4.6:Math.hypot(v,(y-136)*.9)<4.6;
        if(y>126&&!ar)t=2.4;if(y>124&&y<=126)t=2.9;
        if(u<-r+2.2)t=1.2;else if(u>r-1.5)t=3.2}
      else{t=2.2;const e=y>oy?a-r:Math.hypot(u,(y-oy)*.8)-r;if(e<3)t=u<0?2.7:1.9;else if(e<4)t=1.3;
        if(a>25&&y>70){t=a>29?1.5:u>0?3:1.8;if(y>=70&&y<74)t=2.9}   /* the column between two bays */
        if(y<62){const w=Math.abs(u)<5&&(y>30||Math.hypot(u,y-30)<5)&&y<52;t=w?4.6-far:y>58?2.8:y>56?1.2:1.7}   /* a gallery, one high window a bay */
        if(y<14)t=1}
      /* light falling in from the high windows on the right */
      for(const s of [-92,32,156]){const q=(x-mid-s+(y-20)*.62)/26;if(q>0&&q<1&&y>14)t+=(q>.3&&q<.7?.85:.45)*Math.max(0,1-Math.max(0,y-120)/70)}}
    b.a[y*b.w+x]=HF[t<0?0:t>5?5:t|0]}
}
/* piers of the nearer aisle, some fallen. They stand clear of the door: at the door they frame it */
function hubMid(R,b,seed){
  const mid=(b.w-1)/2,FL=196,C=HM;
  const px=(x,y,t)=>b.set(x,y,C[t<0?0:t>5?5:t|0]);
  const pier=(x,w,y0,y1,cut)=>{for(let y=Math.max(0,y0);y<y1;y++)for(let i=0;i<w;i++){
      const u=i/w,c=Math.floor(y/13),jag=cut?(n1(i*.21,cut)*20+hash((i/3)|0,cut)*4):0;if(cut>0&&y<y0+jag)continue;if(cut<0&&y>y1-jag)continue;
      let t=u<.1?4:u<.2?3:u>.8?1:2;if(y%13===0||((i+c*7)%17===0&&u>.1))t-=1;else if(hash((i+c*7)/17|0,c+x)<.2&&u>.2&&u<.8)t+=1;px(x+i,y,t)}};
  const slab=(x,w,y,h)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)px(x+i,y+j,j===h-1?0:i<2?4:i>w-4?1:j===0?3:2)};
  const col=(x,w,cap)=>{pier(x,w,cap,FL,0);slab(x-3,w+6,cap-5,6);slab(x-6,w+12,cap-12,8);slab(x-4,w+8,FL-12,14)};
  const rib=(x0,y0,x1,y1,k,r,stop=1)=>tube(b,curve(t=>{const q=t*stop;return [x0+(x1-x0)*q,y0+(y1-y0)*Math.sin(q*Math.PI/2)]},22),()=>r,(l,a)=>C[l>.45?(a%11<1?2:3):a%11<1||l<-.5?0:1]);
  /* ribs of the vault, springing pier to pier; two of them broken off */
  const X=[-276,-134,134,276].map(o=>Math.round(mid+o));
  rib(X[1],72,mid,-26,0,6);rib(X[2],72,mid,-26,0,6);
  rib(X[1],72,X[1]-70,-14,0,6);rib(X[0]+4,72,X[0]+72,-14,0,6,.46);
  rib(X[2],72,X[2]+70,-14,0,6,.7);rib(X[3],72,X[3]-70,-14,0,6);rib(X[0],72,X[0]-60,-14,0,6);rib(X[3],72,X[3]+60,-14,0,6);
  col(X[1]-13,26,82);col(X[2]-13,26,82);col(X[3]-13,26,82);
  /* the west one has fallen: a stump, and its drums on the ground */
  pier(X[0]-13,26,128,FL,7);slab(X[0]-17,34,FL-12,14);pier(X[0]-13,26,-4,60,-5);
  for(const [dx,r] of [[34,11],[58,8],[-36,9]])for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const q=Math.hypot(i,j)/r;if(q<=1&&FL-r+j+2<b.h)px(X[0]+dx+i,FL-r+j+2,q>.88?0:q>.62&&q<.72?1:(-i-j)/r>.55?4:2)}
  /* the Roots reach in from the west */
  const G=[RM[1],RM[2],RM[4]];root(b,[-10,120],[60,60],[X[0]+30,FL+10],8,4,G);root(b,[-10,40],[40,20],[X[0]+16,118],6,2,G);root(b,[-10,170],[70,150],[130,b.h+8],9,4,G);vines(b,6,30,5,G,seed);
  /* floor: heaps of rubble in the shadow, no level tops */
  for(let x=0;x<b.w;x++){const h=8+n1(x*.05,seed)*15+Math.abs(((x*.11)%1)-.5)*7+hash((x/5)|0,seed)*2;for(let y=Math.round(b.h-24-h+10);y<b.h;y++)b.set(x,y,C[y-(b.h-14-h)<1.5&&hash((x/3)|0,seed)<.6?2:hash(x>>2,y>>2)<.12?2:1])}
}
/* the light that falls through the hub's two shafts, over the backdrop in the play layer's own plane: flat steps of one see-through colour,
   each ending in a dither */
function hubBeams(mk,R){
  const b=buf(R.w*T,R.h*T),cold=[[150,172,226,.1],[176,196,240,.19]],warm=[[214,112,60,.09],[236,146,80,.17]],w=([r,g,l,a])=>((Math.round(a*255)<<24)|(l<<16)|(g<<8)|r)>>>0;
  const beam=(y,a,z,c,k)=>{for(let x=Math.round(a);x<z;x++)if(k>=1||bay(x,y)<k)b.set(x,y,w(c))};
  for(let y=0;y<192;y++){beam(y,86-y*.06,142+y*.225,cold[0],(196-y)/52);beam(y,98-y*.03,126+y*.165,cold[1],(150-y)/44)}   /* cold, from Crystals */
  for(let y=100;y<b.h;y++){const k=(b.h-y)*.14;beam(y,687+k,781-k,warm[0],(y-104)/60);beam(y,701+k,767-k,warm[1],(y-146)/46)}   /* warm, from Molten */
  return toCanvas(b,mk);
}

/* dust in the cold light: a dozen specks sinking slowly through it (still, under reduced motion) */
export function motes(ctx,ox,oy,t,reduce){
  if(ox>200)return;const q=reduce?0:t;
  for(let n=0;n<12;n++){const y=((hash(n,1)*180+q*(.05+hash(n,2)*.07))%180)|0,x=Math.round(92+hash(n,3)*(44+y*.17)+Math.sin(q*.008+n*2)*4);
    ctx.fillStyle=n%3?'#6d779c':'#a3aed0';ctx.fillRect(x-ox,y-oy,1,1)}
}

/* the canvases for a room: far, mid, near (or null), and the hub's beams */
export function backdrop(R,{mk,rock}){
  const W=R.w*T,H=R.h*T,seed=(Math.abs(R.at[0]*5+R.at[1]*11)%89)+2,hub=R.biome==='hub',far=buf(span(W,VW,FAR),span(H,VH,FAR)),mid=buf(span(W,VW,MID),span(H,VH,MID));
  (hub?hubFar:rootsFar)(R,far,seed);(hub?hubMid:rootsMid)(R,mid,seed);
  /* near: a strip along the room's bottom, only where every column it can pass over is floor thick enough to hold it */
  const thick=[];for(let tx=0;tx<R.w;tx++){let n=0;while(n<R.h&&rock(tx,R.h-1-n))n++;thick.push(n)}
  const pos=thick.filter(n=>n),nearH=pos.length&&!hub?Math.min(14,Math.min(...pos)*T-6):0;let nr=null;
  if(nearH>3){const nw=VW+Math.ceil(Math.max(0,W-VW)*NEAR)+1,n=buf(nw,18);rootsNear(n,seed,nearH);
    for(let x=0;x<nw;x++){const a=Math.floor((x*.8-2)/T),z=Math.floor((x*.8+60)/T);let ok=1;for(let t=a;t<=z;t++)if(t>=0&&t<R.w&&!thick[t])ok=0;if(!ok)for(let y=0;y<n.h;y++)n.a[y*nw+x]=0}
    nr=toCanvas(n,mk)}
  return {far:toCanvas(far,mk),mid:toCanvas(mid,mk),near:nr,beams:hub?hubBeams(mk,R):null};
}
