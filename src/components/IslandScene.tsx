import { useId, type CSSProperties } from "react";
import { islandImage } from "@/lib/project-map-route";
import styles from "./island-scene.module.css";
import silhouettes from "../../public/worlds/archipelago/hit-shapes.json";

type Piece = { path: string; motion: string; origin: string };
type Scene = { pieces: Piece[]; cutouts?: string[] };

// Coordinates follow the original 256px sprites, normalized to 100. Only the
// named moving part is lifted out of the base; the terrain never floats/bobs.
const scenes: Record<string, Scene> = {
  lavender: {
    pieces: [
      {path:"M54 0H75V38L64 43 57 31Z",motion:"tree",origin:"64px 40px"},
      {path:"M8 15H24V42L18 52 8 49Z",motion:"treeLeft",origin:"17px 50px"},
    ],
  },
  arcade: {
    pieces: [{path:"M69 7H100V39L84 44 71 37Z",motion:"tree",origin:"82px 43px"}],
  },
  "sunny-hq": {
    pieces: [],
  },
  "game-balancer": {
    pieces: [
      {path:"M37 13h1L33 34h-1ZM38 13h1l5 21h-1ZM31 33l13-1v3l-3 2h-7l-3-2Z",motion:"balance",origin:"38px 14px"},
      {path:"M65 25h1l-6 22h-1ZM66 25h1l5 22h-1ZM59 46l13-1v3l-3 2h-7l-3-2Z",motion:"counterBalance",origin:"66px 25px"},
    ],
  },
  "tcg-coach": {
    pieces: [{path:"M22 28 46 16 43 45 47 47 44 50 30 45Z",motion:"sail",origin:"42px 44px"}],
  },
  "adaptive-shooter": {
    pieces: [{path:"M12 24 33 17 46 25 40 32 25 36 14 31Z",motion:"awning",origin:"14px 26px"}],
  },
  pinball: {
    pieces: [{path:"M29 18 44 8 72 26 69 34 64 39 37 22Z",motion:"awning",origin:"40px 17px"}],
  },
  "trading-agent": {
    pieces: [{path:"M62 12 90 7 90 13 72 27 70 26 73 15Z",motion:"crane",origin:"71px 25px"}],
    cutouts: ["M79 13H84V37H79Z"],
  },
  "tcg-shelf": {
    pieces: [],
  },
  gate: {
    pieces: [{path:"M62 0H100V21L76 29 65 22Z",motion:"tree",origin:"76px 28px"}],
  },
};

function Butterfly({second=false}: {second?:boolean}) {
  return <g className={second?styles.butterflyTwo:styles.butterfly}>
    <ellipse cy="8" rx="3" ry="1" fill="#0a1a4a" opacity=".2"/>
    <g className={styles.wings}>
      <path d="M-1 0-5-4-7-2-6 2-2 3 0 1 2 3 6 2 7-2 5-4 1 0Z" fill={second?"#c469cc":"#f2dba5"} stroke="#68513c" strokeWidth=".7"/>
      <path d="m-4-1 2 1m4 0 2-1" stroke="#b22f68" strokeWidth="1.3"/>
    </g>
    <path d="M0-2v5" stroke="#4e4137" strokeWidth="1"/>
  </g>;
}

function Visitor({color="#2a8fd8",walking=false}: {color?:string;walking?:boolean}) {
  return <g shapeRendering="crispEdges">
    <ellipse cy="5" rx="3.5" ry="1.4" fill="#0a1a4a" opacity=".28"/>
    <g className={walking?styles.walkingFeet:undefined}><path d="M-2 0v4m4-4v4" stroke="#4e4137" strokeWidth="1.5"/><path d="M-3 4h2m2 0h2" stroke="#0a1a4a" strokeWidth="1"/></g>
    <path d="M-3-6h6v7h-6z" fill={color}/>
    <path d="M-2-10h4v4h-4z" fill="#edbd7e"/><path d="M-3-10h6v2h-6z" fill="#68513c"/>
    <path d="M0-7h1v1H0z" fill="#4e4137"/><path d="M-2-5h1v5h-1z" fill="#e0f7ff" opacity=".5"/>
    <path d="M-4-4v3m8-3v3" stroke="#edbd7e" strokeWidth="1.5"/>
    <path d="M-3 0h6M2-5v5" stroke="#0a1a4a" strokeWidth=".6" opacity=".55"/>
  </g>;
}

