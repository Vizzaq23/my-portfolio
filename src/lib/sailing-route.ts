import { navigable, type SailingBounds } from "./project-sailing";
import type { MapPoint } from "./project-map-route";

const spacing=10;
const distance=(a:MapPoint,b:MapPoint)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
/** Follow a point along the next leg as it becomes visible, instead of snapping
 * from one corner to the next. Every shortcut still uses the hull clearance. */
export function sailingLookAhead(position:MapPoint,route:MapPoint[],bounds?:SailingBounds):MapPoint {
  while(route.length>1&&clearSailingLine(position,route[1],bounds))route.shift();
  let aim=route[0]??position;
  if(route.length>1){
    const next=route[1],length=distance(aim,next),reach=Math.max(0,36-distance(position,aim));
    const corner=aim;
    for(let along=3;along<=Math.min(length,reach);along+=3){
      const candidate:MapPoint=[corner[0]+(next[0]-corner[0])*along/length,corner[1]+(next[1]-corner[1])*along/length];
      if(!clearSailingLine(position,candidate,bounds))break;
      aim=candidate;
    }
  }
  return aim;
}
export function clearSailingLine(a:MapPoint,b:MapPoint,bounds?:SailingBounds){
  const steps=Math.max(1,Math.ceil(distance(a,b)/3));
  for(let i=1;i<=steps;i++)if(!navigable(a[0]+(b[0]-a[0])*i/steps,a[1]+(b[1]-a[1])*i/steps,bounds))return false;
  return true;
}

/** A bounded water grid. Reuse its terrain checks while the cursor moves. */
export function createSailingRouter(bounds:SailingBounds){
  const cells=new Map<string,boolean>();
  const key=(x:number,y:number)=>`${x},${y}`;
  const point=(x:number,y:number):MapPoint=>[x*spacing,y*spacing];
  function clear(x:number,y:number){
    const id=key(x,y);
    if(!cells.has(id))cells.set(id,navigable(x*spacing,y*spacing,bounds));
    return cells.get(id)!;
  }
  return (start:MapPoint,requested:MapPoint):MapPoint[]=>{
    const target:MapPoint=[Math.max(bounds.left,Math.min(bounds.right,requested[0])),Math.max(bounds.top,Math.min(bounds.bottom,requested[1]))];
    if(clearSailingLine(start,target,bounds))return [target];
    // Snap a cursor over land to nearby water, rather than pushing into the shore.
    let goal:MapPoint|undefined,best=Infinity;
    const gx=Math.round(target[0]/spacing),gy=Math.round(target[1]/spacing);
    for(let r=0;r<=20&&!goal;r++)for(let x=gx-r;x<=gx+r;x++)for(let y=gy-r;y<=gy+r;y++){
      if(Math.max(Math.abs(x-gx),Math.abs(y-gy))!==r||!clear(x,y))continue;
      const p=point(x,y),score=distance(p,target)+distance(p,start)*.01;
      if(score<best){goal=p;best=score;}
    }
    if(!goal)return [];
    type Node={x:number;y:number;g:number;f:number;parent?:Node};
    const heap:Node[]=[],costs=new Map<string,number>();
    function push(n:Node){let i=heap.length;heap.push(n);while(i){const p=(i-1)>>1;if(heap[p].f<=n.f)break;heap[i]=heap[p];i=p;}heap[i]=n;}
    function pop(){const top=heap[0],tail=heap.pop()!;if(heap.length){let i=0;while(i*2+1<heap.length){let c=i*2+1;if(c+1<heap.length&&heap[c+1].f<heap[c].f)c++;if(heap[c].f>=tail.f)break;heap[i]=heap[c];i=c;}heap[i]=tail;}return top;}
    const sx=Math.round(start[0]/spacing),sy=Math.round(start[1]/spacing);
    for(let x=sx-2;x<=sx+2;x++)for(let y=sy-2;y<=sy+2;y++){
      const p=point(x,y);
      if(clear(x,y)&&clearSailingLine(start,p,bounds)){const g=distance(start,p);costs.set(key(x,y),g);push({x,y,g,f:g+distance(p,goal)});}
    }
    let found:Node|undefined;
    while(heap.length){
      const n=pop(),p=point(n.x,n.y);
      if(n.g!==costs.get(key(n.x,n.y)))continue;
      if(distance(p,goal)<1){found=n;break;}
      for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
        if(!dx&&!dy)continue;
        const x=n.x+dx,y=n.y+dy,id=key(x,y),g=n.g+Math.hypot(dx,dy)*spacing;
        if(g>=(costs.get(id)??Infinity)||!clear(x,y)||!clearSailingLine(p,point(x,y),bounds))continue;
        costs.set(id,g);push({x,y,g,f:g+distance(point(x,y),goal),parent:n});
      }
    }
    if(!found)return [];
    const path:MapPoint[]=[];
    for(let n:Node|undefined=found;n;n=n.parent)path.unshift(point(n.x,n.y));
    // Pull corners only across verified water, never through an island.
    const result:MapPoint[]=[];let from=start,index=0;
    while(index<path.length){let far=index;for(let i=index+1;i<path.length;i++){if(!clearSailingLine(from,path[i],bounds))break;far=i;}result.push(path[far]);from=path[far];index=far+1;}
    if(navigable(...target,bounds)&&clearSailingLine(from,target,bounds))result.push(target);
    return result;
  };
}
