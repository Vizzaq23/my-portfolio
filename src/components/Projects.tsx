"use client";

import { useRef, useState } from "react";
import ProjectCard from "@/components/expandable-card-demo-standard";
import ProjectWorldMap from "@/components/ProjectWorldMap";

export default function Projects() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const origin = useRef<HTMLButtonElement | null>(null);
  const [revealOffset, setRevealOffset] = useState({ x: 0, y: 0 });
  const [open, setOpen] = useState(false);
  function openCard(index: number, button: HTMLButtonElement) {
    origin.current = button;
    const marker = button.querySelector(".project-level-disc") ?? button;
    const rect = marker.getBoundingClientRect();
    setRevealOffset({
      x: rect.left + rect.width / 2 - document.documentElement.clientWidth / 2,
      y: rect.top + rect.height / 2 - window.innerHeight / 2,
    });
    setCurrentIndex(index);
    setOpen(true);
  }
  return (
    <section className="project-world relative" aria-labelledby="projects-heading">
      <div id="all-projects" className="scroll-mt-20" tabIndex={-1}>
        <ProjectWorldMap currentIndex={currentIndex} onSelect={setCurrentIndex} onOpen={openCard} />
      </div>
      <ProjectCard currentIndex={currentIndex} open={open} revealOffset={revealOffset}
        onClose={() => setOpen(false)} restoreFocus={() => origin.current?.focus({ preventScroll: true })} />
    </section>
  );
}