function Lantern({x,y}: {x:number;y:number}) {
  return <g transform={`translate(${x} ${y})`}>
    <ellipse cy="2" rx="4" ry="1.3" fill="#0a1a4a" opacity=".25"/>
    <path d="M0 2v-12h4" fill="none" stroke="#68513c" strokeWidth="1"/>
    <g transform="translate(4 -10)"><g className={styles.hangingLantern}>
      <path d="M0 0v2" stroke="#68513c" strokeWidth=".6"/>
      <ellipse className={styles.lanternHalo} cy="5" rx="5" ry="6" fill="#f2dba5" opacity=".13"/>
      <path d="m0 1-2 2v4l2 1 2-1V3z" fill="#f2dba5" stroke="#68513c" strokeWidth=".6"/>
      <path d="M0 3v4m-2-4h4m-4 4h4" stroke="#b7834c" strokeWidth=".5"/>
    </g></g>
  </g>;
}

function DisplayCard({art}: {art:"ship"|"castle"|"flower"}) {
  return <g>
    <rect x="-4" y="-7" width="8" height="12" rx=".6" fill="#f2dba5" stroke="#68513c" strokeWidth=".8"/>
    <path d="M-3-6h6v7h-6z" fill={art==="flower"?"#b22f68":"#1446a0"}/>
    {art==="ship"?<g><path d="M0-5v5m-2-1h5L2 1h-3z" fill="#edbd7e" stroke="#edbd7e" strokeWidth=".4"/><path d="M0-5 2-2H0zM-1-4-3-1h2z" fill="#e0f7ff"/></g>
      :art==="castle"?<path d="M-2 0v-4h1v1h2v-1h1v4H1v-2h-2v2z" fill="#edbd7e"/>
      :<g><path d="M0 0v-4m0 2-2-1m2 2 2-1" stroke="#f2dba5" strokeWidth=".5"/><path d="m0-5 2 2-2 2-2-2z" fill="#c469cc"/><path d="M0-4v2" stroke="#e0f7ff" strokeWidth=".6"/></g>}
    <path d="M-2 2h4m-4 1.4h3" stroke="#68513c" strokeWidth=".5"/>
    <path d="M-3-6h1m4 0h1" stroke="#e0f7ff" strokeWidth=".6"/>
  </g>;
}

// Small props share the sprites' isometric footprint and cast contact shadows.
// Positions are authored per destination rather than sprinkled over the map.
function Planter({x,y}: {x:number;y:number}) {
  return <g transform={`translate(${x} ${y})`}>
    <ellipse cy="2" rx="5" ry="1.5" fill="#0a1a4a" opacity=".25"/>
    <path d="m-4-2 4-2 4 2-1 4-3 1-3-1z" fill="#b7834c" stroke="#68513c" strokeWidth=".6"/>
    <path d="m-4-2 4 2 4-2M0 0v3" fill="none" stroke="#f2dba5" strokeWidth=".5"/>
    <g className={styles.flowerStems}>
      <path d="M0-1v-6m0 4-3-2m3 1 3-2" stroke="#68513c" strokeWidth=".8"/>
      <path d="M-2-8h3v3h-3zM-5-6h3v2h-3zM2-7h3v3H2z" fill="#c469cc"/>
      <path d="M-1-7h1m-3 2h1m5-1h1" stroke="#f2dba5" strokeWidth=".8"/>
    </g>
  </g>;
}

function SupplyCrate({x,y}: {x:number;y:number}) {
  return <g transform={`translate(${x} ${y})`}>
    <ellipse cy="3" rx="6" ry="2" fill="#0a1a4a" opacity=".23"/>
    <path d="m-5-4 5-3 5 3v6L0 5-5 2z" fill="#b7834c" stroke="#68513c" strokeWidth=".7"/>
    <path d="m-5-4 5 3 5-3M0-1v6m-4-7 3 5m2 0 3-5" fill="none" stroke="#f2dba5" strokeWidth=".7"/>
  </g>;
}

