import { gate, islands, islandPoint, type MapPoint } from "./project-map-route";
import shapes from "../../public/worlds/archipelago/hit-shapes.json";
import { seaObstacles } from "./ocean-scenery";

const approachOffsets:Record<string,number>={lavender:-16,arcade:-20,"sunny-hq":-24,"game-balancer":14,"tcg-coach":12,"adaptive-shooter":24,pinball:20,"trading-agent":22,"tcg-shelf":-14,gate:-20};
export const ports = [...islands,gate].map(island => {
  const [x,y] = islandPoint(island,island.landing);
  const point:MapPoint=[x+(approachOffsets[island.id]||0),Math.min(535,island.box[1]+island.box[3]+28)];
  const angle=Number((Math.atan2(x-point[0],point[1]-y)*180/Math.PI).toFixed(3));
  return {id:island.id,label:island.label,shore:[x,y] as MapPoint,point,angle,length:Number(Math.hypot(point[0]-x,point[1]-y).toFixed(3))};
});
// The north mooring leads to About. Keep the nine project destinations unchanged.
export const cavePort = {
  id:"cave", label:"Cave", shore:[702,-21] as MapPoint, point:[697,12] as MapPoint,
  angle:8.616, length:Math.hypot(5,33),
};
ports.push(cavePort);
export const castlePort = ports.find(port=>port.id==="gate")!;
const outlines:MapPoint[][] = [...islands,gate].map(island=>shapes[island.id as keyof typeof shapes].split(",").map(point=>{
  const [x,y]=point.trim().split(" ").map(parseFloat);
  return [island.box[0]+x*island.box[2]/100,island.box[1]+y*island.box[3]/100] as MapPoint;
}));
// Leave the waterline, pier and approach clear for the whole hull.
outlines.push([[651,-45],[663,-77],[696,-89],[728,-81],[751,-52],[740,-31],[722,-26],[664,-26]]);
function inside(x:number,y:number,polygon:MapPoint[]) {
  let hit=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++) {
    const [ax,ay]=polygon[i], [bx,by]=polygon[j];
    if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)hit=!hit;
  }
  return hit;
}
export type SailingBounds = {left:number;right:number;top:number;bottom:number};
/** The only outer edge is the rendered ocean, with room for the actual sprite. */
export function oceanBounds(width:number,height:number,left:number,top:number,waterWidth:number,waterHeight:number):SailingBounds {
  return {left:-left*840/width+26,right:(waterWidth-left)*840/width-26,
    top:-top*560/height+53,bottom:(waterHeight-top)*560/height-8};
}
export function navigable(x:number,y:number,bounds?:SailingBounds) {
  return Number.isFinite(x)&&Number.isFinite(y)&&(!bounds||(x>=bounds.left&&x<=bounds.right&&y>=bounds.top&&y<=bounds.bottom))&&!seaObstacles.some(rock=>
    ((x-rock.x)/(rock.rx+17))**2+((y-rock.y)/(rock.ry+6))**2<1)&&!outlines.some(polygon=>
    [[0,0],[-17,0],[17,0],[0,-6],[0,6]].some(([dx,dy])=>inside(x+dx,y+dy,polygon)));
}
export function nearbyPort(point:MapPoint) {
  return ports.find(port=>Math.hypot(point[0]-port.point[0],point[1]-port.point[1])<25);
}

export type BoatMotion = {x:number;y:number;vx:number;vy:number;angle:number};
/** Exponential response keeps acceleration and heading consistent across frame rates. */
export function sailStep(state:BoatMotion,input:MapPoint,seconds:number,brake=false,throttle=1,bounds?:SailingBounds):BoatMotion {
  const dt=Math.max(0,Math.min(seconds,.035));
  const length=Math.hypot(...input);
  const distance=Math.min(...ports.map(port=>Math.hypot(state.x-port.point[0],state.y-port.point[1])));
  // Feather into harbor speed; crossing a radius must not feel like changing gears.
  const blend=Math.max(0,Math.min(1,(distance-28)/62));
  const cruise=blend*blend*(3-2*blend);
  const speed=brake?0:(72+40*cruise)*Math.max(0,Math.min(1,throttle));
  const response=1-Math.exp(-(brake?16:length?7:5)*dt);
  let vx=state.vx+((length?input[0]/length*speed:0)-state.vx)*response;
  let vy=state.vy+((length?input[1]/length*speed:0)-state.vy)*response;
  if(Math.hypot(vx,vy)<.3&&!length){vx=0;vy=0;}
  let {x,y,angle}=state;
  if(navigable(x+vx*dt,y,bounds))x+=vx*dt;else vx=0;
  if(navigable(x,y+vy*dt,bounds))y+=vy*dt;else vy=0;
  if(Math.hypot(vx,vy)>2){
    const heading=Math.atan2(vy,vx)*180/Math.PI;
    const turn=((heading-angle+540)%360)-180;
    angle=(angle+turn*(1-Math.exp(-10*dt))+360)%360;
  }
  return {x,y,vx,vy,angle};
}
