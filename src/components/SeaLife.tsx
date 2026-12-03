"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import styles from "./sea-life.module.css";

// Centers of uninterrupted water corridors in the map's 840 × 560 coordinates.
const channels = [[151, 394], [238, 124], [218, 360], [411, 168], [360, 422], [541, 318], [688, 199], [771, 396]];
const visitors = ["shoal", "ray", "dolphins"] as const;
type Visitor = typeof visitors[number];
type Sighting = { kind: Visitor; x: number; y: number; facing: number; duration: number };
function pick<T,>(items: readonly T[]) { return items[Math.floor(Math.random() * items.length)]; }

function Wildlife({ kind }: { kind: Visitor }) {
  if (kind === "shoal") return <g>
    {[[0,0],[-7,4],[-12,-2],[-18,3],[-23,-4],[-27,1]].map(([x,y], i) =>
      <g key={x} transform={`translate(${x} ${y})`}><g className={styles.dart} style={{animationDelay: i * -.19 + "s"}}>
        <path d="m-4-2 3 1 2-1h3l2 2-2 1H0l-4 1z" fill="#52a9ae"/><path d="M0-1h4v1H0z" fill="#b0e7d5"/>
      </g></g>)}
  </g>;
  if (kind === "ray") return <g className={styles.ray}>
    <path d="m-3 0-4-3-5-1-4 2-4-1 4 2 5-1 5 3z" fill="#103f58"/>
    <path d="M-6 0-9-9l6 3 5 3 6 1 4 3-5 1-5 2-6 6 1-7z" fill="#215a70" stroke="#164a61" strokeWidth="1"/>
    <path d="m-7-7 9 6 5 1-7 1z" fill="#528d98"/><path d="m-2 7 4-5 5-1-5 3z" fill="#33778a"/>
  </g>;
  return <g>{[0, 1].map(i =>
    <g key={i} transform={`translate(${-15*i} ${6*i}) scale(${1-.2*i})`} style={{"--lag":i*.42+"s"} as CSSProperties}>
      <ellipse className={styles.ring} cx="8" cy="1" rx="8" ry="2.3" fill="none" stroke="#b3e4d9"
        onAnimationStart={({currentTarget:ring})=>{
          const svg=ring.ownerSVGElement;
          const group=ring.parentElement as unknown as SVGGElement;
          const chart=svg?.getScreenCTM(), local=group.getScreenCTM();
          if(!chart || !local) return;
          const point=new DOMPoint(8,1).matrixTransform(local).matrixTransform(chart.inverse());
          ring.dispatchEvent(new CustomEvent("castle-water-splash",{bubbles:true,detail:{x:point.x,y:point.y}}));
        }}/>
      <g className={styles.leap}>
        <path d="m-10 2-3-4 4 2 3-3 5-2 1-4 3 4 4 1 2 2 3 1v1H7L4 1 1 4l-1-3-5 1-3 3z" fill="#649ea9" stroke="#225266" strokeWidth=".8"/>
        <path d="m-6 1 4-2 6-1 5 3-6-1-6 2z" fill="#c6ddd2"/>
      </g>
    </g>)}</g>;
}

export default function SeaLife() {
  const root = useRef<SVGGElement>(null);
  const [event, setEvent] = useState<Sighting | null>(null);
  useEffect(() => {
    const svg = root.current!.ownerSVGElement!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let timer = 0, visible = false;
    let lastKind: Visitor | undefined, lastChannel: number[] | undefined;
    function spawn() {
      const bounds = svg.getBoundingClientRect();
      const inView = channels.filter(([x, y]) => {
        const px = bounds.left + bounds.width*x/840, py = bounds.top + bounds.height*y/560;
        return px > 26 && px < innerWidth-26 && py > 55 && py < innerHeight-15;
      });
      if (!inView.length) { timer = window.setTimeout(spawn, 1600); return; }
      const channel = pick(inView.length > 1 ? inView.filter(c => c !== lastChannel) : inView);
      const kind = pick(visitors.filter(v => v !== lastKind));
      const duration = kind === "dolphins" ? 3.6 : 5 + Math.random()*2;
      lastKind = kind;
      lastChannel = channel;
      setEvent({kind, x:channel[0], y:channel[1] + Math.random()*4-2, facing:Math.random()<.5?-1:1, duration});
      timer = window.setTimeout(() => {
        setEvent(null);
        timer = window.setTimeout(spawn, 900 + Math.random()*3100);
      }, duration*1000);
    }
    function sync() {
      clearTimeout(timer);
      setEvent(null);
      if (visible && !document.hidden && !reduced.matches && document.documentElement.dataset.sceneryPaused !== "true")
        timer = window.setTimeout(spawn, 950);
    }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    observer.observe(svg);
    const prefs = new MutationObserver(sync);
    prefs.observe(document.documentElement,{attributes:true,attributeFilter:["data-scenery-paused"]});
    reduced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      clearTimeout(timer); observer.disconnect(); prefs.disconnect();
      reduced.removeEventListener("change",sync); document.removeEventListener("visibilitychange",sync);
    };
  }, []);
  return <g ref={root} pointerEvents="none">{event &&
    <g data-sea-life={event.kind} transform={`translate(${event.x} ${event.y}) scale(${event.facing} 1)`}>
      <g className={styles.passage} style={{animationDuration:event.duration+"s"}}><Wildlife kind={event.kind}/></g>
    </g>}</g>;
}