function CraftDetails({id}: {id:string}) {
  switch(id) {
    case "lavender":return <g transform="translate(46 48)">
      <path d="M-9-2 9 2" stroke="#68513c" strokeWidth=".7"/>
      <g className={styles.tokenChimes}><path d="M-6-1v5m6-3v5m6-4v5" stroke="#f2dba5" strokeWidth=".5"/>
      <path d="m-6 3 2 2-2 2-2-2zm6 2 2 2-2 2-2-2zm6 1 2 2-2 2-2-2z" fill="#c469cc" stroke="#f2dba5" strokeWidth=".6"/></g>
    </g>;
    case "arcade":return <g transform="translate(71 58)">
      <path d="M-4 0v8m7-7v8m-8-10 9 3v-9l-9-3z" fill="#68513c"/>
      <path d="m-4-8 7 2v6l-7-2z" fill="#0a1a4a"/><path d="m-3-6 4 1m-4 1 3 1m-3 1 5 1" stroke="#7fd4f5" strokeWidth=".7"/>
    </g>;
    case "sunny-hq":return <g transform="translate(54 76)">
      <path d="m-5 0 5-3 5 3-5 3z" fill="#f2dba5" stroke="#68513c" strokeWidth=".6"/>
      <path d="M0-2v4m-3-2h6m-4-1 2 2" stroke="#1446a0" strokeWidth=".6"/>
    </g>;
    case "game-balancer":return <g transform="translate(72 63)">
      <path d="m-4-7 8 3v9l-8-3z" fill="#68513c"/><path d="m-3-5 6 2v5l-6-2z" fill="#0a1a4a"/>
      <path d="m-2-4 4 1m-4 1 2 1m-2 1 4 1" stroke="#e0f7ff" strokeWidth=".6"/><path d="M-3 1v6m6-4v6" stroke="#68513c" strokeWidth=".8"/>
    </g>;
    case "tcg-coach":return <g transform="translate(34 76)">
      <path d="m-4-2 4-2 4 2-1 4h-6z" fill="#b7834c" stroke="#68513c" strokeWidth=".6"/>
      <path d="m-3-1 6 1m-6 1 6 1m-5-3v4m2-4v4m2-4v4" stroke="#f2dba5" strokeWidth=".4"/>
      <path d="m-3-3 3-1 2 2-3 1zm5 1 2-2v3z" fill="#7fd4f5" stroke="#1446a0" strokeWidth=".4"/>
    </g>;
    case "adaptive-shooter":return <g transform="translate(77 70)" fill="#edbd7e" stroke="#68513c" strokeWidth=".5">
      <path d="m-5 0 4-2 4 2-1 3-5-1zm4 3 4-2 4 2-1 3-5-1zm-3-6 4-1 3 2-1 3-5-1z"/><path d="m-2-2 3 1m-3 2 2 1m1 1 2 1" fill="none"/>
    </g>;
    case "pinball":return <g transform="translate(57 66)">
      <path d="m-2-3 4 1v3l-4-1z" fill="#68513c"/>
      <path className={styles.tickets} d="m-1-2 2 1v4l-3 2 1 2 3-1" fill="none" stroke="#f2dba5" strokeWidth="2"/>
      <path d="M-1-1h2" stroke="#b22f68" strokeWidth=".5"/>
    </g>;
    case "trading-agent":return <g transform="translate(24 61)">
      <ellipse cy="3" rx="4" ry="1.5" fill="#0a1a4a" opacity=".2"/>
      <path d="M-3-6Q0-8 3-6L4 1Q0 5-4 1Z" fill="#b7834c" stroke="#68513c" strokeWidth=".7"/>
      <path d="M-3-4q3 2 6 0m-7 4q4 2 8 0M0-6v8" fill="none" stroke="#68513c" strokeWidth=".6"/>
      <ellipse cy="-6" rx="3" ry="1" fill="#f2dba5"/>
    </g>;
    case "tcg-shelf":return <g transform="translate(65 62)">
      <path d="m-6-2 5-2 2 2 4-1 2 3-5 2-2-2-5 1z" fill="#f2dba5" stroke="#68513c" strokeWidth=".6"/>
      <path d="m1-2 1 4" stroke="#b7834c" strokeWidth=".6"/>
      <path d="m-4-2 2-.5 1 1-2 .5zm1 2 2-.5 1 1-2 .5zm6-1 2-.5 1 1-2 .5z" fill="#1446a0"/>
    </g>;
    default:return null;
  }
}

