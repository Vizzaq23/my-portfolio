"use client";

import { useEffect, useRef } from "react";

// Pixel rows are drawn on a 24 × 32 grid with a limited, flat palette.
const palette: Record<string, string> = {
  O: "#193440", Y: "#d5b34a", H: "#f1d572", S: "#edc599",
  K: "#193440", T: "#ce9d72", C: "#326678", L: "#5793a0",
  D: "#2a3e52", A: "#42677b", W: "#dbe6df",
};
type PixelRow = readonly [number, string];
const upperBody: PixelRow[] = [
  [0, ""], [9, "OOOOOO"], [8, "OYYYYYYO"], [7, "OYYYYYYYYO"],
  [7, "OYHYYYYYYO"], [7, "OYYOOOOOOO"], [7, "OYOSSSSSSO"],
  [7, "OOSSSSSKSO"], [8, "OSSSSSKSSO"], [8, "OSSSSSSSSSO"],
  [8, "OSSSSSSSSO"], [9, "OSSTSSSO"], [10, "OSSSOO"], [10, "OSSO"],
  [7, "OOCCCCOO"], [6, "OCCCCCCCCO"], [6, "OCLCCCCCCO"],
  [6, "OCLCCCCCCO"], [6, "OCLCCCCCCO"], [7, "OCCCCCCO"],
  [7, "OCCCCCCO"], [7, "OOOOOOOO"],
];
const strides: PixelRow[][] = [
  [[7,"ODDDDODO"],[7,"ODDDDODDO"],[6,"ODDDDOODDDO"],[5,"ODDDDO..ODDDO"],[4,"ODDDDO....ODDDO"],[4,"OAAAO.....OAAAO"],[3,"OAAAAO.....OAAAAAO"],[3,"OWWWWO.....OWWWWWO"],[3,"OOOOOO.....OOOOOOO"]],
  [[8,"ODDDODDDO"],[8,"ODDDODDDO"],[8,"ODDDODDDO"],[8,"ODDDODDDO"],[8,"ODDDODDDO"],[7,"OAAAODDDO"],[7,"OWWWOAAAAO"],[7,"OOOOOWWWWO"],[12,"OOOOOO"]],
  [[7,"ODDDDDDO"],[7,"ODDDDDDO"],[8,"ODDDDDDO"],[8,"ODDDO.DDO"],[9,"ODDDO.DDO"],[9,"OAAAO.OAAAO"],[9,"OWWWO..OAAAAAO"],[9,"OOOOO..OWWWWWO"],[16,"OOOOOOO"]],
  [[7,"ODDDDDDO"],[6,"ODDDODDDO"],[5,"ODDDO.ODDO"],[5,"ODDDO..ODDO"],[6,"OAAAO..ODDO"],[6,"OWWWO..ODDO"],[6,"OOOOO.OAAAAO"],[12,"OWWWWWO"],[12,"OOOOOOO"]],
  [[7,"ODDDDDDO"],[7,"ODDDDDDDDO"],[8,"OOOO.DDDDO"],[12,"OAAAO"],[12,"OWWWO"],[12,"OOOOO"],[0,""],[0,""],[0,""]],
];
const armPaths = [
  { edge: "M8 15h4v4H9v4H5v-5h3Z", sleeve: "M9 16h2v2H9Z", hand: "M6 19h3v3H6Z" },
  { edge: "M8 15h4v9H7v-4h1Z", sleeve: "M9 16h2v4H9Z", hand: "M8 20h3v3H8Z" },
  { edge: "M8 15h4v3h3v5h-5v-3H8Z", sleeve: "M9 16h2v3H9Z", hand: "M11 20h3v2h-3Z" },
  { edge: "M8 15h4v8H7v-4h1Z", sleeve: "M9 16h2v3H9Z", hand: "M8 19h3v3H8Z" },
  { edge: "M9 15h4v-3h5v4h-4v4H9Z", sleeve: "M10 16h3v3h-3Z", hand: "M14 13h3v2h-3Z" },
];
function pixels(rows: PixelRow[], top = 0) {
  return rows.flatMap(([left, row], y) => {
    const runs = [];
    for (let x = 0; x < row.length;) {
      const color = row[x];
      let end = x + 1;
      while (row[end] === color) end++;
      if (palette[color]) runs.push(<rect key={y + "-" + x} x={left + x} y={top + y} width={end - x} height={1} fill={palette[color]} />);
      x = end;
    }
    return runs;
  });
}

function PlayerDetails(){
  return <g shapeRendering="crispEdges">
    <path fill={palette.H} d="M9 2h4v.5H9ZM8 3h2v1H8Zm3 0h3v.5h-3Z"/>
    <path fill="#977f6b" d="M14 3h1v2h-1Zm-5 2h2v.5H9Z"/>
    <path fill="#f8e2b4" d="M10 6.5h3v.5h-3Zm.5 2h1v1h-1Z"/>
    <path fill={palette.T} d="M14 9.5h1v1h-1Zm-3 2h2v.5h-2Z"/>
    <path fill={palette.W} d="M14 7h.5v.5H14Z"/>
    <path fill={palette.D} d="M10 14h3v1h-3Zm1 1h1v5h-1ZM8 20h6v1H8Z"/>
    <path fill={palette.L} d="M7 15h2v.5H7Zm5 1h2v.5h-2Zm0 1.5h2v.5h-2Z"/>
    <path fill="#d3bda6" d="M11 16h.5v.5H11Zm0 2h.5v.5H11Zm-1 2h1v1h-1Z"/>
  </g>;
}

