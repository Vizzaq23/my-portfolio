import { useId, type CSSProperties } from "react";
import type { MapPoint } from "@/lib/project-map-route";
import styles from "./island-crossing.module.css";

type Build = "cord" | "lattice" | "arch";
type Crossing = { build: Build; deck: string; shade: string; trim: string; accent: string; width: number };
const kits: Record<string, Crossing> = {
  "tcg-coach": {build:"cord", deck:"#bf915e", shade:"#5b4434", trim:"#f2c98a", accent:"#e5e2bb", width:10},
  arcade: {build:"lattice", deck:"#998171", shade:"#384453", trim:"#c8baa2", accent:"#77e5cb", width:11},
  lavender: {build:"cord", deck:"#b39b7b", shade:"#595344", trim:"#dfc8a1", accent:"#cf9edd", width:9},
  "adaptive-shooter": {build:"cord", deck:"#a89a69", shade:"#4c503e", trim:"#dace99", accent:"#de964f", width:10},
  "game-balancer": {build:"arch", deck:"#d5c5a0", shade:"#696354", trim:"#f2deaf", accent:"#b58448", width:12},
  "sunny-hq": {build:"cord", deck:"#a1784f", shade:"#514139", trim:"#e5bb75", accent:"#fbd772", width:9},
  pinball: {build:"lattice", deck:"#a29d90", shade:"#475164", trim:"#e2dfc6", accent:"#e98868", width:11},
  "trading-agent": {build:"lattice", deck:"#b48e62", shade:"#4e514a", trim:"#d6bc8c", accent:"#62978a", width:12},
  "tcg-shelf": {build:"cord", deck:"#a78058", shade:"#504737", trim:"#dfb97f", accent:"#4f9f86", width:10},
  landing: {build:"arch", deck:"#d4b278", shade:"#70573e", trim:"#f4d49a", accent:"#bb604d", width:13},
};

function DeckPattern({ id, kit, route }: { id:string; kit:Crossing; route:string }) {
  const w=kit.width, pitch=kit.build==="arch"?12:9;
  return <pattern id={id} width={pitch} height={w} y={-w/2} patternUnits="userSpaceOnUse">
    <rect width={pitch} height={w} fill={kit.deck}/>
    {kit.build==="arch" ? <>
      <path d={`M0 0v${w/2}h12m-6 0v${w/2}`} fill="none" stroke={kit.shade} strokeWidth=".7"/>
      <path d="M1 1h8m-2 6h4" stroke={kit.trim} strokeWidth=".8"/>
    </> : <>
      <path d={`M0 0v${w}m4.4 0V0`} stroke={kit.shade} strokeWidth=".85"/>
      <path d={`M1 1v${w*.54}m4.3-3v3`} stroke={kit.trim} strokeWidth=".7"/>
      {route==="adaptive-shooter" && <path d="m0 1 9 7m-9 0 9-7" stroke="#606046" strokeWidth=".7"/>}
      {route==="pinball" && <path d="M1 3h2v2H1zm5 2h2v2H6z" fill="#797777"/>}
    </>}
  </pattern>;
}

// Each route has its own attachment, sized to read as part of the railing.
function Fitting({route,kit}:{route:string;kit:Crossing}) {
  const {trim,shade,accent}=kit;
  switch(route) {
    case "lavender": return <g className={styles.cloth}>
      <path d="m-6 0 4 3 5 1 4-3" stroke="#728352" strokeWidth="1.7" fill="none"/>
      <path d="M-4 0h2v3h-2zm4 3h2v4H0zm4-2h2v3H4z" fill={accent}/></g>;
    case "tcg-coach": return <g className={styles.cloth}><path d="M-5 0h10L1 7z" fill={accent}/><path d="M-3 1h5L0 4z" fill="#537c87"/></g>;
    case "sunny-hq": return <g className={styles.weight}><path d="M0 0v3" stroke={trim}/><path d="m0 2 3 3-3 4-3-4z" fill={accent} stroke={shade} strokeWidth=".8"/></g>;
    case "adaptive-shooter": return <g className={styles.cloth}><path d="M-4 0h8v4H1v2h-5z" fill={accent}/><path d="m-3 4 3-4h2l-3 4z" fill={shade}/></g>;
    case "tcg-shelf": return <g className={styles.cloth}><path d="m-6 0 10-1 2 5-2-1-2 2-2-1-2 2z" fill={accent}/><path d="M-4 1h6" stroke="#b4d3a4"/></g>;
    case "arcade": return <g><path d="M-5-1h10v3H-5z" fill={shade}/><path className={styles.lights} d="M-4 0h2v1h-2zm3 0h2v1h-2zm3 0h2v1H2z" fill={accent}/></g>;
    case "pinball": return <g><path d="m-4 0 2-2h4l2 2-2 3h-4z" fill={accent} stroke={shade}/><path d="M-2-1h4" stroke="#fff1b2"/></g>;
    case "trading-agent": return <g className={styles.weight}><path d="M0 0v4l-2 2h-2l-1-2" fill="none" stroke={shade} strokeWidth="1.4"/><rect x="-2" y="-1" width="4" height="3" fill={accent}/></g>;
    case "game-balancer": return <g className={styles.weight}><path d="M0 0v4" stroke={shade}/><path d="m-3 3 5-1 1 5-7 1z" fill={accent} stroke={shade} strokeWidth=".7"/></g>;
    default: return <g className={styles.cloth}><path d="M-3-1h7v9L1 6l-4 2z" fill={accent}/><path d="M0 0h1v6H0z" fill={trim}/></g>;
  }
}