function Details({id}: {id:string}) {
  switch(id) {
    case "lavender": return <g><Planter x={29} y={65}/><Planter x={70} y={64}/><Lantern x={57} y={64}/>
      <path d="m43 66 4-2 5 2-4 2zm-7 5 4-2 5 2-4 2z" fill="#f2dba5" stroke="#b7834c" strokeWidth=".5"/>
    </g>;
    case "arcade": return <g transform="translate(39 69)">
      <ellipse cy="3" rx="4" ry="1.3" fill="#0a1a4a" opacity=".25"/>
      <path d="M-3 0v4m6-4v4M-4-2l4-2 4 2-4 2z" fill="#b22f68" stroke="#68513c" strokeWidth=".8"/>
    </g>;
    case "sunny-hq": return <g><Planter x={67} y={66}/><Lantern x={36} y={73}/>
      <g transform="translate(57 56)"><path d="m0-5-3 9m3-9 3 9m-3-9v10" stroke="#68513c" strokeWidth=".8"/>
        <g className={styles.telescope}><path d="m-5-7 8-4 2 3-8 4z" fill="#edbd7e" stroke="#68513c" strokeWidth=".7"/><path d="m3-11 2 3" stroke="#7fd4f5" strokeWidth="1.4"/></g>
      </g></g>;
    case "game-balancer": return <g transform="translate(28 62)">
      <path d="m-5 1 5-3 6 3-5 3z" fill="#68513c"/>
      <path d="M-4-3h3v5h-3zM0-5h3v6H0zM4-2h3v4H4z" fill="#edbd7e" stroke="#68513c" strokeWidth=".6"/>
      <path d="M-3-3v-1h1v1m3-2v-1h1v1m3 4v-1h1v1" fill="none" stroke="#68513c" strokeWidth=".6"/>
    </g>;
    case "tcg-coach": return <g><SupplyCrate x={72} y={64}/><Lantern x={54} y={72}/>
      <g transform="translate(43 70)" fill="none" stroke="#f2dba5" strokeWidth=".8"><ellipse rx="4" ry="2"/><ellipse rx="2.5" ry="1"/><path d="M4 0q4 1 5 4"/></g>
    </g>;
    case "adaptive-shooter": return <g transform="translate(53 69)">
      <path d="M-5-7v10m9-8v10m-9-10 9 4" fill="none" stroke="#68513c" strokeWidth="1.2"/>
      <path d="m-3-10 1 12m2-11 1 12m2-10 1 12" stroke="#edbd7e" strokeWidth=".8"/>
      <path d="m-4-9 2 2m0-1 2 2m0-1 2 2" stroke="#e0f7ff" strokeWidth=".7"/>
    </g>;
    case "pinball": return <g><Planter x={29} y={70}/>
      <g transform="translate(56 58)"><path d="M-3-2h6v4h-6z" fill="#0a1a4a" stroke="#edbd7e" strokeWidth=".6"/><path className={styles.scoreLights} d="M-2-1v2m2-2v2m2-2v2" stroke="#7fd4f5" strokeWidth=".8"/></g>
    </g>;
    case "trading-agent": return <g><SupplyCrate x={35} y={67}/><SupplyCrate x={44} y={72}/><Lantern x={65} y={66}/>
      <path d="m56 73 5-3 6 3-5 3z" fill="#f2dba5" stroke="#68513c" strokeWidth=".5"/><path d="m59 73 3-1m-1 2 3-1" stroke="#b7834c" strokeWidth=".5"/>
    </g>;
    case "tcg-shelf": return <g><Planter x={28} y={65}/><Planter x={74} y={68}/>
      <path d="m43 66 7-3 6 3-7 4z" fill="#f2dba5" stroke="#68513c" strokeWidth=".7"/><path d="m44 68 5 3 7-4m-12 3 5 3 7-4" fill="none" stroke="#b22f68" strokeWidth=".8"/>
    </g>;
    case "gate":return <g><Lantern x={43} y={62}/><Lantern x={68} y={71}/></g>;
    default:return null;
  }
}

