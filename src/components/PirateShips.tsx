"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import IslandShipVisits from "./IslandShipVisits";
import { trafficClear, trafficStep, type TrafficMotion } from "@/lib/marine-traffic";
import type { SeaKingPass } from "@/lib/castle-water";

const fleet = [
  { id: "going-merry", width: 39, duration: 8300 },
  { id: "polar-tang", width: 41, duration: 7200 },
  { id: "red-force", width: 41, duration: 9200 },
  { id: "moby-dick", width: 41, duration: 9800 },
  { id: "kuja-ship", width: 41, duration: 8700 },
] as const;

// Each course is a waterline in the same 840 × 560 chart as the island crossings.
const courses = [
  [580, 285, 640, 305],
  [580, 350, 638, 350],
  [45, 535, 125, 535],
] as const;

type Course = typeof courses[number];
type Ship = typeof fleet[number];

function choose<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export default function PirateShips() {
  const [visiting,setVisiting]=useState(true);
  const [ship,setShip]=useState("going-merry");
  const arrive=useCallback((id:string)=>{setShip(id);setVisiting(true);},[]);
  const depart=useCallback(()=>setVisiting(false),[]);
  return visiting?<IslandShipVisits ship={ship} onComplete={depart}/>:<PassingPirateShips onVisit={arrive}/>;
}

