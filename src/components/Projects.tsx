"use client";

import { useEffect, useRef, useState } from "react";
import ProjectCard from "@/components/expandable-card-demo-standard";
import ProjectWorldMap from "@/components/ProjectWorldMap";
import { projects } from "@/data/projects";

export default function Projects() {
  const [currentIndex,setIndex] = useState(0);
  const [open,setOpen] = useState(false);
  const [offset,setOffset] = useState<{x:number;y:number} | null>(null);
  const origin = useRef<HTMLAnchorElement|null>(null);
  useEffect(()=>{
    const read = () => {
      const index=projects.findIndex(project=>location.hash==="#project/"+project.id);
      setOffset(null);
      setOpen(index!==-1);
      if(index!==-1) { setIndex(index); origin.current=document.querySelector(`[data-island="${projects[index].id}"]`); }
    };
    read(); window.addEventListener("hashchange",read); window.addEventListener("popstate",read);
    return ()=>{ window.removeEventListener("hashchange",read); window.removeEventListener("popstate",read); };
  },[]);
  function openCard(index:number,link:HTMLAnchorElement) {
    origin.current=link;
    const r=link.getBoundingClientRect();
    const originY = projects[index].id === "pinball" ? .38 : .5;
    setOffset({x:r.left+r.width/2-document.documentElement.clientWidth/2,y:r.top+r.height*originY-window.innerHeight/2});
    history.pushState({...history.state,fromProjectMap:true},"",link.href);
    setIndex(index); setOpen(true);
  }
  function closeCard() {
    if(history.state?.fromProjectMap) history.back();
    else { history.replaceState(history.state,"",location.pathname+location.search); setOpen(false); }
  }
  return <section className="project-world relative" aria-labelledby="projects-heading">
    <div id="all-projects"><ProjectWorldMap currentIndex={currentIndex} onOpen={openCard} pinballReveal/></div>
    <ProjectCard currentIndex={currentIndex} open={open} revealOffset={offset} onClose={closeCard} restoreFocus={()=>origin.current?.focus({preventScroll:true})}/>
  </section>;
}