function FinishingTouches({id}:{id:string}) {
  switch(id){
    case "lavender":return <g transform="translate(39 60)"><path d="m-3 0 3-2 3 2-1 3h-4z" fill="#b7834c" stroke="#68513c" strokeWidth=".5"/><path d="M-2 0h4m-3 0v2m2-2v2" stroke="#f2dba5" strokeWidth=".4"/><path className={styles.fineBreeze} d="M0-1q-3-5 1-5t1 4" fill="none" stroke="#c469cc" strokeWidth=".7"/></g>;
    case "arcade":return <g transform="translate(32 65)" fill="#edbd7e" stroke="#68513c" strokeWidth=".4"><ellipse rx="1.7" ry=".8"/><ellipse cx="4" cy="2" rx="1.7" ry=".8"/><path className={styles.coinGlint} d="M3-1v4m-2-2h4" stroke="#e0f7ff" strokeWidth=".6"/></g>;
    case "sunny-hq":return <g transform="translate(73 52)"><path d="M0 0v-10" stroke="#68513c" strokeWidth=".8"/><ellipse cy="1" rx="3" ry="1" fill="#0a1a4a" opacity=".2"/><g className={styles.weatherVane}><path d="M-4-9h8m-1-2 3 2-3 2M-4-11v4" stroke="#edbd7e" strokeWidth=".9" fill="none"/></g></g>;
    case "game-balancer":return <g transform="translate(47 72)"><path d="m-5-3 10 3-2 4-10-3z" fill="#68513c"/><path d="m-4-2 7 2" stroke="#f2dba5" strokeWidth="1"/><path className={styles.gaugeNeedle} d="M0 1v-3" stroke="#7fd4f5" strokeWidth=".8"/></g>;
    case "tcg-coach":return <g transform="translate(80 72)"><path d="M-3 3 0-8q1-2 3 0" fill="none" stroke="#68513c" strokeWidth=".7"/><path className={styles.fishingLine} d="M3-8q3 6 1 12" fill="none" stroke="#f2dba5" strokeWidth=".35"/><path d="M3 4h2v1H3z" fill="#c469cc"/></g>;
    case "adaptive-shooter":return <g transform="translate(45 61)"><path d="m-2-4 4 1-1 8-4-1z" fill="#68513c"/><path d="M-1-3v-6m2 7 1-6m-3-1-1-2m1 2 1-2m1 3 2-1" stroke="#edbd7e" strokeWidth=".6"/></g>;
    case "pinball":return <g transform="translate(73 62)"><path d="m-3 1 6 2v-6l-6-2z" fill="#68513c"/><path className={styles.coinGlint} d="M0-4v4m-2-2h4" stroke="#f2dba5" strokeWidth=".8"/><path d="M-2 1v-1m3 2V1" stroke="#7fd4f5" strokeWidth=".6"/></g>;
    case "trading-agent":return <g transform="translate(53 63)"><path d="m-4 1 8 3v-2l-8-3z" fill="#68513c"/><g className={styles.fineBreeze}><path d="m-4-2 7 2 1 2-7-2z" fill="#f2dba5"/><path d="m-2-1 4 1m-5 0 3 1" stroke="#68513c" strokeWidth=".4"/></g></g>;
    case "tcg-shelf":return <g transform="translate(36 72)"><ellipse cy="1" rx="4" ry="1.3" fill="#0a1a4a" opacity=".2"/><path d="m-3-2 6 2v2l-6-2z" fill="#b7834c"/><path d="m-2-3 5 2v1l-5-2z" fill="#f2dba5"/><path className={styles.coinGlint} d="M0-5v3m-1.5-1.5h3" stroke="#e0f7ff" strokeWidth=".6"/></g>;
    case "gate":return <g transform="translate(57 68)"><path d="m-5 1 4-2 4 2-4 2zm-3 4 3-1 3 1-3 2z" fill="#edbd7e" stroke="#68513c" strokeWidth=".5"/><path className={styles.coinGlint} d="M-1-2v3m-1.5-1.5h3" stroke="#f2dba5" strokeWidth=".6"/></g>;
    default:return null;
  }
}