function Span({route,kit,length:l,id,pattern}:{route:string;kit:Crossing;length:number;id:string;pattern:string}) {
  const h=kit.width/2, bays=Math.max(1,Math.round(l/23)), bay=l/bays;
  return <g id={id} strokeLinejoin="round">
    {Array.from({length:bays},(_,i)=><g key={i} transform={`translate(${i*bay} 0)`}>
      {kit.build==="arch" ? <>
        <path d={`M0 ${h-1}h${bay}v9h-3q-${bay/2-3} -12 -${bay-6} 0H0z`} fill={kit.shade}/>
        <path d={`M3 ${h+7}q${bay/2-3} -11 ${bay-6} 0`} fill="none" stroke={kit.trim} strokeWidth="1.25"/>
      </> : kit.build==="lattice" ? <>
        <path d={`M0 ${h-1}l${bay/2} 5 ${bay/2} -5m-${bay} 5h${bay}`} fill="none" stroke={kit.shade} strokeWidth="1.8"/>
        <path d={`M1 ${h+3}l${bay/2-1} -4 ${bay/2-1} 4`} fill="none" stroke={kit.trim} strokeWidth="1"/>
      </> : <path d={`M0 ${h}q${bay/2} 5 ${bay} 0`} fill="none" stroke={kit.shade} strokeWidth="1.2"/>}
    </g>)}
    <rect x="-.2" y={-h} width={l+.4} height={h*2} fill={`url(#${pattern})`} stroke={kit.shade} strokeWidth="1.2"/>
    <path d={`M0 ${h-1}h${l}`} stroke={kit.trim} strokeWidth=".8"/>
    {Array.from({length:bays},(_,i)=><g key={i} transform={`translate(${i*bay} ${-h})`}>
      <path d={`M0 1v-6M0 -5q${bay/2} ${kit.build==="cord"?6:0} ${bay} 0v5`} fill="none" stroke={kit.shade} strokeWidth="1.7"/>
      <path d={`M0 -5.6q${bay/2} ${kit.build==="cord"?6:0} ${bay} 0`} stroke={kit.trim} strokeWidth=".75" fill="none"/>
      {kit.build==="cord" && <path d={`M${bay/2} -2v3`} stroke={kit.shade} strokeWidth=".8"/>}
      {i===Math.floor(bays/2) && l>19 && <g transform={`translate(${bay/2} ${kit.build==="cord"?-2:-5})`}><Fitting route={route} kit={kit}/></g>}
    </g>)}
  </g>;
}