/** A hand-drawn pixel runner with discrete poses and obstacle-aware jumps. */
export default function HeroIdleSprite() {
  const runner = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = runner.current;
    const level = document.getElementById("top");
    if (!element || !level) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let elapsed = 0;
    let previous = 0;
    let visible = true;
    let width = level.clientWidth;
    let obstacles: { start: number; end: number; height: number }[] = [];
    const measure = () => {
      width = level.clientWidth;
      const bounds = level.getBoundingClientRect();
      obstacles = Array.from(level.querySelectorAll<HTMLElement>(".runner-obstacle")).filter((obstacle) => obstacle.getBoundingClientRect().width > 0).map((obstacle) => {
        const rect = obstacle.getBoundingClientRect();
        return { start: rect.left - bounds.left - 85, end: rect.right - bounds.left + 15, height: Math.min(160, rect.height + 32) };
      }).filter((obstacle) => obstacle.end > obstacle.start);
    };
    const tick = (now: number) => {
      if (previous) elapsed += Math.min(now - previous, 48);
      previous = now;
      const progress = (elapsed % 14000) / 14000;
      const x = Math.round((-72 + progress * (width + 144)) / 3) * 3;
      let jump = 0;
      obstacles.forEach(({ start, end, height }) => {
        if (x > start && x < end) {
          const t = (x - start) / (end - start);
          jump = Math.max(jump, Math.pow(Math.sin(t * Math.PI), .65) * height);
        }
      });
      element.style.transform = `translate3d(${x}px, ${-Math.round(jump / 3) * 3}px, 0)`;
      element.dataset.jumping = String(jump > 12);
      element.dataset.pose = jump > 12 ? "4" : String(Math.floor(elapsed / 120) % 4);
      frame = requestAnimationFrame(tick);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      previous = 0;
      const running = visible && !document.hidden && !motion.matches && document.documentElement.dataset.sceneryPaused !== "true";
      element.dataset.running = String(running);
      if (motion.matches) {
        element.style.transform = `translate3d(${width * .06}px, 0, 0)`;
        element.dataset.jumping = "false";
        element.dataset.pose = "1";
      } else if (running) frame = requestAnimationFrame(tick);
    };
    const resize = new ResizeObserver(measure);
    resize.observe(level);
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    observer.observe(level);
    measure();
    sync();
    motion.addEventListener("change", sync);
    const sceneryObserver = new MutationObserver(sync);
    sceneryObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-scenery-paused"] });
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
      motion.removeEventListener("change", sync);
      sceneryObserver.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return (
    <div ref={runner} className="level-runner" data-pose="1" aria-hidden="true">
      <PlayerSprite />
    </div>
  );
}

/** Reuse source pixels for each joint; no per-frame image generation or swapping. */
function PlayerPiece({box,x,y,width,height}:{box:string;x:number;y:number;width:number;height:number}){
  return <svg x={x} y={y} width={width} height={height} viewBox={box} preserveAspectRatio="none" overflow="hidden">
    <image href="/worlds/home-magicpixel/player-detail.png" width="128" height="128" style={{imageRendering:"pixelated"}} />
  </svg>;
}
/** Every slice shares the idle sprite's exact source-to-screen transform. */
function RegisteredPiece({x,y,w,h}:{x:number;y:number;w:number;h:number}) {
  return <PlayerPiece box={[x,y,w,h].join(" ")} x={5+(x-42)*15/44} y={(y-5)*32/120} width={w*15/44} height={h*32/120}/>;
}
function RunnerLeg({back=false}:{back?:boolean}){
  const x=back?65:42;
  return <g data-limb={back?"back-leg":"front-leg"}>
    <RegisteredPiece x={x} y={86} w={23} h={15}/>
    <g data-knee={back?"back":"front"}>
      <RegisteredPiece x={x} y={101} w={23} h={27}/>
    </g>
  </g>;
}
function RunnerArm({back=false}:{back?:boolean}){
  return <g data-limb={back?"back-arm":"front-arm"}>
    <RegisteredPiece x={back?76:40} y={40} w={back?14:17} h={23}/>
    <g data-elbow={back?"back":"front"}>
      <RegisteredPiece x={back?76:40} y={63} w={back?14:17} h={23}/>
    </g>
  </g>;
}export function PlayerSprite({rigged=false}:{rigged?:boolean}) {
  if(rigged)return <svg viewBox="0 0 24 32" width="54" height="72" shapeRendering="crispEdges" className="pixel-runner" aria-hidden="true">
    <g data-player-rig="">
      <RunnerLeg back/><RunnerLeg/>
      <g data-player-upper="">
        <RunnerArm back/>
        <g data-player-torso="">
        <RegisteredPiece x={57} y={40} w={19} h={46}/>
        <g data-player-head=""><RegisteredPiece x={40} y={0} w={50} h={40}/></g>
        </g>
        <RunnerArm/>
      </g>
    </g>
  </svg>;
  return (
      <svg viewBox="0 0 24 32" width="72" height="96" shapeRendering="crispEdges" className="pixel-runner">
        {strides.map((rows, pose) => <g key={pose} className="runner-pose" data-pose={pose}>{pixels(rows, 22)}</g>)}
        {pixels(upperBody)}
        <PlayerDetails />
        {armPaths.map((arm, pose) => <g key={pose} className="runner-pose" data-pose={pose}>
          <path d={arm.edge} fill={palette.O} />
          <path d={arm.sleeve} fill={palette.C} />
          <path d={arm.hand} fill={palette.S} />
        </g>)}
      </svg>
  );
}

/** Portrait pose for the interactive player, drawn on the runner's native grid. */
export function GreetingSprite() {
  return <svg aria-hidden="true" viewBox="0 0 24 32" width="54" height="72">
    <PlayerPiece box="42 5 44 120" x={5} y={0} width={15} height={32}/>
  </svg>;
}