function Activity({id}: {id:string}) {
  switch (id) {
    case "lavender": return <g>
      <g className={styles.petals} fill="#c469cc"><path d="m25 53 3-1 1 3-3 1zm8 3 3-1 1 3-3 1zm37-5 3 1-1 3-3-1z"/></g>
      <Butterfly/><Butterfly second/>
    </g>;
    case "arcade": return <g>
      <path className={styles.screen} d="m43 40 7 3v7l-7-3z" fill="#7fd4f5"/>
      <path className={styles.screenTrace} d="m44 43 2 1v2l3 1" fill="none" stroke="#e0f7ff" strokeWidth=".8"/>
      <g className={styles.arcadeBulbs} fill="#fff1ac"><path d="m36 28 2 1v2l-2-1zm7 3 2 1v2l-2-1zm7 4 2 1v2l-2-1zm7 3 2 1v2l-2-1z"/></g>
      <g transform="translate(57 62)"><g className={styles.arcadePlayer}><Visitor color="#b22f68"/></g></g>
      <g transform="translate(44 44)"><path className={styles.screenInvader} d="M-2-2h1v1h2v-1h1v4H3V1H1v1H0V1h-2z" fill="#e0f7ff"/></g>
    </g>;
    case "sunny-hq": return <g>
      <g transform="translate(44 17)">
        <path className={styles.beacon} d="M0 0-45-29-52-2Z" fill="#e0f7ff" opacity=".22"/>
        <ellipse className={styles.radarPulse} rx="6" ry="8" fill="none" stroke="#7fd4f5" strokeWidth="1.1"/>
      </g>
      <ellipse className={styles.lens} cx="44" cy="17" rx="2.8" ry="4" fill="#7fd4f5"/>
      <path className={styles.stream} d="M38 64Q29 66 33 72T26 82L20 84" stroke="#e0f7ff" strokeWidth="1.2" fill="none" strokeDasharray="3 6"/>
    </g>;
    case "game-balancer": return <g transform="translate(42 70)"><g className={styles.surveyor}><Visitor walking/><path d="m3-5 4 1v5l-4-1z" fill="#f2dba5" stroke="#68513c" strokeWidth=".5"/><path d="m4-3 2 1m-2 1 2 1" stroke="#68513c" strokeWidth=".4"/></g></g>;
    case "tcg-coach": return <g>
      <g transform="translate(33 12)"><path className={styles.pennant} d="M0 0h12L8 3l4 3H0Z" fill="#7fd4f5"/></g>
      <g transform="translate(63 65)"><g className={styles.deckhand}><Visitor color="#f2dba5" walking/><path d="M-3-9h6v1h-6z" fill="#b22f68"/><path d="M-3-4h6m-6 2h6" stroke="#1446a0" strokeWidth=".7"/></g></g>
      <path className={styles.boatWake} d="M9 59Q25 69 40 60M6 64Q24 74 39 66" fill="none" stroke="#e0f7ff" strokeWidth="1"/>
    </g>;
    case "adaptive-shooter": return <g>
      <g transform="translate(35 37)"><path className={styles.target} d="M0-6v12m-5-9 10 6m-10 0 10-6" stroke="#f2dba5" fill="none" strokeWidth="1.3"/></g>
      <g transform="translate(68 61)"><g className={styles.archer}><Visitor color="#68513c"/><path d="M-6-7Q-12-4-6 0Z" fill="none" stroke="#edbd7e" strokeWidth="1"/></g></g>
      <path className={styles.shot} d="m38 39-10-6m0 0 1 4m-1-4 4-1" stroke="#e0f7ff" strokeWidth="1.3" fill="none"/>
      <path className={styles.dust} d="m33 46 4-2m-5 5 9-3m-3-4 2-2" stroke="#f2dba5" strokeWidth="1.5"/>
    </g>;
    case "pinball": return <g>
      <path className={styles.pinballGlow} d="m34 39 18 9v9l-18-10z" fill="#7fd4f5" opacity=".25"/>
      <g transform="translate(42 47)"><circle className={styles.ball} r="2.2" fill="#e0f7ff" stroke="#1446a0" strokeWidth=".6"/></g>
      <g transform="translate(42 47)"><path className={styles.bumper} d="m0-7 2 5 5-1-4 4 2 5-5-3-5 3 2-5-4-4 5 1Z" fill="#f2dba5"/></g>
      <g transform="translate(63 71)"><g className={styles.pinballPlayer}><Visitor color="#2a8fd8"/></g></g>
      <g className={styles.arcadeBulbs} fill="#fff1ac"><path d="m35 33 2 1v2l-2-1zm7 4 2 1v2l-2-1zm7 4 2 1v2l-2-1z"/></g>
    </g>;
    case "trading-agent": return <g className={styles.crane} style={{transformOrigin:"71px 25px"}}><g transform="translate(81 12)">
      <path className={styles.cable} d="M0 0v31" stroke="#68513c" strokeWidth=".8"/>
      <g className={styles.cargo}>
      <path d="m0 30-6 4 7 4 6-4z" fill="#edbd7e"/><path d="m-6 34 7 4v7l-7-4z" fill="#b7834c"/><path d="m1 38 6-4v7l-6 4z" fill="#68513c"/>
      <path d="m-5 35 5 8m2-5 4 2" stroke="#f2dba5" strokeWidth=".7"/>
    </g></g></g>;
    case "tcg-shelf": return <g>
      <path className={styles.window} d="m44 40 20 9v9l-20-9z" fill="#7fd4f5" opacity=".16"/>
      <path className={styles.foil} d="m45 41 2 1 5 11-2-1z" fill="#e0f7ff"/>
      <g transform="translate(50 44) skewY(26)">
        <g className={styles.cardLeft}><g transform="translate(-6 -1)"><DisplayCard art="ship"/></g></g>
        <g className={styles.cardRight}><g transform="translate(7 -1)"><DisplayCard art="castle"/></g></g>
        <g className={styles.cardCenter}><DisplayCard art="flower"/></g>
      </g>
    </g>;
    default: return null;
  }
}

