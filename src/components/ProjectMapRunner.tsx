"use client";

import { useEffect, useRef } from "react";
import { itinerary, redirect, type MapPoint } from "@/lib/project-map-route";
import styles from "./map-wave.module.css";

/** Classic Chopper: pink doctor hat, white X, antlers, and a blue nose. */
function ChopperRunner() {
  return (
    <svg viewBox="0 0 32 36" shapeRendering="crispEdges" focusable="false">
      {/* Branched antlers sit behind the hat, inside the sprite bounds. */}
      <path d="M1 2h3v4h2V3h3v8h2v6H7v-5H3V9H1zM27 1h3v6h2v3h-4v3h-3v4h-4v-7h3V5h3z" fill="#452f31" />
      <path d="M2 3h1v4h4V5h1v6H5V9H2zM28 3h1v5h2v1h-4v3h-2V7h3z" fill="#ba8653" />
      {/* Oversized pink top hat and its crisp white cross. */}
      <path d="M10 1h12v2h3v11h4v5H5v-5h3V3h2z" fill="#493044" />
      <path d="M10 3h12v2h1v10H9V5h1zM6 15h22v3H6z" fill="#df6b92" />
      <path d="M11 3h10v2H11zM9 6h2v8H9zM7 15h19v1H7z" fill="#ffa4bc" />
      <path d="M11 17h16v1H11zM22 5h1v9h-1z" fill="#a54475" />
      <path d="M13 6h2v2h2V6h2v2h-2v2h2v2h-2v-2h-2v2h-2v-2h2V8h-2z" fill="#fff9e8" />
      {/* Ears, tan face, and the nose point toward the direction of travel. */}
      <path d="M7 18h4v2H7zM10 18h15v5h2v2h-4v2H12v-2h-2z" fill="#513637" />
      <path d="M8 18h3v1H8zM12 19h11v5h-2v2h-8v-2h-2v-4h1z" fill="#c99861" />
      <path d="M16 21h8v3h-3v2h-6v-2h1z" fill="#f4d8a4" />
      <path d="M19 19h2v3h-2zM13 19h1v2h-1z" fill="#263241" />
      <path d="M23 21h3v2h-3z" fill="#41b6ea" />
      <path d="M24 21h2v1h-2z" fill="#a7ebff" />
      <path d="M19 24h3v1h-3z" fill="#71504a" />
      <path d="M12 26h10v3h2v4H10v-5h2z" fill="#49363d" />
      <path d="M13 26h7v4h-7z" fill="#c99861" />
      <path d="M16 27h4v3h-4z" fill="#e5bb80" />
      <path d="M11 30h12v3H11z" fill="#ad465a" />
      <g className="map-run-pose map-run-pose-0">
        <path d="M12 32h4v2h-3v2H8v-2h4zM19 32h4v2h3v2h-6v-2h-1z" fill="#49363d" />
        <path d="M12 32h3v2h-3zM20 32h2v2h-2z" fill="#b48054" />
        <path d="M12 27h3v3h-4v2H7v-3h5z" fill="#49363d" />
        <path d="M11 28h3v2h-3zM8 29h3v1H8z" fill="#d4a46c" />
      </g>
      <g className="map-run-pose map-run-pose-1">
        <path d="M12 32h4v4h-5v-2h1zM19 32h4v2h1v2h-5z" fill="#49363d" />
        <path d="M13 32h2v2h-2zM20 32h2v2h-2z" fill="#b48054" />
        <path d="M12 27h3v6h-4v-3h1z" fill="#49363d" />
        <path d="M12 28h2v3h-2z" fill="#d4a46c" />
      </g>
      <g className="map-run-pose map-run-pose-2">
        <path d="M12 32h4v2h2v2h-5v-2h-1zM19 32h4v2h-2v2h-4v-2h2z" fill="#49363d" />
        <path d="M13 32h2v2h-2zM20 32h2v1h-2z" fill="#b48054" />
        <path d="M12 27h3v2h5v3h-5v-2h-3z" fill="#49363d" />
        <path d="M13 28h2v2h-2zM16 29h3v1h-3z" fill="#d4a46c" />
      </g>
      <g className="map-run-pose map-run-pose-3">
        <path d="M12 32h4v4h-5v-2h1zM19 32h5v3h-5z" fill="#49363d" />
        <path d="M13 32h2v2h-2zM20 32h3v1h-3z" fill="#b48054" />
        <path d="M12 27h3v4h-4v-2h1z" fill="#49363d" />
        <path d="M12 28h2v2h-2z" fill="#d4a46c" />
      </g>
    </svg>
  );
}

