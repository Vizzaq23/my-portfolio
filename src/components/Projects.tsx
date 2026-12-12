"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import ProjectCard from "@/components/expandable-card-demo-standard";
import ProjectWorldMap from "@/components/ProjectWorldMap";
import { projects } from "@/data/projects";
import styles from "./map-wave.module.css";

const featuredIds = ["sunny-hq", "tcg-shelf", "pinball", "trading-agent"];
const indexedProjects = projects.map((project, index) => ({ project, index }));
const railProjects = [
  ...featuredIds.flatMap(id => indexedProjects.filter(({ project }) => project.id === id)),
  ...indexedProjects.filter(({ project }) => !featuredIds.includes(project.id)),
];

export default function Projects() {
  const [currentIndex,setIndex] = useState(0);
  const [open,setOpen] = useState(false);
  const [offset,setOffset] = useState<{x:number;y:number} | null>(null);
  const origin = useRef<HTMLElement|null>(null);
  const lastHash = useRef<string | undefined>(undefined);
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    const world = section.current;
    if (!world) return;
    function scrollProjects(event: WheelEvent) {
      if (event.ctrlKey || event.shiftKey || event.deltaX || !event.deltaY || !event.cancelable) return;
      const rail = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-project-scroll]") : null;
      if (!rail) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rail.clientWidth : 1;
      const rightEdge = rail.scrollWidth - rail.clientWidth;
      const next = Math.max(0, Math.min(rightEdge, rail.scrollLeft + event.deltaY * unit));
      if (Math.abs(next - rail.scrollLeft) < 1) return;
      event.preventDefault();
      rail.scrollLeft = next;
    }
    world.addEventListener("wheel", scrollProjects, { passive: false });
    return () => world.removeEventListener("wheel", scrollProjects);
  }, []);
  useEffect(()=>{
    const read = () => {
      const hash=location.hash;
      if (hash===lastHash.current) return;
      lastHash.current=hash;
      const index=projects.findIndex(project=>hash==="#project/"+project.id);
      setOffset(null);
      setOpen(index!==-1);
      if(index!==-1) {
        setIndex(index);
        const id=projects[index].id;
        origin.current=document.querySelector(history.state?.projectOrigin==="island"
          ? `[data-island="${id}"]`
          : `[data-project-shortcut="${id}"]`);
      }
    };
    read(); window.addEventListener("hashchange",read); window.addEventListener("popstate",read);
    return ()=>{ window.removeEventListener("hashchange",read); window.removeEventListener("popstate",read); };
  },[]);
  function openCard(index:number,link:HTMLAnchorElement) {
    origin.current=link;
    const fromRail=link.hasAttribute("data-project-shortcut");
    if (fromRail) setOffset(null);
    else {
      const r=link.getBoundingClientRect();
      const originY = projects[index].id === "pinball" ? .38 : .5;
      setOffset({x:r.left+r.width/2-document.documentElement.clientWidth/2,y:r.top+r.height*originY-window.innerHeight/2});
    }
    history.pushState({...history.state,fromProjectMap:true,projectOrigin:fromRail ? "rail" : "island"},"",link.href);
    lastHash.current=link.hash;
    setIndex(index); setOpen(true);
  }
  function closeCard() {
    if(history.state?.fromProjectMap) history.back();
    else {
      history.replaceState(history.state,"",location.pathname+location.search);
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    }
  }
  return <section ref={section} className="project-world relative" aria-labelledby="projects-heading">
    <div id="all-projects"><ProjectWorldMap currentIndex={currentIndex} onOpen={openCard} pinballReveal projectRail={
      <nav className={styles.projectRail} data-project-rail="" aria-label="Browse projects">
        <ul data-project-scroll="">
          {railProjects.map(({project,index}) => <li key={project.id}>
            <a href={`#project/${project.id}`} data-project-shortcut={project.id} onClick={event => {
              if(event.button!==0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              openCard(index,event.currentTarget);
            }}>
              <Image src={`/worlds/archipelago/${project.id}.png`} alt="" width={28} height={28} unoptimized />
              {project.title}
            </a>
          </li>)}
        </ul>
      </nav>
    }/></div>
    <ProjectCard currentIndex={currentIndex} open={open} revealOffset={offset} onClose={closeCard} restoreFocus={()=>origin.current?.focus({preventScroll:true})}/>
  </section>;
}
