"use client";

import { useEffect, useRef, useState } from "react";
import VisitingCrew, { crews } from "./VisitingCrew";
import { createPortal } from "react-dom";
import { islandVisits, visitFrame, VISIT_DURATION } from "@/lib/island-visits";

export default function IslandShipVisits({ship,onComplete}:{ship:string;onComplete:()=>void}){
  const anchor=useRef<SVGGElement>(null),scene=useRef<SVGGElement>(null);
  const [host,setHost]=useState<HTMLElement|null>(null);
  useEffect(()=>{setHost(anchor.current?.closest<HTMLElement>(".project-map-artboard")??null);},[]);
  useEffect(()=>{
    if(!host||!scene.current||!islandVisits.length)return;
    const root=scene.current,boat=root.querySelector<SVGGElement>("[data-visiting-ship]")!;
    const ferry=root.querySelector<SVGGElement>("[data-ferry]")!;
    const crew=[...root.querySelectorAll<SVGGElement>("[data-crew]")];
    function chooseVisit(){
    const bounds=host!.getBoundingClientRect();
    const ranked=[...islandVisits].sort((a,b)=>{
      const distance=(p:typeof a)=>Math.hypot(bounds.left+p.landing[0]*bounds.width/840-innerWidth/2,bounds.top+p.landing[1]*bounds.height/560-innerHeight/2);
      return distance(a)-distance(b);
    });
    const onScreen=ranked.filter(v=>[v.door].every(([x,y])=>{
      const px=bounds.left+x*bounds.width/840,py=bounds.top+y*bounds.height/560;
      return px>32&&px<innerWidth-32&&py>100&&py<innerHeight-32;
    }));
    const choices=onScreen.length?onScreen:ranked.slice(0,1);
    return choices[Math.floor(Math.random()*Math.min(2,choices.length))];
    }
    let visit:ReturnType<typeof chooseVisit>|undefined;
    const readyAt=performance.now()+1000;
    let elapsed=6,last=performance.now(),frame=0,visible=false;
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;});
    observer.observe(host);
    function paint(now:number){
      const active=visible&&!document.hidden&&!reduced.matches&&document.documentElement.dataset.sceneryPaused!=="true"&&document.documentElement.dataset.portfolioWalking!=="true";
      if(!visit){
        last=now;
        if(!active||now<readyAt){frame=requestAnimationFrame(paint);return;}
        visit=chooseVisit();root.dataset.visitIsland=visit.id;
      }
      if(active)elapsed+=Math.min(.1,(now-last)/1000);
      last=now;
      root.setAttribute("visibility",active?"visible":"hidden");
      if(elapsed>=VISIT_DURATION){onComplete();return;}
      const state=visitFrame(visit,elapsed);
      root.dataset.visitPhase=state.phase;
      root.dataset.visitTime=elapsed.toFixed(2);
      root.setAttribute("opacity",String(state.opacity));
      const direction=Math.sign(visit.berth[0]-visit.arrival[0])||1;
      boat.setAttribute("transform",`translate(${state.ship.join(" ")}) scale(${elapsed<34?direction:-direction} 1)`);
      boat.querySelector("text")?.setAttribute("transform",`scale(${elapsed<34?direction:-direction} 1)`);
      boat.dataset.x=String(state.ship[0]);boat.dataset.y=String(state.ship[1]);
      ferry.setAttribute("transform",`translate(${state.ferry.join(" ")})`);
      ferry.setAttribute("visibility",state.ferryVisible?"inherit":"hidden");
      crew.forEach((node,i)=>{
        const member=state.crew[i],step=member.walking?Math.sin(elapsed*12+i)*.65:0;
        node.setAttribute("visibility",state.crewVisible?"inherit":"hidden");
        node.setAttribute("transform",`translate(${member.point[0]+(i-1)*6} ${member.point[1]+step})`);
        node.dataset.aboard=String(member.aboard);
        const pose=member.walking?Math.floor(elapsed*5+i)%2:0;
        node.querySelectorAll("[data-crew-pose]").forEach(part=>part.setAttribute("visibility",part.getAttribute("data-crew-pose")===String(pose)?"inherit":"hidden"));
        node.querySelector("[data-feet]")?.setAttribute("transform",`translate(${step*.5} 0)`);
      });
      frame=requestAnimationFrame(paint);
    }
    frame=requestAnimationFrame(paint);
    return()=>{cancelAnimationFrame(frame);observer.disconnect();};
  },[host,onComplete,ship]);
  return <><g ref={anchor}/>{host&&createPortal(<svg viewBox="0 0 840 560" aria-hidden="true" style={{position:"absolute",inset:0,width:"100%",height:"100%",overflow:"visible",pointerEvents:"none",zIndex:7}}>
    <g ref={scene} visibility="hidden" data-island-visit="">
      <g data-visiting-ship="" data-pirate-ship={ship}>
        <text y="-44" textAnchor="middle" fill="#fff2d6" stroke="#193440" strokeWidth="1.4" paintOrder="stroke" fontSize="5" fontWeight="700">{crews[ship]?.label}</text>
        <ellipse rx="18" ry="3" fill="#092d48" opacity=".45"/>
        <path d="M-20 2 Q0 6 20 2" stroke="#7fd4f5" opacity=".6" fill="none"/>
        <image href={`/worlds/archipelago/ocean-upgrade/${ship}.png`} x="-20.5" y="-39" width="41" height="40" preserveAspectRatio="xMidYMax meet" style={{imageRendering:"pixelated"}}/>
      </g>
      <g data-ferry=""><ellipse rx="9" ry="2" fill="#092d48" opacity=".4"/><path d="M-10 -3H10L7 2H-7Z" fill="#99633c" stroke="#493a30" strokeWidth="1"/><path d="M-8 -2H8" stroke="#e4bd55"/></g>
      {(crews[ship]??crews["going-merry"]).members.map((name,i)=><g key={name} data-crew={i}><VisitingCrew name={name}/></g>)}
    </g>
  </svg>,host)}</>;
}
