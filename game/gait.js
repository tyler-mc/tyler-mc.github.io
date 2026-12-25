/* Which movement frame he shows (game/moveart.js): run, start, skid, stop, jump, fall, land, idle fidgets, fear in a chase, hit and back. Visual only.
   Like game/fx.js it lives OUTSIDE S: render.js keeps one gait, steps it once per world step after the engine, and asks it for the pose when it draws. It reads S and never
   writes it, so nothing here can add input delay: he has already moved when a pose starts, and any new press replaces the pose on the same step.
   gait = plain numbers:
     still  steps standing still (the idle clock)      run    steps running, 0 on the ground at rest
     go     steps left of the push-off                 sk     steps into a skid, 0 = none
     stop   steps into the brake after a run           air    steps in the air; fall: steps falling at close to full speed
     land   steps since a landing, -1 = none; hit: its strength 0..1, far: it ended a long fall
     lx,ly  the leaf's bend in his px (world x; up is -) and lu,lv its speed: a spring that trails him and overshoots when he stops */
import {poseOf,TURN} from './moveart.js';
import {MAXF,FEEL} from './player.js';

export const FAR=30;            /* steps at full falling speed before he starts to flail */
const SPLAT=4,CROUCH=8,REBOUND=12;   /* a full landing: flat, crouched, sprung up, then rest */
const SKID=8,GO=6,STOP=12;
export const createGait=()=>({still:0,run:0,go:0,sk:0,stop:0,air:0,fall:0,land:-1,hit:0,far:0,vx:0,face:1,lx:0,ly:0,lu:0,lv:0});
export const clearGait=g=>Object.assign(g,createGait());

/* one step. o: {hit: the world is frozen, reduce} */
export function stepGait(g,S,ev,o={}){
  const p=S.p;if(o.hit)return g;
  if(ev.includes('rez')||o.reduce)clearGait(g);
  const v=Math.abs(p.vx),on=!!p.ground,rev=p.vx*p.face<-.05,slow=v<Math.abs(g.vx)-.05&&p.vx*g.vx>=0;
  if(!on){g.air=ev.includes('jump')||ev.includes('root')?1:g.air+1;g.fall=p.vy>MAXF-1?g.fall+1:0;g.land=-1}
  else{if(g.air&&ev.includes('land')){g.land=0;g.hit=Math.max(0,Math.min(1,(p.lv-1)/(MAXF-1)));g.far=g.fall>FAR?1:0}else if(g.land>=0&&++g.land>REBOUND)g.land=-1;g.air=g.fall=0}
  const was=g.sk;g.sk=on&&(ev.includes('skid')||was&&was<SKID+(rev?20:0))?was+1:0;
  /* the push-off: the run begins, or begins again out of a skid */
  g.go=!on||rev||slow?0:!g.sk&&(was||v>.1&&Math.abs(g.vx)<=.1)?GO:Math.max(0,g.go-1);
  g.stop=on&&!g.sk&&!rev&&g.stop?(g.stop<STOP&&(slow||v<.1)?g.stop+1:0):on&&!g.sk&&!rev&&slow&&g.run>8?1:0;
  g.run=on&&v>.3?g.run+1:0;
  g.still=on&&v<.05&&g.land<0?g.still+1:0;
  /* the leaf: it wants to hang behind his motion, on a loose spring */
  const wind=on&&v<.05?Math.sin(S.t*.045)*.5:0,tx=Math.max(-3,Math.min(3,-p.vx*1.7))+wind,ty=on?0:Math.max(-3,Math.min(3,-p.vy*.9));
  g.lu=(g.lu+(tx-g.lx)*.09)*.86;g.lx+=g.lu;g.lv=(g.lv+(ty-g.ly)*.2)*.74;g.ly+=g.lv;
  if(g.land===0)g.lv+=2.2*g.hit;
  g.vx=p.vx;g.face=p.face;return g;
}

/* the leaf's shape from its spring. d: the way he is drawn (1 right) */
function leaf(g,d,t){
  const x=g.lx*d,y=g.ly;
  if(y<-1.4)return (t>>2)&1?'u1':'u2';
  if(y>1.4)return 'd1';
  if(x<-1.7)return (t>>2)&1?'b2':'b3';
  return x<-.7?'b1':x>.9?'f1':0;
}

/* idle: he breathes all the time, and every few seconds does something small. [from, to, what] on a 10 s loop of the idle clock */
const LOOP=600,DO=[[70,130,'back'],[190,270,'tap'],[330,400,'leaf'],[470,560,'stretch']];
function idle(g,s,fidget){
  const k=g.still%LOOP,q=fidget&&DO.find(e=>k>=e[0]&&k<e[1]),n=q?k-q[0]:0,b=(g.still>>1)%44;
  s.lv=b<14?'rest':b<18||b>=40?'breath':'S1';   /* in, and a longer breath out: the head travels 2 px and the hands ride down with it */
  if(!q)return;
  if(q[2]==='back'){s.pose='back0';s.dir=[n>8&&n<50?-s.d:0,0];s.turn=0}         /* a look over his shoulder, weight on the back foot */
  else if(q[2]==='tap'){s.pose=n%16<8?'tap1':'tap0';s.dir=[s.d,n>40?-1:0]}       /* the front foot taps five times */
  else if(q[2]==='leaf'){s.dir=[0,-1];s.turn=0;s.lf=n<14?'f1':n<20?'b1':n<28?'f1':n<52?((n>>2)&1?'u1':'u2'):n<60?'b1':0;if(n>=26&&n<48){s.face='huh';s.lv='T1'}else s.lv=n<26?'breath':'rest'}   /* his leaf hangs in his eyes: he blows it up */
  else{const u=n<8||n>=78;s.pose=u?'crouch':n<16||n>=70?'reach2':'reach';if(!u)s.face='relief'}   /* a long stretch, eyes shut */
}