// These effects follow the new art. Old cutout masks must not carve holes in
// the replacement landmarks; only the unchanged castle uses the legacy scene.
function UpgradedActivity({id}: {id:string}) {
  switch(id) {
    case "sunny-hq": return <g>
      {[ [64,54], [73,59], [80,65] ].map(([x,y],i)=><g key={i} transform={`translate(${x} ${y})`}><path className={styles.agentSignal} style={{animationDelay:`${i*.6}s`}} d="M0 0h3v2H0z" fill="#7fd4f5"/><path d="M0 3h2" stroke="#f2dba5" strokeWidth=".5"/></g>)}
    </g>;
    case "game-balancer": return <g transform="translate(50 44)"><g className={styles.ghostFloat}><path d="M0-3 1-1 3 0 1 1 0 3-1 1-3 0-1-1Z" fill="#e0f7ff" stroke="#68513c" strokeWidth=".5"/><circle r=".9" fill="#2a8fd8"/></g></g>;
    case "adaptive-shooter": return <g>
      <path className={styles.perkGlow} d="M41 31h4v6h-4z" fill="#f19d9c" opacity=".35"/>
      <g transform="translate(61 32)"><path className={styles.ghostFloat} d="M-1-2Q2-4 2-1L0 1M0 3v1" stroke="#7fd4f5" strokeWidth=".8" fill="none"/></g>
    </g>;
    case "arcade": return <g>
      <path className={styles.mazeDot} d="M37 37h1v1h-1zm2 1h1v1h-1zm2 1h1v1h-1z" fill="#f2dba5"/>
      <g transform="translate(50 39)"><path className={styles.screenInvader} d="M-1-1h3v1h1v2H2V1H0v1h-2V0h1z" fill="#7fd4f5"/></g>
      <path className={styles.agentSignal} d="m57 41 3 1v3l-3-1z" fill="#f19d9c" opacity=".5"/>
    </g>;
    case "pinball": return <g><g transform="translate(48 43)"><circle className={styles.pinballTravel} r=".7" fill="#e0f7ff"/></g><path className={styles.agentSignal} d="m41 27 4 2v1l-4-2z" fill="#f2dba5"/></g>;
    case "tcg-coach": return <g>
      <g transform="translate(42 64)"><path className={styles.cardDeal} d="M0 0 3 1 1 2-2 1Z" fill="#f2dba5" stroke="#b22f68" strokeWidth=".4"/></g>
      <g transform="translate(69 63)"><path className={styles.cardDeal} style={{animationDelay:'-2s'}} d="M0 0 3 1 1 2-2 1Z" fill="#c469cc" stroke="#f2dba5" strokeWidth=".4"/></g>
    </g>;
    case "tcg-shelf": return <g transform="translate(43 40) skewY(24)">
      {['OP01-001','OP01-003','OP01-016'].map((card,i)=><g key={card} transform={`translate(${i*6.5} 0)`}><image href={`/worlds/archipelago/cards/${card}.map.webp`} width="5.5" height="8" preserveAspectRatio="xMidYMid meet" style={{imageRendering:"auto"}}/><path className={styles.cardShine} style={{animationDelay:`${i*.5}s`}} d="M0 1 5.5 6.5v1L0 2Z" fill="#e0f7ff"/></g>)}
    </g>;
    case "lavender": return <g><Butterfly/><Butterfly second/></g>;
    case "trading-agent": return <g><path className={styles.agentSignal} d="m43 44 7-3v4l-7 3z" fill="#7fd4f5" opacity=".3"/><g transform="translate(76 29)"><path className={styles.hangingLantern} d="M0 0v12m-2 0h4v3h-4z" fill="#edbd7e" stroke="#68513c" strokeWidth=".6"/></g></g>;
    default:return null;
  }
}

