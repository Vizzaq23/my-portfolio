"use client";

// Aceternity UI / Manu Arora: CLI-installed expandable-card-demo-standard.
// Original source: vendor/ui/expandable-card-demo-standard.json.
import { useEffect, useRef, useState, useSyncExternalStore, type RefObject, type CSSProperties, type PointerEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { motion, useSpring } from "motion/react";
import { projects, projectPath } from "@/data/projects";
import styles from "./expandable-projects.module.css";

function observeMotion(change: () => void) {
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const observer = new MutationObserver(change);
  observer.observe(document.documentElement, { attributes:true, attributeFilter:["data-scenery-paused"] });
  media.addEventListener("change", change);
  return () => { observer.disconnect(); media.removeEventListener("change", change); };
}
function motionPaused() {
  return matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.sceneryPaused === "true";
}

function ScrollCue({ content }: { content: RefObject<HTMLDivElement | null> }) {
  const [direction, setDirection] = useState<"more" | "top" | null>(null);
  // Wait for both siblings of the portalled bar to attach their refs.
  useEffect(() => {
    const box = content.current;
    if (!box) return;
    const measure = () => {
      const room = box.scrollHeight - box.clientHeight;
      setDirection(room < 2 ? null : room - box.scrollTop > 2 ? "more" : "top");
    };
    const size = new ResizeObserver(measure);
    size.observe(box);
    for (const block of box.children) size.observe(block);
    box.addEventListener("scroll", measure, { passive: true });
    measure();
    return () => { size.disconnect(); box.removeEventListener("scroll", measure); };
  }, [content]);
  if (!direction) return null;
  return <button type="button" className={styles.more} onClick={() => {
    const box = content.current;
    if (box) box.scrollTop = direction === "top" ? 0 : box.scrollTop + box.clientHeight * .8;
  }}>{direction === "more" ? "More ↓" : "Top ↑"}</button>;
}

export default function ProjectCard({ currentIndex, open, revealOffset, onClose, restoreFocus }: {
  currentIndex: number;
  open: boolean;
  revealOffset: { x: number; y: number } | null;
  onClose: () => void;
  restoreFocus: () => void;
}) {
  const content = useRef<HTMLDivElement>(null);
  const active = open ? projects[currentIndex] : null;
  const reducedMotion = useSyncExternalStore(observeMotion, motionPaused, () => true);
  const reveal = !reducedMotion && revealOffset !== null;
  const pinballLaunch = reveal && active?.id === "pinball" && revealOffset !== null;
  const rotateX = useSpring(0, { stiffness: 260, damping: 24 });
  const rotateY = useSpring(0, { stiffness: 260, damping: 24 });
  useEffect(() => {
    if (!open || reducedMotion) { rotateX.jump(0); rotateY.jump(0); }
  }, [open, reducedMotion, rotateX, rotateY]);
  function release() { rotateX.set(0); rotateY.set(0); }
  function tilt(event: PointerEvent<HTMLDivElement>) {
    if (reducedMotion || !event.isPrimary) return;
    const overArtwork = event.target instanceof Element && event.target.closest("[data-card-art]");
    if (!overArtwork || (event.pointerType !== "mouse" && !event.buttons)) {
      if (event.currentTarget.dataset.foil) leaveCard(event);
      return;
    }
    const bounds = event.currentTarget.getBoundingClientRect();
    const axis = (value: number) => Math.max(-1, Math.min(1, value * 2 - 1));
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    const face = event.currentTarget;
    face.style.setProperty("--foil-x", `${x * face.clientWidth}px`);
    face.style.setProperty("--foil-y", `${y * face.clientHeight}px`);
    face.dataset.foil = "active";
    rotateY.set(axis(x) * 13);
    rotateX.set(-axis(y) * 9);
  }
  function leaveCard(event: PointerEvent<HTMLDivElement>) {
    delete event.currentTarget.dataset.foil;
    release();
  }
  const revealStyle = {
    "--deal-x": `${revealOffset?.x ?? 0}px`,
    "--deal-y": `${revealOffset?.y ?? 0}px`,
  } as CSSProperties;
  return (
    <Dialog.Root open={active !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
        {active && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div className={styles.overlay} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reducedMotion ? 0 : 0.18, delay: pinballLaunch ? .14 : 0 }} />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount onCloseAutoFocus={(event) => { event.preventDefault(); restoreFocus(); }}>
              <motion.div className={styles.dialog} data-map="true" data-pinball-launch={pinballLaunch || undefined} data-reveal={reveal || undefined} style={reveal ? revealStyle : undefined} transition={{ duration: reducedMotion ? 0 : 0.25 }}>
                {reveal && <div aria-hidden="true" className={styles.cardBack}><span><Image src="/worlds/home-magicpixel/castle.png" alt="" width={80} height={76} /></span></div>}
                <motion.div className={styles.face} style={{ rotateX, rotateY }}
                  transformTemplate={(angles, transform) => parseFloat(String(angles.rotateX)) || parseFloat(String(angles.rotateY)) ? `perspective(900px) ${transform}` : "none"}
                  onPointerEnter={tilt} onPointerMove={tilt} onPointerLeave={leaveCard} onPointerCancel={leaveCard}
                  onPointerUp={event => { if (event.pointerType !== "mouse") leaveCard(event); }} onFocusCapture={release}>
                <div className={styles.dialogBar}>
                  <span className={styles.levelStamp}><Image src="/worlds/home-magicpixel/castle.png" alt="" width={26} height={25} />World 02 · Level {String(currentIndex + 1).padStart(2, "0")}</span>
                  <Dialog.Close className={styles.close} aria-label="Close project details">×</Dialog.Close>
                  <ScrollCue key={active.id} content={content} />
                </div>
                <div ref={content} className={styles.scroll} key={active.id}>
                  <header className={styles.artwork}>
                    <Dialog.Title className={styles.cardName}>{active.title}</Dialog.Title>
                    <div className={styles.artPlate} data-card-art="">
                      {active.id === "pinball" ? <div className={styles.playfield}>
                        <Image src="/demos/pinball-reveal.webp" alt="Red bumpers and hockey rink markings on the team's physical pinball machine" width={596} height={318} unoptimized />
                        {reveal && <video src="/demos/pinball-reveal.mp4" poster="/demos/pinball-reveal.webp" aria-label="Pinball playfield in action" autoPlay muted playsInline
                          onError={event => { event.currentTarget.hidden = true; }}/>}
                        {pinballLaunch && <i className={styles.matchBall} aria-hidden="true"/>}
                      </div> : <Image src={active.image} alt={active.imageAlt} unoptimized={active.image.endsWith(".svg")} draggable={false} width={800} height={450} sizes="(max-width: 464px) 94vw, 434px" className={styles.image} />}
                    </div>
                    <p className={styles.typeLine}>{active.category} · {active.year}</p>
                  </header>
                  <div className={styles.body}>
                    <Dialog.Description className={styles.summary}>{active.summary}</Dialog.Description>
                    <div className={styles.actions}>
                      <Link href={projectPath(active.id)} prefetch={false}>
                        {active.id === "tcg-shelf" ? "Engineering case study" : active.id === "pinball" ? "How scoring works" : "Project details"} →
                      </Link>
                      {active.link ? <a href={active.link} target="_blank" rel="noopener noreferrer">{active.linkLabel} ↗</a> : <p className={styles.status}>{active.status}</p>}
                      {active.id === "pinball" && <a href="https://www.linkedin.com/feed/update/urn:li:activity:7453827527732539392/" target="_blank" rel="noopener noreferrer">Watch showcase ↗</a>}
                      {(active.id === "tcg-shelf" || active.id === "adaptive-shooter") && <a href={active.id === "tcg-shelf" ? "/demos/tcg-20260911.mp4" : "/demos/trainer-20260911.mp4"} target="_blank" rel="noopener noreferrer">Sept 2026 demo ↗</a>}
                      {active.id === "tcg-shelf" && <a href="https://github.com/Vizzaq23/TCG" target="_blank" rel="noopener noreferrer">Source code ↗</a>}
                    </div>
                    <ul className={styles.tags} aria-label="Technologies">{active.tags.map(tag => <li key={tag}>{tag}</li>)}</ul>
                    <details className={styles.notes}>
                      <summary>Engineering notes</summary>
                      <ul className={styles.highlights}>{active.highlights.map(item => <li key={item}>{item}</li>)}</ul>
                      {active.detail && <p className={styles.summary}>{active.detail}</p>}
                    </details>
                  </div>
                </div>
                </motion.div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
    </Dialog.Root>
  );
}
