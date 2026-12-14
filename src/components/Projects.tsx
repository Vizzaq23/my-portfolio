"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import ProjectCard from "@/components/expandable-card-demo-standard";
import ProjectWorldMap from "@/components/ProjectWorldMap";
import { browseProjects, mapLink, projectPath, projects } from "@/data/projects";
import { useMapCover } from "@/lib/map-motion";
import { islandImage } from "@/lib/project-map-route";
import styles from "./map-wave.module.css";

const railProjects = browseProjects.map(project => ({ project, index: projects.indexOf(project) }));

function revealShortcut(link: HTMLElement) {
  const rail = link.closest<HTMLElement>("[data-project-scroll]");
  if (!rail) return;
  const frame = rail.getBoundingClientRect();
  const item = link.getBoundingClientRect();
  if (item.left < frame.left || item.right > frame.right) {
    rail.scrollLeft += item.left - frame.left - (frame.width - item.width) / 2;
  }
}

export default function Projects() {
  const [currentIndex,setIndex] = useState(0);
  const [open,setOpen] = useState(false);
  const [offset,setOffset] = useState<{x:number;y:number} | null>(null);
  const origin = useRef<HTMLElement|null>(null);
  const lastHash = useRef<string | undefined>(undefined);
  const section = useRef<HTMLElement>(null);
  const ready = useRef(false);
  useMapCover(open);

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
    // Keep fixed controls within the chart as the document footer comes into view.
    const footer = document.querySelector<HTMLElement>(".site-footer");
    function measureFooter() {
      if (!footer || !world) return;
      const cover = Math.max(0, innerHeight - footer.getBoundingClientRect().top);
      world.style.setProperty("--footer-cover", cover + "px");
    }
    measureFooter();
    window.addEventListener("scroll", measureFooter, { passive: true });
    window.addEventListener("resize", measureFooter);
    world.addEventListener("wheel", scrollProjects, { passive: false });
    return () => {
      world.removeEventListener("wheel", scrollProjects);
      window.removeEventListener("scroll", measureFooter);
      window.removeEventListener("resize", measureFooter);
    };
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
        origin.current = section.current?.querySelector<HTMLElement>(
          history.state?.projectOrigin === "island" ? `[data-island="${id}"]` : `[data-project-shortcut="${id}"]`
        ) ?? null;
      }
    };
    read(); ready.current = true;
    window.addEventListener("hashchange",read); window.addEventListener("popstate",read);
    return ()=>{ ready.current = false; window.removeEventListener("hashchange",read); window.removeEventListener("popstate",read); };
  },[]);
  function openCard(index:number,link:HTMLAnchorElement) {
    // Before hydration the same link leads to a server-rendered project page.
    if (!ready.current) { location.assign(link.href); return; }
    origin.current=link;
    const fromRail=link.hasAttribute("data-project-shortcut");
    if (fromRail) setOffset(null);
    else {
      const r=link.getBoundingClientRect();
      const originY = projects[index].id === "pinball" ? .38 : .5;
      setOffset({x:r.left+r.width/2-document.documentElement.clientWidth/2,y:r.top+r.height*originY-window.innerHeight/2});
    }
    history.pushState({...history.state,fromProjectMap:true,projectOrigin:fromRail ? "rail" : "island"},"",mapLink(projects[index].id));
    lastHash.current=location.hash;
    setIndex(index); setOpen(true);
  }
  function closeCard() {
    if(history.state?.fromProjectMap) history.back();
    else {
      history.replaceState(history.state,"",location.pathname+location.search);
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    }
  }
  function restoreFocus() {
    const link = origin.current?.isConnected ? origin.current
      : section.current?.querySelector<HTMLElement>(`[data-project-shortcut="${projects[currentIndex].id}"]`);
    if (!link) return;
    revealShortcut(link);
    link.focus({preventScroll:true});
    if (link.hasAttribute("data-island")) {
      const r = link.getBoundingClientRect();
      if (r.left < 0 || r.right > innerWidth || r.top < 72 || r.bottom > innerHeight - 150)
        link.scrollIntoView({behavior:"instant", inline:"center", block:"center"});
    }
  }
  return <section ref={section} className="project-world relative" aria-labelledby="projects-heading">
    <a href="#project-list" className={styles.skipToList}>Skip to project list</a>
    <div id="all-projects"><ProjectWorldMap currentIndex={currentIndex} onOpen={openCard} pinballReveal projectRail={
      <nav className={styles.projectRail} data-project-rail="" aria-label="Browse projects">
        <ul data-project-scroll="">
          {railProjects.map(({project,index}) => <li key={project.id}>
            <a href={projectPath(project.id)} data-project-shortcut={project.id}
              id={project === browseProjects[0] ? "project-list" : undefined}
              aria-label={project.title + " · " + project.shortcut}
              onFocus={event => revealShortcut(event.currentTarget)} onClick={event => {
              if(event.button!==0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              openCard(index,event.currentTarget);
            }}>
              <Image src={islandImage(project.id)} alt="" width={28} height={28} unoptimized />
              <span>{project.shortTitle ?? project.title}<small>{project.shortcut}</small></span>
            </a>
          </li>)}
        </ul>
      </nav>
    }/></div>
    <ProjectCard currentIndex={currentIndex} open={open} revealOffset={offset} onClose={closeCard} restoreFocus={restoreFocus}/>
  </section>;
}
