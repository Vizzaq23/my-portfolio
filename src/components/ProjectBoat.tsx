"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { castlePort, cavePort, nearbyPort, navigable, oceanBounds, ports, sailStep, type BoatMotion, type SailingBounds } from "@/lib/project-sailing";
import { harborCenter, islands, type MapPoint } from "@/lib/project-map-route";
import { clearSailingLine, createSailingRouter, sailingLookAhead } from "@/lib/sailing-route";
import { cameraStep, cameraOverflow, type CameraAxis } from "@/lib/sailing-camera";
import { hullTarget, type HullSample } from "@/lib/hull";
import { ambientMotion, mapBlocked, watchMapMotion } from "@/lib/map-motion";
import SceneryToggle from "./SceneryToggle";
import WaveLesson from "./WaveLesson";
import styles from "./project-boat.module.css";

const directions:Record<string,readonly [number,number]>={ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]};

function frameIsland(view: HTMLElement, link: HTMLElement) {
  // A sliver of the transparent link can satisfy native focus scrolling. Check
  // the painted sign and the island against the space between the fixed bars.
  const art = link.getBoundingClientRect();
  const sign = link.querySelector("[data-island-label]")?.getBoundingClientRect() ?? art;
  const tray = view.querySelector("[data-project-rail]")?.getBoundingClientRect();
  const right = document.documentElement.clientWidth;
  if (art.left < 0 || art.right > right || sign.left < 4 || sign.right > right - 4 ||
      sign.top < 64 || Math.max(sign.bottom, art.bottom) > (tray?.top ?? innerHeight)) {
    link.scrollIntoView({ behavior: "instant", inline: "center", block: "center" });
  }
}

