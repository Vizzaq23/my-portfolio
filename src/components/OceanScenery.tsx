"use client";

import { useId } from "react";
import { seaRocks, wreck, seaKings } from "@/lib/ocean-scenery";
import styles from "./ocean-scenery.module.css";

function Rock() {
  return <image href="/worlds/archipelago/scenery/rocks.png" x="-26" y="-37" width="52" height="52" className={styles.rockArt}/>;
}

function Reef({x,y,scale=1}:{x:number;y:number;scale?:number}) {
  return <g data-coral-reef="" transform={`translate(${x} ${y}) scale(${scale})`}>
    <ellipse rx="23" ry="9" fill="#2a8fd8" opacity=".22"/>
    <image href="/worlds/archipelago/scenery/coral.png" x="-30" y="-40" width="60" height="50" className={styles.reefArt}/>
    <path className={styles.surf} d="M-20 1q8-3 15 0m8-5q8 3 16 0M-10 7q8 2 17-1" fill="none" stroke="#7fd4f5" strokeWidth=".7" opacity=".5"/>
  </g>;
}

function SeaKing({x,y,small=false}:{x:number;y:number;small?:boolean}) {
  const id=useId();
  return <g data-sea-king-scenery="" className={small?styles.youngKing:styles.king} transform={`translate(${x} ${y}) scale(${small?-.65:1} ${small?.65:1})`}>
    <defs>
      <filter id={`${id}-foam-key`} colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -3 0 4 0 -.6"/><feComponentTransfer><feFuncA type="linear" slope="2.5"/></feComponentTransfer></filter>
      <mask id={`${id}-splash-hole`} maskUnits="userSpaceOnUse" x="-90" y="-85" width="180" height="150"><rect x="-90" y="-85" width="180" height="150" fill="white"/><ellipse cx="-4" cy="-1" rx="27" ry="9" fill="black"/></mask>
      <linearGradient id={`${id}-fade`} x1="0" y1="-12" x2="0" y2="5" gradientUnits="userSpaceOnUse"><stop stopColor="white"/><stop offset="1" stopColor="black"/></linearGradient>
      <mask id={`${id}-waterline`} maskUnits="userSpaceOnUse" x="-65" y="-120" width="130" height="126"><rect x="-65" y="-120" width="130" height="108" fill="white"/><rect x="-65" y="-12" width="130" height="17" fill={`url(#${id}-fade)`}/></mask>
    </defs>
    <ellipse rx="45" ry="14" fill="#0a1a4a" opacity=".3"/>
    <g className={styles.kingRing}><image href="/worlds/archipelago/scenery/foam.png" x="-62" y="-20" width="124" height="40" preserveAspectRatio="none" filter={`url(#${id}-foam-key)`} className={styles.pixelArt}/></g>
    <g mask={`url(#${id}-waterline)`}>
      <g className={styles.kingBody} data-sea-king-body="">
        <image href="/worlds/archipelago/scenery/sea-king.png" x="-55" y="-94" width="110" height="110" className={styles.pixelArt}/>
      </g>
    </g>
    <ellipse cy="3" rx="33" ry="6" fill="#2a8fd8" opacity=".18"/>
    <path className={styles.kingFoam} d="M-42 0q-5 10 23 12t56-5M-32 2q-4 5 13 6m22 0q20 2 28-4M-36-3l-5-2m71 1 7-3" fill="none" stroke="#e0f7ff" strokeWidth="1.6" strokeDasharray="7 3 2 4"/>
    <g className={styles.kingSpray} data-king-splash=""
      onAnimationStart={event=>event.currentTarget.dispatchEvent(new CustomEvent("castle-water-splash",{bubbles:true,detail:{x,y,seaKing:true}}))}
      onAnimationIteration={event=>event.currentTarget.dispatchEvent(new CustomEvent("castle-water-splash",{bubbles:true,detail:{x,y,seaKing:true}}))}>
      <image href="/worlds/archipelago/scenery/splash.png" x="-80" y="-75" width="160" height="130" preserveAspectRatio="none" mask={`url(#${id}-splash-hole)`} className={styles.pixelArt}/>
    </g>
  </g>;
}

