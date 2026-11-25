import { islands, routes, type MapPoint } from "@/lib/project-map-route";
import styles from "./map-wave.module.css";

function Lavender({x,y,n=0}:{x:number;y:number;n?:number}) {
  return <g transform={`translate(${x} ${y})`}>
    {[0,1,2,3,4].map((i) => { const h=3+(i*7+n)%6; return <g key={i} transform={`translate(${i*2} ${i%2})`}>
      <path d={`M0 0v-${h}m0 3h-2`} stroke="#52653d"/><path d={`M-1 -${h}v-3h2v3z`} fill="#886095"/><path d={`M-1 -${h+2}v-2h1v2z`} fill="#d8b1da"/>
    </g>})}
  </g>;
}

function Mooring({x,y}:{x:number;y:number}) {
  return <g transform={`translate(${x} ${y})`}><path d="M-2 -6h5v10h-5z" fill="#614633"/><path d="M-2 -6h3v10h-3z" fill="#a66c43"/><path d="M-3 -7h6v3h-6z" fill="#e0b17b"/><path d="M-2 -2h5v1h-5z" fill="#d9c999"/></g>;
}

function Lane({points,pier}:{points:MapPoint[];pier:boolean}) {
  const d=points.map(([x,y],i)=>(i?"L":"M")+x+" "+y).join(" ");
  return <g fill="none" strokeLinejoin="round" strokeLinecap="round">
    <path d={d} stroke={pier?"#66513e":"#b39a66"} strokeWidth={pier?9:6} transform="translate(0 2)"/>
    <path d={d} stroke={pier?"url(#quay-wood)":"url(#trail-grain)"} strokeWidth={pier?8:6}/>
    <path d={d} stroke={pier?"#8a6547":"#dfbd83"} strokeWidth={pier?7:1} strokeDasharray={pier?"1 4":"1 7"} strokeLinecap="butt"/>
    {pier && points.filter((_,i)=>i===0||i===points.length-1).map(([x,y])=><Mooring key={x+":"+y} x={x-3} y={y+4}/>)}
  </g>;
}

function Dock() {
  return <g>
    <defs><pattern id="quay-boards" patternUnits="userSpaceOnUse" width="19" height="5"><rect width="19" height="5" fill="#bd8859"/><path d="M0 0h19M4 1h7" stroke="#dab07b"/><path d="M0 4h19M17 0v4" stroke="#956746"/></pattern></defs>
    <path d="M440 424h45v16h7v19h-12v9h-34v-9h-13v-18h7z" fill="#614b3b"/>
    <path d="M440 420h45v16h7v19h-12v9h-34v-9h-13v-18h7z" fill="url(#quay-boards)" stroke="#805b42" strokeWidth="2"/>
    <path d="M441 420h42M434 437h7M446 463h34" stroke="#f0d1a0" strokeWidth="2"/>
    <Mooring x={439} y={425}/><Mooring x={483} y={425}/><Mooring x={436} y={454}/><Mooring x={490} y={454}/>
    <path d="M442 420q17 8 37 1" fill="none" stroke="#836644" strokeWidth="2"/>
    <path d="M473 436v-35h3v35z" fill="#6d503b"/><path d="M472 401h4v2h-4z" fill="#efce8b"/>
    <path d="M476 403h15v3h-3v2h-12z" fill="#ae473c"/><path d="M476 403h13v2h-13z" fill="#ed9562"/>
    <path d="M443 439h10v9h-10z" fill="#80593b"/><path d="M444 439h8v2h-8zm0 4h8v2h-8z" fill="#e0b77e"/>
    <path d="M447 464h31v3h-31zm2 4h27v2h-27z" fill="#bea37b"/>
  </g>;
}

export default function IslandTerrain({front=false}:{front?:boolean}) {
  return <svg className={front?styles.foreground:styles.terrainArt} viewBox="0 0 840 560" aria-hidden="true" shapeRendering="crispEdges">
    {front ? <>
      <Lavender x={141} y={130} n={2}/><Lavender x={192} y={131} n={7}/>
      <path d="M117 231h4v-3h4v2h3v4h-11z" fill="#596e46"/><path d="M117 231h4v-2h4v1h-4v2h-4z" fill="#92a85b"/>
    </> : <>
      <defs>
        <pattern id="trail-grain" width="13" height="9" patternUnits="userSpaceOnUse">
          <rect width="13" height="9" fill="#eec88b"/><path d="M0 3h2v1H0zm8 4h3v1H8z" fill="#dcb57b"/><path d="M3 1h2v1H3zm8 2h1v1h-1z" fill="#f9da9d"/>
        </pattern>
        <pattern id="quay-wood" width="9" height="6" patternUnits="userSpaceOnUse">
          <rect width="9" height="6" fill="#ca9662"/><path d="M1 2h5v1H1z" fill="#dfb47b"/><path d="M4 5h3v1H4z" fill="#b17f53"/>
        </pattern>
      </defs>
      {Object.entries(routes).map(([key,r])=><Lane key={key} points={r.points} pier={r.surface==="pier"}/>)}
      <Dock/>
      {islands.map(island=>{const [x,y]=routes[island.id].points.at(-1)!;
        return <g key={island.id} transform={`translate(${x} ${y})`}>
          {island.id==="pinball" && <path d="M-15 2h3v2h-3zm6 0h3v2h-3zm6 0h3v2h-3zm6 0h3v2H3zm6 0h3v2H9z" fill="#5e544c"/>}
          {island.id==="adaptive-shooter" && <g stroke="#ae8148"><path d="M-19 5l4-10m-1 3l-3-1m2 3l4-1M-16 6l5-9" /><path d="M-22 6h13" stroke="#856f51"/></g>}
          {island.id==="game-balancer" && <g fill="#867861" stroke="#b7a88c"><path d="M-21 1h6v4h-6zm3-4h4v4h-4zm21 3h7v5h-7z"/></g>}
          {island.id==="tcg-coach" && <g><Mooring x={-14} y={4}/><path d="M-14 1q7 7 13-1" fill="none" stroke="#e4c28d" strokeWidth="2"/></g>}
          {island.id==="trading-agent" && <g fill="#8e6347"><path d="M12 0h8v6h-8zm2-5h5v5h-5z"/><path d="M12 2h8m-6-5h5" stroke="#d9b682"/></g>}
          {island.id==="tcg-shelf" && <path d="M-19 3h4v-3h4v2h2v4h-10z" fill="#74844d"/>}
          {island.ground==="garden" ? <>
            <path d="M-30 -4h17l6 5h11l9-5h15l3 6-13 4-16-2-11 2-16-4z" fill="#a68c67"/>
            <path d="M-12 0h21l4 4-7 3h-17l-7-3z" fill="#dec195"/>
            <Lavender x={-29} y={0}/><Lavender x={18} y={-2} n={3}/><Lavender x={-21} y={-5} n={5}/>
          </> : <>
            <path d="M-9 -1h18v4H-9zM-11 4h22v2h-22z" fill={island.ground==="water"?"#845c3c":"#927b5e"}/>
            <path d="M-9 -1h18v2H-9zM-11 3h22v2h-22z" fill="#e2c791"/>
          </>}
        </g>})}
      <path d="M115 248h6l3-3-2-5h-6l-3 4z" fill="#879051"/><path d="M115 244h4v-3h3v4h-7z" fill="#b2b775"/>
      <path d="M126 281h6v-6h-6z" fill="#74583d"/><path d="M123 274h12v5h-12z" fill="#dec08b"/><path d="M127 276h5" stroke="#755439"/>
    </>}
  </svg>;
}