export default function ProjectBoat({viewport,target,onDock,onNear,options,projectRail}:{options:ReactNode;projectRail?:ReactNode;viewport:RefObject<HTMLDivElement|null>;target:string;onDock:(id:string)=>void;onNear:(id:string)=>void}) {
  const sprite=useRef<SVGGElement>(null);
  const heading=useRef<SVGGElement>(null);
  const latest=useRef<HullSample | null>(null);
  const wake=useRef<() => void>(() => {});
  const bank=useRef<SVGGElement>(null);
  const position=useRef<MapPoint>(castlePort.point);
  const motion=useRef<BoatMotion>({x:castlePort.point[0],y:castlePort.point[1],vx:0,vy:0,angle:270});
  const keys=useRef(new Set<string>());
  const pointer=useRef<{id:number;x:number;y:number}|null>(null);
  const bounds=useRef<SailingBounds|undefined>(undefined);
  const callbacks=useRef({onDock,onNear});
  const [near,setNear]=useState("gate");
  const [panel,setPanel]=useState<"steer"|"options"|null>(null);
  const [visible,setVisible]=useState(true);
  const nearRef=useRef("gate");
  const publicMap = Boolean(projectRail);
  useEffect(()=>{callbacks.current={onDock,onNear};},[onDock,onNear]);
  function dock(){if(nearRef.current&&nearRef.current!=="gate")callbacks.current.onDock(nearRef.current);}
  useEffect(()=>{
    const element=sprite.current!,board=element.closest(".project-map-artboard") as HTMLElement;
    const view=viewport.current!;
    if (location.hash==="#cave") {
      position.current=cavePort.point;
      motion.current={x:cavePort.point[0],y:cavePort.point[1],vx:0,vy:0,angle:90};
    }
    const moorings=ports.map(port=>({port,node:board.querySelector<SVGGElement>(`[data-mooring="${port.id}"]`)}));
    const titleZones=islands.map(island=>({box:island.box,node:board.querySelector<HTMLElement>(`[data-island="${island.id}"]`)}));
    let frame=0,last=0,lastSteer=-2000,facing=1,heel=0,heave=0,active=true;
    let router:ReturnType<typeof createSailingRouter>|undefined,route:MapPoint[]=[],routeAim:MapPoint=[Infinity,Infinity],lastRoute=-Infinity;
    let smoothAim:MapPoint|undefined,mouseThrottle=0;
    let cameraX:CameraAxis|undefined,cameraY:CameraAxis|undefined,writtenX=0,writtenY=0;
    let boardWidth=0,viewWidth=0,manualCamera=false;
    const mapTouches=new Set<number>();
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
    const observer=new IntersectionObserver(([entry])=>{active=entry.isIntersecting;setVisible(active);sync();},{threshold:.15});
    observer.observe(view);
    // Keep ambient labels off the screen edges and out of the shortcut bar.
    // Observe the stationary artwork, never the moving letters. Focus and hover
    // still reveal the name immediately, even before the camera has caught up.
    const visibleFraction = .75;
    const landmarks = publicMap ? new IntersectionObserver(entries => {
      for (const entry of entries) {
        entry.target.toggleAttribute("data-island-cropped", entry.intersectionRatio < visibleFraction);
      }
    }, { rootMargin: "0px 0px -64px", threshold: visibleFraction }) : null;
    for (const {node} of titleZones) if (node) landmarks?.observe(node);
    const resize=new ResizeObserver(()=>{
      bounds.current=oceanBounds(board.offsetWidth,board.offsetHeight,board.offsetLeft,board.offsetTop,view.scrollWidth,view.clientHeight);
      router=createSailingRouter(bounds.current);route=[];lastRoute=-Infinity;
      // Preserve an outer-water position through zoom/resize whenever possible.
      const area=bounds.current;
      const x=Math.max(area.left,Math.min(area.right,position.current[0]));
      const y=Math.max(area.top,Math.min(area.bottom,position.current[1]));
      if(navigable(x,y,area)){position.current=[x,y];motion.current={...motion.current,x,y};}
      // Mobile browser chrome changes viewport height while scrolling. Only
      // recenter for initial layout or a real map-scale/width change.
      if(boardWidth!==board.offsetWidth || viewWidth!==view.clientWidth){
        // The map already framed the requested island before the first paint.
        const focused = publicMap && manualCamera && view.querySelector<HTMLElement>("[data-island]:focus-visible,[data-cave]:focus-visible");
        if (focused) {
          frameIsland(view, focused);
        } else if (boardWidth || !publicMap) {
          const atGate = x === castlePort.point[0] && y === castlePort.point[1];
          const center = publicMap && atGate ? harborCenter(view.clientWidth, x) : x;
          view.scrollLeft=board.offsetLeft+center/840*board.offsetWidth-view.clientWidth/2;
        }
        cameraX=undefined;cameraY=undefined;
        boardWidth=board.offsetWidth;
        viewWidth=view.clientWidth;
      }
      wakeBoat();
    });
    resize.observe(board);resize.observe(view);
    const blocked=mapBlocked;
    function wakeBoat(){
      if(!frame && active && !blocked()) frame=requestAnimationFrame(tick);
    }
    wake.current=wakeBoat;
    function sync(){
      cancelAnimationFrame(frame);
      frame=last=0;
      if(!active || blocked()){
        clear();
        if(element.dataset.following==="true")element.dataset.following="false";
        mapTouches.clear();
        lastSteer=-2000;
        cameraX=cameraY=undefined;
        return;
      }
      wakeBoat();
    }
    function publish(key:string,value:string){
      if(element.dataset[key]!==value)element.dataset[key]=value;
    }
    const releasePointer=()=>{
      const id=pointer.current?.id;
      pointer.current=null;
      route=[];lastRoute=-Infinity;
      smoothAim=undefined;mouseThrottle=0;
      if(id!==undefined&&view.hasPointerCapture(id))view.releasePointerCapture(id);
      view.style.removeProperty("cursor");
    };
    const clear=()=>{releasePointer();keys.current.clear();motion.current.vx=0;motion.current.vy=0;};
    const focusIsland=(event:FocusEvent)=>{
      const link = event.target;
      if (!(link instanceof HTMLElement) || !link.matches("[data-island]:focus-visible,[data-cave]:focus-visible")) return;
      // Tab takes control even during a held key or the camera's trailing glide.
      clear();
      manualCamera=true;
      lastSteer=-2000;
      cameraX=cameraY=undefined;
      frameIsland(view, link);
      wakeBoat();
    };
    const pointerDown=(event:PointerEvent)=>{
      if((event.target as Element).closest('[aria-label="Boat controls"],[data-project-rail]'))return;
      if(event.pointerType==="touch"){
        mapTouches.add(event.pointerId);manualCamera=true;
        clear();return;
      }
      if(!active||blocked()||event.button!==0||!event.isPrimary)return;
      if((event.target as Element).closest('a,button,input,select,textarea,[role="dialog"],[aria-label="Boat controls"]'))return;
      event.preventDefault();
      view.focus({preventScroll:true});
      keys.current.clear();
      pointer.current={id:event.pointerId,x:event.clientX,y:event.clientY};
      view.setPointerCapture(event.pointerId);
      view.style.cursor="crosshair";
      wakeBoat();
    };
    const pointerMove=(event:PointerEvent)=>{
      if(pointer.current?.id!==event.pointerId)return;
      if(!(event.buttons&1)){releasePointer();return;}
      pointer.current={id:event.pointerId,x:event.clientX,y:event.clientY};
    };
    const pointerUp=(event:PointerEvent)=>{mapTouches.delete(event.pointerId);if(pointer.current?.id===event.pointerId)releasePointer();};
    const down=(event:KeyboardEvent)=>{
      if(!active||blocked()||event.ctrlKey||event.metaKey||event.altKey)return;
      const focused=document.activeElement;
      if(focused?.closest('[data-project-rail]'))return;
      if(focused?.matches('input,textarea,select,[contenteditable="true"]'))return;
      if(focused&&focused!==document.body&&!view.closest(".project-world")?.contains(focused)&&!focused.contains(view))return;
      const key=event.key.length===1?event.key.toLowerCase():event.key;
      if(key===" "&&focused?.matches("button"))return;
      if(directions[key]||key===" "){
        event.preventDefault();
        if(event.repeat)return;
        releasePointer();keys.current.add(key);wakeBoat();
      }
      if(key==="Escape")clear();
      if(key==="e"&&!event.repeat){event.preventDefault();if(nearRef.current&&nearRef.current!=="gate")callbacks.current.onDock(nearRef.current);}
    };
    const up=(event:KeyboardEvent)=>keys.current.delete(event.key.length===1?event.key.toLowerCase():event.key);
    function tick(time:number){
      frame=0;
      if(!active || blocked())return;
      const dt=Math.min((time-(last||time))/1000,.035);last=time;
      let dx=0,dy=0,moved=false,throttle=1,pointerBrake=false;
      for(const key of keys.current){dx+=directions[key]?.[0]||0;dy+=directions[key]?.[1]||0;}
      if(pointer.current&&!keys.current.size){
        // Convert screen coordinates through the SVG matrix on every frame:
        // the map can zoom, pan and follow the boat while the cursor stays still.
        const matrix=element.ownerSVGElement?.getScreenCTM();
        if(matrix){
          const aim=new DOMPoint(pointer.current.x,pointer.current.y).matrixTransform(matrix.inverse());
          const target:MapPoint=[aim.x,aim.y];
          // Direct pursuit updates every frame. Grid search is only needed when
          // terrain interrupts the line, so clear-water tracking never ticks.
          if(clearSailingLine(position.current,target,bounds.current)){
            route=[target];routeAim=target;
          }else if(router&&time-lastRoute>450&&(Math.hypot(aim.x-routeAim[0],aim.y-routeAim[1])>28||!route.length||Number(element.dataset.speed)<1)){
            route=router(position.current,target);routeAim=target;lastRoute=time;
          }
          const lookAhead=sailingLookAhead(position.current,route,bounds.current);
          const blend=1-Math.exp(-8*dt);
          const eased:MapPoint=smoothAim?[smoothAim[0]+(lookAhead[0]-smoothAim[0])*blend,smoothAim[1]+(lookAhead[1]-smoothAim[1])*blend]:lookAhead;
          // Never ease an aim through a coastline while rounding a corner.
          smoothAim=clearSailingLine(position.current,eased,bounds.current)?eased:lookAhead;
          const waypoint=smoothAim;
          dx=waypoint[0]-position.current[0];dy=waypoint[1]-position.current[1];
          const distance=Math.hypot(dx,dy);
          const turning=route.length>1;
          const desiredThrottle=turning?Math.min(1,Math.max(.08,distance/24)):Math.min(1,Math.max(0,(distance-6)/42));
          mouseThrottle+=(desiredThrottle-mouseThrottle)*(1-Math.exp(-6*dt));
          throttle=mouseThrottle;
          pointerBrake=!turning&&distance<8;
          if(pointerBrake){dx=0;dy=0;}
          publish("routePoints",String(route.length));
        }
      }
      const [prevX,prevY]=position.current;
      if(dx || dy || motion.current.vx || motion.current.vy)
        motion.current=sailStep(motion.current,[dx,dy],dt,keys.current.has(" ")||pointerBrake,throttle,bounds.current);
      publish("cursorSteering",String(!!pointer.current));
      const {x,y,vx,vy}=motion.current;
      position.current=[x,y];
      moved=x!==prevX||y!==prevY;
      if(moved)lastSteer=time;
      // A swipe or island focus owns the camera until the next steering input.
      if(!mapTouches.size&&(moved || keys.current.size || pointer.current))manualCamera=false;
      const following=!manualCamera&&time-lastSteer<1800;
      publish("following",String(following));
      if(following){
        // Preserve subpixel spring state instead of feeding rounded scroll values
        // back into each frame. Resync when the user scrolls or the layout moves.
        if(!cameraX||Math.abs(view.scrollLeft-writtenX)>2)cameraX={position:view.scrollLeft,velocity:0};
        if(!cameraY||Math.abs(window.scrollY-writtenY)>2)cameraY={position:window.scrollY,velocity:0};
        const boatX=board.offsetLeft+x/840*board.offsetWidth;
        const boatY=board.getBoundingClientRect().top+window.scrollY+y/560*board.offsetHeight;
        const centerY=(140+Math.max(200,window.innerHeight-160))/2;
        const targetX=cameraX.position+cameraOverflow(boatX-cameraX.position-view.clientWidth/2,35);
        const targetY=cameraY.position+cameraOverflow(boatY-cameraY.position-centerY,Math.min(95,window.innerHeight*.12));
        cameraX=cameraStep(cameraX,targetX,dt,Math.max(0,view.scrollWidth-view.clientWidth),reduced.matches);
        cameraY=cameraStep(cameraY,targetY,dt,Math.max(0,document.documentElement.scrollHeight-window.innerHeight),reduced.matches);
        view.scrollTo({left:cameraX.position,behavior:"instant"});
        window.scrollTo({top:cameraY.position,behavior:"instant"});
        writtenX=view.scrollLeft;writtenY=window.scrollY;
      }else{cameraX=undefined;cameraY=undefined;}
      const relocate=moved || element.dataset.x!==x.toFixed(2) || element.dataset.y!==y.toFixed(2);
      if(relocate)element.setAttribute("transform",`translate(${x} ${y})`);
      const nextFacing=Math.abs(vx)>12 ? Math.sign(vx) : facing;
      if(nextFacing!==facing)heading.current?.setAttribute("transform",`scale(${nextFacing} 1)`);
      facing=nextFacing;
      // Link the explanation to the pair consumed by this frame, including
      // smoothing. Opening it never asks the GPU for another sample.
      const left=Number(element.dataset.waterStern),right=Number(element.dataset.waterBow);
      let settling=false;
      if(ambientMotion(reduced) && Number.isFinite(left) && Number.isFinite(right)){
        const target=hullTarget(left,right);
        const blend=1-Math.exp(-7*dt);
        heel+=(target.angle*facing-heel)*blend;
        heave+=(target.lift-heave)*blend;
        settling=Math.abs(heel-target.angle*facing)>.001 || Math.abs(heave-target.lift)>.001;
        latest.current={left,right,angle:heel*facing,lift:heave};
      }else{
        latest.current=null;
        if(!Number.isFinite(left) || !Number.isFinite(right)) heel=heave=0;
      }
      const transform=`translate(0 ${heave.toFixed(3)}) rotate(${heel.toFixed(3)})`;
      if(bank.current?.getAttribute("transform")!==transform)bank.current?.setAttribute("transform",transform);
      publish("roll",heel.toFixed(2));publish("heave",heave.toFixed(2));
      publish("vx",vx.toFixed(2));publish("vy",vy.toFixed(2));
      publish("moving",String(moved));
      publish("speed",Math.hypot(vx,vy).toFixed(2));
      publish("x",x.toFixed(2));publish("y",y.toFixed(2));
      if(relocate)updateProximity(x,y);
      if(settling || keys.current.size || pointer.current || vx || vy || following)wakeBoat();
      else last=0;
    }
    function updateProximity(x:number,y:number) {
      for(const {box:[left,top,width,height],node} of titleZones){
        // Distance to shore, with hysteresis to avoid flicker at the reveal edge.
        const distance=Math.hypot(x-Math.max(left,Math.min(left+width,x)),y-Math.max(top,Math.min(top+height,y)));
        const nearby=distance<(node?.dataset.boatNear==="true"?72:60);
        if(node&&node.dataset.boatNear!==String(nearby))node.dataset.boatNear=String(nearby);
      }
      for(const {port,node} of moorings){
        const show=Math.hypot(x-port.point[0],y-port.point[1])<(node?.dataset.approaching==="true"?82:70);
        if(node&&node.dataset.approaching!==String(show))node.dataset.approaching=String(show);
      }
      const next=nearbyPort(position.current)?.id||"";
      if(next!==nearRef.current){nearRef.current=next;setNear(next);callbacks.current.onNear(next);}
    }
    const unwatch=watchMapMotion(reduced, sync);
    const events=new AbortController(),opts={signal:events.signal};
    window.addEventListener("keydown",down,opts);
    window.addEventListener("keyup",up,opts);
    window.addEventListener("blur",clear,opts);
    if(publicMap)view.addEventListener("focusin",focusIsland,opts);
    view.addEventListener("pointerdown",pointerDown,opts);
    view.addEventListener("pointermove",pointerMove,opts);
    window.addEventListener("pointerup",pointerUp,opts);
    window.addEventListener("pointercancel",pointerUp,opts);
    view.addEventListener("lostpointercapture",pointerUp,opts);
    element.addEventListener("hull-sample",wakeBoat,opts);
    wakeBoat();
    return()=>{
      wake.current=()=>{};
      events.abort();unwatch();clear();cancelAnimationFrame(frame);observer.disconnect();landmarks?.disconnect();resize.disconnect();
    };
  },[viewport,publicMap]);
  const destination=ports.find(port=>port.id===near);

  return <>
    <svg className={styles.layer} viewBox="0 0 840 560" aria-hidden="true">
      {ports.map(port=><g key={port.id} data-mooring={port.id} data-ready={near===port.id} data-selected={target===port.id} className={styles.mooring} transform={`translate(${port.point[0]} ${port.point[1]})`}>
        <path className={styles.harborBrackets} d="M-26-3v6l5 3m47-9v6l-5 3M-5 13h10"/>
        <g className={styles.harborAnchor} transform="translate(0 1)"><circle cy="-5" r="1.5"/><path d="M0-3v9m-5-4q0 5 5 4 5 1 5-4M-3-1h6"/></g>
        {near===port.id&&port.id!=="gate"&&<path d="m-3-19 3 3 6-6" fill="none" stroke="#f2dba5" strokeWidth="1.8"/>}
      </g>)}
      <g ref={sprite} data-player-boat="" data-player-vessel="thousand-sunny" transform={`translate(${castlePort.point.join(" ")})`}>
        <ellipse rx="23" ry="5" cy="1" fill="#0a1a4a" opacity=".35"/>
        <g ref={heading}><g ref={bank} data-sunny-wave-hull=""><g className={styles.boatBody}>
          <image href="/worlds/archipelago/ocean-upgrade/thousand-sunny.png" x="-26" y="-53" width="52" height="56" preserveAspectRatio="xMidYMax meet" style={{imageRendering:"pixelated"}}/>
        </g></g></g>
      </g>
    </svg>
    {visible&&<div className={projectRail ? styles.projectDock : undefined}>
      {projectRail}
      <div role="group" className={styles.helm} aria-label="Boat controls" onKeyDown={event=>{if(event.key==="Escape"){event.currentTarget.querySelector<HTMLButtonElement>('button[aria-expanded="true"]')?.focus();keys.current.clear();setPanel(null);}}}>
      <div className={styles.toolbar}>
        <button type="button" aria-expanded={panel==="steer"} aria-controls="sailing-pad" onClick={()=>{keys.current.clear();setPanel(panel==="steer"?null:"steer");}}>Steer {panel==="steer"?"−":"+"}</button>
        {near&&near!=="gate"&&<button className={styles.dock} type="button" onClick={dock} aria-label={near==="cave" ? "Enter cave" : `Dock · ${destination?.label}`}>{near==="cave"?"Enter cave":"Dock · "+destination?.label}</button>}
        <button type="button" aria-label="Map settings and help" aria-expanded={panel==="options"} aria-controls="map-options" onClick={()=>{keys.current.clear();setPanel(panel==="options"?null:"options");}}>Map settings {panel==="options"?"−":"+"}</button>
      </div>
      {panel==="options"&&<div id="map-options" className={styles.options}>
        {options}
        <div className={styles.environment}><SceneryToggle /><WaveLesson latest={latest} /></div>
      </div>}
      <span role="status" className={styles.srOnly}>{near&&near!=="gate"?`${destination?.label}: ready to dock`:"Sailing"}</span>
      {panel==="steer"&&<div id="sailing-pad" role="group" className={styles.pad} aria-label="Steer boat">
        {[["ArrowUp","↑","north"],["ArrowLeft","←","west"],["ArrowDown","↓","south"],["ArrowRight","→","east"]].map(([key,label,name])=><button key={key} type="button" aria-label={`Sail ${name}`}
          onPointerDown={event=>{event.preventDefault();event.currentTarget.setPointerCapture(event.pointerId);keys.current.add(key);wake.current();}}
          onPointerUp={()=>keys.current.delete(key)} onPointerCancel={()=>keys.current.delete(key)} onLostPointerCapture={()=>keys.current.delete(key)}
          onClick={event=>{
            if(event.detail!==0)return;
            const [dx,dy]=directions[key];
            const x=motion.current.x+dx*12,y=motion.current.y+dy*12;
            if(navigable(x,y,bounds.current)){
              // The next frame commits position and follows this keyboard step.
              motion.current={...motion.current,x,y,vx:0,vy:0};
              wake.current();
            }
          }}>{label}</button>)}
        <button className={styles.brake} type="button" aria-label="Brake boat" onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);keys.current.add(" ");wake.current();}} onPointerUp={()=>keys.current.delete(" ")} onPointerCancel={()=>keys.current.delete(" ")} onLostPointerCapture={()=>keys.current.delete(" ")} onClick={()=>{motion.current.vx=0;motion.current.vy=0;}}>■</button>
      </div>}
      </div>
    </div>}
  </>;
}
