"use client";
import {useEffect,useRef,useState} from "react";
export default function ScrambleReveal({text,duration=850}:{text:string;duration?:number}){
 const root=useRef<HTMLSpanElement>(null),[display,setDisplay]=useState<string|null>(null);
 useEffect(()=>{
  if(!root.current)return;
  const preference=matchMedia("(prefers-reduced-motion: reduce)");if(preference.matches)return;
  let timer:ReturnType<typeof setInterval>|undefined;let stopped=false;
  const finish=()=>{stopped=true;clearInterval(timer);setDisplay(null);};
  const observer=new IntersectionObserver(entries=>{
   if(!entries.some(e=>e.isIntersecting))return;observer.disconnect();
   if(stopped||document.documentElement.dataset.portfolioWalking==="true")return;
   const start=performance.now(),chars=Array.from(text),alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
   const tick=()=>{const progress=(performance.now()-start)/duration;if(progress>=1){finish();return;}
    setDisplay(chars.map((char,i)=>/\s|[.,·]/.test(char)||progress>.1+i/chars.length*.8?char:alphabet[Math.floor(Math.random()*alphabet.length)]).join(""));};
   tick();timer=setInterval(tick,55);
  },{threshold:.25});observer.observe(root.current);
  const gameplay=new MutationObserver(()=>{if(document.documentElement.dataset.portfolioWalking==="true")finish();});
  gameplay.observe(document.documentElement,{attributes:true,attributeFilter:["data-portfolio-walking"]});
  preference.addEventListener("change",finish);document.addEventListener("pointerdown",finish,true);document.addEventListener("keydown",finish,true);
  return()=>{clearInterval(timer);observer.disconnect();gameplay.disconnect();preference.removeEventListener("change",finish);document.removeEventListener("pointerdown",finish,true);document.removeEventListener("keydown",finish,true);};
 },[text,duration]);
 return <span ref={root} style={{position:"relative",display:"inline-block"}}><span style={{opacity:display===null?1:0}}>{text}</span>{display!==null&&<span aria-hidden="true" style={{position:"absolute",inset:0,pointerEvents:"none",overflow:"hidden"}}>{display}</span>}</span>;
}
