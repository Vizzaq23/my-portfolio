import { gate, islands } from "./project-map-route";
import { seaRocks,seaKings,wreck } from "./ocean-scenery";
export type TrafficPoint={x:number;y:number};
export type TrafficMotion=TrafficPoint&{vx:number;vy:number};
const obstacles=[
 ...[...islands,gate].map(i=>i.box),
 ...seaRocks.map(r=>[r.x-26*r.scale,r.y-37*r.scale,52*r.scale,52*r.scale]),
 ...seaKings.map(k=>{const s=k.small?.65:1;return [k.x-55*s,k.y-98*s,110*s,104*s];}),
 [wreck.x-40*wreck.scale,wreck.y-42*wreck.scale,80*wreck.scale,65*wreck.scale],
];
export function trafficClear(x:number,y:number){
 return x>=28&&x<=812&&y>=48&&y<=550&&trafficTerrainClear(x,y);
}
export function trafficTerrainClear(x:number,y:number){
 return Number.isFinite(x)&&Number.isFinite(y)&&!obstacles.some(([left,top,w,h])=>x+26>left&&x-26<left+w&&y+8>top&&y-46<top+h);
}
/** Ambient scenery avoids terrain only; Sunny never blocks its route. */
export function trafficStep(state:TrafficMotion,goal:TrafficPoint,seconds:number,speed=12):TrafficMotion{
 const dt=Math.min(.05,Math.max(0,seconds)),desired=Math.atan2(goal.y-state.y,goal.x-state.x);
 let best={vx:0,vy:0},score=Infinity;
 for(const offset of [0,.35,-.35,.7,-.7,1.1,-1.1,1.57,-1.57,2.2,-2.2,Math.PI]){
  const angle=desired+offset,vx=Math.cos(angle)*speed,vy=Math.sin(angle)*speed;
  if([dt,.5,1.5].some(t=>!trafficClear(state.x+vx*t,state.y+vy*t)))continue;
  const distance=Math.hypot(goal.x-state.x-vx*1.5,goal.y-state.y-vy*1.5);
  const turn=Math.hypot(vx-state.vx,vy-state.vy)*.15;
  if(distance+turn<score){score=distance+turn;best={vx,vy};}
 }
 const ease=1-Math.exp(-4*dt),vx=state.vx+(best.vx-state.vx)*ease,vy=state.vy+(best.vy-state.vy)*ease;
 const x=state.x+vx*dt,y=state.y+vy*dt;
 if(!trafficClear(x,y))return {...state,vx:0,vy:0};
 return {x,y,vx,vy};
}