function Anchorage({route,kit,points}:{route:string;kit:Crossing;points:MapPoint[]}) {
  const i=Math.floor(points.length/2);
  const before=points[i-1], after=points[Math.min(i+1,points.length-1)];
  const [x,y]=points.length===2 ? [(before[0]+after[0])/2,(before[1]+after[1])/2] : points[i];
  const toward=(p:MapPoint) => {
    const dx=p[0]-x, dy=p[1]-y, reach=Math.min(.84,22/Math.hypot(dx,dy));
    return [dx*reach,dy*reach];
  };
  const tall=route==="sunny-hq"?21:route==="trading-agent"?17:13;
  return <g transform={`translate(${x-3} ${y-3})`} style={{"--phase":(-6+x/155)+"s"} as CSSProperties}>
    {kit.build==="cord" && [before,after].map((p,j)=>{
      const [ex,ey]=toward(p);
      return <g key={j} fill="none">
        <path d={`M0 ${-tall+2}Q${ex*.45} ${ey-1} ${ex} ${ey}`} stroke={kit.shade} strokeWidth="1.8"/>
        <path d={`M0 ${-tall+1}Q${ex*.45} ${ey-2} ${ex} ${ey-1}`} stroke={kit.trim} strokeWidth=".65"/>
      </g>;
    })}
    {kit.build==="arch" ? <g>
      <path d="m-4 2 1-10 6-1 2 10-3 2z" fill={kit.shade}/>
      <path d="M-3-8h4v9h-4z" fill={kit.deck}/><path d="M-4-9v-3h2v1h3v-2h3v4z" fill={kit.trim}/>
    </g> : <g>
      <path d={`M-2 2v-${tall+2}l3-1 1 ${tall+3}z`} fill={kit.shade}/>
      <path d={`M-1 0v-${tall}`} stroke={kit.trim} strokeWidth="1.2"/>
      <path d={`M-3 ${-tall+3}h5m-5 2h5M-3 0h6`} stroke={kit.deck} strokeWidth="1.5"/>
    </g>}
    <g transform={`translate(0 ${kit.build==="arch"?-11:-tall})`}>
      {route==="sunny-hq" ? <g>
        <path d="m0-6 4 6-4 5-4-5z" fill={kit.trim} stroke={kit.shade}/><path d="m0-4 2 4-2 2-2-2z" fill="#95d1c2"/>
      </g> : route==="trading-agent" ? <g>
        <path d="m0 4 8-8 2 1-9 11z" fill={kit.trim} stroke={kit.shade}/>
        <g className={styles.weight}><path d="M9-4v8" stroke={kit.shade}/><path d="M6 4h5v5H6z" fill={kit.accent} stroke={kit.shade}/></g>
      </g> : route==="arcade" || route==="pinball" ? <g>
        <path d="m-4 0 2-4h5l2 4-2 2h-5z" fill={kit.shade}/><path className={styles.lights} d="M-2-2h5v2h-5z" fill={kit.accent}/>
        <path className={styles.cloth} d="M0 2h6L2 6z" fill={kit.trim}/>
      </g> : <g className={styles.cloth}>
        <path d="M0-1h9l-3 3 2 2-8-1z" fill={kit.accent} stroke={kit.shade} strokeWidth=".65"/>
        <path d="M1 0h5" stroke={kit.trim} strokeWidth=".85"/>
      </g>}
    </g>
  </g>;
}

export default function IslandCrossing({id,points}:{id:string;points:MapPoint[]}) {
  const route=id.replace(/-landing$/,"");
  const kit=kits[route] ?? kits["tcg-coach"];
  const prefix=useId().replace(/[^\w-]/g,"");
  const line=points.map(p=>p.join(",")).join(" ");
  return <g data-crossing={route} pointerEvents="none">
    <defs><DeckPattern id={prefix+"deck"} kit={kit} route={route}/></defs>
    <polyline points={line} fill="none" transform="translate(4 10)" stroke="#062d44" opacity=".43" strokeWidth={kit.width+1} strokeLinejoin="round"/>
    {points.slice(1).map((end,i)=>{
      const start=points[i];
      const [a,b]=end[0]<start[0]?[end,start]:[start,end];
      const dx=b[0]-a[0], dy=b[1]-a[1], length=Number(Math.hypot(dx,dy).toFixed(3));
      if (!length) return null;
      const span=prefix+"s"+i, middle=length/2;
      const bend=Number(Math.atan(1.5/middle).toFixed(5));
      const gust={ "--phase":(-6+(a[0]+b[0])/310)+"s", "--bend":bend+"rad" } as CSSProperties;
      return <g key={i} transform={`translate(${a}) rotate(${(Math.atan2(dy,dx)*180/Math.PI).toFixed(3)})`} style={gust}>
        <defs><Span route={route} kit={kit} length={length} id={span} pattern={prefix+"deck"}/></defs>
        {kit.build!=="cord" ? <use href={"#"+span}/> : <>
          <defs><clipPath id={span+"a"}><rect x="-1" y="-24" width={middle+1.15} height="48"/></clipPath>
            <clipPath id={span+"b"}><rect x={middle-.15} y="-24" width={middle+1.15} height="48"/></clipPath></defs>
          <g className={styles.flex}><use href={"#"+span} clipPath={`url(#${span}a)`}/></g>
          <g className={styles.flex} style={{"--bend":-bend+"rad",transformOrigin:length+"px 0"} as CSSProperties}><use href={"#"+span} clipPath={`url(#${span}b)`}/></g>
        </>}
      </g>;
    })}
    {points.map(([x,y],i)=><g key={i} transform={`translate(${x} ${y})`}>
      <path d="m-4-4 6-1 3 3-1 4-6 1-3-3z" fill={kit.deck} stroke={kit.shade} strokeWidth="1"/>
      <path d="M-4-2v-6h2v6z" fill={kit.shade}/><path d="M-5-8h4v2h-4z" fill={kit.trim}/>
    </g>)}
    <Anchorage route={route} kit={kit} points={points}/>
  </g>;
}
