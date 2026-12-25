/* Molten's art calls: its creatures and vents are drawn by game/enemyart.js (after the light pass, so every hazard reads in the dark without giving
   light), here with their own culling: a vent's column is far taller than the tile it stands on. */
import {T,VW,VH} from './state.js';
import {cinderLights} from './cinders.js';
import {drawCreature} from './enemyart.js';

export const moltenLights=cinderLights;
export function drawMolten(ctx,S,R,e,ox,oy,t,reduce,flash){
  if(e.k==='vent'){const x=e.tx*T+6-ox,y=(e.ty+1)*T-oy;if(x<-24||x>VW+24||y<-8||y-e.hgt>VH+8)return}
  else if(e.x-ox<-24||e.x-ox>VW+24||e.y-oy<-24||e.y-oy>VH+24)return;
  drawCreature(ctx,S,e,ox,oy,t,reduce,flash);
}