/* fear: a running chase. The danger's side: ahead of or behind him for a front, above him for the sweep */
const danger=(S,wx,kind)=>{const c=S.chase;return !c||!c.on?null:kind==='sweep'?'U':kind==='geyser'||!Number.isFinite(c.x)?(S.p.face>0?'L':'R'):c.x<wx+9?'L':'R'};

/* fills s (the look render.js is building) with the pose. s.f, s.dir, s.face and s.dx come from the state; this may replace face and dir, never a line's or a feeding's face.
   o: {reduce, live: the gait belongs to this step (else its counters are not used), intro, wet, free: nothing else holds his attention (fidgets allowed),
   scare: {near 0..1, wx world x, kind} in a chase} */
export function gaitLook(g0,S,s,o){
  const p=S.p,t=S.t,g=o.live&&!o.reduce?g0:createGait(),d=p.face<0?-1:1,had=!!s.face,v=Math.abs(p.vx);
  s.d=d;s.flip=d<0?1:0;s.turn=TURN;s.ft='stand';s.pose=0;
  const side=o.scare&&danger(S,o.scare.wx,o.scare.kind),near=side?o.scare.near:0;
  const flee=()=>{if(!side||had)return;const look=(t%84)<34;s.blink=0;s.face=(near>.45?'flee':'fret')+(side==='U'||look?side:d>0?'R':'L')};   /* he keeps glancing back at it */
  if(p.dead){s.pose='hit';s.face='hurt';s.lf=o.reduce?0:'b2'}
  else if(p.rez>0){s.pose=o.reduce?0:p.rez>8?'pop':p.rez>3?'reach':0;s.lf=p.rez>8?'d1':p.rez>3?'u1':0}
  else if(p.carry){s.pose=o.reduce||(t>>3)&1?'fall1':'fall2'}
  else if(!p.ground&&!o.intro){
    s.lf=o.reduce?0:leaf(g,d,t);const vy=p.vy,b=o.reduce?0:(t>>2)&1;
    if(o.wet){s.pose=o.reduce||(t>>3)&1?'swim0':'swim1';if(s.lf==='d1')s.lf='b1'}
    else if(g.fall>FAR){s.pose='flail'+((g.fall>>2)&3);if(!had)s.face='scared'}
    else if(vy<-1){s.pose=g.air===1&&vy<-4?'spring':g.air&&g.air<=4?'leap':vy<-2.6?'rise0':'rise1';if(vy<-1.6&&!s.lf)s.lf='d1'}
    else s.pose=vy<0?'apex0':vy<1.1?'apex1':vy<2.6?'fall0':b?'fall1':'fall2';
    flee();
  }else{
    s.lf=o.reduce?0:leaf(g,d,t);
    const L=g.land,full=g.hit>.45,moving=v>.6;
    if(L>=0&&moving&&L<(full?5:3))s.pose='runland';
    else if(L>=0&&!moving&&full&&L<REBOUND){s.pose=L<SPLAT+(g.far?3:0)?'splat':L<CROUCH?'crouch':'rebound';if(g.far&&!had)s.face='hurt';else if(L<SPLAT)s.blink=1}
    else if(L>=0&&!moving&&L<6)s.lv=L<4?'S1':'breath';
    else if(g.sk&&!o.intro){s.pose=g.sk<4?'skid0':'skid1'}
    else if(g.go&&!o.intro)s.pose=g.go>2?'go0':'go1';
    else if(g.stop&&!o.intro)s.pose=g.stop<7?'stop0':'stop1';
    else if(p.walk&&!o.reduce)s.pose=(side?'flee':'run')+(Math.floor(p.x*d/FEEL.STRIDE)&7);
    else if(side){s.pose='cower';s.dir=[side==='L'?-1:side==='R'?1:0,side==='U'?-1:0];if(!o.reduce)s.dx=(t>>1)&1}
    else if(!o.reduce&&(s.f==='idle'||s.f==='breath'))idle(g,s,o.free&&!had);
    if(side)flee();
  }
  if(s.pose)s.pose=poseOf(s.pose);else{delete s.pose;s.lean=s.turn?1:0}
  delete s.d;return s;
}
/* a ghost of him (his shadow, a reflection: game/crystalart.js) knows only where he is and was: the frame for that */
export const ghostPose=(x,face,dx,dy)=>poseOf(dy<-.6?(dy<-2.6?'rise0':'rise1'):dy>.6?'fall1':Math.abs(dx)>.3?'run'+(Math.floor(x*(face<0?-1:1)/FEEL.STRIDE)&7):'');