export default function IslandScene({id, shoreOnly=false}: {id:string; shoreOnly?:boolean}) {
  const uid = useId().replace(/:/g, "");
  const scene = id === 'gate' ? scenes[id] : scenes[id] ? {pieces:[]} as Scene : undefined;
  if (!scene) return null;
  const src = islandImage(id);
  // The second half of the existing hit silhouette is the lower alpha edge,
  // ordered right to left. Reuse it so surf touches rock, never a guessed oval.
  const outline = silhouettes[id as keyof typeof silhouettes].split(",");
  const coast = "M" + outline.slice(outline.length/2)
    .filter(point=>parseFloat(point.split(" ")[1])>=58)
    .map(point=>point.replaceAll("%", "")).join("L");
  return <svg className={shoreOnly?styles.shore:styles.scene} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false" data-island-scene={shoreOnly?undefined:id}>
    {shoreOnly ? <g fill="none" strokeLinecap="round">
      <path d={coast} className={styles.submergedRock} />
      <path d={coast} className={styles.contact} />
      <path d={coast} className={styles.surf} />
      <path d={coast} className={styles.swash} />
    </g> : <>
      <defs>
        <mask id={`${uid}-base`} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
          <rect width="100" height="100" fill="white"/>
          {scene.pieces.map((piece,i)=><path key={i} d={piece.path} fill="black"/>)}
          {scene.cutouts?.map((path,i)=><path key={`cut-${i}`} d={path} fill="black"/>)}
        </mask>
        {scene.pieces.map((piece,i)=><clipPath id={`${uid}-${i}`} key={i}><path d={piece.path}/></clipPath>)}
      </defs>
      <image href={src} width="100" height="100" preserveAspectRatio="none" mask={`url(#${uid}-base)`}/>
      {scene.pieces.map((piece,i)=><g key={i} className={styles[piece.motion]} style={{transformOrigin:piece.origin} as CSSProperties} data-moving-piece={piece.motion}>
        <image href={src} width="100" height="100" preserveAspectRatio="none" clipPath={`url(#${uid}-${i})`}/>
      </g>)}
      {id === 'gate' ? <><Details id={id}/><CraftDetails id={id}/><FinishingTouches id={id}/><Activity id={id}/></> : <UpgradedActivity id={id}/>}
    </>}
  </svg>;
}