export default function ProjectMapRunner({ levelId, onArrive, startId, snap }: { levelId: string; startId:string; snap:boolean; onArrive: (id: string) => void }) {
  const runner = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPolylineElement>(null);
  const start = itinerary(startId);
  const spawn = start.at(-1)!;
  const position = useRef<MapPoint>(spawn);
  const walked = useRef<MapPoint[]>(start);
  const arrive = useRef(onArrive);
  useEffect(() => { arrive.current = onArrive; }, [onArrive]);
  useEffect(() => {
    const sprite = runner.current;
    if (!sprite) return;
    const destination = itinerary(levelId);
    const steps = redirect(walked.current, destination, position.current);
    // Use the same waypoints as the feet, including a turn back mid-crossing.
    const line = path.current!;
    line.setAttribute("points", [position.current, ...steps].map(point => point.join(",")).join(" "));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0, last = 0;
    function paint(p: MapPoint) {
      position.current = p;
      sprite!.style.left = (p[0]/8.4) + "%";
      sprite!.style.top = (p[1]/5.6) + "%";
    }
    function tick(now: number) {
      const instant = snap || reduced.matches || document.documentElement.dataset.sceneryPaused === "true";
      let budget = instant ? Infinity : Math.min(80,now-(last || now))*0.26;
      last = now;
      while (steps.length) {
        const target = steps[0], [x,y] = position.current;
        const dx = target[0]-x, dy = target[1]-y, length = Math.hypot(dx,dy);
        if (dx) sprite!.dataset.facing = dx<0 ? "left" : "right";
        if (budget < length) { paint([x+dx*budget/length,y+dy*budget/length]); break; }
        paint(target); budget -= length; steps.shift();
        line.points.removeItem(0);
        const index = walked.current.indexOf(target);
        if (index >= 0) walked.current.length = index+1;
        else walked.current.push(target);
      }
      sprite!.dataset.moving = String(!!steps.length);
      const head = line.points.getItem(0);
      head.x = position.current[0];
      head.y = position.current[1];
      sprite!.dataset.pose = steps.length ? String(Math.floor(now/115)%4) : "1";
      if (steps.length) frame = requestAnimationFrame(tick);
      else if (!["dock","landing","gate"].includes(levelId)) arrive.current(levelId);
    }
    const timer = window.setTimeout(()=>{ frame=requestAnimationFrame(tick); },levelId==="landing" && !reduced.matches ? 340 : 0);
    return () => { clearTimeout(timer); cancelAnimationFrame(frame); };
  }, [levelId,snap]);
  return <><svg className={styles.travelPath} aria-hidden="true" focusable="false" viewBox="0 0 840 560">
    <polyline ref={path} className={styles.routeLight} fill="none" stroke="#fff2a6" strokeWidth="2.4" strokeDasharray="3 11" strokeLinecap="round"/>
  </svg><div aria-hidden="true" className="project-map-runner-layer"><div ref={runner} className="project-map-runner" data-moving="false" data-pose="1" style={{left:spawn[0]/8.4+"%",top:spawn[1]/5.6+"%"}}>
    <span className="map-runner-shadow"/><div className="map-runner-lift"><div className="map-runner-facing"><ChopperRunner/></div></div>
  </div></div></>;
}
