"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { projectPath, projects } from "@/data/projects";
import { gate, harborCenter, islands, type Island } from "@/lib/project-map-route";
import { castlePort, cavePort } from "@/lib/project-sailing";
import shapes from "../../public/worlds/archipelago/hit-shapes.json";
import IslandScene from "./IslandScene";
import sceneStyles from "./island-scene.module.css";
import IslandTerrain from "./IslandTerrain";
import MapWaveSurface from "./MapWaveSurface";
import ProjectBoat from "./ProjectBoat";
import styles from "./map-wave.module.css";

const assets = "/worlds/archipelago/";
type Props = { currentIndex: number; onOpen: (index: number, link: HTMLAnchorElement) => void; returnedId?: string; pinballReveal?: boolean; projectRail?: ReactNode };

function position(island: Island): CSSProperties {
  const [x,y,w,h] = island.box;
  return { left:x/8.4+"%", top:y/5.6+"%", width:w/8.4+"%", height:h/5.6+"%" };
}

export default function ProjectWorldMap({currentIndex,onOpen,returnedId,pinballReveal,projectRail}: Props) {
  const [pinballHits,setPinballHits] = useState(0);
  const [target,setTarget] = useState(returnedId || "gate");
  const cave=useRef<HTMLAnchorElement>(null);
  const [sound,setSound] = useState(false);
  const [music,setMusic] = useState(false);
  const [closeUp,setCloseUp] = useState(true);
  const publicMap = Boolean(projectRail);
  const theme = useRef<HTMLAudioElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const last = useRef({id:"",time:0});
  useEffect(() => {
    const player = theme.current!;
    return () => player.pause();
  }, []);

  useEffect(() => {
    const player = theme.current!;
    function visibilityChanged() {
      if (document.hidden) player.pause();
      else if (music) playMusic();
    }
    document.addEventListener("visibilitychange",visibilityChanged);
    return () => { document.removeEventListener("visibilitychange",visibilityChanged); };
  }, [music]);

  function playMusic() {
    const player = theme.current!;
    player.volume = .55;
    void player.play().catch(error => { if (error.name !== "AbortError") setMusic(false); });
  }
  useLayoutEffect(()=>{
    const el=viewport.current;
    const board=el?.firstElementChild as HTMLElement | null;
    if (!el || !board) return;
    if (location.hash==="#cave" && cave.current && !returnedId) {
      el.scrollLeft=board.offsetLeft+cavePort.point[0]/840*board.offsetWidth-el.clientWidth/2;
      cave.current.focus({preventScroll:true});
      return;
    }
    const linked=islands.find(i=>location.hash==="#project/"+i.id);
    if (linked) setTarget(linked.id);
    else if (returnedId) return;
    const [x,,w] = (linked ?? gate).box;
    const center = publicMap && !linked ? harborCenter(el.clientWidth, castlePort.point[0]) : x + w / 2;
    el.scrollLeft = board.offsetLeft + center / 840 * board.offsetWidth - el.clientWidth / 2;
  },[returnedId,publicMap]);

  function visit(id:string) {
    if(document.hidden) return;
    const now=performance.now();
    if(last.current.id===id && now-last.current.time<1200) return;
    last.current={id,time:now};
    if(id!=="cave" && sound && audio.current) { audio.current.src="/worlds/level-sounds/"+id+".wav"; audio.current.volume=.36; void audio.current.play().catch(()=>{}); }
  }
  function open(event:MouseEvent<HTMLAnchorElement>,index:number) {
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0) return;
    event.preventDefault();
    const id = projects[index].id;
    if (pinballReveal && id === "pinball") {
      setPinballHits(count => count+1);
      if (sound && audio.current) {
        audio.current.src = "/worlds/pinball-hit.wav";
        audio.current.volume = .35;
        void audio.current.play().catch(() => {});
      }
      last.current = {id,time:performance.now()};
    }
    setTarget(id); onOpen(index,event.currentTarget);
  }

  return <MapWaveSurface>
    <header className={`${styles.chartHeader} ${sceneStyles.header}`}>
      <p className="map-world-label">World 02 · Beyond the castle</p>
      <h2 id="projects-heading">Project map</h2>
      <audio ref={audio} preload="none"/>
      <audio ref={theme} src={assets+"harbor-theme.wav"} preload="none" loop/>
    </header>
    <div ref={viewport} tabIndex={-1} className={`${styles.viewport} ${closeUp?sceneStyles.explore:""}`}>
      <div className={`project-map-artboard ${styles.surface} ${closeUp?sceneStyles.closeUp:""}`}>
        <IslandTerrain/>
        <div aria-hidden="true" className={styles.gate} style={position(gate)}>
          <IslandScene id="gate" shoreOnly/>
          <IslandScene id="gate"/>
          <span className={styles.gateDoors}><i/><i/></span>
        </div>

        <nav aria-label="Project islands">
          {islands.map((island,index)=>{
            const project=projects[index];
            const style = {...position(island),"--shape":"polygon("+shapes[island.id as keyof typeof shapes]+")"} as CSSProperties;
            return <a key={island.id} data-island={island.id} data-visited={target===island.id || undefined} href={projectRail ? projectPath(project.id) : "#project/"+project.id} aria-label={project.title}
              aria-current={target===island.id && currentIndex===index?"location":undefined}
              className={styles.destination} style={style}
              onFocus={() => setTarget(island.id)} onClick={event=>open(event,index)}>
              <IslandScene id={island.id} shoreOnly/>
              <IslandScene id={island.id}/>
              <span className={styles.facade}/>
              {island.id === "pinball" && pinballHits > 0 && <svg key={pinballHits} className={styles.pinballStrike} aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
                <path className={styles.playfieldLight} d="m39 38 14 7v2l-14-7z" fill="#ffcf76"/>
                <circle className={styles.islandBall} cx="49" cy="38" r="1.7" fill="#fffbe5" stroke="#415267" strokeWidth=".7"/>
                <path className={styles.bumperSpark} d="m49 31 1 5 4-2-2 4 4 2-5 1-2 4-1-5-5-1 4-2z" fill="#fff2b3"/>
              </svg>}
              {target===island.id && <span aria-hidden="true" className={styles.landingLight}
                style={{left:island.door[0]*100+"%",top:island.door[1]*100+"%"}}/>}
              <span className={styles.attachedSign} style={{"--title-delay":`${index*-.47}s`} as CSSProperties}>
                <span data-island-label="" className={styles.titleFace}>{island.label}</span>
              </span>
            </a>;
          })}
        </nav>
        <a className={styles.cave} ref={cave} data-cave="" href="/player-stats#about" aria-label="Enter cave · About Quintin">
          <span aria-hidden="true" className={styles.caveArt} />
          <span className={styles.titleFace} data-island-label=""><span>Enter </span>Cave</span>
        </a>
        <ProjectBoat viewport={viewport} target={target} projectRail={projectRail} options={<>
          <div role="group" aria-label="Map scale">
            <button type="button" aria-pressed={!closeUp} onClick={()=>setCloseUp(false)}>Wide view</button>
            <button type="button" aria-pressed={closeUp} onClick={()=>setCloseUp(true)}>Close-up</button>
          </div>
          <div role="group" aria-label="Map audio">
            <button type="button" aria-label="Music" aria-pressed={music} onClick={()=>{if(music)theme.current?.pause();else playMusic();setMusic(!music);}}>Music {music?"on":"off"}</button>
            <button type="button" aria-label="Effects" aria-pressed={sound} onClick={()=>{audio.current?.pause();setSound(!sound);}}>Effects {sound?"on":"off"}</button>
          </div>
          <p>Hold the mouse on the water to steer. Use WASD or arrows to sail, Space to brake and E to dock. On touchscreens, use Steer and swipe to look around.</p>
        </>} onNear={id=>{if(id)visit(id);}} onDock={id=>{
          if (id==="cave") { cave.current?.click(); return; }
          const link=viewport.current?.querySelector<HTMLAnchorElement>(`[data-island="${id}"]`);
          link?.click();
        }}/>
      </div>
    </div>
  </MapWaveSurface>;
}