function PassingPirateShips({onVisit}:{onVisit:(id:string)=>void}) {
  const wakeId = useId();
  const vessel = useRef<SVGGElement>(null);
  const hull = useRef<SVGGElement>(null);
  const foam = useRef<SVGPathElement>(null);
  const shadow = useRef<SVGImageElement>(null);

  useEffect(() => {
    const group = vessel.current!;
    const sprite = hull.current!;
    const wake = foam.current!;
    const svg = group.ownerSVGElement!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let remaining: Ship[] = [];
    let lastShip: Ship | undefined;
    let lastCourse: Course | undefined;
    let timer = 0;
    let frame = 0;
    let visible = false;
    let running = false;
    let preview = new URLSearchParams(location.search).get("encounter") === "sea-king";
    let nextEncounter = 0;

    function clearShadow() {
      shadow.current?.setAttribute("opacity","0");
      group.dispatchEvent(new CustomEvent("castle-sea-king",{bubbles:true,detail:null}));
      delete group.dataset.seaKing;
    }

    function sail() {
      const bounds = svg.getBoundingClientRect();
      const available = courses.filter(([x0,y0,x1,y1]) => {
        const left = bounds.left + (x0 - 24) * bounds.width / 840;
        const right = bounds.left + (x1 + 24) * bounds.width / 840;
        const top = bounds.top + (Math.min(y0,y1) - 42) * bounds.height / 560;
        const bottom = bounds.top + (Math.max(y0,y1) + 5) * bounds.height / 560;
        return left >= 0 && right <= innerWidth && top >= 0 && bottom <= innerHeight && [0,.25,.5,.75,1].every(t=>trafficClear(x0+(x1-x0)*t,y0+(y1-y0)*t));
      });
      if (!available.length) {
        timer = window.setTimeout(()=>onVisit(choose(fleet).id), 3000);
        return;
      }
      const course = choose(available.length > 1 ? available.filter(c => c !== lastCourse) : available);
      if (!remaining.length) remaining = [...fleet];
      const ship = preview ? fleet[0] : choose(remaining.length > 1 ? remaining.filter(s => s !== lastShip) : remaining);
      remaining = remaining.filter(s => s !== ship);
      lastShip = ship;
      lastCourse = course;
      const [x0,y0,x1,y1] = course;
      const direction = Math.random() < .5 ? -1 : 1;
      const sub = ship.id === "polar-tang";
      const start = performance.now();
      let motion:TrafficMotion={x:direction>0?x0:x1,y:direction>0?y0:y1,vx:0,vy:0};
      const goal={x:direction>0?x1:x0,y:direction>0?y1:y0};
      let lastStep=start,travelled=0;
      const encounter = ship.id === "going-merry" && (preview || (start >= nextEncounter && Math.random() < .24));
      preview = false;
      if (encounter) nextEncounter = start + 90000;
      const angle = direction > 0 ? 2.55 : .59;
      let previousKing: SeaKingPass | undefined;
      let prevX: number = direction > 0 ? x0 : x1;
      let prevY: number = direction > 0 ? y0 : y1;
      let prevBend = 0;
      let lastPaint = -Infinity;
      group.dataset.x=motion.x.toFixed(2);group.dataset.y=motion.y.toFixed(2);
      group.dataset.pirateShip = ship.id;
      group.setAttribute("opacity", "0");
      group.setAttribute("visibility", "visible");
      for (const image of sprite.children) {
        image.setAttribute("visibility", image.getAttribute("data-sprite") === ship.id ? "inherit" : "hidden");
      }

      function paint(now: number) {
        const previous=motion;
        motion=trafficStep(motion,goal,(now-lastStep)/1000,Math.hypot(x1-x0,y1-y0)/(ship.duration/1000));
        lastStep=now;travelled+=Math.hypot(motion.x-previous.x,motion.y-previous.y);
        const remainingDistance=Math.hypot(goal.x-motion.x,goal.y-motion.y);
        const phase=Math.min(.999,travelled/Math.max(1,travelled+remainingDistance));
        if (remainingDistance<1 || now-start>45000) {
          if (encounter) clearShadow();
          group.setAttribute("visibility", "hidden");
          delete group.dataset.pirateShip;
          timer = window.setTimeout(()=>onVisit(ship.id), 1100 + Math.random() * 1900);
          return;
        }
        if (now - lastPaint >= 30) {
          const {x,y}=motion;
          const facing=Math.abs(motion.vx)>1?Math.sign(motion.vx):direction;
          group.dataset.x=x.toFixed(2);group.dataset.y=y.toFixed(2);
          group.dataset.yielding=String(Math.hypot(motion.vx,motion.vy)<1);
          const swell = Math.sin(phase * Math.PI * (sub ? 5 : 8));
          const reveal = Math.min(1, (now-start)/700,remainingDistance/8);
          let roll = 0, bend = 0, heave = 0;
          if (encounter) {
            // At phase .50 the Sea King's midsection crosses the hull.
            // Its nose arrives first, then the shoulders push the stern wash aside.
            const travel = (phase-.5)*152;
            const dx = Math.cos(angle)*travel, dy = Math.sin(angle)*travel;
            const opacity = Math.max(0,Math.min(1,(phase-.13)*6,(.90-phase)*5));
            const pass: SeaKingPass = { x:x+dx, y:y+dy, angle, opacity,
              prevX:previousKing?.x ?? x+dx, prevY:previousKing?.y ?? y+dy };
            group.dispatchEvent(new CustomEvent("castle-sea-king",{bubbles:true,detail:pass}));
            previousKing = pass;
            shadow.current?.setAttribute("transform",`translate(${dx*direction} ${dy}) scale(${direction} 1) rotate(${angle*180/Math.PI})`);
            shadow.current?.setAttribute("opacity",String(opacity*.5));
            group.dataset.seaKing = "passing";
            const response = (phase-.30)*ship.duration/1000;
            if (response > 0) {
              roll = 15*Math.sin(response*4.3)*Math.exp(-response*.91);
              heave = -2.8*Math.sin(response*3.1)*Math.exp(-response*.82);
              bend = 13*Math.exp(-Math.pow((phase-.54)/.16,2))-4*Math.exp(-Math.pow((phase-.73)/.09,2));
            }
          }
          const lift = heave + (sub ? (1 - reveal) * 5 + swell * .35 : swell * .85);
          group.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${facing} 1)`);
          group.setAttribute("opacity", reveal.toFixed(2));
          sprite.setAttribute("transform", `translate(0 ${lift.toFixed(2)}) rotate(${(roll+swell * (sub ? .6 : 2)).toFixed(2)})`);
          wake.setAttribute("d",`M15 0 Q5 4 -7 3 Q-18 ${3+bend*.65} -33 ${6+bend} M13 -2 Q2 0 -8 -2 Q-21 ${-3+bend*.58} -30 ${-5+bend}`);
          wake.setAttribute("stroke-dashoffset", String(-phase * 48));
          group.dispatchEvent(new CustomEvent("castle-ship-wake", { bubbles: true, detail: {
            prevX, prevY, x, y, sternOffset:-facing*18, prevBend, bend
          } }));
          prevX = x;
          prevY = y;
          prevBend = bend;
          lastPaint = now;
        }
        frame = requestAnimationFrame(paint);
      }
      frame = requestAnimationFrame(paint);
    }

    function stop() {
      clearShadow();
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      group.setAttribute("visibility", "hidden");
      delete group.dataset.pirateShip;
    }
    function sync() {
      const active = visible && !document.hidden && !reduced.matches &&
        document.documentElement.dataset.sceneryPaused !== "true" &&
        document.documentElement.dataset.portfolioWalking !== "true";
      if (active === running) return;
      running = active;
      stop();
      if (active) timer = window.setTimeout(sail, 850);
    }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    observer.observe(svg);
    const prefs = new MutationObserver(sync);
    prefs.observe(document.documentElement, {attributes:true, attributeFilter:["data-scenery-paused","data-portfolio-walking"]});
    reduced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      stop();
      observer.disconnect();
      prefs.disconnect();
      reduced.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [onVisit]);

  return <g ref={vessel} visibility="hidden" pointerEvents="none">
    <defs><linearGradient id={wakeId} gradientUnits="userSpaceOnUse" x1="-34" x2="15" y1="0" y2="0">
      <stop stopColor="#7fd4f5" stopOpacity="0"/><stop offset=".45" stopColor="#7fd4f5" stopOpacity=".55"/>
      <stop offset="1" stopColor="#e0f7ff"/>
    </linearGradient></defs>
    <image ref={shadow} data-shadow-fallback="" href="/worlds/archipelago/sea-king.svg"
      x="-54.5" y="-20" width="109" height="40" opacity="0"/>
    <ellipse cy="1.2" rx="15" ry="2.8" fill="#092d48" opacity=".56"/>
    <path ref={foam} d="M16 -2 Q11 3 -5 3 T-34 7 M15 -3 Q2 -1 -11 -2 T-32 -5" fill="none"
      stroke={`url(#${wakeId})`} strokeWidth="1.15" strokeLinecap="round" strokeDasharray="9 1 4 1.5" opacity=".85"/>
    <g ref={hull}>{fleet.map(ship =>
      <image key={ship.id} data-sprite={ship.id} visibility="hidden" href={`/worlds/archipelago/ocean-upgrade/${ship.id}.png`}
        x={-ship.width / 2} y={-39} width={ship.width} height={40} preserveAspectRatio="xMidYMax meet"
        style={{imageRendering:"pixelated"}}/>
    )}</g>
  </g>;
}
