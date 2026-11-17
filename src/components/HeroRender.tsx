"use client";
import { useEffect,useRef,type ReactNode } from "react";
const frames:Keyframe[]=Array.from({length:13},(_,f)=>{
 let cells="";
 for(let y=0;y<8;y++)for(let x=0;x<12;x++)if(((x*31+y*17)%97)/97<f/12)cells+=`<rect x="${x*10}" y="${y*10}" width="11" height="11"/>`;
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80" preserveAspectRatio="none"><g fill="white">${cells}</g></svg>`;
 return {maskImage:`url("data:image/svg+xml,${encodeURIComponent(svg)}")`,maskSize:"100% 100%",maskRepeat:"no-repeat"};
});
export default function HeroRender({children,className}:{children:ReactNode;className:string}){
 const root=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const hero=root.current?.closest<HTMLElement>("#top");if(!hero)return;
  const preference=matchMedia("(prefers-reduced-motion: reduce)");if(preference.matches)return;
  const animations=new Set<Animation>();
  const observer=new IntersectionObserver(entries=>{for(const entry of entries){
   if(!entry.isIntersecting)continue;observer.unobserve(entry.target);
   if(document.documentElement.dataset.portfolioWalking==="true")continue;
   const animation=(entry.target as HTMLElement).animate(frames,{duration:entry.target.matches(".retro-overworld")?1100:750,easing:"steps(1,end)"});
   animations.add(animation);animation.onfinish=()=>animations.delete(animation);
  }},{threshold:.15});
  const settle=()=>{observer.disconnect();animations.forEach(a=>a.cancel());animations.clear();};
  hero.querySelectorAll(".world-clouds,.hero-sun,.retro-overworld,.level-turf,.level-soil,.level-pipe,.platform-pixel-tile,.block-model,.level-staircase span,.level-castle,.hero-proof").forEach(node=>observer.observe(node));
  const gameplay=new MutationObserver(()=>{if(document.documentElement.dataset.portfolioWalking==="true")settle();});
  gameplay.observe(document.documentElement,{attributes:true,attributeFilter:["data-portfolio-walking"]});
  preference.addEventListener("change",settle);hero.addEventListener("pointerdown",settle,true);document.addEventListener("keydown",settle,true);
  return()=>{settle();gameplay.disconnect();preference.removeEventListener("change",settle);hero.removeEventListener("pointerdown",settle,true);document.removeEventListener("keydown",settle,true);};
 },[]);
 return <div ref={root} className={className}>{children}</div>;
}