function PirateFlag() {
  return <image data-pirate-flag="" href="/worlds/archipelago/ocean-upgrade/pirate-flag.png" x="-5" y="-34" width="26" height="34" preserveAspectRatio="xMidYMax meet" className={styles.pixelArt}/>;
}

function Buoy({x,y,pirate=false}:{x:number;y:number;pirate?:boolean}) {
  return <g transform={`translate(${x} ${y})`}>
    <ellipse className={styles.ripple} rx="10" ry="3" fill="none" stroke="#7fd4f5" strokeWidth=".7"/>
    <g className={styles.bob}>
      {!pirate && <g><path d="m-5-1 5-3 5 3-2 3h-6z" fill="#b7834c" stroke="#68513c" strokeWidth=".7"/>
      <path d="M0-2v-20" stroke="#68513c" strokeWidth="1.2"/></g>}
      {pirate?<PirateFlag/>:<g className={styles.flag}><path d="M0-20h13l-3 5 3 3H0Z" fill="#b7834c" stroke="#f2dba5" strokeWidth=".5"/></g>}
    </g>
  </g>;
}

export default function OceanScenery() {
  return <g className={styles.scenery} data-ocean-scenery="" pointerEvents="none">
    <Reef x={519} y={373}/><Reef x={229} y={138} scale={.8}/><Reef x={772} y={496} scale={1.1}/><Reef x={72} y={460} scale={.85}/><Reef x={387} y={202} scale={.7}/>
    {seaKings.map(king=><SeaKing key={king.x} {...king}/>)}
    {seaRocks.map((rock,i)=><g key={i} data-sea-rock={i} transform={`translate(${rock.x} ${rock.y}) scale(${rock.scale})`}>
      <ellipse rx="27" ry="11" fill="#7fd4f5" opacity=".15"/>
      <ellipse rx="20" ry="7" cy="6" fill="#0a1a4a" opacity=".25"/><Rock/>
      <path className={styles.surf} d="M-24 1q-3 13 21 13t29-10M-20 9q14 12 36 3" fill="none" stroke="#e0f7ff" strokeWidth="1"/>
      {i%3===0&&<g transform="translate(-2 -17)"><path d="M-3 0h6l-1-3h-3z" fill="#e0f7ff"/><path d="m2-2 3 1-3 1" fill="#edbd7e"/><path d="M-1 0v2m2-2v2" stroke="#68513c" strokeWidth=".6"/></g>}
    </g>)}
    <g data-sea-wreck="" transform={`translate(${wreck.x} ${wreck.y}) scale(${wreck.scale})`}>
      <ellipse rx="32" ry="10" fill="#0a1a4a" opacity=".3"/>
      <image href="/worlds/archipelago/ocean-upgrade/wreck.png" x="-36" y="-40" width="72" height="52" preserveAspectRatio="xMidYMax meet" className={styles.pixelArt}/>
      <g className={styles.wreckDebris}><image href="/worlds/archipelago/ocean-upgrade/debris.png" x="23" y="1" width="21" height="12" className={styles.pixelArt}/></g>
      <path className={styles.surf} d="M-32 5q8 11 25 9m11 0q18 0 27-8" stroke="#e0f7ff" strokeWidth=".8" opacity=".45" fill="none"/>
    </g>
    <Buoy x={514} y={210} pirate/><Buoy x={290} y={460}/><Buoy x={763} y={405} pirate/>
    <g transform="translate(192 363)"><g className={styles.drift}>
      <ellipse cy="3" rx="14" ry="4" fill="#0a1a4a" opacity=".2"/>
      <image data-floating-debris="" href="/worlds/archipelago/ocean-upgrade/debris.png" x="-18" y="-12" width="36" height="20" className={styles.pixelArt}/>
    </g></g>
    <g transform="translate(690 470)"><g className={styles.bob}>
      <ellipse cy="2" rx="7" ry="2" fill="#7fd4f5" opacity=".3"/>
      <path d="m-5 0 5-4 2 1 3-2 1 2-3 2v2l-5 3z" fill="#7fd4f5" fillOpacity=".6" stroke="#e0f7ff" strokeWidth=".6"/>
      <path d="m-2 0 2-2 2 2-2 2z" fill="#f2dba5"/><path d="m5-5 1 2" stroke="#68513c" strokeWidth="1.5"/>
    </g></g>
  </g>;
}
