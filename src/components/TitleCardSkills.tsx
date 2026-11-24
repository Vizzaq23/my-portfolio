"use client";
import ScrambleReveal from "./ScrambleReveal";

import { useId, useState } from "react";
import { PlayerSprite } from "./HeroIdleSprite";
import styles from "./title-card.module.css";

type Skill = "typescript" | "react" | "game";
const skills: { id: Skill; label: string; detail: string }[] = [
  { id: "typescript", label: "TypeScript", detail: "Typed components power this portfolio." },
  { id: "react", label: "React", detail: "Interfaces that respond to you." },
  { id: "game", label: "Game systems", detail: "Movement, physics, and interaction." },
];

export default function TitleCardSkills() {
  const detailId = useId();
  const [active, setActive] = useState<Skill | null>(null);
  const [pulse, setPulse] = useState(0);
  const [animate, setAnimate] = useState(false);
  const select = (id: Skill, motion = true) => {
    setActive(id); setAnimate(motion); setPulse(value => value + 1);
  };
  return <div className={styles.skills}>
    <div className={styles.skillRow}>
      {skills.map(skill => <button key={skill.id} type="button" className={styles.skill}
        aria-describedby={detailId} data-selected={active === skill.id || undefined}
        onPointerEnter={event => { if (event.pointerType !== "touch") select(skill.id); }}
        onFocus={() => select(skill.id, false)} onClick={event => select(skill.id, event.detail > 0)}>
        <span key={active === skill.id ? pulse : "idle"} className={styles.skillIcon} aria-hidden="true" data-kind={skill.id} data-animate={active === skill.id && animate || undefined}>
          {skill.id === "react" ? <svg viewBox="-12 -12 24 24" fill="none" stroke="currentColor" strokeWidth="1.2"><circle r="1.7" fill="currentColor" stroke="none" /><ellipse rx="11" ry="4.2" /><ellipse rx="11" ry="4.2" transform="rotate(60)" /><ellipse rx="11" ry="4.2" transform="rotate(120)" /></svg>
            : skill.id === "typescript" ? <span className={styles.tsIcon}><ScrambleReveal text="TS" /></span> : <PlayerSprite />}
        </span>
        <ScrambleReveal text={skill.label} />
      </button>)}
    </div>
    <span className={styles.otherSkills}><ScrambleReveal text="Next.js · Python · C# · SQL" /></span>
    <span id={detailId} className={styles.skillDetail} role="status" aria-live="polite" aria-atomic="true">
      <span key={`${active}-${pulse}`} data-typed={active === "typescript" && animate || undefined}>{active ? skills.find(skill => skill.id === active)?.detail : <ScrambleReveal text="Explore the stack." />}</span>
    </span>
  </div>;
}
