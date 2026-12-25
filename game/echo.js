/* The shadow: his undone self. The whole rule: hold Undo and he goes back the way he came, to safe ground; then his shadow
   does what he just undid, and stays where it ends. It holds a plate down as he would; it can never hurt, block or break anything.
   It exists only because of a rewind (undo.js calls startEcho when one ends), there is one at a time (the next rewind takes
   it away), and it is gone when the room is left or he comes back at a torch.
   S.echo = {on, log:[x,y,face, x,y,face, ...] (room px: the frames he undid, oldest first, idle time left out), i (the entry
   it shows), x,y,face (where it is), vy, rest (1 once it has done everything and stands still)}.
   One log entry per live frame, so it moves at his own pace; when it has more than ECHO.lead entries to go it hurries, so a
   long rewind never means a long wait. At the end of its log it drops to the floor under it, if he undid a jump or a death.
   It replays positions, so gates, locks and platforms never stop it. Plain numbers; no randomness; no DOM. */
import {ov,move,solid} from './engine.js';

/* lead: entries it plays at his pace before it stands; hurry: a longer log's start is played in about this many frames */
export const ECHO={lead:150,hurry:40};
const PW=18,PH=24,G=.26,MAXF=4.6;   /* player.js PW, PH, G, MAXF (a cycle-free copy) */

const count=E=>(E.log.length/3)|0;
export const echoOff=S=>{S.echo={on:0,log:[],i:0}};
/* a rewind has ended: log is what he undid, from beside him now to where he pressed Undo */
export function startEcho(S,log,ev){
  if(log.length<3){echoOff(S);return}
  S.echo={on:1,log,i:0,x:log[0],y:log[1],face:log[2],vy:0,rest:0};ev.push('echo_wake');
}
/* where it is now: {x,y,face}, or null while there is none */
export function echoPos(S){const E=S.echo;return E&&E.on?{x:E.x,y:E.y,face:E.face}:null}
export function echoBox(S){const E=S.echo;return E&&E.on?{x:E.x,y:E.y,w:PW,h:PH}:null}
/* a plate rect held by it (engine touch()) */
export const echoHolds=(S,r)=>{const b=echoBox(S);return !!b&&ov(b,r)};

const inRock=(S,R,b)=>{for(let y=Math.floor(b.y/12);y<=Math.floor((b.y+PH-.01)/12);y++)for(let x=Math.floor(b.x/12);x<=Math.floor((b.x+PW-.01)/12);x++)if(solid(S,R,x,y))return true;return false};

/* one live frame (engine step(), after his move) */
export function stepEcho(S,R,ev){
  const E=S.echo;if(!E||!E.on)return;
  const n=count(E);
  if(E.i<n-1){const left=n-1-E.i;E.i+=left>ECHO.lead?Math.max(1,Math.ceil((left-ECHO.lead)/ECHO.hurry)):1;
    const k=E.i*3;E.x=E.log[k];E.y=E.log[k+1];E.face=E.log[k+2];E.rest=0;return}
  if(inRock(S,R,E)){E.vy=0;if(!E.rest){E.rest=1;ev.push('echo_rest')}return}   /* a gate shut on it, a shard is whole again: it stays where it ended (move() would lift it out) */
  const b={x:E.x,y:E.y,w:PW,h:PH};E.vy=Math.min(MAXF,E.vy+G);
  const m=move(S,R,b,0,E.vy);E.y=Math.min(b.y,R.h*12-PH);   /* never out of the room */
  if(m.hy||E.y===R.h*12-PH){E.vy=0;if(!E.rest){E.rest=1;ev.push('echo_rest')}}else E.rest=0;
}
