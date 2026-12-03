import { islands, islandPoint, type MapPoint } from "./project-map-route";
import { trafficTerrainClear } from "./marine-traffic";

export type IslandVisit = {id:string;name:string;arrival:MapPoint;berth:MapPoint;landing:MapPoint;door:MapPoint};
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const ease=(n:number)=>{const t=clamp(n);return t*t*(3-2*t);};
export const lerpPoint=(a:MapPoint,b:MapPoint,t:number):MapPoint=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
export const VISIT_DURATION=45;
export function visitRouteClear(a:MapPoint,b:MapPoint){
  const steps=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2);
  return Array.from({length:steps+1},(_,i)=>lerpPoint(a,b,i/Math.max(1,steps))).every(p=>trafficTerrainClear(...p));
}
export const islandVisits:IslandVisit[]=islands.flatMap(island=>{
  const landing=islandPoint(island,island.landing),door=islandPoint(island,island.door);
  for(const dx of [0,-24,24,-48,48]){
    const berth:MapPoint=[landing[0]+dx,island.box[1]+island.box[3]+50];
    for(const [sx,sy] of [[-100,25],[100,25],[-70,65],[70,65],[0,90]]){
      const arrival:MapPoint=[berth[0]+sx,berth[1]+sy];
      if(visitRouteClear(arrival,berth))return [{id:island.id,name:island.label,arrival,berth,landing,door}];
    }
  }
  return [];
});

/** One timed visit: ease in, ferry ashore, wander, regroup, ferry back, sail away. */
export function visitFrame(visit:IslandVisit,seconds:number){
  const t=Math.max(0,seconds);
  const phase=t<9?"arriving":t<11?"docked":t<15?"disembarking":t<29?"exploring":t<34?"boarding":t<43?"departing":"gone";
  const ship=t<9?lerpPoint(visit.arrival,visit.berth,ease(t/9)):t<34?visit.berth:lerpPoint(visit.berth,visit.arrival,ease((t-34)/9));
  const ferry=t<11?visit.berth:t<15?lerpPoint(visit.berth,visit.landing,ease((t-11)/4)):t<31?visit.landing:lerpPoint(visit.landing,visit.berth,ease((t-31)/3));
  const crew=Array.from({length:3},(_,i)=>{
    const offset=i*.35;
    if(t<15+offset||t>=31)return {point:ferry,aboard:true,walking:false};
    if(t>=29)return {point:lerpPoint(visit.door,visit.landing,ease((t-29)/2)),aboard:false,walking:true};
    // Follow the authored landing→door path, then take short exploratory steps
    // across the forecourt instead of wandering over rooftops or ocean.
    const elapsed=t-15-offset;
    if(elapsed<3)return {point:lerpPoint(visit.landing,visit.door,ease(elapsed/3)),aboard:false,walking:true};
    const loop=(elapsed-3)%5;
    const stop:MapPoint=[visit.door[0]+(i-1)*7,visit.door[1]+4+i*2];
    const point=loop<1.5?lerpPoint(visit.door,stop,ease(loop/1.5)):loop<3?stop:lerpPoint(stop,visit.door,ease((loop-3)/2));
    // Regroup before boarding, so no crew teleports when departure begins.
    return {point:t>27?lerpPoint(point,visit.door,ease((t-27)/2)):point,aboard:false,walking:loop<1.5||loop>=3||t>27};
  });
  return {phase,ship,ferry,crew,ferryVisible:t>=11&&t<34,crewVisible:t>=11&&t<34,opacity:t<1?ease(t):t>42?1-ease(t-42):1};
}
