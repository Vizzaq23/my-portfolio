"use client";

// Aceternity UI / Manu Arora: CLI-installed expandable-card-demo-standard.
// Original source: vendor/ui/expandable-card-demo-standard.json.
import { type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { projects } from "@/data/projects";
import styles from "./expandable-projects.module.css";

export default function ProjectCard({ currentIndex, open, revealOffset, onClose, restoreFocus }: {
  currentIndex: number;
  open: boolean;
  revealOffset: { x: number; y: number };
  onClose: () => void;
  restoreFocus: () => void;
}) {
  const active = open ? projects[currentIndex] : null;
  const reducedMotion = useReducedMotion();
  const reveal = !reducedMotion;
  const revealStyle = {
    "--deal-x": `${revealOffset.x}px`,
    "--deal-y": `${revealOffset.y}px`,
  } as CSSProperties;
  return (
    <Dialog.Root open={active !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      <AnimatePresence>
        {active && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div className={styles.overlay} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reducedMotion ? 0 : 0.18 }} />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount onCloseAutoFocus={(event) => { event.preventDefault(); restoreFocus(); }}>
              <motion.div className={styles.dialog} data-map="true" data-reveal={reveal || undefined} style={reveal ? revealStyle : undefined} transition={{ duration: reducedMotion ? 0 : 0.25 }}>
                {reveal && <div aria-hidden="true" className={styles.cardBack}><span><Image src="/worlds/home-magicpixel/castle.png" alt="" width={80} height={76} /></span></div>}
                <div className={styles.face}>
                <div className={styles.dialogBar}>
                  <span className={styles.meta}>No. {String(currentIndex + 1).padStart(2, "0")} · {active.year}</span>
                  <Dialog.Close className={styles.close} aria-label="Close project details">Close ×</Dialog.Close>
                </div>
                <div className={styles.scroll}>
                  <motion.div className={styles.heroImage}>
                    <Image src={active.image} alt={active.imageAlt} width={800} height={450} className={styles.image} />
                  </motion.div>
                  <div className={styles.body}>
                    <motion.p className={styles.meta}>{active.category}</motion.p>
                    <Dialog.Title asChild><motion.h3 className={styles.dialogTitle}>{active.title}</motion.h3></Dialog.Title>
                    <Dialog.Description className={styles.summary}>{active.summary}</Dialog.Description>
                    <ul className={styles.tags} aria-label="Technologies">{active.tags.map(tag => <li key={tag}>{tag}</li>)}</ul>
                    <h4 className={styles.subheading}>Engineering highlights</h4>
                    <ul className={styles.highlights}>{active.highlights.map(item => <li key={item}>{item}</li>)}</ul>
                    {active.detail && <p className={styles.summary}>{active.detail}</p>}
                    <div className={styles.actions}>
                      {active.link ? <a href={active.link} target="_blank" rel="noopener noreferrer">{active.linkLabel} ↗</a> : <p className={styles.status}>{active.status}</p>}
                      {active.id === "pinball" && <a href="https://www.linkedin.com/feed/update/urn:li:activity:7453827527732539392/" target="_blank" rel="noopener noreferrer">Watch showcase ↗</a>}
                      {(active.id === "tcg-shelf" || active.id === "adaptive-shooter") && <a href={active.id === "tcg-shelf" ? "/demos/tcg-20260911.mp4" : "/demos/trainer-20260911.mp4"} target="_blank" rel="noopener noreferrer">Watch demo ↗</a>}
                      {active.id === "tcg-shelf" && <a href="https://github.com/Vizzaq23/TCG" target="_blank" rel="noopener noreferrer">Source code ↗</a>}
                      {active.id === "tcg-shelf" && <Link href="/projects/tcg-shelf">Engineering case study →</Link>}
                    </div>
                  </div>
                </div>
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
