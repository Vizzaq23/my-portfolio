"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { projects } from "@/data/projects";
import { dock, islands, routes } from "@/lib/project-map-route";
import IslandTerrain from "./IslandTerrain";
import MapWaveSurface from "./MapWaveSurface";
import ProjectMapRunner from "./ProjectMapRunner";
import styles from "./map-wave.module.css";

const artwork = "/worlds/castle-ocean-map.webp";
type Props = { currentIndex:number; onOpen:(index:number, link:HTMLAnchorElement)=>void; returnedId?:string };

export default function ProjectWorldMap({currentIndex,onOpen,returnedId}: Props) {
  const [target,setTarget] = useState(returnedId || "landing");
  const [snap,setSnap] = useState(false);
  const [sound,setSound] = useState(false);
  const [cue,setCue] = useState({id:"", turn:0});
  const viewport = useRef<HTMLDivElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const last = useRef({id:"",time:0});
  const stopCamera = useRef<() => void>(()=>{});
  useLayoutEffect(()=>{
    const el=viewport.current;
    const board=el?.firstElementChild as HTMLElement | null;
    if (!el || !board) return;
    const linked=location.hash.startsWith("#project/");
    if (linked) {
      const id=location.hash.slice(9);
      if(islands.some(island=>island.id===id)) {setTarget(id); setSnap(true);}
    }
    if (linked || returnedId) return;
    const max=board.offsetWidth-el.clientWidth;
    const reduce=window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches || document.documentElement.dataset.sceneryPaused==="true") return;
    el.scrollLeft=max;
    el.dataset.arriving="true";
    const camera=board.animate([
      {transform:"scale(2.6)",offset:0}, {transform:"scale(2.6)",offset:.26}, {transform:"scale(1)",offset:1}
    ],{duration:1750,easing:"cubic-bezier(.3,0,.2,1)"});
    let frame=0;
    const start=performance.now();
    function pan(now:number) {
      const t=Math.max(0,Math.min(1,(now-start-480)/1250));
      el!.scrollLeft=max*(1-t*t*(3-2*t));
      if(t<1) frame=requestAnimationFrame(pan);
    }
    if(max>0) frame=requestAnimationFrame(pan);
    function stop(){camera.cancel();cancelAnimationFrame(frame);delete el!.dataset.arriving;}
    stopCamera.current=stop;
    camera.onfinish=()=>{stop(); el.scrollLeft=0;};
    reduce.addEventListener("change",stop);
    return ()=>{stop();reduce.removeEventListener("change",stop);};
  },[returnedId]);
  function visit(id:string) {
    if(document.hidden || document.documentElement.dataset.sceneryPaused==="true") return;
    const now=performance.now();
    if(last.current.id===id && now-last.current.time<1200) return;
    last.current={id,time:now}; setCue(prev=>({id,turn:prev.turn+1}));
    if(sound && audio.current) { audio.current.src="/worlds/level-sounds/"+id+".wav"; audio.current.volume=.36; void audio.current.play().catch(()=>{}); }
  }
  function open(event:MouseEvent<HTMLAnchorElement>,index:number) {
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0) return;
    event.preventDefault(); stopCamera.current(); setSnap(true); setTarget(projects[index].id); onOpen(index,event.currentTarget);
  }
  return <div className={styles.world}>
    <header className={styles.chartHeader}>
      <div><p className="map-world-label">World 02 · Beyond the castle</p><h2 id="projects-heading">Project map</h2></div>
      <p className={styles.hint}><span>Follow the coastal paths. Select a landmark to open its card.</span><small>Swipe to explore the coast.</small></p>
      <button className={styles.sound} type="button" aria-label="Map sound" aria-pressed={sound} onClick={()=>{audio.current?.pause(); setSound(!sound);}}>Sound {sound?"on":"off"}</button>
      <audio ref={audio} preload="none"/>
    </header>
    <div ref={viewport} className={styles.viewport} onPointerDown={()=>stopCamera.current()} onWheel={()=>stopCamera.current()} onKeyDown={()=>stopCamera.current()}>
      <MapWaveSurface artwork={artwork}>
        <Image src={artwork} alt="" fill sizes="(max-width: 740px) 740px, 100vw" className="project-level-art"/>
        <IslandTerrain/>
        <span className={styles.gateDoors} aria-hidden="true"><i/><i/></span>
        <button type="button" aria-label="Return to the shared dock" className={styles.dockSign} style={{left:dock[0]/8.4+"%",top:(dock[1]+13)/5.6+"%"}} onClick={()=>{setSnap(false);setTarget("dock");}}>Harbor</button>
        <nav aria-label="Project islands">
          {islands.map((island,index)=>{
            const [x,y]=routes[island.id].points.at(-1)!;
            const project=projects[index];
            return <a key={island.id} data-island={island.id} data-ground={island.ground}
              href={"#project/"+project.id} aria-label={project.title} aria-current={target===island.id && currentIndex===index?"location":undefined}
              className={styles.destination} style={{left:x/8.4+"%",top:y/5.6+"%","--frame":(index*100/8)+"%"} as CSSProperties}
              onMouseMove={()=>{if(!viewport.current?.dataset.arriving && target!==island.id){setSnap(false);setTarget(island.id);visit(island.id);}}} onFocus={()=>{stopCamera.current();setSnap(false);setTarget(island.id);visit(island.id);}} onClick={event=>open(event,index)}>
              <i aria-hidden="true" className={styles.facade} style={island.sprite ? {backgroundImage:`url(${island.sprite})`,backgroundSize:"contain",backgroundPosition:"center bottom"} : undefined}/>
              {cue.id===island.id && <i key={cue.turn} aria-hidden="true" className={styles.cue} data-cue={island.id}/>}
              <span className={styles.attachedSign}>{island.label}</span>
            </a>;
          })}
        </nav>
        <IslandTerrain front/><ProjectMapRunner levelId={target} startId={returnedId || "gate"} snap={snap} onArrive={visit}/>
      </MapWaveSurface>
    </div>
  </div>;
}
